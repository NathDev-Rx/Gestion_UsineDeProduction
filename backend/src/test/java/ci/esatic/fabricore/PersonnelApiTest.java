package ci.esatic.fabricore;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;

class PersonnelApiTest extends ApiTest {
    private static final String NOUVEAU = """
            {"matricule": "OP-020", "nom": "N'Guessan", "prenom": "Aya", "dateEntree": "2026-01-05",
             "numEquipe": "EQ-01"}""";

    private String jeton(String login, String mdp, String profil) throws Exception {
        return "Bearer " + JsonPath.read(connexion(login, mdp, profil).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(), "$.jeton");
    }

    @Test
    void moduleReserveALAdministrateur() throws Exception {
        for (String login : new String[] {RESP_AT01, OPERATEUR}) {
            en(login, get("/api/operateurs"), null).andExpect(status().isForbidden());
            en(login, post("/api/operateurs"), NOUVEAU).andExpect(status().isForbidden());
            en(login, delete("/api/operateurs/OP-015/compte"), null).andExpect(status().isForbidden());
        }
    }

    @Test
    void scenarioNominal() throws Exception {
        en(ADMIN, post("/api/equipes"), """
                {"numEquipe": "EQ-04", "libelle": "Équipe Nuit"}""").andExpect(status().isCreated());
        en(ADMIN, get("/api/equipes"), null).andExpect(jsonPath("$[3].effectif").value(0))
                .andExpect(jsonPath("$[3].nomResponsable").isEmpty());
        en(ADMIN, post("/api/operateurs"), NOUVEAU.replace("EQ-01", "EQ-04")).andExpect(status().isCreated());
        en(ADMIN, put("/api/equipes/EQ-04"), """
                {"libelle": "Équipe Nuit", "matriculeResponsable": "OP-020"}""").andExpect(status().isNoContent());
        en(ADMIN, get("/api/equipes"), null).andExpect(jsonPath("$[3].effectif").value(1))
                .andExpect(jsonPath("$[3].nomResponsable").value("N'Guessan Aya"));
        en(ADMIN, get("/api/operateurs"), null).andExpect(jsonPath("$.length()").value(10))
                .andExpect(jsonPath("$[?(@.matricule == 'OP-020')].equipeDirigee").value(hasItem("EQ-04")))
                .andExpect(jsonPath("$[?(@.matricule == 'OP-001')].atelierDirige").value(hasItem("AT-01")));
    }

    @Test
    void saisiesRefusees() throws Exception {
        en(ADMIN, post("/api/equipes"), """
                {"numEquipe": "EQ-01", "libelle": "Doublon"}""").andExpect(status().isConflict());
        en(ADMIN, post("/api/operateurs"), NOUVEAU.replace("OP-020", "OP-001")).andExpect(status().isConflict());
        en(ADMIN, post("/api/operateurs"), NOUVEAU.replace("EQ-01", "EQ-99")).andExpect(status().isNotFound());
        en(ADMIN, post("/api/operateurs"), "{\"matricule\": \"OP-020\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.dateEntree").exists())
                .andExpect(jsonPath("$.erreurs.numEquipe").exists());
        en(ADMIN, delete("/api/equipes/EQ-01"), null).andExpect(status().isConflict());
    }

    @Test
    void rg03LeResponsableEstMembreEtResteTantQuIlDirige() throws Exception {
        en(ADMIN, put("/api/equipes/EQ-01"), """
                {"libelle": "X", "matriculeResponsable": "OP-004"}""").andExpect(status().isConflict());
        String deplacement = """
                {"nom": "Kouadio", "prenom": "M.", "dateEntree": "2022-10-03", "numEquipe": "EQ-02"}""";
        en(ADMIN, put("/api/operateurs/OP-012"), deplacement).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(containsString("EQ-01")));
        en(ADMIN, delete("/api/operateurs/OP-012"), null).andExpect(status().isConflict());
        en(ADMIN, delete("/api/operateurs/OP-001"), null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(containsString("AT-01")));

        en(ADMIN, put("/api/equipes/EQ-01"), """
                {"libelle": "X", "matriculeResponsable": "OP-015"}""").andExpect(status().isNoContent());
        en(ADMIN, put("/api/operateurs/OP-012"), deplacement).andExpect(status().isNoContent());
        en(ADMIN, get("/api/equipes"), null).andExpect(jsonPath("$[0].effectif").value(2));
    }

    @Test
    void supprimerUnOperateurSupprimeSonCompte() throws Exception {
        en(ADMIN, post("/api/operateurs"), NOUVEAU).andExpect(status().isCreated());
        en(ADMIN, put("/api/operateurs/OP-020/compte"), """
                {"login": "NGuessan.A@esatic.ci", "motDePasse": "motdepasse1"}""").andExpect(status().isNoContent());
        String jeton = jeton("nguessan.a@esatic.ci", "motdepasse1", "OPERATEUR");
        en(ADMIN, delete("/api/operateurs/OP-020"), null).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/moi").header("Authorization", jeton)).andExpect(status().isUnauthorized());
        connexion("nguessan.a@esatic.ci", "motdepasse1", "OPERATEUR").andExpect(status().isUnauthorized());
    }

    @Test
    void nouveauMotDePasseFermeLesSessionsOuvertes() throws Exception {
        String jeton = jeton(OPERATEUR, "fabricore", "OPERATEUR");
        String compte = "{\"login\": \"" + OPERATEUR + "\", \"motDePasse\": %s}";
        en(ADMIN, put("/api/operateurs/OP-012/compte"), compte.formatted("null")).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/moi").header("Authorization", jeton)).andExpect(status().isOk());

        en(ADMIN, put("/api/operateurs/OP-012/compte"), compte.formatted("\"nouveau-mdp\""))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/moi").header("Authorization", jeton)).andExpect(status().isUnauthorized());
        connexion(OPERATEUR, "fabricore", "OPERATEUR").andExpect(status().isUnauthorized());
        connexion(OPERATEUR, "nouveau-mdp", "OPERATEUR").andExpect(status().isOk());
    }

    @Test
    void compteRefuse() throws Exception {
        en(ADMIN, put("/api/operateurs/OP-015/compte"), "{\"login\": \"diallo\"}")
                .andExpect(status().isBadRequest());
        en(ADMIN, put("/api/operateurs/OP-015/compte"), "{\"login\": \"diallo\", \"motDePasse\": \"court\"}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.erreurs.motDePasse").exists());
        en(ADMIN, put("/api/operateurs/OP-015/compte"),
                "{\"login\": \"diallo\", \"motDePasse\": \"" + "é".repeat(40) + "\"}")
                .andExpect(status().isBadRequest());
        en(ADMIN, put("/api/operateurs/OP-015/compte"),
                "{\"login\": \"ADMIN@esatic.ci\", \"motDePasse\": \"motdepasse1\"}").andExpect(status().isConflict());
        en(ADMIN, delete("/api/operateurs/OP-015/compte"), null).andExpect(status().isNotFound());
    }

    @Test
    void nommerUnResponsableDAtelierTransfereLesDroitsImmediatement() throws Exception {
        String ancien = jeton(RESP_AT01, "fabricore", "RESPONSABLE_ATELIER");
        String nouveau = jeton(OPERATEUR, "fabricore", "OPERATEUR");
        en(ADMIN, put("/api/ateliers/AT-01"), """
                {"libelle": "Assemblage", "matriculeResponsable": "OP-012"}""").andExpect(status().isNoContent());

        mvc.perform(get("/api/ateliers").header("Authorization", ancien)).andExpect(status().isForbidden());
        mvc.perform(get("/api/ateliers").header("Authorization", nouveau)).andExpect(status().isOk());
        connexion(OPERATEUR, "fabricore", "RESPONSABLE_ATELIER").andExpect(status().isOk())
                .andExpect(jsonPath("$.utilisateur.numAtelier").value("AT-01"));
        connexion(RESP_AT01, "fabricore", "RESPONSABLE_ATELIER").andExpect(status().isForbidden());
    }
}
