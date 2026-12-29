package ci.esatic.fabricore.auth;

import ci.esatic.fabricore.personnel.OperateurRepository;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Au premier démarrage : premier administrateur, ou jeu de démonstration du profil « demo » (module par module). */
@Component
class DonneesInitiales implements ApplicationRunner {
    private static final String MDP_DEMO = "fabricore";

    private final UtilisateurRepository utilisateurs;
    private final OperateurRepository operateurs;
    private final PasswordEncoder encodeur;
    private final JdbcTemplate jdbc;
    private final Environment environnement;
    private final String adminLogin;
    private final String adminMotDePasse;

    DonneesInitiales(UtilisateurRepository utilisateurs, OperateurRepository operateurs, PasswordEncoder encodeur,
                     JdbcTemplate jdbc, Environment environnement,
                     @Value("${fabricore.admin.login}") String adminLogin,
                     @Value("${fabricore.admin.mot-de-passe}") String adminMotDePasse) {
        this.utilisateurs = utilisateurs;
        this.operateurs = operateurs;
        this.encodeur = encodeur;
        this.jdbc = jdbc;
        this.environnement = environnement;
        this.adminLogin = adminLogin;
        this.adminMotDePasse = adminMotDePasse;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        boolean vierge = utilisateurs.count() == 0;
        if (environnement.acceptsProfiles(Profiles.of("demo"))) {
            if (vierge) {
                executer("01-ateliers.sql");
                creer("admin@esatic.ci", MDP_DEMO, true, null);
                creer("kassamba.idriss@esatic.ci", MDP_DEMO, false, "OP-001");
                creer("kone.moussa@esatic.ci", MDP_DEMO, false, "OP-002");
                creer("kouadio.m@esatic.ci", MDP_DEMO, false, "OP-012");
            }
            if (estVide("produit")) {
                executer("02-production.sql");
            }
            if (estVide("type_incident")) {
                executer("03-incidents.sql");
            }
            if (estVide("piece")) {
                executer("04-pieces.sql");
            }
            if (estVide("maintenance")) {
                executer("05-maintenances.sql");
            }
            if (estVide("fournisseur")) {
                executer("06-fournisseurs.sql");
            }
        } else if (vierge && !adminLogin.isBlank() && !adminMotDePasse.isBlank()) {
            creer(adminLogin, adminMotDePasse, true, null);
        }
    }

    private boolean estVide(String table) {
        return Boolean.TRUE.equals(jdbc.queryForObject("select not exists (select 1 from " + table + ")", Boolean.class));
    }

    private void executer(String fichier) {
        var script = new ResourceDatabasePopulator(new ClassPathResource("db/demo/" + fichier));
        script.setSqlScriptEncoding("UTF-8");
        script.execute(jdbc.getDataSource());
    }

    private void creer(String login, String motDePasse, boolean administrateur, String matricule) {
        utilisateurs.save(new Utilisateur(login.strip().toLowerCase(Locale.ROOT), encodeur.encode(motDePasse),
                administrateur,
                matricule == null ? null : operateurs.getReferenceById(matricule)));
    }
}
