package ci.esatic.fabricore.ateliers;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** Contrats JSON du module. Les identifiants sont immuables : ignorés dans une modification. */
public final class AteliersDto {
    private AteliersDto() {}

    static final String CODE = "[A-Z0-9][A-Z0-9-]{0,19}";
    static final String CODE_MESSAGE = "20 caractères maximum : majuscules, chiffres et tirets.";

    public record AtelierVue(String numAtelier, String libelle, String matriculeResponsable, String nomResponsable,
                             long nbLignes, long nbLignesActives, long nbMachines) {}

    public record LigneVue(String numLigne, String libelle, int nbOperateurs, LigneFabrication.Etat etat,
                           String numAtelier, long nbMachines) {}

    public record MachineVue(String idMachine, String designation, Machine.Etat etat, String numLigne,
                             LocalDate derniereMaintenance) {}

    public record ResponsablePossible(String matricule, String nom) {}

    public record Synthese(long ateliers, long lignes, long lignesActives, long machines) {}

    public record AtelierModification(
            @NotBlank(message = "Le libellé est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String libelle,
            @NotBlank(message = "Le responsable est obligatoire (RG01).") String matriculeResponsable) {}

    public record AtelierCreation(
            @NotNull(message = "Le numéro est obligatoire.") @Pattern(regexp = CODE, message = CODE_MESSAGE)
            String numAtelier,
            @NotBlank(message = "Le libellé est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String libelle,
            @NotBlank(message = "Le responsable est obligatoire (RG01).") String matriculeResponsable) {}

    public record LigneModification(
            @NotBlank(message = "Le libellé est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String libelle,
            @NotNull(message = "Le nombre d'opérateurs est obligatoire.")
            @Min(value = 1, message = "Au moins 1 opérateur.") @Max(value = 500, message = "500 opérateurs maximum.")
            Integer nbOperateurs,
            @NotNull(message = "L'état est obligatoire.") LigneFabrication.Etat etat) {}

    public record LigneCreation(
            @NotNull(message = "Le numéro est obligatoire.") @Pattern(regexp = CODE, message = CODE_MESSAGE)
            String numLigne,
            @NotBlank(message = "Le libellé est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String libelle,
            @NotNull(message = "Le nombre d'opérateurs est obligatoire.")
            @Min(value = 1, message = "Au moins 1 opérateur.") @Max(value = 500, message = "500 opérateurs maximum.")
            Integer nbOperateurs,
            @NotNull(message = "L'état est obligatoire.") LigneFabrication.Etat etat) {}

    public record MachineCreation(
            @NotNull(message = "L'identifiant est obligatoire.") @Pattern(regexp = CODE, message = CODE_MESSAGE)
            String idMachine,
            @NotBlank(message = "La désignation est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String designation,
            @NotNull(message = "L'état est obligatoire.") Machine.Etat etat) {}

    /** numLigne permet de déplacer la machine : elle quitte alors son ancienne ligne (RG02). */
    public record MachineModification(
            @NotBlank(message = "La désignation est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String designation,
            @NotNull(message = "L'état est obligatoire.") Machine.Etat etat,
            @NotBlank(message = "La ligne est obligatoire (RG02).") String numLigne) {}
}
