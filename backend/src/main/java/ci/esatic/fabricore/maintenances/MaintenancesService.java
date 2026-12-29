package ci.esatic.fabricore.maintenances;

import static ci.esatic.fabricore.commun.RegleMetierException.conflit;
import static ci.esatic.fabricore.commun.RegleMetierException.interdit;
import static ci.esatic.fabricore.commun.RegleMetierException.introuvable;
import static ci.esatic.fabricore.commun.RegleMetierException.invalide;

import ci.esatic.fabricore.ateliers.Machine;
import ci.esatic.fabricore.auth.AuthController.Profil;
import ci.esatic.fabricore.auth.AuthService;
import ci.esatic.fabricore.auth.Role;
import ci.esatic.fabricore.maintenances.MaintenancesDto.*;
import ci.esatic.fabricore.personnel.OperateurRepository;
import ci.esatic.fabricore.pieces.Piece;
import ci.esatic.fabricore.pieces.PieceRepository;
import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** US-08. */
@Service
@Transactional
class MaintenancesService {
    private static final int MAINTENANCES_PAR_PAGE = 15;

    private final MaintenanceRepository maintenances;
    private final OperateurRepository operateurs;
    private final PieceRepository pieces;
    private final AuthService auth;
    private final EntityManager em;

    MaintenancesService(MaintenanceRepository maintenances, OperateurRepository operateurs, PieceRepository pieces,
                        AuthService auth, EntityManager em) {
        this.maintenances = maintenances;
        this.operateurs = operateurs;
        this.pieces = pieces;
        this.auth = auth;
        this.em = em;
    }

    @Transactional(readOnly = true)
    Synthese synthese() {
        LocalDateTime instant = LocalDateTime.now();
        LocalDateTime mois = instant.toLocalDate().withDayOfMonth(1).atStartOfDay();
        var c = maintenances.compter(mois, instant);
        return new Synthese(c.getInterventions(), c.getMinutes(), c.getEnCours(), c.getPlanifiees(),
                maintenances.piecesConsommees(mois, instant));
    }

    @Transactional(readOnly = true)
    PageMaintenances lister(String login, String idMachine, int page) {
        Profil profil = auth.profil(login);
        LocalDateTime instant = LocalDateTime.now();
        var resultat = maintenances.lister(idMachine, PageRequest.of(Math.max(page, 0), MAINTENANCES_PAR_PAGE));
        return new PageMaintenances(resultat.map(m -> vue(m, profil, instant)).getContent(),
                resultat.getNumber(), resultat.getTotalPages(), resultat.getTotalElements());
    }

    @Transactional(readOnly = true)
    Choix choix(String login) {
        Profil profil = auth.profil(login);
        return new Choix(
                maintenances.machines().stream().map(m -> new MachineChoix(m.getIdMachine(), m.getDesignation(),
                        m.getLigne().getNumLigne(),
                        profil.role() == Role.OPERATEUR || profil.dirige(m.getLigne().getAtelier()))).toList(),
                operateurs.findAll(Sort.by("nom", "prenom")).stream()
                        .map(o -> new Intervenant(o.getMatricule(), o.getNomComplet())).toList(),
                maintenances.pieces());
    }

    String enregistrer(String login, MaintenanceDemande d) {
        Profil profil = auth.profil(login);
        if (d.idMachine() == null) {
            throw invalide("La machine est obligatoire.");
        }
        Machine machine = em.find(Machine.class, d.idMachine());
        if (machine == null) {
            throw introuvable("La machine " + d.idMachine() + " n'existe pas.");
        }
        if (profil.role() != Role.OPERATEUR) {
            profil.verifierDirige(machine.getLigne().getAtelier());
        }
        String id = "MNT-%03d".formatted(maintenances.prochainNumero());
        Maintenance maintenance = new Maintenance(id, machine);
        appliquer(maintenance, d, profil);
        em.persist(maintenance);
        ajusterStocks(Map.of(), maintenance.getConsommations());
        return id;
    }

    void modifier(String login, String id, MaintenanceDemande d) {
        Profil profil = auth.profil(login);
        Maintenance maintenance = maintenance(id);
        if (!modifiable(maintenance, profil)) {
            throw interdit("Seuls les intervenants et le responsable de l'atelier peuvent modifier " + id + ".");
        }
        Map<Piece, Integer> avant = Map.copyOf(maintenance.getConsommations());
        appliquer(maintenance, d, profil);
        ajusterStocks(avant, maintenance.getConsommations());
    }

    /** Les pièces consommées retournent en stock. */
    void supprimer(String login, String id) {
        Maintenance maintenance = maintenance(id);
        auth.profil(login).verifierDirige(maintenance.getMachine().getLigne().getAtelier());
        Map<Piece, Integer> avant = Map.copyOf(maintenance.getConsommations());
        maintenances.delete(maintenance);
        ajusterStocks(avant, Map.of());
    }

    private void appliquer(Maintenance maintenance, MaintenanceDemande d, Profil profil) {
        if (d.dateDebut().isAfter(LocalDate.now().plusYears(1))) {
            throw invalide("Une maintenance se planifie au plus un an à l'avance.");
        }
        Set<String> matricules = new HashSet<>();
        if (d.matricules() != null) {
            matricules.addAll(d.matricules());
        }
        if (profil.role() == Role.OPERATEUR) {
            matricules.add(profil.matricule());
        }
        if (matricules.isEmpty()) {
            throw invalide("Sélectionnez au moins un intervenant (RG06).");
        }
        Map<Piece, Integer> consommations = new HashMap<>();
        if (d.pieces() != null) {
            for (PieceDemande p : d.pieces()) {
                Piece piece = pieces.findById(p.refPiece())
                        .orElseThrow(() -> introuvable("La pièce " + p.refPiece() + " n'existe pas."));
                consommations.merge(piece, p.quantite(), Integer::sum);
            }
        }
        maintenance.modifier(d.dateDebut(), d.heureDebut(), d.duree(), operateurs.trouverTous(matricules), consommations);
    }

    /** Toujours dans l'ordre des références : deux saisies simultanées ne peuvent pas se bloquer mutuellement. */
    private void ajusterStocks(Map<Piece, Integer> avant, Map<Piece, Integer> apres) {
        Map<String, Integer> variations = new TreeMap<>();
        avant.forEach((piece, quantite) -> variations.merge(piece.getRefPiece(), quantite, Integer::sum));
        apres.forEach((piece, quantite) -> variations.merge(piece.getRefPiece(), -quantite, Integer::sum));
        variations.forEach((ref, variation) -> {
            if (variation != 0 && pieces.varierStock(ref, variation) == 0) {
                throw conflit("Stock insuffisant pour la pièce " + ref + " : il en reste " + pieces.stock(ref) + ".");
            }
        });
    }

    private Maintenance maintenance(String id) {
        return maintenances.verrouiller(id)
                .orElseThrow(() -> introuvable("La maintenance " + id + " n'existe pas."));
    }

    private static boolean modifiable(Maintenance m, Profil profil) {
        return profil.dirige(m.getMachine().getLigne().getAtelier())
                || m.getIntervenants().stream().anyMatch(o -> o.getMatricule().equals(profil.matricule()));
    }

    private static MaintenanceVue vue(Maintenance m, Profil profil, LocalDateTime instant) {
        Machine machine = m.getMachine();
        return new MaintenanceVue(m.getIdMaintenance(), m.getDateDebut(), m.getHeureDebut(), m.getDuree(),
                m.statut(instant), machine.getIdMachine(), machine.getDesignation(), machine.getLigne().getNumLigne(),
                m.getIntervenants().stream().map(o -> new Intervenant(o.getMatricule(), o.getNomComplet()))
                        .sorted(Comparator.comparing(Intervenant::nom)).toList(),
                m.getConsommations().entrySet().stream()
                        .map(c -> new PieceConsommee(c.getKey().getRefPiece(), c.getKey().getLibelle(), c.getValue()))
                        .sorted(Comparator.comparing(PieceConsommee::refPiece)).toList(),
                modifiable(m, profil), profil.dirige(machine.getLigne().getAtelier()));
    }
}
