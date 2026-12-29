package ci.esatic.fabricore.pieces;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public final class PiecesDto {
    private PiecesDto() {}

    static final int QUANTITE_MAX = 1_000_000;

    public record PieceVue(String refPiece, String libelle, BigDecimal prixUnitaireHT, int qteStock, int seuilAlerte,
                           long nbComposants) {}

    /** quantite : exemplaires du composant dans la pièce composée. */
    public record Lien(String refPiece, String libelle, BigDecimal prixUnitaireHT, int quantite) {}

    /** composants : ce que la pièce contient. utilisations : les pièces qui la contiennent. */
    public record NomenclatureVue(List<Lien> composants, List<Lien> utilisations) {}

    public record PieceCreation(
            @NotNull(message = "La référence est obligatoire.")
            @Pattern(regexp = "[A-Z0-9][A-Z0-9-]{0,19}", message = "20 caractères maximum : majuscules, chiffres et tirets.")
            String refPiece,
            @NotBlank(message = "Le libellé est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String libelle,
            @NotNull(message = "Le prix est obligatoire.") @DecimalMin(value = "0", message = "Le prix ne peut pas être négatif.")
            @Digits(integer = 12, fraction = 2, message = "Prix invalide.")
            BigDecimal prixUnitaireHT,
            @NotNull(message = "Le stock est obligatoire.") @Min(value = 0, message = "Le stock ne peut pas être négatif.")
            @Max(value = QUANTITE_MAX, message = "1 000 000 maximum.")
            Integer qteStock,
            @NotNull(message = "Le seuil est obligatoire.") @Min(value = 0, message = "Le seuil ne peut pas être négatif.")
            @Max(value = QUANTITE_MAX, message = "1 000 000 maximum.")
            Integer seuilAlerte) {}

    /** correctionStock : écart à appliquer, et non le nouveau stock. */
    public record PieceModification(
            @NotBlank(message = "Le libellé est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String libelle,
            @NotNull(message = "Le prix est obligatoire.") @DecimalMin(value = "0", message = "Le prix ne peut pas être négatif.")
            @Digits(integer = 12, fraction = 2, message = "Prix invalide.")
            BigDecimal prixUnitaireHT,
            @NotNull(message = "Le seuil est obligatoire.") @Min(value = 0, message = "Le seuil ne peut pas être négatif.")
            @Max(value = QUANTITE_MAX, message = "1 000 000 maximum.")
            Integer seuilAlerte,
            @Min(value = -QUANTITE_MAX, message = "Correction trop grande.")
            @Max(value = QUANTITE_MAX, message = "Correction trop grande.")
            Integer correctionStock) {}

    public record ComposantDemande(
            @NotNull(message = "Le nombre d'exemplaires est obligatoire.") @Min(value = 1, message = "Au moins 1 exemplaire.")
            @Max(value = 10_000, message = "10 000 exemplaires maximum.")
            Integer quantite) {}
}
