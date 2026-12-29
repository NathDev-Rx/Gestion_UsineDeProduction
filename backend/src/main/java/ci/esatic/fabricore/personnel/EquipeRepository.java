package ci.esatic.fabricore.personnel;

import ci.esatic.fabricore.personnel.PersonnelDto.EquipeVue;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface EquipeRepository extends JpaRepository<Equipe, String> {
    Optional<Equipe> findByResponsable(Operateur responsable);

    @Query("""
            select new ci.esatic.fabricore.personnel.PersonnelDto$EquipeVue(
                e.numEquipe, e.libelle, r.matricule, case when r is null then null else concat(r.nom, ' ', r.prenom) end,
                (select count(o) from Operateur o where o.equipe = e))
            from Equipe e left join e.responsable r
            order by e.numEquipe""")
    List<EquipeVue> lister();
}
