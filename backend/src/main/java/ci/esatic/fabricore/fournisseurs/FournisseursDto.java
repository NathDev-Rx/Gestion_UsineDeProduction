package ci.esatic.fabricore.fournisseurs;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class FournisseursDto {
    private FournisseursDto() {}

    static final String TELEPHONE = "\\+?[0-9][0-9 .()-]{6,23}";

    /** dernierPrix et dernierAchat : null si la pièce n'a jamais été achetée à ce fournisseur. */
    public record PieceFournie(String refPiece, String libelle, BigDecimal dernierPrix, LocalDate dernierAchat) {}

    public record FournisseurVue(String codeFournisseur, String raisonSociale, String adresse, String telephone,
                                 List<PieceFournie> pieces) {}

    public record PieceChoix(String refPiece, String libelle) {}

    public record AchatVue(Long idAchat, LocalDate dateAchat, BigDecimal prixAchat, int quantite,
                           String codeFournisseur, String raisonSociale, String refPiece, String libelle) {}

    public record PageAchats(List<AchatVue> achats, int page, int pages, long total) {}

    /** Achats du mois en cours. */
    public record Synthese(long achats, long unites, BigDecimal depenses) {}

    public record FournisseurCreation(
            @NotNull(message = "Le code est obligatoire.")
            @Pattern(regexp = "[A-Z0-9][A-Z0-9-]{0,19}", message = "20 caractères maximum : majuscules, chiffres et tirets.")
            String codeFournisseur,
            @NotBlank(message = "La raison sociale est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String raisonSociale,
            @NotBlank(message = "L'adresse est obligatoire.") @Size(max = 200, message = "200 caractères maximum.")
            String adresse,
            @NotBlank(message = "Le téléphone est obligatoire.") @Pattern(regexp = TELEPHONE, message = "Numéro de téléphone invalide.")
            String telephone) {}

    public record FournisseurModification(
            @NotBlank(message = "La raison sociale est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String raisonSociale,
            @NotBlank(message = "L'adresse est obligatoire.") @Size(max = 200, message = "200 caractères maximum.")
            String adresse,
            @NotBlank(message = "Le téléphone est obligatoire.") @Pattern(regexp = TELEPHONE, message = "Numéro de téléphone invalide.")
            String telephone) {}

    /** La liste complète des pièces que le fournisseur peut livrer. */
    public record PiecesFournies(@NotNull(message = "La liste des pièces est obligatoire.") List<@NotNull String> refs) {}

    /** codeFournisseur et refPiece : lus à la création seulement. */
    public record AchatDemande(
            String codeFournisseur,
            String refPiece,
            @NotNull(message = "La date d'achat est obligatoire.")
            @PastOrPresent(message = "La date ne peut pas être dans le futur.") LocalDate dateAchat,
            @NotNull(message = "Le prix d'achat est obligatoire.")
            @DecimalMin(value = "0", inclusive = false, message = "Le prix doit être supérieur à 0.")
            @Digits(integer = 12, fraction = 2, message = "Prix invalide.") BigDecimal prixAchat,
            @NotNull(message = "La quantité est obligatoire.") @Min(value = 1, message = "Au moins 1 unité.")
            @Max(value = 1_000_000, message = "1 000 000 maximum.") Integer quantite) {}
}
