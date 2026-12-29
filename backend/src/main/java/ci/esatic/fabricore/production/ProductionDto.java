package ci.esatic.fabricore.production;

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

public final class ProductionDto {
    private ProductionDto() {}

    static final int QUANTITE_MAX = 1_000_000;

    public record ProduitVue(String refProduit, String designation, BigDecimal prixVenteUnitaire, int qteStock) {}

    public record OuvrierVue(String matricule, String nom) {}

    public record LigneChoix(String numLigne, String libelle) {}

    /** modifiable : l'utilisateur dirige l'atelier de la ligne. */
    public record LotVue(String idLot, LocalDate dateProduction, int quantite, String numLigne, String numAtelier,
                         String refProduit, String designation, List<OuvrierVue> ouvriers, boolean modifiable) {}

    public record PageLots(List<LotVue> lots, int page, int pages, long total) {}

    /** Ce que l'utilisateur peut choisir dans le formulaire. ouvriers est vide pour un opérateur. */
    public record Choix(List<LigneChoix> lignes, List<OuvrierVue> ouvriers) {}

    public record Synthese(long lotsJour, long lotsSemaine, long quantiteSemaine) {}

    public record ProduitCreation(
            @NotNull(message = "La référence est obligatoire.")
            @Pattern(regexp = "[A-Z0-9][A-Z0-9-]{0,19}", message = "20 caractères maximum : majuscules, chiffres et tirets.")
            String refProduit,
            @NotBlank(message = "La désignation est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String designation,
            @NotNull(message = "Le prix est obligatoire.") @DecimalMin(value = "0", message = "Le prix ne peut pas être négatif.")
            @Digits(integer = 12, fraction = 2, message = "Prix invalide.")
            BigDecimal prixVenteUnitaire,
            @NotNull(message = "Le stock est obligatoire.") @Min(value = 0, message = "Le stock ne peut pas être négatif.")
            @Max(value = QUANTITE_MAX, message = "1 000 000 maximum.")
            Integer qteStock) {}

    /** correctionStock : écart à appliquer (inventaire, sortie), et non le nouveau stock. */
    public record ProduitModification(
            @NotBlank(message = "La désignation est obligatoire.") @Size(max = 100, message = "100 caractères maximum.")
            String designation,
            @NotNull(message = "Le prix est obligatoire.") @DecimalMin(value = "0", message = "Le prix ne peut pas être négatif.")
            @Digits(integer = 12, fraction = 2, message = "Prix invalide.")
            BigDecimal prixVenteUnitaire,
            @Min(value = -QUANTITE_MAX, message = "Correction trop grande.")
            @Max(value = QUANTITE_MAX, message = "Correction trop grande.")
            Integer correctionStock) {}

    /** matricules : ignoré pour un opérateur, qui est inscrit d'office sur le lot qu'il enregistre. */
    public record LotCreation(
            @NotBlank(message = "La ligne est obligatoire.") String numLigne,
            @NotBlank(message = "Le produit est obligatoire.") String refProduit,
            @NotNull(message = "La date de production est obligatoire.")
            @PastOrPresent(message = "La date ne peut pas être dans le futur.") LocalDate dateProduction,
            @NotNull(message = "La quantité est obligatoire.") @Min(value = 1, message = "Au moins 1 unité.")
            @Max(value = QUANTITE_MAX, message = "1 000 000 maximum.") Integer quantite,
            List<@NotNull String> matricules) {}

    public record LotModification(
            @NotNull(message = "La date de production est obligatoire.")
            @PastOrPresent(message = "La date ne peut pas être dans le futur.") LocalDate dateProduction,
            @NotNull(message = "La quantité est obligatoire.") @Min(value = 1, message = "Au moins 1 unité.")
            @Max(value = QUANTITE_MAX, message = "1 000 000 maximum.") Integer quantite,
            List<@NotNull String> matricules) {}
}
