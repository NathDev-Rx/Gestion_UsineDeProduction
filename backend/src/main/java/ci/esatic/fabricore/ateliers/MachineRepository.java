package ci.esatic.fabricore.ateliers;

import ci.esatic.fabricore.ateliers.AteliersDto.MachineVue;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface MachineRepository extends JpaRepository<Machine, String> {
    boolean existsByLigne(LigneFabrication ligne);

    @Query("""
            select new ci.esatic.fabricore.ateliers.AteliersDto$MachineVue(
                m.idMachine, m.designation, m.etat, m.ligne.numLigne,
                (select max(t.dateDebut) from Maintenance t where t.machine = m and t.dateDebut <= :jour))
            from Machine m where m.ligne = :ligne order by m.idMachine""")
    List<MachineVue> lister(LigneFabrication ligne, LocalDate jour);
}
