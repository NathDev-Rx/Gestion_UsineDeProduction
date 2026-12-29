package ci.esatic.fabricore;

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
import org.springframework.test.web.servlet.ResultActions;

class FournisseursApiTest extends ApiTest {
    private static final String FICHE = """
            {"codeFournisseur": "%s", "raisonSociale": "Essai SARL", "adresse": "Plateau, Abidjan", "telephone": "%s"}""";

    @BeforeEach
    void fournisseurEtPiece() throws Exception {
        en(ADMIN, post("/api/fournisseurs"), FICHE.formatted("T-F", "+225 01 02 03 04 05")).andExpect(status().isCreated());
        en(RESP_AT01, post("/api/pieces"), """
                {"refPiece": "T-A", "libelle": "Essai", "prixUnitaireHT": 100, "qteStock": 0, "seuilAlerte": 0}""")
                .andExpect(status().isCreated());
    }

    private ResultActions associer(String login, String refs) throws Exception {
        return en(login, put("/api/fournisseurs/T-F/pieces"), "{\"refs\": [" + refs + "]}");
    }

    private static String achat(LocalDate date, String prix, int quantite) {
        return """
                {"codeFournisseur": "T-F", "refPiece": "T-A", "dateAchat": "%s", "prixAchat": %s, "quantite": %d}"""
                .formatted(date, prix, quantite);
    }

    private int premierAchat() throws Exception {
        return JsonPath.read(en(RESP_AT01, get("/api/achats?fournisseur=T-F"), null)
                .andReturn().getResponse().getContentAsString(), "$.achats[0].idAchat");
    }

    private void verifierStock(int attendu) throws Exception {
        en(RESP_AT01, get("/api/pieces"), null)
                .andExpect(jsonPath("$[?(@.refPiece == 'T-A')].qteStock").value(attendu));
    }

    @Test
    void ficheFournisseur() throws Exception {
        en(ADMIN, post("/api/fournisseurs"), FICHE.formatted("T-F", "0102030405")).andExpect(status().isConflict());
        en(ADMIN, post("/api/fournisseurs"), FICHE.formatted("T-G", "abc").replace("Essai SARL", " "))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.erreurs.telephone").exists())
                .andExpect(jsonPath("$.erreurs.raisonSociale").exists());
        en(ADMIN, put("/api/fournisseurs/T-F"), FICHE.formatted("", "0102030405").replace("Essai", "Nouvelle"))
                .andExpect(status().isNoContent());
        en(RESP_AT01, get("/api/fournisseurs"), null)
                .andExpect(jsonPath("$[?(@.codeFournisseur == 'T-F')].raisonSociale").value("Nouvelle SARL"));
        associer(ADMIN, "\"T-A\"").andExpect(status().isNoContent());
        en(ADMIN, delete("/api/fournisseurs/T-F"), null).andExpect(status().isNoContent());
        en(ADMIN, delete("/api/fournisseurs/T-F"), null).andExpect(status().isNotFound());
    }

    @Test
    void rg08HistoriqueDesPrix() throws Exception {
        LocalDate jour = LocalDate.now();
        en(RESP_AT01, post("/api/achats"), achat(jour, "90", 5)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(containsString("pas associée")));
        associer(RESP_AT01, "\"T-A\", \"P-014\"").andExpect(status().isNoContent());
        en(RESP_AT01, post("/api/achats"), achat(jour, "95.50", 3)).andExpect(status().isCreated());
        // Saisi après, mais plus ancien : le dernier prix reste 95,50.
        en(RESP_AT01, post("/api/achats"), achat(jour.minusDays(40), "90", 5)).andExpect(status().isCreated());
        verifierStock(8);
        en(ADMIN, get("/api/fournisseurs"), null)
                .andExpect(jsonPath("$[?(@.codeFournisseur == 'T-F')].pieces.length()").value(2))
                .andExpect(jsonPath("$[?(@.codeFournisseur == 'T-F')].pieces[1].dernierPrix").value(95.5))
                .andExpect(jsonPath("$[?(@.codeFournisseur == 'T-F')].pieces[1].dernierAchat").value(jour.toString()));
        en(RESP_AT01, get("/api/achats?piece=T-A"), null).andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.achats[0].prixAchat").value(95.5))
                .andExpect(jsonPath("$.achats[1].quantite").value(5));
        en(RESP_AT01, get("/api/achats?piece=P-014&fournisseur=T-F"), null).andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void corrigerEtSupprimerAjustentLeStock() throws Exception {
        LocalDate jour = LocalDate.now();
        associer(RESP_AT01, "\"T-A\"").andExpect(status().isNoContent());
        en(RESP_AT01, post("/api/achats"), achat(jour, "90", 5)).andExpect(status().isCreated());
        int id = premierAchat();
        en(RESP_AT01, put("/api/achats/" + id), achat(jour, "80", 7)).andExpect(status().isNoContent());
        verifierStock(7);
        // 4 unités consommées depuis : l'achat ne peut plus être annulé, ni ramené sous 4.
        en(RESP_AT01, put("/api/pieces/T-A"), """
                {"libelle": "Essai", "prixUnitaireHT": 100, "seuilAlerte": 0, "correctionStock": -4}""")
                .andExpect(status().isNoContent());
        en(RESP_AT01, delete("/api/achats/" + id), null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(containsString("il en reste 3")));
    }

    @Test
    void suppressionAjusteLeStock() throws Exception {
        associer(RESP_AT01, "\"T-A\"").andExpect(status().isNoContent());
        en(RESP_AT01, post("/api/achats"), achat(LocalDate.now(), "90", 5)).andExpect(status().isCreated());
        int id = premierAchat();
        en(RESP_AT01, delete("/api/achats/" + id), null).andExpect(status().isNoContent());
        verifierStock(0);
        en(RESP_AT01, delete("/api/achats/" + id), null).andExpect(status().isNotFound());
        // Sans achat, la pièce se supprime avec son association.
        en(RESP_AT01, delete("/api/pieces/T-A"), null).andExpect(status().isNoContent());
        en(ADMIN, get("/api/fournisseurs"), null)
                .andExpect(jsonPath("$[?(@.codeFournisseur == 'T-F')].pieces.length()").value(0));
    }

    @Test
    void historiqueProtege() throws Exception {
        associer(RESP_AT01, "\"T-A\"").andExpect(status().isNoContent());
        en(RESP_AT01, post("/api/achats"), achat(LocalDate.now(), "90", 5)).andExpect(status().isCreated());
        associer(ADMIN, "").andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value(containsString("T-A")));
        en(ADMIN, delete("/api/fournisseurs/T-F"), null).andExpect(status().isConflict());
        en(RESP_AT01, delete("/api/pieces/T-A"), null).andExpect(status().isConflict());
    }

    @Test
    void saisiesRefusees() throws Exception {
        associer(ADMIN, "\"T-XXX\"").andExpect(status().isNotFound());
        associer(ADMIN, "\"T-A\"").andExpect(status().isNoContent());
        en(RESP_AT01, post("/api/achats"), achat(LocalDate.now().plusDays(2), "0", 0))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.erreurs.dateAchat").exists())
                .andExpect(jsonPath("$.erreurs.prixAchat").exists()).andExpect(jsonPath("$.erreurs.quantite").exists());
        en(RESP_AT01, post("/api/achats"), achat(LocalDate.now(), "5", 1).replace("T-F", "T-Z"))
                .andExpect(status().isNotFound());
    }

    @Test
    void droits() throws Exception {
        en(RESP_AT01, post("/api/fournisseurs"), FICHE.formatted("T-G", "0102030405")).andExpect(status().isForbidden());
        en(RESP_AT01, delete("/api/fournisseurs/T-F"), null).andExpect(status().isForbidden());
        en(ADMIN, post("/api/achats"), achat(LocalDate.now(), "5", 1)).andExpect(status().isForbidden());
        en(ADMIN, get("/api/achats"), null).andExpect(status().isOk());
        en(OPERATEUR, get("/api/fournisseurs"), null).andExpect(status().isForbidden());
        en(OPERATEUR, get("/api/achats"), null).andExpect(status().isForbidden());
    }
}
