package ci.esatic.fabricore.auth;

import ci.esatic.fabricore.ateliers.AtelierRepository;
import ci.esatic.fabricore.commun.RegleMetierException;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AuthService {
    private final UtilisateurRepository utilisateurs;
    private final AtelierRepository ateliers;
    private final PasswordEncoder encodeur;
    private final JwtEncoder jwt;
    private final Duration duree;
    private final String empreinteFactice;

    AuthService(UtilisateurRepository utilisateurs, AtelierRepository ateliers, PasswordEncoder encodeur,
                JwtEncoder jwt, @Value("${fabricore.jwt.duree}") Duration duree) {
        this.utilisateurs = utilisateurs;
        this.ateliers = ateliers;
        this.encodeur = encodeur;
        this.jwt = jwt;
        this.duree = duree;
        this.empreinteFactice = encodeur.encode("inconnu");
    }

    AuthController.Session connecter(AuthController.Connexion demande) {
        Utilisateur u = utilisateurs.findByLogin(demande.login().strip().toLowerCase(Locale.ROOT)).orElse(null);
        // On vérifie toujours une empreinte : le temps de réponse ne révèle pas si le login existe.
        boolean valide = encodeur.matches(demande.motDePasse(), u == null ? empreinteFactice : u.getMotDePasse());
        if (u == null || !valide) {
            throw RegleMetierException.nonAuthentifie("Identifiant ou mot de passe incorrect.");
        }
        if (u.getRole() != demande.profil()) {
            throw RegleMetierException.interdit("Ce compte ne correspond pas au profil sélectionné.");
        }
        Instant maintenant = Instant.now();
        var contenu = JwtClaimsSet.builder()
                .subject(u.getLogin())
                .claim("role", u.getRole().name())
                .issuedAt(maintenant)
                .expiresAt(maintenant.plus(duree))
                .build();
        String jeton = jwt.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), contenu)).getTokenValue();
        return new AuthController.Session(jeton, profil(u));
    }

    public AuthController.Profil profil(String login) {
        return utilisateurs.findByLogin(login).map(this::profil)
                .orElseThrow(() -> RegleMetierException.nonAuthentifie("Ce compte n'existe plus."));
    }

    private AuthController.Profil profil(Utilisateur u) {
        var operateur = u.getOperateur();
        if (operateur == null) {
            return new AuthController.Profil(u.getLogin(), "Administrateur", u.getRole(), null, null);
        }
        String numAtelier = ateliers.findByResponsable(operateur).map(a -> a.getNumAtelier()).orElse(null);
        return new AuthController.Profil(u.getLogin(), operateur.getNomComplet(), u.getRole(),
                operateur.getMatricule(), numAtelier);
    }
}
