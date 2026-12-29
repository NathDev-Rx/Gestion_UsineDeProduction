package ci.esatic.fabricore.auth;

import ci.esatic.fabricore.ateliers.Atelier;
import ci.esatic.fabricore.commun.RegleMetierException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record Connexion(
            @NotBlank(message = "L'identifiant est obligatoire.") String login,
            @NotBlank(message = "Le mot de passe est obligatoire.") String motDePasse,
            @NotNull(message = "Le profil est obligatoire.") Role profil) {}

    /** numAtelier : atelier dirigé par l'utilisateur, null sinon. */
    public record Profil(String login, String nom, Role role, String matricule, String numAtelier) {
        public boolean dirige(Atelier atelier) {
            return atelier.getNumAtelier().equals(numAtelier);
        }

        public void verifierDirige(Atelier atelier) {
            if (!dirige(atelier)) {
                throw RegleMetierException.interdit("Vous ne dirigez pas l'atelier " + atelier.getNumAtelier() + ".");
            }
        }
    }

    public record Session(String jeton, Profil utilisateur) {}

    private final AuthService service;

    AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/connexion")
    Session connecter(@Valid @RequestBody Connexion demande) {
        return service.connecter(demande);
    }

    @GetMapping("/moi")
    Profil moi(Principal principal) {
        return service.profil(principal.getName());
    }
}
