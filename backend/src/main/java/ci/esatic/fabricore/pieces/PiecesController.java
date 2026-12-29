package ci.esatic.fabricore.pieces;

import ci.esatic.fabricore.pieces.PiecesDto.*;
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

/** Gestion : responsable d'atelier. Consultation : aussi l'opérateur (figure 6 du rapport). */
@RestController
@RequestMapping("/api/pieces")
class PiecesController {
    private static final String LECTURE = "hasAnyRole('RESPONSABLE_ATELIER', 'OPERATEUR')";
    private static final String RESPONSABLE = "hasRole('RESPONSABLE_ATELIER')";

    private final PiecesService service;

    PiecesController(PiecesService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize(LECTURE)
    List<PieceVue> lister() {
        return service.lister();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(RESPONSABLE)
    void creer(@Valid @RequestBody PieceCreation demande) {
        service.creer(demande);
    }

    @PutMapping("/{ref}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void modifier(@PathVariable String ref, @Valid @RequestBody PieceModification demande) {
        service.modifier(ref, demande);
    }

    @DeleteMapping("/{ref}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void supprimer(@PathVariable String ref) {
        service.supprimer(ref);
    }

    @GetMapping("/{ref}/nomenclature")
    @PreAuthorize(LECTURE)
    NomenclatureVue nomenclature(@PathVariable String ref) {
        return service.nomenclature(ref);
    }

    @PutMapping("/{ref}/composants/{composant}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void definirComposant(@PathVariable String ref, @PathVariable String composant,
                          @Valid @RequestBody ComposantDemande demande) {
        service.definirComposant(ref, composant, demande.quantite());
    }

    @DeleteMapping("/{ref}/composants/{composant}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void retirerComposant(@PathVariable String ref, @PathVariable String composant) {
        service.retirerComposant(ref, composant);
    }
}
