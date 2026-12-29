package ci.esatic.fabricore.fournisseurs;

import ci.esatic.fabricore.fournisseurs.FournisseursDto.PieceChoix;
import ci.esatic.fabricore.pieces.Piece;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface FournisseurRepository extends JpaRepository<Fournisseur, String> {
    interface Offre {
        String getCodeFournisseur();
        String getRefPiece();
        String getLibelle();
        BigDecimal getDernierPrix();
        LocalDate getDernierAchat();
    }

    List<Fournisseur> findByPieces(Piece piece);

    @Query(nativeQuery = true, value = """
            select o.code_fournisseur as "codeFournisseur", p.ref_piece as "refPiece", p.libelle as libelle,
                   a.prix_achat as "dernierPrix", a.date_achat as "dernierAchat"
            from piece_fournisseur o
            join piece p on p.ref_piece = o.ref_piece
            left join lateral (
                select prix_achat, date_achat from achat
                where code_fournisseur = o.code_fournisseur and ref_piece = o.ref_piece
                order by date_achat desc, id_achat desc limit 1) a on true
            order by p.ref_piece""")
    List<Offre> offres();

    @Query("select new ci.esatic.fabricore.fournisseurs.FournisseursDto$PieceChoix(p.refPiece, p.libelle) from Piece p order by p.refPiece")
    List<PieceChoix> pieces();
}
