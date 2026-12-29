package ci.esatic.fabricore.incidents;

import ci.esatic.fabricore.incidents.IncidentsDto.LotChoix;
import ci.esatic.fabricore.personnel.Operateur;
import ci.esatic.fabricore.production.LotProduction;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Limit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface IncidentRepository extends JpaRepository<Incident, String> {
    boolean existsByLot(LotProduction lot);

    boolean existsByType(TypeIncident type);

    boolean existsByDeclarant(Operateur declarant);

    long countByDateDeclarationBetween(LocalDate debut, LocalDate fin);

    @Query("select coalesce(sum(i.tempsArret), 0L) from Incident i where i.dateDeclaration between :debut and :fin")
    long tempsArret(LocalDate debut, LocalDate fin);

    @EntityGraph(attributePaths = {"type", "declarant", "lot.ligne"})
    @Query("""
            select i from Incident i
            where :codeType is null or i.type.codeType = :codeType
            order by i.dateDeclaration desc, length(i.numIncident) desc, i.numIncident desc""")
    Page<Incident> lister(String codeType, Pageable page);

    @Query("""
            select new ci.esatic.fabricore.incidents.IncidentsDto$LotChoix(
                l.idLot, l.ligne.numLigne, l.produit.refProduit, l.produit.designation)
            from LotProduction l
            where :numAtelier is null or l.ligne.atelier.numAtelier = :numAtelier
            order by l.dateProduction desc, length(l.idLot) desc, l.idLot desc""")
    List<LotChoix> lotsRecents(String numAtelier, Limit limite);

    @Query(nativeQuery = true, value = "select nextval('incident_numero')")
    long prochainNumero();
}
