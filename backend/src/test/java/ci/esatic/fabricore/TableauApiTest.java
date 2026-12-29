package ci.esatic.fabricore;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

/** Les écarts sont mesurés avant/après : la base de test peut dater d'un autre jour. */
class TableauApiTest extends ApiTest {
    private static final String RESP_AT02 = "kone.moussa@esatic.ci";

    private ResultActions tableau(String login) throws Exception {
        return en(login, get("/api/tableau-de-bord"), null).andExpect(status().isOk());
    }

    private int aujourdhui(String login, String champ) throws Exception {
        return JsonPath.read(tableau(login).andReturn().getResponse().getContentAsString(), "$.jours[7]." + champ);
    }

    private String creer(String login, String chemin, String corps) throws Exception {
        return en(login, post(chemin), corps).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    @Test
    void chiffresLimitesAMonAtelier() throws Exception {
        int lots = aujourdhui(RESP_AT01, "lots");
        int unites = aujourdhui(RESP_AT01, "unites");
        int incidents = aujourdhui(RESP_AT01, "incidents");
        int minutes = aujourdhui(RESP_AT01, "minutesArret");
        int lotsAt02 = aujourdhui(RESP_AT02, "lots");

        String lot = JsonPath.read(creer(OPERATEUR, "/api/lots", """
                {"numLigne": "LIG-101", "refProduit": "PRD-401", "dateProduction": "%s", "quantite": 12}"""
                .formatted(LocalDate.now())), "$.idLot");
        String incident = JsonPath.read(creer(OPERATEUR, "/api/incidents", """
                {"idLot": "%s", "codeType": "INC-MEC", "tempsArret": 35}""".formatted(lot)), "$.numIncident");

        tableau(RESP_AT01).andExpect(jsonPath("$.jours.length()").value(8))
                .andExpect(jsonPath("$.jours[0].jour").value(LocalDate.now().minusDays(7).toString()))
                .andExpect(jsonPath("$.jours[7].jour").value(LocalDate.now().toString()))
                .andExpect(jsonPath("$.jours[7].lots").value(lots + 1))
                .andExpect(jsonPath("$.jours[7].unites").value(unites + 12))
                .andExpect(jsonPath("$.jours[7].incidents").value(incidents + 1))
                .andExpect(jsonPath("$.jours[7].minutesArret").value(minutes + 35))
                .andExpect(jsonPath("$.machines.total").value(14))
                .andExpect(jsonPath("$.machines.enService").value(13))
                .andExpect(jsonPath("$.journal[0].reference").value(incident))
                .andExpect(jsonPath("$.journal[0].detail").value("INC-MEC"))
                .andExpect(jsonPath("$.journal[0].statut").value("OUVERT"));
        tableau(RESP_AT02).andExpect(jsonPath("$.jours[7].lots").value(lotsAt02))
                .andExpect(jsonPath("$.machines.total").value(9))
                .andExpect(jsonPath("$.journal[*].reference").value(not(hasItem(incident))));
    }

    @Test
    void journalSansMaintenancePlanifiee() throws Exception {
        String corps = """
                {"idMachine": "MAC-01", "dateDebut": "%s", "heureDebut": "00:00", "duree": 1440,
                 "pieces": [{"refPiece": "P-095", "quantite": 2}, {"refPiece": "P-061", "quantite": 1}]}""";
        String enCours = JsonPath.read(creer(OPERATEUR, "/api/maintenances", corps.formatted(LocalDate.now())), "$.idMaintenance");
        String planifiee = JsonPath.read(creer(OPERATEUR, "/api/maintenances", corps.formatted(LocalDate.now().plusDays(1))),
                "$.idMaintenance");
        String ligne = "$.journal[?(@.reference == '" + enCours + "')]";
        tableau(RESP_AT01).andExpect(jsonPath(ligne + ".statut").value("EN_COURS"))
                .andExpect(jsonPath(ligne + ".detail").value("1 × P-061, 2 × P-095"))
                .andExpect(jsonPath("$.journal[*].reference").value(not(hasItem(planifiee))));
    }

    @Test
    void reserveAuResponsable() throws Exception {
        en(OPERATEUR, get("/api/tableau-de-bord"), null).andExpect(status().isForbidden());
        en(ADMIN, get("/api/tableau-de-bord"), null).andExpect(status().isForbidden());
    }
}
