package ci.esatic.fabricore.incidents;

import ci.esatic.fabricore.incidents.IncidentsDto.TypeVue;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface TypeIncidentRepository extends JpaRepository<TypeIncident, String> {
    @Query("""
            select new ci.esatic.fabricore.incidents.IncidentsDto$TypeVue(t.codeType, t.libelle,
                (select count(i) from Incident i where i.type = t and i.dateDeclaration >= :debutMois),
                (select count(i) from Incident i where i.type = t))
            from TypeIncident t order by t.codeType""")
    List<TypeVue> lister(LocalDate debutMois);
}
