package ci.esatic.fabricore;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

class PiecesApiTest extends ApiTest {

    @BeforeEach
    void pieces() throws Exception {
        for (String ref : new String[] {"T-A", "T-B", "T-C"}) {
            en(RESP_AT01, post("/api/pieces"), piece(ref)).andExpect(status().isCreated());
        }
    }

    private static String piece(String ref) {
        return """
                {"refPiece": "%s", "libelle": "Essai", "prixUnitaireHT": 1500.50, "qteStock": 10, "seuilAlerte": 4}"""
                .formatted(ref);
    }

    private ResultActions composer(String composee, String composant, int quantite) throws Exception {
        return en(RESP_AT01, put("/api/pieces/" + composee + "/composants/" + composant),
                "{\"quantite\": " + quantite + "}");
    }

    @Test
    void ficheEtCorrectionDeStock() throws Exception {
        String modification = """
                {"libelle": "Essai 2", "prixUnitaireHT": 2000, "seuilAlerte": 5, "correctionStock": %d}""";
        en(RESP_AT01, put("/api/pieces/T-A"), modification.formatted(-11)).andExpect(status().isConflict());
        en(RESP_AT01, put("/api/pieces/T-A"), modification.formatted(-7)).andExpect(status().isNoContent());
        en(OPERATEUR, get("/api/pieces"), null)
                .andExpect(jsonPath("$[?(@.refPiece == 'T-A')].qteStock").value(3))
                .andExpect(jsonPath("$[?(@.refPiece == 'T-A')].seuilAlerte").value(5))
                .andExpect(jsonPath("$[?(@.refPiece == 'T-A')].libelle").value("Essai 2"));
        en(RESP_AT01, delete("/api/pieces/T-A"), null).andExpect(status().isNoContent());
    }

    @Test
    void fichesRefusees() throws Exception {
        en(RESP_AT01, post("/api/pieces"), piece("T-A")).andExpect(status().isConflict());
        en(RESP_AT01, post("/api/pieces"), piece("T-D").replace("1500.50", "-1").replace(": 10", ": -1"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.erreurs.prixUnitaireHT").exists())
                .andExpect(jsonPath("$.erreurs.qteStock").exists());
        en(RESP_AT01, put("/api/pieces/T-Z"), """
                {"libelle": "X", "prixUnitaireHT": 1, "seuilAlerte": 0}""").andExpect(status().isNotFound());
    }

    @Test
    void rg07Nomenclature() throws Exception {
        composer("T-A", "T-B", 2).andExpect(status().isNoContent());
        composer("T-A", "T-B", 3).andExpect(status().isNoContent());
        composer("T-B", "T-C", 1).andExpect(status().isNoContent());
        en(OPERATEUR, get("/api/pieces/T-B/nomenclature"), null)
                .andExpect(jsonPath("$.composants.length()").value(1))
                .andExpect(jsonPath("$.composants[0].refPiece").value("T-C"))
                .andExpect(jsonPath("$.utilisations[0].refPiece").value("T-A"))
                .andExpect(jsonPath("$.utilisations[0].quantite").value(3));
        en(OPERATEUR, get("/api/pieces"), null)
                .andExpect(jsonPath("$[?(@.refPiece == 'T-A')].nbComposants").value(1));

        en(RESP_AT01, delete("/api/pieces/T-B"), null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(containsString("T-A")));
        en(RESP_AT01, delete("/api/pieces/T-A/composants/T-B"), null).andExpect(status().isNoContent());
        en(RESP_AT01, delete("/api/pieces/T-A/composants/T-B"), null).andExpect(status().isNotFound());
        // T-B emporte sa propre nomenclature, pas ses composants.
        en(RESP_AT01, delete("/api/pieces/T-B"), null).andExpect(status().isNoContent());
        en(RESP_AT01, get("/api/pieces/T-C/nomenclature"), null)
                .andExpect(jsonPath("$.utilisations.length()").value(0));
    }

    @Test
    void nomenclatureRefusee() throws Exception {
        composer("T-A", "T-A", 1).andExpect(status().isConflict());
        composer("T-A", "T-Z", 1).andExpect(status().isNotFound());
        composer("T-A", "T-B", 0).andExpect(status().isBadRequest());
        composer("T-A", "T-B", 1).andExpect(status().isNoContent());
        composer("T-B", "T-A", 1).andExpect(status().isConflict());
        composer("T-B", "T-C", 1).andExpect(status().isNoContent());
        composer("T-C", "T-A", 1).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(containsString("Boucle")));
        // Une même pièce partagée par deux branches n'est pas une boucle.
        composer("T-A", "T-C", 1).andExpect(status().isNoContent());
    }

    @Test
    void droits() throws Exception {
        en(OPERATEUR, post("/api/pieces"), piece("T-D")).andExpect(status().isForbidden());
        en(OPERATEUR, delete("/api/pieces/T-A"), null).andExpect(status().isForbidden());
        en(OPERATEUR, put("/api/pieces/T-A/composants/T-B"), "{\"quantite\": 1}").andExpect(status().isForbidden());
        en(ADMIN, get("/api/pieces"), null).andExpect(status().isForbidden());
    }
}
