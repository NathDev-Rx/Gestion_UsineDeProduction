package ci.esatic.fabricore.personnel;

import ci.esatic.fabricore.personnel.PersonnelDto.OperateurVue;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface OperateurRepository extends JpaRepository<Operateur, String> {
    boolean existsByEquipe(Equipe equipe);

    @Query("""
            select new ci.esatic.fabricore.personnel.PersonnelDto$OperateurVue(
                o.matricule, o.nom, o.prenom, o.dateEntree, o.equipe.numEquipe,
                e.numEquipe, a.numAtelier, u.login)
            from Operateur o
            left join Equipe e on e.responsable = o
            left join Atelier a on a.responsable = o
            left join Utilisateur u on u.operateur = o
            order by o.nom, o.prenom, o.matricule""")
    List<OperateurVue> lister();
}
