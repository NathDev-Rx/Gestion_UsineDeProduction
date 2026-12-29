package ci.esatic.fabricore.personnel;

import ci.esatic.fabricore.ateliers.LigneFabrication;
import ci.esatic.fabricore.auth.AuthController.Profil;
import ci.esatic.fabricore.auth.AuthService;
import ci.esatic.fabricore.auth.Role;
import java.security.Principal;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Figure 2 : « Consulter son affectation » (opérateur), « Consulter son équipe et les lignes » (responsables). */
@RestController
class MonEquipeController {
    public record Membre(String matricule, String nom) {}

    public record LigneConsultee(String numLigne, String libelle, int nbOperateurs, LigneFabrication.Etat etat,
                                 String numAtelier, String atelier) {}

    /** matriculeResponsable : null si aucun n'est désigné. lignes : null pour un opérateur sans responsabilité. */
    record MonEquipe(String numEquipe, String libelle, String matriculeResponsable, List<Membre> membres,
                     List<LigneConsultee> lignes) {}

    private final OperateurRepository operateurs;
    private final EquipeRepository equipes;
    private final AuthService auth;

    MonEquipeController(OperateurRepository operateurs, EquipeRepository equipes, AuthService auth) {
        this.operateurs = operateurs;
        this.equipes = equipes;
        this.auth = auth;
    }

    @GetMapping("/api/mon-equipe")
    @PreAuthorize("hasAnyRole('RESPONSABLE_ATELIER', 'OPERATEUR')")
    @Transactional(readOnly = true)
    public MonEquipe lire(Principal p) {
        Profil profil = auth.profil(p.getName());
        Equipe equipe = operateurs.findById(profil.matricule()).orElseThrow().getEquipe();
        String responsable = equipe.getResponsable() == null ? null : equipe.getResponsable().getMatricule();
        boolean voitLesLignes = profil.role() == Role.RESPONSABLE_ATELIER || profil.matricule().equals(responsable);
        return new MonEquipe(equipe.getNumEquipe(), equipe.getLibelle(), responsable,
                equipes.membres(equipe), voitLesLignes ? equipes.lignes() : null);
    }
}
