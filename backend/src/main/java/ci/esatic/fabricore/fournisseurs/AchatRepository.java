package ci.esatic.fabricore.fournisseurs;

import ci.esatic.fabricore.fournisseurs.FournisseursDto.AchatVue;
import ci.esatic.fabricore.fournisseurs.FournisseursDto.Synthese;
import ci.esatic.fabricore.pieces.Piece;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface AchatRepository extends JpaRepository<Achat, Long> {
    boolean existsByPiece(Piece piece);

    boolean existsByFournisseur(Fournisseur fournisseur);

    @Query("select distinct a.piece.refPiece from Achat a where a.fournisseur = :fournisseur")
    List<String> piecesAchetees(Fournisseur fournisseur);

    /** Verrouillé : la correction de stock se calcule à partir de l'ancienne quantité. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Achat a where a.idAchat = :id")
    Optional<Achat> verrouiller(Long id);

    @Query("""
            select new ci.esatic.fabricore.fournisseurs.FournisseursDto$AchatVue(
                a.idAchat, a.dateAchat, a.prixAchat, a.quantite,
                f.codeFournisseur, f.raisonSociale, p.refPiece, p.libelle)
            from Achat a join a.fournisseur f join a.piece p
            where (:code is null or f.codeFournisseur = :code) and (:ref is null or p.refPiece = :ref)
            order by a.dateAchat desc, a.idAchat desc""")
    Page<AchatVue> lister(String code, String ref, Pageable page);

    @Query("""
            select new ci.esatic.fabricore.fournisseurs.FournisseursDto$Synthese(
                count(a), coalesce(sum(a.quantite), 0L), coalesce(sum(a.prixAchat * a.quantite), 0bd))
            from Achat a where a.dateAchat between :debut and :fin""")
    Synthese synthese(LocalDate debut, LocalDate fin);
}
