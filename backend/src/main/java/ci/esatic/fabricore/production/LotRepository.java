package ci.esatic.fabricore.production;

import ci.esatic.fabricore.ateliers.LigneFabrication;
import ci.esatic.fabricore.personnel.Operateur;
import ci.esatic.fabricore.production.ProductionDto.LigneChoix;
import ci.esatic.fabricore.production.ProductionDto.Synthese;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface LotRepository extends JpaRepository<LotProduction, String> {
    boolean existsByLigne(LigneFabrication ligne);

    boolean existsByProduit(Produit produit);

    boolean existsByOuvriers(Operateur ouvrier);

    /** Verrouillé : la correction de stock se calcule à partir de l'ancienne quantité. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from LotProduction l where l.idLot = :idLot")
    Optional<LotProduction> verrouiller(String idLot);

    @EntityGraph(attributePaths = {"ligne", "produit"})
    @Query("""
            select l from LotProduction l
            where :refProduit is null or l.produit.refProduit = :refProduit
            order by l.dateProduction desc, length(l.idLot) desc, l.idLot desc""")
    Page<LotProduction> lister(String refProduit, Pageable page);

    @Query("""
            select new ci.esatic.fabricore.production.ProductionDto$Synthese(
                count(case when l.dateProduction = :jour then 1 end), count(l), coalesce(sum(l.quantite), 0L))
            from LotProduction l where l.dateProduction between :debut and :jour""")
    Synthese synthese(LocalDate debut, LocalDate jour);

    @Query("""
            select new ci.esatic.fabricore.production.ProductionDto$LigneChoix(l.numLigne, l.libelle)
            from LigneFabrication l
            where :numAtelier is null or l.atelier.numAtelier = :numAtelier
            order by l.numLigne""")
    List<LigneChoix> lignes(String numAtelier);

    @Query(nativeQuery = true, value = "select nextval('lot_numero')")
    long prochainNumero();
}
