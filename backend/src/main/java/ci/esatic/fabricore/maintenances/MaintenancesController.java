package ci.esatic.fabricore.maintenances;

import ci.esatic.fabricore.maintenances.MaintenancesDto.*;
import jakarta.validation.Valid;
import java.security.Principal;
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

/** Saisie : opérateur et responsable. Suppression : responsable de l'atelier. */
@RestController
@RequestMapping("/api/maintenances")
@PreAuthorize("hasAnyRole('RESPONSABLE_ATELIER', 'OPERATEUR')")
class MaintenancesController {
    private final MaintenancesService service;

    MaintenancesController(MaintenancesService service) {
        this.service = service;
    }

    @GetMapping
    PageMaintenances lister(@RequestParam(required = false) String machine, @RequestParam(defaultValue = "0") int page,
                            Principal p) {
        return service.lister(p.getName(), machine, page);
    }

    @GetMapping("/synthese")
    Synthese synthese() {
        return service.synthese();
    }

    @GetMapping("/choix")
    Choix choix(Principal p) {
        return service.choix(p.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, String> enregistrer(@Valid @RequestBody MaintenanceDemande demande, Principal p) {
        return Map.of("idMaintenance", service.enregistrer(p.getName(), demande));
    }

    @PutMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void modifier(@PathVariable String id, @Valid @RequestBody MaintenanceDemande demande, Principal p) {
        service.modifier(p.getName(), id, demande);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('RESPONSABLE_ATELIER')")
    void supprimer(@PathVariable String id, Principal p) {
        service.supprimer(p.getName(), id);
    }
}
