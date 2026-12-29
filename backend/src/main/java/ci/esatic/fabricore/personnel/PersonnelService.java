package ci.esatic.fabricore.personnel;

import static ci.esatic.fabricore.commun.RegleMetierException.conflit;
import static ci.esatic.fabricore.commun.RegleMetierException.introuvable;
import static ci.esatic.fabricore.commun.RegleMetierException.invalide;

import ci.esatic.fabricore.ateliers.AtelierRepository;
import ci.esatic.fabricore.auth.Utilisateur;
import ci.esatic.fabricore.auth.UtilisateurRepository;
import ci.esatic.fabricore.incidents.IncidentRepository;
import ci.esatic.fabricore.maintenances.MaintenanceRepository;
import ci.esatic.fabricore.personnel.PersonnelDto.*;
import ci.esatic.fabricore.production.LotRepository;
import jakarta.persistence.EntityManager;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Créations par persist() : voir AteliersService. */
@Service
@Transactional
class PersonnelService {
    private final EquipeRepository equipes;
    private final OperateurRepository operateurs;
    private final AtelierRepository ateliers;
    private final LotRepository lots;
    private final IncidentRepository incidents;
    private final MaintenanceRepository maintenances;
    private final UtilisateurRepository utilisateurs;
    private final PasswordEncoder encodeur;
    private final EntityManager em;

    PersonnelService(EquipeRepository equipes, OperateurRepository operateurs, AtelierRepository ateliers,
                     LotRepository lots, IncidentRepository incidents, MaintenanceRepository maintenances,
                     UtilisateurRepository utilisateurs, PasswordEncoder encodeur, EntityManager em) {
        this.equipes = equipes;
        this.operateurs = operateurs;
        this.ateliers = ateliers;
        this.lots = lots;
        this.incidents = incidents;
        this.maintenances = maintenances;
        this.utilisateurs = utilisateurs;
        this.encodeur = encodeur;
        this.em = em;
    }

    // --- Équipes

    @Transactional(readOnly = true)
    List<EquipeVue> listerEquipes() {
        return equipes.lister();
    }

    void creerEquipe(EquipeCreation d) {
        if (equipes.existsById(d.numEquipe())) {
            throw conflit("L'équipe " + d.numEquipe() + " existe déjà.");
        }
        em.persist(new Equipe(d.numEquipe(), d.libelle().strip()));
    }

    /** Un responsable remplace le précédent : une équipe n'en a jamais deux (RG03). */
    void modifierEquipe(String numEquipe, EquipeModification d) {
        Equipe equipe = equipe(numEquipe);
        Operateur responsable = null;
        if (d.matriculeResponsable() != null) {
            responsable = operateur(d.matriculeResponsable());
            if (responsable.getEquipe() != equipe) {
                throw conflit(responsable.getNomComplet() + " n'appartient pas à l'équipe " + numEquipe
                        + " : le responsable est choisi parmi ses membres.");
            }
        }
        equipe.modifier(d.libelle().strip(), responsable);
    }

    void supprimerEquipe(String numEquipe) {
        Equipe equipe = equipe(numEquipe);
        if (operateurs.existsByEquipe(equipe)) {
            throw conflit("L'équipe " + numEquipe + " comporte encore des opérateurs : affectez-les ailleurs d'abord.");
        }
        equipes.delete(equipe);
    }

    // --- Opérateurs

    @Transactional(readOnly = true)
    List<OperateurVue> listerOperateurs() {
        return operateurs.lister();
    }

    void creerOperateur(OperateurCreation d) {
        operateurs.findById(d.matricule()).ifPresent(o -> {
            throw conflit("Le matricule " + o.getMatricule() + " existe déjà : " + o.getNomComplet()
                    + ", équipe " + o.getEquipe().getNumEquipe() + ".");
        });
        em.persist(new Operateur(d.matricule(), d.nom().strip(), d.prenom().strip(), d.dateEntree(),
                equipe(d.numEquipe())));
    }

    void modifierOperateur(String matricule, OperateurModification d) {
        Operateur operateur = operateur(matricule);
        Equipe equipe = equipe(d.numEquipe());
        if (equipe != operateur.getEquipe()) {
            verifierNeDirigePasDEquipe(operateur);
        }
        operateur.modifier(d.nom().strip(), d.prenom().strip(), d.dateEntree(), equipe);
    }

    void supprimerOperateur(String matricule) {
        Operateur operateur = operateur(matricule);
        verifierNeDirigePasDEquipe(operateur);
        ateliers.findByResponsable(operateur).ifPresent(a -> {
            throw conflit(operateur.getNomComplet() + " dirige l'atelier " + a.getNumAtelier()
                    + " : désignez d'abord un autre responsable.");
        });
        if (lots.existsByOuvriers(operateur) || incidents.existsByDeclarant(operateur)
                || maintenances.existsByIntervenants(operateur)) {
            throw conflit(operateur.getNomComplet()
                    + " figure dans l'historique des lots, incidents ou maintenances : sa fiche doit être conservée."
                    + " Supprimez son compte pour lui retirer l'accès.");
        }
        utilisateurs.findByOperateur(operateur).ifPresent(utilisateurs::delete);
        utilisateurs.flush();
        operateurs.delete(operateur);
    }

    private void verifierNeDirigePasDEquipe(Operateur operateur) {
        equipes.findByResponsable(operateur).ifPresent(e -> {
            throw conflit(operateur.getNomComplet() + " dirige l'équipe " + e.getNumEquipe()
                    + " : désignez d'abord un autre responsable.");
        });
    }

    // --- Comptes d'accès

    void enregistrerCompte(String matricule, CompteDemande d) {
        Operateur operateur = operateur(matricule);
        String login = d.login().toLowerCase(Locale.ROOT);
        Utilisateur compte = utilisateurs.findByOperateur(operateur).orElse(null);
        utilisateurs.findByLogin(login).filter(u -> u != compte).ifPresent(u -> {
            throw conflit("L'identifiant " + login + " est déjà utilisé.");
        });
        if (compte == null && d.motDePasse() == null) {
            throw invalide("Le mot de passe est obligatoire pour créer un compte.");
        }
        // BCrypt refuse au-delà de 72 octets ; une lettre accentuée en occupe deux.
        if (d.motDePasse() != null && d.motDePasse().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw invalide("Le mot de passe est trop long.");
        }
        String empreinte = d.motDePasse() == null ? null : encodeur.encode(d.motDePasse());
        if (compte == null) {
            utilisateurs.save(new Utilisateur(login, empreinte, false, operateur));
        } else {
            compte.changerLogin(login);
            if (empreinte != null) {
                compte.changerMotDePasse(empreinte);
            }
        }
    }

    void supprimerCompte(String matricule) {
        utilisateurs.delete(utilisateurs.findByOperateur(operateur(matricule))
                .orElseThrow(() -> introuvable("Cet opérateur n'a pas de compte.")));
    }

    // --- Accès

    private Equipe equipe(String num) {
        return equipes.findById(num).orElseThrow(() -> introuvable("L'équipe " + num + " n'existe pas."));
    }

    private Operateur operateur(String matricule) {
        return operateurs.findById(matricule)
                .orElseThrow(() -> introuvable("Aucun opérateur avec le matricule " + matricule + "."));
    }
}
