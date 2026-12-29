package ci.esatic.fabricore.maintenances;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public final class MaintenancesDto {
    private MaintenancesDto() {}

    static final int DUREE_MAX = 10_080;

    public record Intervenant(String matricule, String nom) {}

    public record PieceConsommee(String refPiece, String libelle, int quantite) {}

    /** supprimable : dirige l'atelier de la machine. modifiable : le dirige, ou fait partie des intervenants. */
    public record MaintenanceVue(String idMaintenance, LocalDate dateDebut,
                                 @JsonFormat(pattern = "HH:mm") LocalTime heureDebut, int duree,
                                 Maintenance.Statut statut, String idMachine, String designation, String numLigne,
                                 List<Intervenant> intervenants, List<PieceConsommee> pieces,
                                 boolean modifiable, boolean supprimable) {}

    public record PageMaintenances(List<MaintenanceVue> maintenances, int page, int pages, long total) {}

    /** autorisee : l'utilisateur peut y enregistrer une maintenance. */
    public record MachineChoix(String idMachine, String designation, String numLigne, boolean autorisee) {}

    public record PieceChoix(String refPiece, String libelle, int qteStock) {}

    public record Choix(List<MachineChoix> machines, List<Intervenant> operateurs, List<PieceChoix> pieces) {}

    /** interventions, minutes et piecesConsommees : maintenances commencées depuis le début du mois. */
    public record Synthese(long interventions, long minutes, long enCours, long planifiees, long piecesConsommees) {}

    public record PieceDemande(
            @NotBlank(message = "La pièce est obligatoire.") String refPiece,
            @NotNull(message = "La quantité est obligatoire.") @Min(value = 1, message = "Au moins 1 unité.")
            @Max(value = 10_000, message = "10 000 unités maximum.") Integer quantite) {}

    /** idMachine : lu à la création seulement. matricules : un opérateur qui enregistre y est ajouté d'office. */
    public record MaintenanceDemande(
            String idMachine,
            @NotNull(message = "La date de début est obligatoire.") LocalDate dateDebut,
            @NotNull(message = "L'heure de début est obligatoire.") LocalTime heureDebut,
            @NotNull(message = "La durée est obligatoire.") @Min(value = 1, message = "Au moins 1 minute.")
            @Max(value = DUREE_MAX, message = "10 080 minutes (7 jours) maximum.") Integer duree,
            List<@NotNull String> matricules,
            @Size(max = 100, message = "100 pièces différentes maximum.") List<@Valid @NotNull PieceDemande> pieces) {}
}
