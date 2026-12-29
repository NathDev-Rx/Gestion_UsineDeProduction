package ci.esatic.fabricore.fournisseurs;

import ci.esatic.fabricore.pieces.Piece;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.math.BigDecimal;
import java.time.LocalDate;

/** RG08. Pièce et fournisseur sont définitifs. */
@Entity
public class Achat {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long idAchat;
    private LocalDate dateAchat;
    /** Unitaire, hors taxes. */
    private BigDecimal prixAchat;
    private int quantite;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "code_fournisseur")
    private Fournisseur fournisseur;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ref_piece")
    private Piece piece;

    protected Achat() {}

    Achat(Fournisseur fournisseur, Piece piece, LocalDate dateAchat, BigDecimal prixAchat, int quantite) {
        this.fournisseur = fournisseur;
        this.piece = piece;
        modifier(dateAchat, prixAchat, quantite);
    }

    void modifier(LocalDate dateAchat, BigDecimal prixAchat, int quantite) {
        this.dateAchat = dateAchat;
        this.prixAchat = prixAchat;
        this.quantite = quantite;
    }

    public int getQuantite() { return quantite; }
    public Piece getPiece() { return piece; }
}
