package ci.esatic.fabricore.maintenances;

import ci.esatic.fabricore.ateliers.Machine;
import ci.esatic.fabricore.maintenances.MaintenancesDto.PieceChoix;
import ci.esatic.fabricore.personnel.Operateur;
import ci.esatic.fabricore.pieces.Piece;
import jakarta.persistence.LockModeType;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface MaintenanceRepository extends JpaRepository<Maintenance, String> {
    interface Compteurs {
        long getInterventions();
        long getMinutes();
        long getEnCours();
        long getPlanifiees();
    }

    boolean existsByMachine(Machine machine);

    boolean existsByIntervenants(Operateur intervenant);

    @Query("select count(m) > 0 from Maintenance m join m.consommations c where key(c) = :piece")
    boolean consomme(Piece piece);

    /** Verrouillée : la correction de stock se calcule à partir des anciennes quantités. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from Maintenance m where m.idMaintenance = :id")
    Optional<Maintenance> verrouiller(String id);

    @EntityGraph(attributePaths = "machine.ligne")
    @Query("""
            select m from Maintenance m
            where :idMachine is null or m.machine.idMachine = :idMachine
            order by m.dateDebut desc, m.heureDebut desc, length(m.idMaintenance) desc, m.idMaintenance desc""")
    Page<Maintenance> lister(String idMachine, Pageable page);

    @Query(nativeQuery = true, value = """
            select count(*) filter (where debut between :mois and :instant) as interventions,
                   coalesce(sum(duree) filter (where debut between :mois and :instant), 0) as minutes,
                   count(*) filter (where debut <= :instant and debut + duree * interval '1 minute' > :instant) as "enCours",
                   count(*) filter (where debut > :instant) as planifiees
            from (select date_debut + heure_debut as debut, duree from maintenance) m""")
    Compteurs compter(LocalDateTime mois, LocalDateTime instant);

    @Query(nativeQuery = true, value = """
            select coalesce(sum(c.qte_consommee), 0) from consommation c join maintenance m using (id_maintenance)
            where m.date_debut + m.heure_debut between :mois and :instant""")
    long piecesConsommees(LocalDateTime mois, LocalDateTime instant);

    @Query("select m from Machine m join fetch m.ligne l join fetch l.atelier order by m.idMachine")
    List<Machine> machines();

    @Query("""
            select new ci.esatic.fabricore.maintenances.MaintenancesDto$PieceChoix(p.refPiece, p.libelle, p.qteStock)
            from Piece p order by p.refPiece""")
    List<PieceChoix> pieces();

    @Query(nativeQuery = true, value = "select nextval('maintenance_numero')")
    long prochainNumero();
}
