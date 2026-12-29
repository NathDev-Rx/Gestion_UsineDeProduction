package ci.esatic.fabricore.ateliers;

import static ci.esatic.fabricore.commun.RegleMetierException.conflit;
import static ci.esatic.fabricore.commun.RegleMetierException.introuvable;

import ci.esatic.fabricore.ateliers.AteliersDto.*;
import ci.esatic.fabricore.auth.AuthService;
import ci.esatic.fabricore.maintenances.MaintenanceRepository;
import ci.esatic.fabricore.personnel.Operateur;
import ci.esatic.fabricore.personnel.OperateurRepository;
import ci.esatic.fabricore.production.LotRepository;
import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Les créations passent par persist() et non save() : avec un identifiant saisi, save() ferait un
 * merge et écraserait silencieusement une ligne créée au même instant par quelqu'un d'autre.
 */
@Service
@Transactional
class AteliersService {
    private final AtelierRepository ateliers;
    private final LigneRepository lignes;
    private final MachineRepository machines;
    private final OperateurRepository operateurs;
    private final LotRepository lots;
    private final MaintenanceRepository maintenances;
    private final AuthService auth;
    private final EntityManager em;

    AteliersService(AtelierRepository ateliers, LigneRepository lignes, MachineRepository machines,
                    OperateurRepository operateurs, LotRepository lots, MaintenanceRepository maintenances,
                    AuthService auth, EntityManager em) {
        this.ateliers = ateliers;
        this.lignes = lignes;
        this.machines = machines;
        this.operateurs = operateurs;
        this.lots = lots;
        this.maintenances = maintenances;
        this.auth = auth;
        this.em = em;
    }

    // --- Ateliers (US-02, administrateur)

    @Transactional(readOnly = true)
    Synthese synthese() {
        return new Synthese(ateliers.count(), lignes.count(),
                lignes.countByEtat(LigneFabrication.Etat.ACTIVE), machines.count());
    }

    @Transactional(readOnly = true)
    List<AtelierVue> listerAteliers() {
        return ateliers.lister();
    }

    @Transactional(readOnly = true)
    List<ResponsablePossible> responsablesPossibles() {
        return ateliers.responsablesPossibles();
    }

    void creerAtelier(AtelierCreation d) {
        if (ateliers.existsById(d.numAtelier())) {
            throw conflit("L'atelier " + d.numAtelier() + " existe déjà.");
        }
        em.persist(new Atelier(d.numAtelier(), d.libelle().strip(), responsable(d.matriculeResponsable(), null)));
    }

    void modifierAtelier(String numAtelier, AtelierModification d) {
        Atelier atelier = atelier(numAtelier);
        atelier.modifier(d.libelle().strip(), responsable(d.matriculeResponsable(), atelier));
    }

    void supprimerAtelier(String numAtelier) {
        Atelier atelier = atelier(numAtelier);
        if (lignes.existsByAtelier(atelier)) {
            throw conflit("L'atelier " + numAtelier + " comporte encore des lignes : supprimez-les d'abord.");
        }
        ateliers.delete(atelier);
    }

    /** RG01 : le responsable existe et ne dirige pas déjà un autre atelier. */
    private Operateur responsable(String matricule, Atelier atelierModifie) {
        Operateur operateur = operateurs.findById(matricule)
                .orElseThrow(() -> introuvable("Aucun collaborateur avec le matricule " + matricule + "."));
        ateliers.findByResponsable(operateur).filter(a -> a != atelierModifie).ifPresent(a -> {
            throw conflit(operateur.getNomComplet() + " dirige déjà l'atelier " + a.getNumAtelier() + " (RG01).");
        });
        return operateur;
    }

    // --- Lignes (US-04, responsable de l'atelier)

    @Transactional(readOnly = true)
    List<LigneVue> listerLignes(String numAtelier) {
        atelier(numAtelier);
        return lignes.lister(numAtelier);
    }

    void creerLigne(String login, String numAtelier, LigneCreation d) {
        Atelier atelier = atelier(numAtelier);
        verifierDirige(login, atelier);
        lignes.findById(d.numLigne()).ifPresent(l -> {
            throw conflit("La ligne " + l.getNumLigne() + " existe déjà dans l'atelier "
                    + l.getAtelier().getNumAtelier() + ".");
        });
        em.persist(new LigneFabrication(d.numLigne(), atelier, d.libelle().strip(), d.nbOperateurs(), d.etat()));
    }

    void modifierLigne(String login, String numLigne, LigneModification d) {
        LigneFabrication ligne = ligneDirigee(login, numLigne);
        ligne.modifier(d.libelle().strip(), d.nbOperateurs(), d.etat());
    }

    void supprimerLigne(String login, String numLigne) {
        LigneFabrication ligne = ligneDirigee(login, numLigne);
        if (machines.existsByLigne(ligne)) {
            throw conflit("La ligne " + numLigne + " comporte encore des machines : déplacez-les ou supprimez-les.");
        }
        if (lots.existsByLigne(ligne)) {
            throw conflit("La ligne " + numLigne + " a déjà produit des lots : son historique doit être conservé.");
        }
        lignes.delete(ligne);
    }

    // --- Machines (US-04, responsable de l'atelier)

    @Transactional(readOnly = true)
    List<MachineVue> listerMachines(String numLigne) {
        return machines.lister(ligne(numLigne), LocalDate.now());
    }

    void creerMachine(String login, String numLigne, MachineCreation d) {
        LigneFabrication ligne = ligneDirigee(login, numLigne);
        machines.findById(d.idMachine()).ifPresent(m -> {
            throw conflit("La machine " + m.getIdMachine() + " est déjà rattachée à la ligne "
                    + m.getLigne().getNumLigne() + " (RG02).");
        });
        em.persist(new Machine(d.idMachine(), d.designation().strip(), d.etat(), ligne));
    }

    void modifierMachine(String login, String idMachine, MachineModification d) {
        Machine machine = machineDirigee(login, idMachine);
        machine.modifier(d.designation().strip(), d.etat(), ligneDirigee(login, d.numLigne()));
    }

    void supprimerMachine(String login, String idMachine) {
        Machine machine = machineDirigee(login, idMachine);
        if (maintenances.existsByMachine(machine)) {
            throw conflit("La machine " + idMachine + " a un historique de maintenances : elle doit être conservée.");
        }
        machines.delete(machine);
    }

    // --- Accès

    private Atelier atelier(String num) {
        return ateliers.findById(num).orElseThrow(() -> introuvable("L'atelier " + num + " n'existe pas."));
    }

    private LigneFabrication ligne(String num) {
        return lignes.findById(num).orElseThrow(() -> introuvable("La ligne " + num + " n'existe pas."));
    }

    private LigneFabrication ligneDirigee(String login, String num) {
        LigneFabrication ligne = ligne(num);
        verifierDirige(login, ligne.getAtelier());
        return ligne;
    }

    private Machine machineDirigee(String login, String id) {
        Machine machine = machines.findById(id)
                .orElseThrow(() -> introuvable("La machine " + id + " n'existe pas."));
        verifierDirige(login, machine.getLigne().getAtelier());
        return machine;
    }

    /** Relu en base à chaque écriture : un changement de responsable prend effet immédiatement. */
    private void verifierDirige(String login, Atelier atelier) {
        auth.profil(login).verifierDirige(atelier);
    }
}
