package ci.esatic.fabricore.ateliers;

import ci.esatic.fabricore.ateliers.AteliersDto.*;
import jakarta.validation.Valid;
import java.security.Principal;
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

/** Lecture : administrateur et responsables. Écriture : voir figure 2 du rapport. */
@RestController
@RequestMapping("/api")
class AteliersController {
    private static final String LECTURE = "hasAnyRole('ADMIN', 'RESPONSABLE_ATELIER')";
    private static final String ADMIN = "hasRole('ADMIN')";
    private static final String RESPONSABLE = "hasRole('RESPONSABLE_ATELIER')";

    private final AteliersService service;

    AteliersController(AteliersService service) {
        this.service = service;
    }

    /** Compteurs affichés sur l'écran de connexion, donc publics. */
    @GetMapping("/public/synthese")
    Synthese synthese() {
        return service.synthese();
    }

    @GetMapping("/ateliers")
    @PreAuthorize(LECTURE)
    List<AtelierVue> listerAteliers() {
        return service.listerAteliers();
    }

    @GetMapping("/ateliers/responsables-possibles")
    @PreAuthorize(ADMIN)
    List<ResponsablePossible> responsablesPossibles() {
        return service.responsablesPossibles();
    }

    @PostMapping("/ateliers")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(ADMIN)
    void creerAtelier(@Valid @RequestBody AtelierCreation demande) {
        service.creerAtelier(demande);
    }

    @PutMapping("/ateliers/{num}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(ADMIN)
    void modifierAtelier(@PathVariable String num, @Valid @RequestBody AtelierModification demande) {
        service.modifierAtelier(num, demande);
    }

    @DeleteMapping("/ateliers/{num}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(ADMIN)
    void supprimerAtelier(@PathVariable String num) {
        service.supprimerAtelier(num);
    }

    @GetMapping("/ateliers/{num}/lignes")
    @PreAuthorize(LECTURE)
    List<LigneVue> listerLignes(@PathVariable String num) {
        return service.listerLignes(num);
    }

    @PostMapping("/ateliers/{num}/lignes")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(RESPONSABLE)
    void creerLigne(@PathVariable String num, @Valid @RequestBody LigneCreation demande, Principal p) {
        service.creerLigne(p.getName(), num, demande);
    }

    @PutMapping("/lignes/{num}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void modifierLigne(@PathVariable String num, @Valid @RequestBody LigneModification demande, Principal p) {
        service.modifierLigne(p.getName(), num, demande);
    }

    @DeleteMapping("/lignes/{num}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void supprimerLigne(@PathVariable String num, Principal p) {
        service.supprimerLigne(p.getName(), num);
    }

    @GetMapping("/lignes/{num}/machines")
    @PreAuthorize(LECTURE)
    List<MachineVue> listerMachines(@PathVariable String num) {
        return service.listerMachines(num);
    }

    @PostMapping("/lignes/{num}/machines")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(RESPONSABLE)
    void creerMachine(@PathVariable String num, @Valid @RequestBody MachineCreation demande, Principal p) {
        service.creerMachine(p.getName(), num, demande);
    }

    @PutMapping("/machines/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void modifierMachine(@PathVariable String id, @Valid @RequestBody MachineModification demande, Principal p) {
        service.modifierMachine(p.getName(), id, demande);
    }

    @DeleteMapping("/machines/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void supprimerMachine(@PathVariable String id, Principal p) {
        service.supprimerMachine(p.getName(), id);
    }
}
