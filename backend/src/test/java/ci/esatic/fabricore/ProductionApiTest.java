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

class ProductionApiTest extends ApiTest {

    /** Produit neuf, stock 10 : les attentes ne dépendent pas du jeu de démonstration. */
    @BeforeEach
    void produit() throws Exception {
        en(RESP_AT01, post("/api/produits"), """
                {"refProduit": "PRD-900", "designation": "Bielle", "prixVenteUnitaire": 12500, "qteStock": 10}""")
                .andExpect(status().isCreated());
    }

    private String lot(String ligne, int quantite, String matricules) {
        return """
                {"numLigne": "%s", "refProduit": "PRD-900", "dateProduction": "%s", "quantite": %d, "matricules": %s}"""
                .formatted(ligne, LocalDate.now(), quantite, matricules);
    }

    private String creer(String login, String corps) throws Exception {
        return JsonPath.read(en(login, post("/api/lots"), corps).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.idLot");
    }

    private void verifierStock(int attendu) throws Exception {
        String produits = en(RESP_AT01, get("/api/produits"), null).andReturn().getResponse().getContentAsString();
        assertThat(JsonPath.<java.util.List<Integer>>read(produits, "$[?(@.refProduit == 'PRD-900')].qteStock"))
                .containsExactly(attendu);
    }

    @Test
    void lOperateurEnregistreUnLotOuIlEstInscrit() throws Exception {
        String id = creer(OPERATEUR, lot("LIG-201", 5, "[\"OP-019\"]"));
        assertThat(id).matches("LOT-\\d{3,}");
        verifierStock(15);
        en(OPERATEUR, get("/api/lots?produit=PRD-900"), null).andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.lots[0].numAtelier").value("AT-02"))
                .andExpect(jsonPath("$.lots[0].ouvriers.length()").value(1))
                .andExpect(jsonPath("$.lots[0].ouvriers[0].matricule").value("OP-012"))
                .andExpect(jsonPath("$.lots[0].modifiable").value(false));
    }

    @Test
    void leResponsableAffecteCorrigeEtSupprimeEnGardantLeStockJuste() throws Exception {
        String id = creer(RESP_AT01, lot("LIG-101", 5, "[\"OP-012\", \"OP-015\", \"OP-012\"]"));
        verifierStock(15);
        String correction = """
                {"dateProduction": "%s", "quantite": %d, "matricules": ["OP-019", "OP-015"]}""";
        en(RESP_AT01, put("/api/lots/" + id), correction.formatted(LocalDate.now(), 2))
                .andExpect(status().isNoContent());
        verifierStock(12);
        en(RESP_AT01, get("/api/lots?produit=PRD-900"), null)
                .andExpect(jsonPath("$.lots[0].quantite").value(2))
                .andExpect(jsonPath("$.lots[0].modifiable").value(true))
                .andExpect(jsonPath("$.lots[0].ouvriers[0].matricule").value("OP-015"))
                .andExpect(jsonPath("$.lots[0].ouvriers[1].matricule").value("OP-019"));
        en(RESP_AT01, delete("/api/lots/" + id), null).andExpect(status().isNoContent());
        verifierStock(10);
        en(RESP_AT01, delete("/api/produits/PRD-900"), null).andExpect(status().isNoContent());
    }

    @Test
    void leStockNeDevientJamaisNegatif() throws Exception {
        String id = creer(RESP_AT01, lot("LIG-101", 5, "[\"OP-012\"]"));
        String produit = """
                {"designation": "Bielle", "prixVenteUnitaire": 13000, "correctionStock": %d}""";
        en(RESP_AT01, put("/api/produits/PRD-900"), produit.formatted(-16)).andExpect(status().isConflict());
        en(RESP_AT01, put("/api/produits/PRD-900"), produit.formatted(-12)).andExpect(status().isNoContent());
        verifierStock(3);
        en(RESP_AT01, delete("/api/lots/" + id), null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(containsString("insuffisant")));
    }

    @Test
    void lotsRefuses() throws Exception {
        en(RESP_AT01, post("/api/lots"), lot("LIG-201", 5, "[\"OP-012\"]")).andExpect(status().isForbidden());
        en(RESP_AT01, post("/api/lots"), lot("LIG-101", 5, "[]")).andExpect(status().isBadRequest());
        en(RESP_AT01, post("/api/lots"), lot("LIG-101", 5, "[\"OP-999\"]")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value(containsString("OP-999")));
        en(OPERATEUR, post("/api/lots"), lot("LIG-999", 5, "[]")).andExpect(status().isNotFound());
        en(OPERATEUR, post("/api/lots"), lot("LIG-101", 5, "[]").replace("PRD-900", "PRD-999"))
                .andExpect(status().isNotFound());
        en(OPERATEUR, post("/api/lots"), lot("LIG-101", 0, "[]")).andExpect(status().isBadRequest());
        en(OPERATEUR, post("/api/lots"), lot("LIG-101", 5, "[]")
                .replace(LocalDate.now().toString(), LocalDate.now().plusDays(2).toString()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.erreurs.dateProduction").exists());
        verifierStock(10);
    }

    @Test
    void droits() throws Exception {
        String id = creer(OPERATEUR, lot("LIG-201", 1, "[]"));
        en(OPERATEUR, delete("/api/lots/" + id), null).andExpect(status().isForbidden());
        en(RESP_AT01, delete("/api/lots/" + id), null).andExpect(status().isForbidden());
        en(OPERATEUR, delete("/api/produits/PRD-900"), null).andExpect(status().isForbidden());
        en(ADMIN, get("/api/lots"), null).andExpect(status().isForbidden());
        en(OPERATEUR, get("/api/lots/choix"), null).andExpect(jsonPath("$.lignes.length()").value(12))
                .andExpect(jsonPath("$.ouvriers.length()").value(0));
        en(RESP_AT01, get("/api/lots/choix"), null).andExpect(jsonPath("$.lignes.length()").value(4))
                .andExpect(jsonPath("$.ouvriers.length()").value(9));
    }

    @Test
    void lHistoriqueDesLotsEstProtege() throws Exception {
        en(RESP_AT01, post("/api/ateliers/AT-01/lignes"), """
                {"numLigne": "LIG-190", "libelle": "Essai", "nbOperateurs": 1, "etat": "ACTIVE"}""");
        en(ADMIN, post("/api/operateurs"), """
                {"matricule": "OP-090", "nom": "Test", "prenom": "T", "dateEntree": "2026-01-05", "numEquipe": "EQ-01"}""");
        creer(RESP_AT01, lot("LIG-190", 1, "[\"OP-090\"]"));
        en(RESP_AT01, delete("/api/lignes/LIG-190"), null).andExpect(status().isConflict());
        en(ADMIN, delete("/api/operateurs/OP-090"), null).andExpect(status().isConflict());
        en(RESP_AT01, delete("/api/produits/PRD-900"), null).andExpect(status().isConflict());
    }

    @Test
    void synthese() throws Exception {
        String avant = en(OPERATEUR, get("/api/lots/synthese"), null).andReturn().getResponse().getContentAsString();
        int lotsJour = JsonPath.read(avant, "$.lotsJour");
        int quantite = JsonPath.read(avant, "$.quantiteSemaine");
        creer(OPERATEUR, lot("LIG-101", 7, "[]"));
        en(OPERATEUR, get("/api/lots/synthese"), null).andExpect(jsonPath("$.lotsJour").value(lotsJour + 1))
                .andExpect(jsonPath("$.quantiteSemaine").value(quantite + 7));
    }
}
