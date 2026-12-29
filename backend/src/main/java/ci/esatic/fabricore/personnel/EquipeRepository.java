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

    @Query("""
            select new ci.esatic.fabricore.personnel.MonEquipeController$Membre(o.matricule, concat(o.nom, ' ', o.prenom))
            from Operateur o where o.equipe = :equipe
            order by o.nom, o.prenom, o.matricule""")
    List<MonEquipeController.Membre> membres(Equipe equipe);

    @Query("""
            select new ci.esatic.fabricore.personnel.MonEquipeController$LigneConsultee(
                l.numLigne, l.libelle, l.nbOperateurs, l.etat, a.numAtelier, a.libelle)
            from LigneFabrication l join l.atelier a
            order by a.numAtelier, l.numLigne""")
    List<MonEquipeController.LigneConsultee> lignes();
}
