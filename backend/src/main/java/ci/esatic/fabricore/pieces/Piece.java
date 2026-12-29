package ci.esatic.fabricore.pieces;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import java.math.BigDecimal;

@Entity
public class Piece {
    @Id
    private String refPiece;
    private String libelle;
    @Column(name = "prix_unitaire_ht")
    private BigDecimal prixUnitaireHT;
    /** Jamais réécrit par l'entité : seul PieceRepository.varierStock le modifie, de façon atomique. */
    @Column(updatable = false)
    private int qteStock;
    private int seuilAlerte;

    protected Piece() {}

    Piece(String refPiece, String libelle, BigDecimal prixUnitaireHT, int qteStock, int seuilAlerte) {
        this.refPiece = refPiece;
        this.qteStock = qteStock;
        modifier(libelle, prixUnitaireHT, seuilAlerte);
    }

    void modifier(String libelle, BigDecimal prixUnitaireHT, int seuilAlerte) {
        this.libelle = libelle;
        this.prixUnitaireHT = prixUnitaireHT;
        this.seuilAlerte = seuilAlerte;
    }

    public String getRefPiece() { return refPiece; }
    public String getLibelle() { return libelle; }
}
