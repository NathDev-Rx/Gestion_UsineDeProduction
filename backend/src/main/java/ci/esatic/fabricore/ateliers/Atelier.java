package ci.esatic.fabricore.ateliers;

import ci.esatic.fabricore.personnel.Operateur;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;

@Entity
public class Atelier {
    @Id
    private String numAtelier;
    private String libelle;
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "responsable")
    private Operateur responsable;

    protected Atelier() {}

    Atelier(String numAtelier, String libelle, Operateur responsable) {
        this.numAtelier = numAtelier;
        modifier(libelle, responsable);
    }

    void modifier(String libelle, Operateur responsable) {
        this.libelle = libelle;
        this.responsable = responsable;
    }

    public String getNumAtelier() { return numAtelier; }
    public String getLibelle() { return libelle; }
    public Operateur getResponsable() { return responsable; }
}
