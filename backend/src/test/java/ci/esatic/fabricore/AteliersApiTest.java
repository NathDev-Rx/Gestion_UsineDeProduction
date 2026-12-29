package ci.esatic.fabricore;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

/** Parcours complets HTTP → PostgreSQL, avec le vrai jeton. Chaque test est annulé à la fin. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles({"demo", "test"})
@Transactional
class AteliersApiTest {
    private static final String ADMIN = "admin@esatic.ci";
    private static final String RESP_AT01 = "kassamba.idriss@esatic.ci";
    private static final String OPERATEUR = "kouadio.m@esatic.ci";

    @Autowired MockMvc mvc;

    private ResultActions connexion(String login, String mdp, String profil) throws Exception {
        return mvc.perform(post("/api/auth/connexion").contentType(MediaType.APPLICATION_JSON).content("""
                {"login": "%s", "motDePasse": "%s", "profil": "%s"}""".formatted(login, mdp, profil)));
    }

    private ResultActions en(String login, MockHttpServletRequestBuilder requete, String corps) throws Exception {
        String profil = login.equals(ADMIN) ? "ADMIN" : login.equals(OPERATEUR) ? "OPERATEUR" : "RESPONSABLE_ATELIER";
        String reponse = connexion(login, "fabricore", profil).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        requete.header("Authorization", "Bearer " + JsonPath.read(reponse, "$.jeton"));
        if (corps != null) {
            requete.contentType(MediaType.APPLICATION_JSON).content(corps);
        }
        return mvc.perform(requete);
    }

    // --- US-01

    @Test
    void connexionRenvoieLeProfilEtLAtelierDirige() throws Exception {
        connexion("  Kassamba.Idriss@esatic.ci ", "fabricore", "RESPONSABLE_ATELIER").andExpect(status().isOk())
                .andExpect(jsonPath("$.utilisateur.numAtelier").value("AT-01"))
                .andExpect(jsonPath("$.utilisateur.motDePasse").doesNotExist());
    }

    @Test
    void connexionRefusee() throws Exception {
        connexion(ADMIN, "mauvais", "ADMIN").andExpect(status().isUnauthorized());
        connexion("inconnu@esatic.ci", "fabricore", "ADMIN").andExpect(status().isUnauthorized());
        connexion(OPERATEUR, "fabricore", "ADMIN").andExpect(status().isForbidden());
    }

    @Test
    void sansJetonOuAvecJetonFalsifieRienNEstAccessible() throws Exception {
        mvc.perform(get("/api/ateliers")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/ateliers").header("Authorization", "Bearer eyJhbGciOiJub25lIn0.e30."))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/public/synthese")).andExpect(status().isOk())
                .andExpect(jsonPath("$.machines").value(35)).andExpect(jsonPath("$.lignesActives").value(10));
    }

    @Test
    void operateurNAPasAccesAuModule() throws Exception {
        en(OPERATEUR, get("/api/ateliers"), null).andExpect(status().isForbidden());
    }

    // --- US-02

    @Test
    void listeAvecCompteurs() throws Exception {
        en(RESP_AT01, get("/api/ateliers"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].nomResponsable").value("Kassamba B. Idriss"))
                .andExpect(jsonPath("$[0].nbLignes").value(4))
                .andExpect(jsonPath("$[0].nbLignesActives").value(2))
                .andExpect(jsonPath("$[0].nbMachines").value(14));
    }

    @Test
    void adminCreeModifieEtSupprimeUnAtelier() throws Exception {
        en(ADMIN, post("/api/ateliers"), """
                {"numAtelier": "AT-05", "libelle": "Peinture", "matriculeResponsable": "OP-015"}""")
                .andExpect(status().isCreated());
        en(ADMIN, put("/api/ateliers/AT-05"), """
                {"libelle": "Peinture & vernis", "matriculeResponsable": "OP-015"}""")
                .andExpect(status().isNoContent());
        en(ADMIN, get("/api/ateliers"), null).andExpect(jsonPath("$[4].libelle").value("Peinture & vernis"));
        en(ADMIN, delete("/api/ateliers/AT-05"), null).andExpect(status().isNoContent());
        en(ADMIN, get("/api/ateliers"), null).andExpect(jsonPath("$.length()").value(4));
    }

    @Test
    void rg01UnResponsableNeDirigeQuUnAtelier() throws Exception {
        en(ADMIN, post("/api/ateliers"), """
                {"numAtelier": "AT-05", "libelle": "Peinture", "matriculeResponsable": "OP-001"}""")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value(containsString("AT-01")));
    }

    @Test
    void atelierRefuse() throws Exception {
        en(ADMIN, post("/api/ateliers"), """
                {"numAtelier": "AT-01", "libelle": "Doublon", "matriculeResponsable": "OP-015"}""")
                .andExpect(status().isConflict());
        en(ADMIN, post("/api/ateliers"), """
                {"numAtelier": "at 5", "libelle": " "}""")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.numAtelier").exists())
                .andExpect(jsonPath("$.erreurs.libelle").exists())
                .andExpect(jsonPath("$.erreurs.matriculeResponsable").exists());
        en(ADMIN, delete("/api/ateliers/AT-01"), null).andExpect(status().isConflict());
        en(RESP_AT01, post("/api/ateliers"), """
                {"numAtelier": "AT-05", "libelle": "Peinture", "matriculeResponsable": "OP-015"}""")
                .andExpect(status().isForbidden());
    }

    // --- US-04

    private static final String LIGNE = """
            {"numLigne": "LIG-105", "libelle": "Rivetage", "nbOperateurs": 2, "etat": "ACTIVE"}""";

    @Test
    void responsableGereLesLignesDeSonAtelier() throws Exception {
        en(RESP_AT01, post("/api/ateliers/AT-01/lignes"), LIGNE).andExpect(status().isCreated());
        en(RESP_AT01, put("/api/lignes/LIG-105"), """
                {"libelle": "Rivetage", "nbOperateurs": 3, "etat": "MAINTENANCE"}""")
                .andExpect(status().isNoContent());
        en(RESP_AT01, get("/api/ateliers/AT-01/lignes"), null)
                .andExpect(jsonPath("$[4].nbOperateurs").value(3))
                .andExpect(jsonPath("$[4].etat").value("MAINTENANCE"));
        en(RESP_AT01, delete("/api/lignes/LIG-105"), null).andExpect(status().isNoContent());
    }

    @Test
    void lignesRefusees() throws Exception {
        en(RESP_AT01, post("/api/ateliers/AT-02/lignes"), LIGNE).andExpect(status().isForbidden());
        en(ADMIN, post("/api/ateliers/AT-01/lignes"), LIGNE).andExpect(status().isForbidden());
        en(RESP_AT01, post("/api/ateliers/AT-99/lignes"), LIGNE).andExpect(status().isNotFound());
        en(RESP_AT01, post("/api/ateliers/AT-01/lignes"), LIGNE.replace("LIG-105", "LIG-201"))
                .andExpect(status().isConflict());
        en(RESP_AT01, post("/api/ateliers/AT-01/lignes"), LIGNE.replace(": 2", ": 0"))
                .andExpect(status().isBadRequest());
        en(RESP_AT01, delete("/api/lignes/LIG-101"), null).andExpect(status().isConflict());
    }

    @Test
    void rg02UneMachineNAppartientQuAUneLigne() throws Exception {
        en(RESP_AT01, post("/api/lignes/LIG-102/machines"), """
                {"idMachine": "MAC-01", "designation": "Presse", "etat": "EN_SERVICE"}""")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value(containsString("LIG-101")));

        // Un déplacement retire la machine de son ancienne ligne.
        en(RESP_AT01, put("/api/machines/MAC-01"), """
                {"designation": "Presse", "etat": "REVISION", "numLigne": "LIG-102"}""")
                .andExpect(status().isNoContent());
        en(RESP_AT01, get("/api/lignes/LIG-101/machines"), null).andExpect(jsonPath("$.length()").value(4));
        en(RESP_AT01, get("/api/lignes/LIG-102/machines"), null).andExpect(jsonPath("$.length()").value(5));
    }

    @Test
    void machineDUnAutreAtelierIntouchable() throws Exception {
        en(RESP_AT01, delete("/api/machines/MAC-15"), null).andExpect(status().isForbidden());
        en(RESP_AT01, put("/api/machines/MAC-01"), """
                {"designation": "Presse", "etat": "EN_SERVICE", "numLigne": "LIG-201"}""")
                .andExpect(status().isForbidden());
    }
}
