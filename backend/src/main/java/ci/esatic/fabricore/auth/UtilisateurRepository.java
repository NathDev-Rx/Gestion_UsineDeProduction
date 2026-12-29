package ci.esatic.fabricore.auth;

import ci.esatic.fabricore.personnel.Operateur;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UtilisateurRepository extends JpaRepository<Utilisateur, Long> {
    @EntityGraph(attributePaths = "operateur")
    Optional<Utilisateur> findByLogin(String login);

    Optional<Utilisateur> findByOperateur(Operateur operateur);
}
