package ci.esatic.fabricore.ateliers;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

@Entity
public class LigneFabrication {
    public enum Etat { ACTIVE, INCIDENT, MAINTENANCE }

    @Id
    private String numLigne;
    private String libelle;
    private int nbOperateurs;
    @Enumerated(EnumType.STRING)
    private Etat etat;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "num_atelier")
    private Atelier atelier;

    protected LigneFabrication() {}

    LigneFabrication(String numLigne, Atelier atelier, String libelle, int nbOperateurs, Etat etat) {
        this.numLigne = numLigne;
        this.atelier = atelier;
        modifier(libelle, nbOperateurs, etat);
    }

    void modifier(String libelle, int nbOperateurs, Etat etat) {
        this.libelle = libelle;
        this.nbOperateurs = nbOperateurs;
        this.etat = etat;
    }

    public String getNumLigne() { return numLigne; }
    public String getLibelle() { return libelle; }
    public int getNbOperateurs() { return nbOperateurs; }
    public Etat getEtat() { return etat; }
    public Atelier getAtelier() { return atelier; }
}
