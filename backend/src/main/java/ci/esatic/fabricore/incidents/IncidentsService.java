package ci.esatic.fabricore.incidents;

import static ci.esatic.fabricore.commun.RegleMetierException.conflit;
import static ci.esatic.fabricore.commun.RegleMetierException.introuvable;

import ci.esatic.fabricore.auth.AuthController.Profil;
import ci.esatic.fabricore.auth.AuthService;
import ci.esatic.fabricore.auth.Role;
import ci.esatic.fabricore.incidents.IncidentsDto.*;
import ci.esatic.fabricore.personnel.OperateurRepository;
import ci.esatic.fabricore.production.LotProduction;
import ci.esatic.fabricore.production.LotRepository;
import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Limit;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
class IncidentsService {
    private static final int INCIDENTS_PAR_PAGE = 15;
    private static final Limit LOTS_PROPOSES = Limit.of(100);

    private final TypeIncidentRepository types;
    private final IncidentRepository incidents;
    private final LotRepository lots;
    private final OperateurRepository operateurs;
    private final AuthService auth;
    private final EntityManager em;

    IncidentsService(TypeIncidentRepository types, IncidentRepository incidents, LotRepository lots,
                     OperateurRepository operateurs, AuthService auth, EntityManager em) {
        this.types = types;
        this.incidents = incidents;
        this.lots = lots;
        this.operateurs = operateurs;
        this.auth = auth;
        this.em = em;
    }

    // --- Types d'incidents

    @Transactional(readOnly = true)
    List<TypeVue> listerTypes() {
        return types.lister(LocalDate.now().withDayOfMonth(1));
    }

    void creerType(TypeCreation d) {
        if (types.existsById(d.codeType())) {
            throw conflit("Le type " + d.codeType() + " existe déjà.");
        }
        em.persist(new TypeIncident(d.codeType(), d.libelle().strip()));
    }

    void modifierType(String code, TypeModification d) {
        type(code).renommer(d.libelle().strip());
    }

    void supprimerType(String code) {
        TypeIncident type = type(code);
        if (incidents.existsByType(type)) {
            throw conflit("Le type " + code + " est utilisé par des incidents : il doit être conservé.");
        }
        types.delete(type);
    }

    // --- Incidents (US-07)

    @Transactional(readOnly = true)
    Synthese synthese() {
        LocalDate jour = LocalDate.now();
        LocalDate debut = jour.withDayOfMonth(1);
        return new Synthese(incidents.countByDateDeclarationBetween(debut, jour),
                incidents.countByDateDeclarationBetween(debut.minusMonths(1), jour.minusMonths(1)),
                incidents.tempsArret(debut, jour));
    }

    @Transactional(readOnly = true)
    PageIncidents lister(String login, String codeType, int page) {
        Profil profil = auth.profil(login);
        var resultat = incidents.lister(codeType, PageRequest.of(Math.max(page, 0), INCIDENTS_PAR_PAGE));
        return new PageIncidents(resultat.map(i -> vue(i, profil)).getContent(),
                resultat.getNumber(), resultat.getTotalPages(), resultat.getTotalElements());
    }

    /** Les lots les plus récents : tous pour un opérateur, ceux de son atelier pour un responsable. */
    @Transactional(readOnly = true)
    List<LotChoix> lotsDeclarables(String login) {
        return incidents.lotsRecents(auth.profil(login).numAtelier(), LOTS_PROPOSES);
    }

    String declarer(String login, IncidentCreation d) {
        Profil profil = auth.profil(login);
        LotProduction lot = lots.findById(d.idLot())
                .orElseThrow(() -> introuvable("Le lot " + d.idLot() + " n'existe pas."));
        if (profil.role() != Role.OPERATEUR) {
            profil.verifierDirige(lot.getLigne().getAtelier());
        }
        String num = "INC-%03d".formatted(incidents.prochainNumero());
        em.persist(new Incident(num, lot, operateurs.getReferenceById(profil.matricule()), LocalDate.now(),
                type(d.codeType()), d.tempsArret(), texte(d.observations())));
        return num;
    }

    void modifier(String login, String num, IncidentModification d) {
        incidentDirige(login, num).modifier(type(d.codeType()), d.tempsArret(), texte(d.observations()), d.statut());
    }

    void supprimer(String login, String num) {
        incidents.delete(incidentDirige(login, num));
    }

    private Incident incidentDirige(String login, String num) {
        Incident incident = incidents.findById(num)
                .orElseThrow(() -> introuvable("L'incident " + num + " n'existe pas."));
        auth.profil(login).verifierDirige(incident.getLot().getLigne().getAtelier());
        return incident;
    }

    private TypeIncident type(String code) {
        return types.findById(code).orElseThrow(() -> introuvable("Le type d'incident " + code + " n'existe pas."));
    }

    private static String texte(String saisi) {
        return saisi == null || saisi.isBlank() ? null : saisi.strip();
    }

    private static IncidentVue vue(Incident i, Profil profil) {
        var ligne = i.getLot().getLigne();
        return new IncidentVue(i.getNumIncident(), i.getDateDeclaration(), i.getTempsArret(), i.getObservations(),
                i.getStatut(), i.getLot().getIdLot(), ligne.getNumLigne(), i.getType().getCodeType(),
                i.getType().getLibelle(), i.getDeclarant().getMatricule(), i.getDeclarant().getNomComplet(),
                profil.dirige(ligne.getAtelier()));
    }
}
