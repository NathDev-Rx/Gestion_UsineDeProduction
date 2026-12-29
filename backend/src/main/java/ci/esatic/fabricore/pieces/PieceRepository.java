package ci.esatic.fabricore.pieces;

import ci.esatic.fabricore.pieces.PiecesDto.PieceVue;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface PieceRepository extends JpaRepository<Piece, String> {
    @Query("""
            select new ci.esatic.fabricore.pieces.PiecesDto$PieceVue(
                p.refPiece, p.libelle, p.prixUnitaireHT, p.qteStock, p.seuilAlerte,
                (select count(n) from Nomenclature n where n.composee = p))
            from Piece p order by p.refPiece""")
    List<PieceVue> lister();

    /** Atomique. Renvoie 0 si le stock deviendrait négatif. */
    @Modifying(flushAutomatically = true)
    @Query(nativeQuery = true, value = """
            update piece set qte_stock = qte_stock + :variation
            where ref_piece = :ref and qte_stock + :variation >= 0""")
    int varierStock(String ref, int variation);

    /** Stock réel en base, l'entité déjà chargée pouvant être en retard. */
    @Query("select p.qteStock from Piece p where p.refPiece = :ref")
    int stock(String ref);
}
