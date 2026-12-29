package ci.esatic.fabricore;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

/** Figure 2 : consultation de l'équipe, de l'affectation et des lignes. */
class MonEquipeApiTest extends ApiTest {
    private static final String CHEMIN = "/api/mon-equipe";

    @Test
    void responsableDAtelier() throws Exception {
        en(RESP_AT01, get(CHEMIN), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.numEquipe").value("EQ-01"))
                .andExpect(jsonPath("$.matriculeResponsable").value("OP-012"))
                .andExpect(jsonPath("$.membres[*].matricule").value(contains("OP-015", "OP-001", "OP-012")))
                .andExpect(jsonPath("$.lignes.length()").value(12))
                .andExpect(jsonPath("$.lignes[0].numLigne").value("LIG-101"))
                .andExpect(jsonPath("$.lignes[0].atelier").value("Assemblage Mécanique"));
    }

    @Test
    void lesLignesSuiventLaResponsabiliteDeLEquipe() throws Exception {
        en(OPERATEUR, get(CHEMIN), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.lignes.length()").value(12));
        en(ADMIN, put("/api/equipes/EQ-01"), """
                {"libelle": "Équipe Assemblage", "matriculeResponsable": "OP-015"}""").andExpect(status().isNoContent());
        en(OPERATEUR, get(CHEMIN), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.matriculeResponsable").value("OP-015"))
                .andExpect(jsonPath("$.membres.length()").value(3))
                .andExpect(jsonPath("$.lignes").isEmpty());
    }

    @Test
    void equipeSansResponsable() throws Exception {
        en(ADMIN, post("/api/equipes"), """
                {"numEquipe": "EQ-09", "libelle": "Équipe Nuit"}""").andExpect(status().isCreated());
        en(ADMIN, put("/api/operateurs/OP-001"), """
                {"nom": "Kassamba", "prenom": "B. Idriss", "dateEntree": "2019-03-04", "numEquipe": "EQ-09"}""")
                .andExpect(status().isNoContent());
        en(RESP_AT01, get(CHEMIN), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.numEquipe").value("EQ-09"))
                .andExpect(jsonPath("$.matriculeResponsable").isEmpty())
                .andExpect(jsonPath("$.membres.length()").value(1));
    }

    @Test
    void pasPourLAdministrateur() throws Exception {
        en(ADMIN, get(CHEMIN), null).andExpect(status().isForbidden());
    }
}
