package ci.esatic.fabricore.personnel;

import ci.esatic.fabricore.personnel.PersonnelDto.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** US-03 : module réservé à l'administrateur (figure 8 du rapport). */
@RestController
@RequestMapping("/api")
@PreAuthorize("hasRole('ADMIN')")
class PersonnelController {
    private final PersonnelService service;

    PersonnelController(PersonnelService service) {
        this.service = service;
    }

    @GetMapping("/equipes")
    List<EquipeVue> listerEquipes() {
        return service.listerEquipes();
    }

    @PostMapping("/equipes")
    @ResponseStatus(HttpStatus.CREATED)
    void creerEquipe(@Valid @RequestBody EquipeCreation demande) {
        service.creerEquipe(demande);
    }

    @PutMapping("/equipes/{num}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void modifierEquipe(@PathVariable String num, @Valid @RequestBody EquipeModification demande) {
        service.modifierEquipe(num, demande);
    }

    @DeleteMapping("/equipes/{num}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void supprimerEquipe(@PathVariable String num) {
        service.supprimerEquipe(num);
    }

    @GetMapping("/operateurs")
    List<OperateurVue> listerOperateurs() {
        return service.listerOperateurs();
    }

    @PostMapping("/operateurs")
    @ResponseStatus(HttpStatus.CREATED)
    void creerOperateur(@Valid @RequestBody OperateurCreation demande) {
        service.creerOperateur(demande);
    }

    @PutMapping("/operateurs/{matricule}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void modifierOperateur(@PathVariable String matricule, @Valid @RequestBody OperateurModification demande) {
        service.modifierOperateur(matricule, demande);
    }

    @DeleteMapping("/operateurs/{matricule}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void supprimerOperateur(@PathVariable String matricule) {
        service.supprimerOperateur(matricule);
    }

    @PutMapping("/operateurs/{matricule}/compte")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void enregistrerCompte(@PathVariable String matricule, @Valid @RequestBody CompteDemande demande) {
        service.enregistrerCompte(matricule, demande);
    }

    @DeleteMapping("/operateurs/{matricule}/compte")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void supprimerCompte(@PathVariable String matricule) {
        service.supprimerCompte(matricule);
    }
}
