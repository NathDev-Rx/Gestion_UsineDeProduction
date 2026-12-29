package ci.esatic.fabricore.tableau;

import ci.esatic.fabricore.auth.AuthService;
import ci.esatic.fabricore.tableau.TableauRepository.Evenement;
import ci.esatic.fabricore.tableau.TableauRepository.Jour;
import ci.esatic.fabricore.tableau.TableauRepository.Machines;
import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Figure 18. Les lignes et les pièces viennent de leurs propres modules. */
@RestController
class TableauController {
    /** jours : les 7 jours précédents puis aujourd'hui. */
    record Tableau(List<Jour> jours, Machines machines, List<Evenement> journal) {}

    private final TableauRepository tableau;
    private final AuthService auth;

    TableauController(TableauRepository tableau, AuthService auth) {
        this.tableau = tableau;
        this.auth = auth;
    }

    @GetMapping("/api/tableau-de-bord")
    @PreAuthorize("hasRole('RESPONSABLE_ATELIER')")
    @Transactional(readOnly = true)
    public Tableau lire(Principal p) {
        String atelier = auth.profil(p.getName()).numAtelier();
        LocalDate jour = LocalDate.now();
        return new Tableau(tableau.jours(atelier, jour.minusDays(7), jour), tableau.machines(atelier),
                tableau.journal(atelier, LocalDateTime.now()));
    }
}
