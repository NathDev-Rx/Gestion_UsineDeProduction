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
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

/** Stocks de démonstration : P-014 = 6, P-095 = 48. */
class MaintenancesApiTest extends ApiTest {
    private static final String RESP_AT02 = "kone.moussa@esatic.ci";

    private static String demande(String machine, LocalDate date, String matricules, String pieces) {
        return """
                {"idMachine": "%s", "dateDebut": "%s", "heureDebut": "08:30", "duree": 60,
                 "matricules": [%s], "pieces": [%s]}""".formatted(machine, date, matricules, pieces);
    }

    private static String piece(String ref, int quantite) {
        return "{\"refPiece\": \"%s\", \"quantite\": %d}".formatted(ref, quantite);
    }

    private String enregistrer(String login, String corps) throws Exception {
        String reponse = en(login, post("/api/maintenances"), corps).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(reponse, "$.idMaintenance");
    }

    private void verifierStock(String ref, int attendu) throws Exception {
        en(RESP_AT01, get("/api/pieces"), null)
                .andExpect(jsonPath("$[?(@.refPiece == '" + ref + "')].qteStock").value(attendu));
    }

    private ResultActions maintenancesDe(String machine) throws Exception {
        return en(OPERATEUR, get("/api/maintenances?machine=" + machine), null).andExpect(status().isOk());
    }

    @Test
    void operateurEnregistreEtLeStockBaisse() throws Exception {
        LocalDate hier = LocalDate.now().minusDays(1);
        String id = enregistrer(OPERATEUR, demande("MAC-20", hier, "\"OP-004\"", piece("P-014", 2) + "," + piece("P-095", 3)));
        maintenancesDe("MAC-20").andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.maintenances[0].idMaintenance").value(id))
                .andExpect(jsonPath("$.maintenances[0].heureDebut").value("08:30"))
                .andExpect(jsonPath("$.maintenances[0].statut").value("CLOTUREE"))
                .andExpect(jsonPath("$.maintenances[0].intervenants.length()").value(2))
                .andExpect(jsonPath("$.maintenances[0].pieces.length()").value(2))
                .andExpect(jsonPath("$.maintenances[0].modifiable").value(true))
                .andExpect(jsonPath("$.maintenances[0].supprimable").value(false));
        verifierStock("P-014", 4);
        verifierStock("P-095", 45);
        en(RESP_AT01, get("/api/lignes/LIG-202/machines"), null)
                .andExpect(jsonPath("$[?(@.idMachine == 'MAC-20')].derniereMaintenance").value(hier.toString()));
    }

    @Test
    void sansPieceEtPlanifiee() throws Exception {
        LocalDate demain = LocalDate.now().plusDays(1);
        enregistrer(OPERATEUR, demande("MAC-20", demain, "", ""));
        maintenancesDe("MAC-20").andExpect(jsonPath("$.maintenances[0].statut").value("PLANIFIEE"))
                .andExpect(jsonPath("$.maintenances[0].pieces.length()").value(0));
        en(RESP_AT01, get("/api/lignes/LIG-202/machines"), null)
                .andExpect(jsonPath("$[?(@.idMachine == 'MAC-20')].derniereMaintenance").value((Object) null));
        en(OPERATEUR, get("/api/maintenances/synthese"), null).andExpect(jsonPath("$.planifiees").value(2));
    }

    @Test
    void corrigerEtSupprimerAjustentLeStock() throws Exception {
        LocalDate jour = LocalDate.now();
        String id = enregistrer(RESP_AT01, demande("MAC-01", jour, "\"OP-012\"", piece("P-014", 4)));
        verifierStock("P-014", 2);
        // 4 → 6 : il en reste exactement 2.
        en(OPERATEUR, put("/api/maintenances/" + id), demande("", jour, "", piece("P-014", 6)))
                .andExpect(status().isNoContent());
        verifierStock("P-014", 0);
        en(OPERATEUR, put("/api/maintenances/" + id), demande("", jour, "", piece("P-095", 8)))
                .andExpect(status().isNoContent());
        verifierStock("P-014", 6);
        verifierStock("P-095", 40);
        maintenancesDe("MAC-01").andExpect(jsonPath("$.maintenances[0].idMachine").value("MAC-01"));
        en(RESP_AT01, delete("/api/maintenances/" + id), null).andExpect(status().isNoContent());
        verifierStock("P-095", 48);
    }

    @Test
    void saisiesRefusees() throws Exception {
        LocalDate jour = LocalDate.now();
        en(OPERATEUR, post("/api/maintenances"), demande("MAC-01", jour, "", piece("P-014", 7)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value(containsString("il en reste 6")));
        // Deux lignes de la même pièce s'additionnent.
        en(OPERATEUR, post("/api/maintenances"), demande("MAC-01", jour, "", piece("P-014", 4) + "," + piece("P-014", 3)))
                .andExpect(status().isConflict());
        en(OPERATEUR, post("/api/maintenances"), demande("MAC-01", jour, "", piece("P-XXX", 1)))
                .andExpect(status().isNotFound());
        en(OPERATEUR, post("/api/maintenances"), demande("MAC-01", jour, "", piece("P-014", 0)))
                .andExpect(status().isBadRequest());
        en(OPERATEUR, post("/api/maintenances"), demande("MAC-XX", jour, "", "")).andExpect(status().isNotFound());
        en(OPERATEUR, post("/api/maintenances"), demande("MAC-01", jour, "\"OP-XXX\"", ""))
                .andExpect(status().isNotFound());
        en(OPERATEUR, post("/api/maintenances"), demande("MAC-01", jour, "", "").replace("60", "0"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.erreurs.duree").exists());
        en(OPERATEUR, post("/api/maintenances"), demande("MAC-01", jour.plusYears(2), "", ""))
                .andExpect(status().isBadRequest());
        en(RESP_AT01, post("/api/maintenances"), demande("MAC-01", jour, "", ""))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.detail").value(containsString("RG06")));
    }

    @Test
    void droits() throws Exception {
        LocalDate jour = LocalDate.now();
        en(RESP_AT01, post("/api/maintenances"), demande("MAC-15", jour, "\"OP-004\"", ""))
                .andExpect(status().isForbidden());
        String id = enregistrer(RESP_AT02, demande("MAC-15", jour, "\"OP-004\"", ""));
        // L'opérateur ne fait pas partie des intervenants ; le responsable dirige un autre atelier.
        en(OPERATEUR, put("/api/maintenances/" + id), demande("", jour, "", "")).andExpect(status().isForbidden());
        en(RESP_AT01, put("/api/maintenances/" + id), demande("", jour, "\"OP-001\"", "")).andExpect(status().isForbidden());
        en(RESP_AT01, delete("/api/maintenances/" + id), null).andExpect(status().isForbidden());
        en(OPERATEUR, delete("/api/maintenances/MNT-089"), null).andExpect(status().isForbidden());
        en(ADMIN, get("/api/maintenances"), null).andExpect(status().isForbidden());
        en(RESP_AT01, get("/api/maintenances/choix"), null)
                .andExpect(jsonPath("$.machines.length()").value(35))
                .andExpect(jsonPath("$.machines[?(@.autorisee == true)].length()").value(org.hamcrest.Matchers.hasSize(14)));
    }

    @Test
    void historiqueProtege() throws Exception {
        en(RESP_AT01, delete("/api/machines/MAC-03"), null).andExpect(status().isConflict());
        en(RESP_AT01, post("/api/pieces"), """
                {"refPiece": "T-A", "libelle": "Essai", "prixUnitaireHT": 1, "qteStock": 1, "seuilAlerte": 0}""")
                .andExpect(status().isCreated());
        enregistrer(OPERATEUR, demande("MAC-01", LocalDate.now(), "\"OP-003\"", piece("T-A", 1)));
        en(RESP_AT01, delete("/api/pieces/T-A"), null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(containsString("consommée")));
    }
}
