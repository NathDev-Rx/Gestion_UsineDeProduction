package ci.esatic.fabricore.incidents;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

public final class IncidentsDto {
    private IncidentsDto() {}

    static final int ARRET_MAX = 43_200; // 30 jours

    public record TypeVue(String codeType, String libelle, long casMois, long casTotal) {}

    public record LotChoix(String idLot, String numLigne, String refProduit, String designation) {}

    /** modifiable : l'utilisateur dirige l'atelier où le lot a été produit. */
    public record IncidentVue(String numIncident, LocalDate dateDeclaration, int tempsArret, String observations,
                              Incident.Statut statut, String idLot, String numLigne, String codeType,
                              String libelleType, String matricule, String nomDeclarant, boolean modifiable) {}

    public record PageIncidents(List<IncidentVue> incidents, int page, int pages, long total) {}

    /** incidentsPrecedents : même période du mois précédent (du 1er au même jour). */
    public record Synthese(long incidents, long incidentsPrecedents, long tempsArret) {}

    public record TypeCreation(
            @NotNull(message = "Le code est obligatoire.")
            @Pattern(regexp = "[A-Z0-9][A-Z0-9-]{0,19}", message = "20 caractères maximum : majuscules, chiffres et tirets.")
            String codeType,
            @NotBlank(message = "Le libellé est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String libelle) {}

    public record TypeModification(
            @NotBlank(message = "Le libellé est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String libelle) {}

    public record IncidentCreation(
            @NotBlank(message = "Le lot est obligatoire (RG05).") String idLot,
            @NotBlank(message = "Le type d'incident est obligatoire.") String codeType,
            @NotNull(message = "Le temps d'arrêt est obligatoire.") @Min(value = 1, message = "Au moins 1 minute.")
            @Max(value = ARRET_MAX, message = "43 200 minutes (30 jours) maximum.") Integer tempsArret,
            @Size(max = 500, message = "500 caractères maximum.") String observations) {}

    public record IncidentModification(
            @NotBlank(message = "Le type d'incident est obligatoire.") String codeType,
            @NotNull(message = "Le temps d'arrêt est obligatoire.") @Min(value = 1, message = "Au moins 1 minute.")
            @Max(value = ARRET_MAX, message = "43 200 minutes (30 jours) maximum.") Integer tempsArret,
            @Size(max = 500, message = "500 caractères maximum.") String observations,
            @NotNull(message = "Le statut est obligatoire.") Incident.Statut statut) {}
}
