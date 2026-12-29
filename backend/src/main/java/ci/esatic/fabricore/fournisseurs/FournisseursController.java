package ci.esatic.fabricore.fournisseurs;

import ci.esatic.fabricore.fournisseurs.FournisseursDto.*;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Figure 7 : fiches → administrateur ; achats → responsable ; association des pièces → les deux. */
@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN', 'RESPONSABLE_ATELIER')")
class FournisseursController {
    private static final String ADMIN = "hasRole('ADMIN')";
    private static final String RESPONSABLE = "hasRole('RESPONSABLE_ATELIER')";

    private final FournisseursService service;

    FournisseursController(FournisseursService service) {
        this.service = service;
    }

    @GetMapping("/fournisseurs")
    List<FournisseurVue> lister() {
        return service.lister();
    }

    @GetMapping("/fournisseurs/pieces")
    List<PieceChoix> piecesAssociables() {
        return service.piecesAssociables();
    }

    @PostMapping("/fournisseurs")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(ADMIN)
    void creer(@Valid @RequestBody FournisseurCreation demande) {
        service.creer(demande);
    }

    @PutMapping("/fournisseurs/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(ADMIN)
    void modifier(@PathVariable String code, @Valid @RequestBody FournisseurModification demande) {
        service.modifier(code, demande);
    }

    @DeleteMapping("/fournisseurs/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(ADMIN)
    void supprimer(@PathVariable String code) {
        service.supprimer(code);
    }

    @PutMapping("/fournisseurs/{code}/pieces")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void associer(@PathVariable String code, @Valid @RequestBody PiecesFournies demande) {
        service.associer(code, demande);
    }

    @GetMapping("/achats")
    PageAchats listerAchats(@RequestParam(required = false) String fournisseur,
                            @RequestParam(required = false) String piece, @RequestParam(defaultValue = "0") int page) {
        return service.listerAchats(fournisseur, piece, page);
    }

    @GetMapping("/achats/synthese")
    Synthese synthese() {
        return service.synthese();
    }

    @PostMapping("/achats")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(RESPONSABLE)
    void acheter(@Valid @RequestBody AchatDemande demande) {
        service.acheter(demande);
    }

    @PutMapping("/achats/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void modifierAchat(@PathVariable Long id, @Valid @RequestBody AchatDemande demande) {
        service.modifierAchat(id, demande);
    }

    @DeleteMapping("/achats/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void supprimerAchat(@PathVariable Long id) {
        service.supprimerAchat(id);
    }
}
