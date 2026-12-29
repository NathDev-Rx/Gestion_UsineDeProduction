package ci.esatic.fabricore.incidents;

import ci.esatic.fabricore.incidents.IncidentsDto.*;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Consultation et déclaration : responsable et opérateur. Types et suivi : responsable (figure 4). */
@RestController
@RequestMapping("/api")
class IncidentsController {
    private static final String MODULE = "hasAnyRole('RESPONSABLE_ATELIER', 'OPERATEUR')";
    private static final String RESPONSABLE = "hasRole('RESPONSABLE_ATELIER')";

    private final IncidentsService service;

    IncidentsController(IncidentsService service) {
        this.service = service;
    }

    @GetMapping("/types-incident")
    @PreAuthorize(MODULE)
    List<TypeVue> listerTypes() {
        return service.listerTypes();
    }

    @PostMapping("/types-incident")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(RESPONSABLE)
    void creerType(@Valid @RequestBody TypeCreation demande) {
        service.creerType(demande);
    }

    @PutMapping("/types-incident/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void modifierType(@PathVariable String code, @Valid @RequestBody TypeModification demande) {
        service.modifierType(code, demande);
    }

    @DeleteMapping("/types-incident/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void supprimerType(@PathVariable String code) {
        service.supprimerType(code);
    }

    @GetMapping("/incidents")
    @PreAuthorize(MODULE)
    PageIncidents lister(@RequestParam(required = false) String type, @RequestParam(defaultValue = "0") int page,
                         Principal p) {
        return service.lister(p.getName(), type, page);
    }

    @GetMapping("/incidents/synthese")
    @PreAuthorize(MODULE)
    Synthese synthese() {
        return service.synthese();
    }

    @GetMapping("/incidents/lots")
    @PreAuthorize(MODULE)
    List<LotChoix> lotsDeclarables(Principal p) {
        return service.lotsDeclarables(p.getName());
    }

    @PostMapping("/incidents")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(MODULE)
    Map<String, String> declarer(@Valid @RequestBody IncidentCreation demande, Principal p) {
        return Map.of("numIncident", service.declarer(p.getName(), demande));
    }

    @PutMapping("/incidents/{num}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void modifier(@PathVariable String num, @Valid @RequestBody IncidentModification demande, Principal p) {
        service.modifier(p.getName(), num, demande);
    }

    @DeleteMapping("/incidents/{num}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void supprimer(@PathVariable String num, Principal p) {
        service.supprimer(p.getName(), num);
    }
}
