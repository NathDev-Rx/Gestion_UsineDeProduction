package ci.esatic.fabricore;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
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
abstract class ApiTest {
    protected static final String ADMIN = "admin@esatic.ci";
    protected static final String RESP_AT01 = "kassamba.idriss@esatic.ci";
    protected static final String OPERATEUR = "kouadio.m@esatic.ci";

    @Autowired MockMvc mvc;

    protected ResultActions connexion(String login, String mdp, String profil) throws Exception {
        return mvc.perform(post("/api/auth/connexion").contentType(MediaType.APPLICATION_JSON).content("""
                {"login": "%s", "motDePasse": "%s", "profil": "%s"}""".formatted(login, mdp, profil)));
    }

    protected ResultActions en(String login, MockHttpServletRequestBuilder requete, String corps) throws Exception {
        String profil = login.equals(ADMIN) ? "ADMIN" : login.equals(OPERATEUR) ? "OPERATEUR" : "RESPONSABLE_ATELIER";
        String reponse = connexion(login, "fabricore", profil).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        requete.header("Authorization", "Bearer " + JsonPath.read(reponse, "$.jeton"));
        if (corps != null) {
            requete.contentType(MediaType.APPLICATION_JSON).content(corps);
        }
        return mvc.perform(requete);
    }
}
