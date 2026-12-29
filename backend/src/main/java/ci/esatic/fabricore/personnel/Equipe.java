package ci.esatic.fabricore.personnel;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;

@Entity
public class Equipe {
    @Id
    private String numEquipe;
    private String libelle;
    /** Null tant que l'équipe n'a pas de membre à désigner. */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "responsable")
    private Operateur responsable;

    protected Equipe() {}

    Equipe(String numEquipe, String libelle) {
        this.numEquipe = numEquipe;
        this.libelle = libelle;
    }

    void modifier(String libelle, Operateur responsable) {
        this.libelle = libelle;
        this.responsable = responsable;
    }

    public String getNumEquipe() { return numEquipe; }
    public String getLibelle() { return libelle; }
    public Operateur getResponsable() { return responsable; }
}
