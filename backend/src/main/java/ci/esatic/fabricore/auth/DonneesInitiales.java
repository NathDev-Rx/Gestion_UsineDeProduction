package ci.esatic.fabricore.auth;

import ci.esatic.fabricore.personnel.OperateurRepository;
import java.util.Locale;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Au premier démarrage : jeu de démonstration (profil « demo ») ou premier administrateur. */
@Component
class DonneesInitiales implements ApplicationRunner {
    private static final String MDP_DEMO = "fabricore";

    private final UtilisateurRepository utilisateurs;
    private final OperateurRepository operateurs;
    private final PasswordEncoder encodeur;
    private final DataSource source;
    private final Environment environnement;
    private final String adminLogin;
    private final String adminMotDePasse;

    DonneesInitiales(UtilisateurRepository utilisateurs, OperateurRepository operateurs, PasswordEncoder encodeur,
                     DataSource source, Environment environnement,
                     @Value("${fabricore.admin.login}") String adminLogin,
                     @Value("${fabricore.admin.mot-de-passe}") String adminMotDePasse) {
        this.utilisateurs = utilisateurs;
        this.operateurs = operateurs;
        this.encodeur = encodeur;
        this.source = source;
        this.environnement = environnement;
        this.adminLogin = adminLogin;
        this.adminMotDePasse = adminMotDePasse;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (utilisateurs.count() > 0) {
            return;
        }
        if (environnement.acceptsProfiles(Profiles.of("demo"))) {
            var script = new ResourceDatabasePopulator(new ClassPathResource("db/demo/01-ateliers.sql"));
            script.setSqlScriptEncoding("UTF-8");
            script.execute(source);
            creer("admin@esatic.ci", MDP_DEMO, Role.ADMIN, null);
            creer("kassamba.idriss@esatic.ci", MDP_DEMO, Role.RESPONSABLE_ATELIER, "OP-001");
            creer("kone.moussa@esatic.ci", MDP_DEMO, Role.RESPONSABLE_ATELIER, "OP-002");
            creer("kouadio.m@esatic.ci", MDP_DEMO, Role.OPERATEUR, "OP-012");
        } else if (!adminLogin.isBlank() && !adminMotDePasse.isBlank()) {
            creer(adminLogin, adminMotDePasse, Role.ADMIN, null);
        }
    }

    private void creer(String login, String motDePasse, Role role, String matricule) {
        utilisateurs.save(new Utilisateur(login.strip().toLowerCase(Locale.ROOT), encodeur.encode(motDePasse), role,
                matricule == null ? null : operateurs.getReferenceById(matricule)));
    }
}
