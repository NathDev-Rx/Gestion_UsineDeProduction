package ci.esatic.fabricore.production;

import ci.esatic.fabricore.production.ProductionDto.*;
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

/** Consultation et enregistrement d'un lot : responsable et opérateur. Le reste : responsable (figure 3). */
@RestController
@RequestMapping("/api")
class ProductionController {
    private static final String MODULE = "hasAnyRole('RESPONSABLE_ATELIER', 'OPERATEUR')";
    private static final String RESPONSABLE = "hasRole('RESPONSABLE_ATELIER')";

    private final ProductionService service;

    ProductionController(ProductionService service) {
        this.service = service;
    }

    @GetMapping("/produits")
    @PreAuthorize(MODULE)
    List<ProduitVue> listerProduits() {
        return service.listerProduits();
    }

    @PostMapping("/produits")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(RESPONSABLE)
    void creerProduit(@Valid @RequestBody ProduitCreation demande) {
        service.creerProduit(demande);
    }

    @PutMapping("/produits/{ref}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void modifierProduit(@PathVariable String ref, @Valid @RequestBody ProduitModification demande) {
        service.modifierProduit(ref, demande);
    }

    @DeleteMapping("/produits/{ref}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void supprimerProduit(@PathVariable String ref) {
        service.supprimerProduit(ref);
    }

    @GetMapping("/lots")
    @PreAuthorize(MODULE)
    PageLots listerLots(@RequestParam(required = false) String produit, @RequestParam(defaultValue = "0") int page,
                        Principal p) {
        return service.listerLots(p.getName(), produit, page);
    }

    @GetMapping("/lots/synthese")
    @PreAuthorize(MODULE)
    Synthese synthese() {
        return service.synthese();
    }

    @GetMapping("/lots/choix")
    @PreAuthorize(MODULE)
    Choix choix(Principal p) {
        return service.choix(p.getName());
    }

    @PostMapping("/lots")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(MODULE)
    Map<String, String> creerLot(@Valid @RequestBody LotCreation demande, Principal p) {
        return Map.of("idLot", service.creerLot(p.getName(), demande));
    }

    @PutMapping("/lots/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void modifierLot(@PathVariable String id, @Valid @RequestBody LotModification demande, Principal p) {
        service.modifierLot(p.getName(), id, demande);
    }

    @DeleteMapping("/lots/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(RESPONSABLE)
    void supprimerLot(@PathVariable String id, Principal p) {
        service.supprimerLot(p.getName(), id);
    }
}
