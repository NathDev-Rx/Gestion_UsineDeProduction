package ci.esatic.fabricore.personnel;

import ci.esatic.fabricore.commun.RegleMetierException;
import ci.esatic.fabricore.personnel.PersonnelDto.OperateurVue;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface OperateurRepository extends JpaRepository<Operateur, String> {
    boolean existsByEquipe(Equipe equipe);

    /** Refuse la demande entière si un matricule est inconnu. */
    default Set<Operateur> trouverTous(Set<String> matricules) {
        Set<Operateur> trouves = new HashSet<>(findAllById(matricules));
        Set<String> inconnus = new HashSet<>(matricules);
        trouves.forEach(o -> inconnus.remove(o.getMatricule()));
        if (!inconnus.isEmpty()) {
            throw RegleMetierException.introuvable("Matricule introuvable : " + String.join(", ", inconnus) + ".");
        }
        return trouves;
    }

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
