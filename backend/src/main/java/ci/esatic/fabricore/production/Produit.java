package ci.esatic.fabricore.production;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import java.math.BigDecimal;

@Entity
public class Produit {
    @Id
    private String refProduit;
    private String designation;
    private BigDecimal prixVenteUnitaire;
    /** Jamais réécrit par l'entité : seul ProduitRepository.varierStock le modifie, de façon atomique. */
    @Column(updatable = false)
    private int qteStock;

    protected Produit() {}

    Produit(String refProduit, String designation, BigDecimal prixVenteUnitaire, int qteStock) {
        this.refProduit = refProduit;
        this.qteStock = qteStock;
        modifier(designation, prixVenteUnitaire);
    }

    void modifier(String designation, BigDecimal prixVenteUnitaire) {
        this.designation = designation;
        this.prixVenteUnitaire = prixVenteUnitaire;
    }

    public String getRefProduit() { return refProduit; }
    public String getDesignation() { return designation; }
}
