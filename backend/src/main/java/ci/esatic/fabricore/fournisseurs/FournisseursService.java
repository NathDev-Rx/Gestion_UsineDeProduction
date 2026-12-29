package ci.esatic.fabricore.fournisseurs;

import static ci.esatic.fabricore.commun.RegleMetierException.conflit;
import static ci.esatic.fabricore.commun.RegleMetierException.introuvable;
import static ci.esatic.fabricore.commun.RegleMetierException.invalide;

import ci.esatic.fabricore.fournisseurs.FournisseurRepository.Offre;
import ci.esatic.fabricore.fournisseurs.FournisseursDto.*;
import ci.esatic.fabricore.pieces.Piece;
import ci.esatic.fabricore.pieces.PieceRepository;
import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** US-10, RG08. Fiches créées par persist() : voir AteliersService. */
@Service
@Transactional
class FournisseursService {
    private static final int ACHATS_PAR_PAGE = 15;

    private final FournisseurRepository fournisseurs;
    private final AchatRepository achats;
    private final PieceRepository pieces;
    private final EntityManager em;

    FournisseursService(FournisseurRepository fournisseurs, AchatRepository achats, PieceRepository pieces,
                        EntityManager em) {
        this.fournisseurs = fournisseurs;
        this.achats = achats;
        this.pieces = pieces;
        this.em = em;
    }

    // --- Fiches (administrateur)

    @Transactional(readOnly = true)
    List<FournisseurVue> lister() {
        Map<String, List<PieceFournie>> offres = fournisseurs.offres().stream().collect(Collectors.groupingBy(
                Offre::getCodeFournisseur, Collectors.mapping(o -> new PieceFournie(o.getRefPiece(), o.getLibelle(),
                        o.getDernierPrix(), o.getDernierAchat()), Collectors.toList())));
        return fournisseurs.findAll(Sort.by("codeFournisseur")).stream()
                .map(f -> new FournisseurVue(f.getCodeFournisseur(), f.getRaisonSociale(), f.getAdresse(),
                        f.getTelephone(), offres.getOrDefault(f.getCodeFournisseur(), List.of())))
                .toList();
    }

    void creer(FournisseurCreation d) {
        if (fournisseurs.existsById(d.codeFournisseur())) {
            throw conflit("Le fournisseur " + d.codeFournisseur() + " existe déjà.");
        }
        em.persist(new Fournisseur(d.codeFournisseur(), d.raisonSociale().strip(), d.adresse().strip(),
                d.telephone().strip()));
    }

    void modifier(String code, FournisseurModification d) {
        fournisseur(code).modifier(d.raisonSociale().strip(), d.adresse().strip(), d.telephone().strip());
    }

    void supprimer(String code) {
        Fournisseur fournisseur = fournisseur(code);
        if (achats.existsByFournisseur(fournisseur)) {
            throw conflit("Des achats ont été faits chez " + fournisseur.getRaisonSociale() + " : sa fiche doit être conservée.");
        }
        fournisseurs.delete(fournisseur);
    }

    // --- Association des pièces (administrateur et responsable)

    @Transactional(readOnly = true)
    List<PieceChoix> piecesAssociables() {
        return fournisseurs.pieces();
    }

    void associer(String code, PiecesFournies d) {
        Fournisseur fournisseur = fournisseur(code);
        Set<String> demandees = new HashSet<>(d.refs());
        List<String> achetees = achats.piecesAchetees(fournisseur).stream()
                .filter(ref -> !demandees.contains(ref)).sorted().toList();
        if (!achetees.isEmpty()) {
            throw conflit("Déjà acheté chez ce fournisseur, à conserver : " + String.join(", ", achetees) + ".");
        }
        Set<Piece> trouvees = new HashSet<>(pieces.findAllById(demandees));
        trouvees.forEach(p -> demandees.remove(p.getRefPiece()));
        if (!demandees.isEmpty()) {
            throw introuvable("Pièce introuvable : " + String.join(", ", demandees) + ".");
        }
        fournisseur.getPieces().retainAll(trouvees);
        fournisseur.getPieces().addAll(trouvees);
        // Écrit tout de suite : la base exige que l'association précède l'achat.
        em.flush();
    }

    // --- Achats (responsable)

    @Transactional(readOnly = true)
    Synthese synthese() {
        LocalDate jour = LocalDate.now();
        return achats.synthese(jour.withDayOfMonth(1), jour);
    }

    @Transactional(readOnly = true)
    PageAchats listerAchats(String code, String ref, int page) {
        var resultat = achats.lister(code, ref, PageRequest.of(Math.max(page, 0), ACHATS_PAR_PAGE));
        return new PageAchats(resultat.getContent(), resultat.getNumber(), resultat.getTotalPages(),
                resultat.getTotalElements());
    }

    void acheter(AchatDemande d) {
        if (d.codeFournisseur() == null || d.refPiece() == null) {
            throw invalide("La pièce et le fournisseur sont obligatoires.");
        }
        Fournisseur fournisseur = fournisseur(d.codeFournisseur());
        Piece piece = pieces.findById(d.refPiece())
                .orElseThrow(() -> introuvable("La pièce " + d.refPiece() + " n'existe pas."));
        if (!fournisseur.getPieces().contains(piece)) {
            throw conflit("La pièce " + d.refPiece() + " n'est pas associée à " + fournisseur.getRaisonSociale() + ".");
        }
        achats.save(new Achat(fournisseur, piece, d.dateAchat(), d.prixAchat(), d.quantite()));
        varierStock(piece, d.quantite());
    }

    void modifierAchat(Long id, AchatDemande d) {
        Achat achat = achat(id);
        int variation = d.quantite() - achat.getQuantite();
        achat.modifier(d.dateAchat(), d.prixAchat(), d.quantite());
        varierStock(achat.getPiece(), variation);
    }

    void supprimerAchat(Long id) {
        Achat achat = achat(id);
        achats.delete(achat);
        varierStock(achat.getPiece(), -achat.getQuantite());
    }

    private void varierStock(Piece piece, int variation) {
        String ref = piece.getRefPiece();
        if (variation != 0 && pieces.varierStock(ref, variation) == 0) {
            throw conflit("Impossible de retirer " + -variation + " unité(s) de " + ref + " : il en reste "
                    + pieces.stock(ref) + " en stock.");
        }
    }

    private Fournisseur fournisseur(String code) {
        return fournisseurs.findById(code)
                .orElseThrow(() -> introuvable("Le fournisseur " + code + " n'existe pas."));
    }

    private Achat achat(Long id) {
        return achats.verrouiller(id).orElseThrow(() -> introuvable("Cet achat n'existe plus."));
    }
}
