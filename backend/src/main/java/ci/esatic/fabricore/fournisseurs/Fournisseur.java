package ci.esatic.fabricore.fournisseurs;

import ci.esatic.fabricore.pieces.Piece;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import java.util.HashSet;
import java.util.Set;

@Entity
public class Fournisseur {
    @Id
    private String codeFournisseur;
    private String raisonSociale;
    private String adresse;
    private String telephone;
    /** Pièces que ce fournisseur peut livrer, déjà achetées ou non. */
    @ManyToMany
    @JoinTable(name = "piece_fournisseur", joinColumns = @JoinColumn(name = "code_fournisseur"),
            inverseJoinColumns = @JoinColumn(name = "ref_piece"))
    private Set<Piece> pieces = new HashSet<>();

    protected Fournisseur() {}

    Fournisseur(String codeFournisseur, String raisonSociale, String adresse, String telephone) {
        this.codeFournisseur = codeFournisseur;
        modifier(raisonSociale, adresse, telephone);
    }

    void modifier(String raisonSociale, String adresse, String telephone) {
        this.raisonSociale = raisonSociale;
        this.adresse = adresse;
        this.telephone = telephone;
    }

    public String getCodeFournisseur() { return codeFournisseur; }
    public String getRaisonSociale() { return raisonSociale; }
    public String getAdresse() { return adresse; }
    public String getTelephone() { return telephone; }
    public Set<Piece> getPieces() { return pieces; }
}
