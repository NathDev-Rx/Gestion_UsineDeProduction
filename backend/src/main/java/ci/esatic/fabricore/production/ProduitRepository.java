package ci.esatic.fabricore.production;

import ci.esatic.fabricore.production.ProductionDto.ProduitVue;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface ProduitRepository extends JpaRepository<Produit, String> {
    @Query("""
            select new ci.esatic.fabricore.production.ProductionDto$ProduitVue(
                p.refProduit, p.designation, p.prixVenteUnitaire, p.qteStock)
            from Produit p order by p.refProduit""")
    List<ProduitVue> lister();

    /** Atomique : deux lots enregistrés en même temps s'additionnent. Renvoie 0 si le stock deviendrait négatif. */
    @Modifying(flushAutomatically = true)
    @Query(nativeQuery = true, value = """
            update produit set qte_stock = qte_stock + :variation
            where ref_produit = :ref and qte_stock + :variation >= 0""")
    int varierStock(String ref, int variation);
}
