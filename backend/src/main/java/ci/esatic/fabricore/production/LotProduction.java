package ci.esatic.fabricore.production;

import ci.esatic.fabricore.ateliers.LigneFabrication;
import ci.esatic.fabricore.personnel.Operateur;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;
import org.hibernate.annotations.BatchSize;

/** RG04 : un lot associe des ouvriers, une ligne, une date et un produit. Ligne et produit sont définitifs. */
@Entity
public class LotProduction {
    @Id
    private String idLot;
    private LocalDate dateProduction;
    private int quantite;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "num_ligne")
    private LigneFabrication ligne;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ref_produit")
    private Produit produit;
    @ManyToMany
    @JoinTable(name = "lot_ouvrier", joinColumns = @JoinColumn(name = "id_lot"),
            inverseJoinColumns = @JoinColumn(name = "matricule"))
    @BatchSize(size = 50)
    private Set<Operateur> ouvriers = new HashSet<>();

    protected LotProduction() {}

    LotProduction(String idLot, LigneFabrication ligne, Produit produit, LocalDate dateProduction, int quantite,
                  Set<Operateur> ouvriers) {
        this.idLot = idLot;
        this.ligne = ligne;
        this.produit = produit;
        modifier(dateProduction, quantite, ouvriers);
    }

    void modifier(LocalDate dateProduction, int quantite, Set<Operateur> ouvriers) {
        this.dateProduction = dateProduction;
        this.quantite = quantite;
        this.ouvriers.retainAll(ouvriers);
        this.ouvriers.addAll(ouvriers);
    }

    public String getIdLot() { return idLot; }
    public LocalDate getDateProduction() { return dateProduction; }
    public int getQuantite() { return quantite; }
    public LigneFabrication getLigne() { return ligne; }
    public Produit getProduit() { return produit; }
    public Set<Operateur> getOuvriers() { return ouvriers; }
}
