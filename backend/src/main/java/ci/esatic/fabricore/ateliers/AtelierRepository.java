package ci.esatic.fabricore.ateliers;

import ci.esatic.fabricore.ateliers.AteliersDto.AtelierVue;
import ci.esatic.fabricore.ateliers.AteliersDto.ResponsablePossible;
import ci.esatic.fabricore.personnel.Operateur;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AtelierRepository extends JpaRepository<Atelier, String> {
    Optional<Atelier> findByResponsable(Operateur responsable);

    @Query("""
            select new ci.esatic.fabricore.ateliers.AteliersDto$AtelierVue(
                a.numAtelier, a.libelle, r.matricule, concat(r.nom, ' ', r.prenom),
                (select count(l) from LigneFabrication l where l.atelier = a),
                (select count(l) from LigneFabrication l where l.atelier = a and l.etat = ACTIVE),
                (select count(m) from Machine m where m.ligne.atelier = a))
            from Atelier a join a.responsable r
            order by a.numAtelier""")
    List<AtelierVue> lister();

    /** Un opérateur dirige au plus un atelier : ceux qui en dirigent déjà un sont exclus. */
    @Query("""
            select new ci.esatic.fabricore.ateliers.AteliersDto$ResponsablePossible(
                o.matricule, concat(o.nom, ' ', o.prenom))
            from Operateur o
            where not exists (select a from Atelier a where a.responsable = o)
            order by o.nom, o.prenom""")
    List<ResponsablePossible> responsablesPossibles();
}
