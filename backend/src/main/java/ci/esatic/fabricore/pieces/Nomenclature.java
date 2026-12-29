package ci.esatic.fabricore.pieces;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

/** RG07 : « composee » contient « quantite » exemplaires de « composant ». */
@Entity
@IdClass(Nomenclature.Cle.class)
public class Nomenclature {
    public record Cle(String composee, String composant) {}

    @Id
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "composee")
    private Piece composee;
    @Id
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "composant")
    private Piece composant;
    private int quantite;

    protected Nomenclature() {}

    Nomenclature(Piece composee, Piece composant, int quantite) {
        this.composee = composee;
        this.composant = composant;
        this.quantite = quantite;
    }

    void changerQuantite(int quantite) {
        this.quantite = quantite;
    }
}
