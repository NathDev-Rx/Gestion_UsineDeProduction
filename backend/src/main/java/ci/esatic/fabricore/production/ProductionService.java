package ci.esatic.fabricore.production;

import static ci.esatic.fabricore.commun.RegleMetierException.conflit;
import static ci.esatic.fabricore.commun.RegleMetierException.interdit;
import static ci.esatic.fabricore.commun.RegleMetierException.introuvable;
import static ci.esatic.fabricore.commun.RegleMetierException.invalide;

import ci.esatic.fabricore.ateliers.LigneFabrication;
import ci.esatic.fabricore.auth.AuthController.Profil;
import ci.esatic.fabricore.auth.AuthService;
import ci.esatic.fabricore.auth.Role;
import ci.esatic.fabricore.personnel.Operateur;
import ci.esatic.fabricore.personnel.OperateurRepository;
import ci.esatic.fabricore.production.ProductionDto.*;
import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
class ProductionService {
    private static final int LOTS_PAR_PAGE = 15;

    private final ProduitRepository produits;
    private final LotRepository lots;
    private final OperateurRepository operateurs;
    private final AuthService auth;
    private final EntityManager em;

    ProductionService(ProduitRepository produits, LotRepository lots, OperateurRepository operateurs,
                      AuthService auth, EntityManager em) {
        this.produits = produits;
        this.lots = lots;
        this.operateurs = operateurs;
        this.auth = auth;
        this.em = em;
    }

    // --- Catalogue (US-05)

    @Transactional(readOnly = true)
    List<ProduitVue> listerProduits() {
        return produits.lister();
    }

    void creerProduit(ProduitCreation d) {
        if (produits.existsById(d.refProduit())) {
            throw conflit("Le produit " + d.refProduit() + " existe déjà.");
        }
        em.persist(new Produit(d.refProduit(), d.designation().strip(), d.prixVenteUnitaire(), d.qteStock()));
    }

    void modifierProduit(String ref, ProduitModification d) {
        produit(ref).modifier(d.designation().strip(), d.prixVenteUnitaire());
        if (d.correctionStock() != null) {
            varierStock(ref, d.correctionStock());
        }
    }

    void supprimerProduit(String ref) {
        Produit produit = produit(ref);
        if (lots.existsByProduit(produit)) {
            throw conflit("Le produit " + ref + " a déjà été fabriqué : son historique de lots doit être conservé.");
        }
        produits.delete(produit);
    }

    // --- Lots (US-05, US-06)

    @Transactional(readOnly = true)
    Synthese synthese() {
        LocalDate jour = LocalDate.now();
        return lots.synthese(jour.minusDays(6), jour);
    }

    @Transactional(readOnly = true)
    PageLots listerLots(String login, String refProduit, int page) {
        String monAtelier = atelierDirige(auth.profil(login));
        var resultat = lots.lister(refProduit, PageRequest.of(Math.max(page, 0), LOTS_PAR_PAGE));
        return new PageLots(resultat.map(l -> vue(l, monAtelier)).getContent(),
                resultat.getNumber(), resultat.getTotalPages(), resultat.getTotalElements());
    }

    @Transactional(readOnly = true)
    Choix choix(String login) {
        Profil profil = auth.profil(login);
        if (profil.role() == Role.OPERATEUR) {
            return new Choix(lots.lignes(null), List.of());
        }
        return new Choix(lots.lignes(profil.numAtelier()),
                operateurs.findAll(Sort.by("nom", "prenom")).stream().map(ProductionService::vue).toList());
    }

    String creerLot(String login, LotCreation d) {
        Profil profil = auth.profil(login);
        LigneFabrication ligne = em.find(LigneFabrication.class, d.numLigne());
        if (ligne == null) {
            throw introuvable("La ligne " + d.numLigne() + " n'existe pas.");
        }
        List<String> matricules = d.matricules();
        if (profil.role() == Role.OPERATEUR) {
            matricules = List.of(profil.matricule());
        } else {
            verifierDirige(profil, ligne);
        }
        Produit produit = produit(d.refProduit());
        String idLot = "LOT-%03d".formatted(lots.prochainNumero());
        em.persist(new LotProduction(idLot, ligne, produit, d.dateProduction(), d.quantite(), ouvriers(matricules)));
        varierStock(produit.getRefProduit(), d.quantite());
        return idLot;
    }

    void modifierLot(String login, String idLot, LotModification d) {
        LotProduction lot = lotDirige(login, idLot);
        int variation = d.quantite() - lot.getQuantite();
        lot.modifier(d.dateProduction(), d.quantite(), ouvriers(d.matricules()));
        varierStock(lot.getProduit().getRefProduit(), variation);
    }

    void supprimerLot(String login, String idLot) {
        LotProduction lot = lotDirige(login, idLot);
        lots.delete(lot);
        varierStock(lot.getProduit().getRefProduit(), -lot.getQuantite());
    }

    private void varierStock(String ref, int variation) {
        if (variation != 0 && produits.varierStock(ref, variation) == 0) {
            throw conflit("Le stock du produit " + ref + " est insuffisant pour retirer " + -variation + " unité(s).");
        }
    }

    /** RG04 : au moins un ouvrier, tous connus. */
    private Set<Operateur> ouvriers(List<String> matricules) {
        if (matricules == null || matricules.isEmpty()) {
            throw invalide("Sélectionnez au moins un ouvrier (RG04).");
        }
        Set<String> demandes = new HashSet<>(matricules);
        Set<Operateur> trouves = new HashSet<>(operateurs.findAllById(demandes));
        trouves.forEach(o -> demandes.remove(o.getMatricule()));
        if (!demandes.isEmpty()) {
            throw introuvable("Matricule introuvable : " + String.join(", ", demandes) + ".");
        }
        return trouves;
    }

    private Produit produit(String ref) {
        return produits.findById(ref).orElseThrow(() -> introuvable("Le produit " + ref + " n'existe pas."));
    }

    private LotProduction lotDirige(String login, String idLot) {
        LotProduction lot = lots.verrouiller(idLot)
                .orElseThrow(() -> introuvable("Le lot " + idLot + " n'existe pas."));
        verifierDirige(auth.profil(login), lot.getLigne());
        return lot;
    }

    private void verifierDirige(Profil profil, LigneFabrication ligne) {
        String numAtelier = ligne.getAtelier().getNumAtelier();
        if (!numAtelier.equals(atelierDirige(profil))) {
            throw interdit("Vous ne dirigez pas l'atelier " + numAtelier + ".");
        }
    }

    private static String atelierDirige(Profil profil) {
        return profil.role() == Role.RESPONSABLE_ATELIER ? profil.numAtelier() : null;
    }

    private static OuvrierVue vue(Operateur o) {
        return new OuvrierVue(o.getMatricule(), o.getNomComplet());
    }

    private static LotVue vue(LotProduction l, String monAtelier) {
        String numAtelier = l.getLigne().getAtelier().getNumAtelier();
        return new LotVue(l.getIdLot(), l.getDateProduction(), l.getQuantite(), l.getLigne().getNumLigne(), numAtelier,
                l.getProduit().getRefProduit(), l.getProduit().getDesignation(),
                l.getOuvriers().stream().map(ProductionService::vue).sorted(Comparator.comparing(OuvrierVue::nom)).toList(),
                numAtelier.equals(monAtelier));
    }
}
