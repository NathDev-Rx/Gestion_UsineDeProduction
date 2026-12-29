package ci.esatic.fabricore.ateliers;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface MachineRepository extends JpaRepository<Machine, String> {
    boolean existsByLigne(LigneFabrication ligne);

    List<Machine> findByLigneOrderByIdMachine(LigneFabrication ligne);
}
