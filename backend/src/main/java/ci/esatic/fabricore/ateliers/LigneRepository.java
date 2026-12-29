package ci.esatic.fabricore.ateliers;

import ci.esatic.fabricore.ateliers.AteliersDto.LigneVue;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface LigneRepository extends JpaRepository<LigneFabrication, String> {
    boolean existsByAtelier(Atelier atelier);

    long countByEtat(LigneFabrication.Etat etat);

    @Query("""
            select new ci.esatic.fabricore.ateliers.AteliersDto$LigneVue(
                l.numLigne, l.libelle, l.nbOperateurs, l.etat, l.atelier.numAtelier,
                (select count(m) from Machine m where m.ligne = l))
            from LigneFabrication l
            where l.atelier.numAtelier = :numAtelier
            order by l.numLigne""")
    List<LigneVue> lister(String numAtelier);
}
