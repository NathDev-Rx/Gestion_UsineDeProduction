package ci.esatic.fabricore.personnel;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public final class PersonnelDto {
    private PersonnelDto() {}

    static final String CODE = "[A-Z0-9][A-Z0-9-]{0,19}";
    static final String CODE_MESSAGE = "20 caractères maximum : majuscules, chiffres et tirets.";

    public record EquipeVue(String numEquipe, String libelle, String matriculeResponsable, String nomResponsable,
                            long effectif) {}

    /** equipeDirigee, atelierDirige et login valent null quand ils ne s'appliquent pas. */
    public record OperateurVue(String matricule, String nom, String prenom, LocalDate dateEntree, String numEquipe,
                               String equipeDirigee, String atelierDirige, String login) {}

    public record EquipeCreation(
            @NotNull(message = "Le numéro est obligatoire.") @Pattern(regexp = CODE, message = CODE_MESSAGE)
            String numEquipe,
            @NotBlank(message = "Le libellé est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String libelle) {}

    public record EquipeModification(
            @NotBlank(message = "Le libellé est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String libelle,
            String matriculeResponsable) {}

    public record OperateurCreation(
            @NotNull(message = "Le matricule est obligatoire.") @Pattern(regexp = CODE, message = CODE_MESSAGE)
            String matricule,
            @NotBlank(message = "Le nom est obligatoire.") @Size(max = 80, message = "80 caractères maximum.")
            String nom,
            @NotBlank(message = "Le prénom est obligatoire.") @Size(max = 80, message = "80 caractères maximum.")
            String prenom,
            @NotNull(message = "La date d'entrée est obligatoire.") LocalDate dateEntree,
            @NotBlank(message = "L'équipe est obligatoire (RG03).") String numEquipe) {}

    public record OperateurModification(
            @NotBlank(message = "Le nom est obligatoire.") @Size(max = 80, message = "80 caractères maximum.")
            String nom,
            @NotBlank(message = "Le prénom est obligatoire.") @Size(max = 80, message = "80 caractères maximum.")
            String prenom,
            @NotNull(message = "La date d'entrée est obligatoire.") LocalDate dateEntree,
            @NotBlank(message = "L'équipe est obligatoire (RG03).") String numEquipe) {}

    /** motDePasse : obligatoire à la création du compte, null ensuite pour le conserver. */
    public record CompteDemande(
            @NotNull(message = "L'identifiant est obligatoire.")
            @Pattern(regexp = "\\S{3,150}", message = "3 à 150 caractères, sans espace.")
            String login,
            @Size(min = 8, max = 72, message = "8 à 72 caractères.") String motDePasse) {}
}
