package ci.esatic.fabricore;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class IncidentsApiTest extends ApiTest {
    private String lotAt01;
    private String lotAt02;

    @BeforeEach
    void donnees() throws Exception {
        en(RESP_AT01, post("/api/types-incident"), """
                {"codeType": "INC-TEST", "libelle": "Essai"}""").andExpect(status().isCreated());
        lotAt01 = lot("LIG-101");
        lotAt02 = lot("LIG-201");
    }

    private String lot(String ligne) throws Exception {
        return JsonPath.read(en(OPERATEUR, post("/api/lots"), """
                {"numLigne": "%s", "refProduit": "PRD-402", "dateProduction": "%s", "quantite": 1}"""
                .formatted(ligne, LocalDate.now())).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.idLot");
    }

    private static String incident(String lot, int arret) {
        return """
                {"idLot": "%s", "codeType": "INC-TEST", "tempsArret": %d, "observations": " Capteur "}"""
                .formatted(lot, arret);
    }

    private String declarer(String login, String lot) throws Exception {
        return JsonPath.read(en(login, post("/api/incidents"), incident(lot, 35)).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.numIncident");
    }

    @Test
    void lOperateurDeclareUnIncidentSurUnLot() throws Exception {
        String num = declarer(OPERATEUR, lotAt02);
        assertThat(num).matches("INC-\\d{3,}");
        en(OPERATEUR, get("/api/incidents?type=INC-TEST"), null).andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.incidents[0].idLot").value(lotAt02))
                .andExpect(jsonPath("$.incidents[0].statut").value("OUVERT"))
                .andExpect(jsonPath("$.incidents[0].observations").value("Capteur"))
                .andExpect(jsonPath("$.incidents[0].matricule").value("OP-012"))
                .andExpect(jsonPath("$.incidents[0].dateDeclaration").value(LocalDate.now().toString()))
                .andExpect(jsonPath("$.incidents[0].modifiable").value(false));
    }

    @Test
    void leResponsableSuitLesIncidentsDeSonAtelier() throws Exception {
        String num = declarer(OPERATEUR, lotAt01);
        String suivi = """
                {"codeType": "INC-TEST", "tempsArret": 50, "observations": "", "statut": "RESOLU"}""";
        en(RESP_AT01, put("/api/incidents/" + num), suivi).andExpect(status().isNoContent());
        en(RESP_AT01, get("/api/incidents?type=INC-TEST"), null)
                .andExpect(jsonPath("$.incidents[0].statut").value("RESOLU"))
                .andExpect(jsonPath("$.incidents[0].tempsArret").value(50))
                .andExpect(jsonPath("$.incidents[0].observations").isEmpty())
                .andExpect(jsonPath("$.incidents[0].modifiable").value(true));
        en(RESP_AT01, delete("/api/incidents/" + num), null).andExpect(status().isNoContent());

        String autre = declarer(OPERATEUR, lotAt02);
        en(RESP_AT01, put("/api/incidents/" + autre), suivi).andExpect(status().isForbidden());
        en(RESP_AT01, delete("/api/incidents/" + autre), null).andExpect(status().isForbidden());
        en(RESP_AT01, post("/api/incidents"), incident(lotAt02, 5)).andExpect(status().isForbidden());
    }

    @Test
    void declarationsRefusees() throws Exception {
        en(OPERATEUR, post("/api/incidents"), incident("LOT-0", 5)).andExpect(status().isNotFound());
        en(OPERATEUR, post("/api/incidents"), incident(lotAt01, 5).replace("INC-TEST", "INC-X"))
                .andExpect(status().isNotFound());
        en(OPERATEUR, post("/api/incidents"), incident(lotAt01, 0)).andExpect(status().isBadRequest());
        en(OPERATEUR, post("/api/incidents"), "{}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.idLot").exists()).andExpect(jsonPath("$.erreurs.codeType").exists())
                .andExpect(jsonPath("$.erreurs.tempsArret").exists());
    }

    @Test
    void droits() throws Exception {
        String num = declarer(OPERATEUR, lotAt01);
        en(OPERATEUR, delete("/api/incidents/" + num), null).andExpect(status().isForbidden());
        en(OPERATEUR, post("/api/types-incident"), """
                {"codeType": "INC-X", "libelle": "X"}""").andExpect(status().isForbidden());
        en(ADMIN, get("/api/incidents"), null).andExpect(status().isForbidden());
        en(RESP_AT01, get("/api/incidents/lots"), null).andExpect(jsonPath("$[0].idLot").value(lotAt01));
        en(OPERATEUR, get("/api/incidents/lots"), null).andExpect(jsonPath("$[0].idLot").value(lotAt02));
    }

    @Test
    void typesEtHistoriqueProteges() throws Exception {
        en(RESP_AT01, post("/api/types-incident"), """
                {"codeType": "INC-TEST", "libelle": "Doublon"}""").andExpect(status().isConflict());
        en(RESP_AT01, put("/api/types-incident/INC-TEST"), """
                {"libelle": "Renommé"}""").andExpect(status().isNoContent());
        String num = declarer(OPERATEUR, lotAt01);
        en(RESP_AT01, delete("/api/types-incident/INC-TEST"), null).andExpect(status().isConflict());
        en(RESP_AT01, delete("/api/lots/" + lotAt01), null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(containsString("incidents")));
        en(RESP_AT01, delete("/api/incidents/" + num), null).andExpect(status().isNoContent());
        en(RESP_AT01, delete("/api/types-incident/INC-TEST"), null).andExpect(status().isNoContent());
        en(RESP_AT01, delete("/api/lots/" + lotAt01), null).andExpect(status().isNoContent());
    }

    @Test
    void syntheseDuMois() throws Exception {
        String avant = en(OPERATEUR, get("/api/incidents/synthese"), null).andReturn().getResponse().getContentAsString();
        int nombre = JsonPath.read(avant, "$.incidents");
        int arret = JsonPath.read(avant, "$.tempsArret");
        declarer(OPERATEUR, lotAt01);
        en(OPERATEUR, get("/api/incidents/synthese"), null).andExpect(jsonPath("$.incidents").value(nombre + 1))
                .andExpect(jsonPath("$.tempsArret").value(arret + 35));
        en(OPERATEUR, get("/api/types-incident"), null)
                .andExpect(jsonPath("$[?(@.codeType == 'INC-TEST')].casMois").value(1));
    }
}
