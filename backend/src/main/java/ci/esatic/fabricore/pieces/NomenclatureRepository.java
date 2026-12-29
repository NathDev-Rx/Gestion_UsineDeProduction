package ci.esatic.fabricore.pieces;

import ci.esatic.fabricore.pieces.PiecesDto.Lien;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface NomenclatureRepository extends JpaRepository<Nomenclature, Nomenclature.Cle> {
    @Query("""
            select new ci.esatic.fabricore.pieces.PiecesDto$Lien(c.refPiece, c.libelle, c.prixUnitaireHT, n.quantite)
            from Nomenclature n join n.composant c where n.composee.refPiece = :ref order by c.refPiece""")
    List<Lien> composants(String ref);

    @Query("""
            select new ci.esatic.fabricore.pieces.PiecesDto$Lien(p.refPiece, p.libelle, p.prixUnitaireHT, n.quantite)
            from Nomenclature n join n.composee p where n.composant.refPiece = :ref order by p.refPiece""")
    List<Lien> utilisations(String ref);

    List<Nomenclature> findByComposee(Piece composee);

    /** Vrai si « contenant » contient « contenu », directement ou à travers d'autres pièces. */
    @Query(nativeQuery = true, value = """
            with recursive contenus (ref) as (
                select composant from nomenclature where composee = :contenant
                union
                select n.composant from nomenclature n join contenus c on n.composee = c.ref
            )
            select exists (select 1 from contenus where ref = :contenu)""")
    boolean contient(String contenant, String contenu);

    /** Une seule modification de nomenclature à la fois : deux ajouts simultanés pourraient sinon former une boucle. */
    @Query(nativeQuery = true, value = "select 1 from (select pg_advisory_xact_lock(7007)) verrou")
    int verrouiller();
}
