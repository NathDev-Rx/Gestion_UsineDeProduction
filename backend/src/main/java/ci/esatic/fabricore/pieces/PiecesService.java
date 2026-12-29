package ci.esatic.fabricore.pieces;

import static ci.esatic.fabricore.commun.RegleMetierException.conflit;
import static ci.esatic.fabricore.commun.RegleMetierException.introuvable;

import ci.esatic.fabricore.fournisseurs.AchatRepository;
import ci.esatic.fabricore.fournisseurs.FournisseurRepository;
import ci.esatic.fabricore.maintenances.MaintenanceRepository;
import ci.esatic.fabricore.pieces.PiecesDto.*;
import jakarta.persistence.EntityManager;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
class PiecesService {
    private final PieceRepository pieces;
    private final NomenclatureRepository nomenclatures;
    private final MaintenanceRepository maintenances;
    private final AchatRepository achats;
    private final FournisseurRepository fournisseurs;
    private final EntityManager em;

    PiecesService(PieceRepository pieces, NomenclatureRepository nomenclatures, MaintenanceRepository maintenances,
                  AchatRepository achats, FournisseurRepository fournisseurs, EntityManager em) {
        this.pieces = pieces;
        this.nomenclatures = nomenclatures;
        this.maintenances = maintenances;
        this.achats = achats;
        this.fournisseurs = fournisseurs;
        this.em = em;
    }

    @Transactional(readOnly = true)
    List<PieceVue> lister() {
        return pieces.lister();
    }

    void creer(PieceCreation d) {
        if (pieces.existsById(d.refPiece())) {
            throw conflit("La pièce " + d.refPiece() + " existe déjà.");
        }
        em.persist(new Piece(d.refPiece(), d.libelle().strip(), d.prixUnitaireHT(), d.qteStock(), d.seuilAlerte()));
    }

    void modifier(String ref, PieceModification d) {
        piece(ref).modifier(d.libelle().strip(), d.prixUnitaireHT(), d.seuilAlerte());
        if (d.correctionStock() != null && pieces.varierStock(ref, d.correctionStock()) == 0) {
            throw conflit("Le stock de la pièce " + ref + " est insuffisant pour cette correction.");
        }
    }

    void supprimer(String ref) {
        Piece piece = piece(ref);
        List<Lien> utilisations = nomenclatures.utilisations(ref);
        if (!utilisations.isEmpty()) {
            throw conflit("La pièce " + ref + " entre dans la composition de "
                    + String.join(", ", utilisations.stream().map(Lien::refPiece).toList()) + " : retirez-la d'abord.");
        }
        if (maintenances.consomme(piece)) {
            throw conflit("La pièce " + ref + " a été consommée en maintenance : elle doit être conservée.");
        }
        if (achats.existsByPiece(piece)) {
            throw conflit("La pièce " + ref + " a un historique d'achats : elle doit être conservée.");
        }
        fournisseurs.findByPieces(piece).forEach(f -> f.getPieces().remove(piece));
        nomenclatures.deleteAll(nomenclatures.findByComposee(piece));
        pieces.delete(piece);
    }

    // --- Nomenclature (RG07)

    @Transactional(readOnly = true)
    NomenclatureVue nomenclature(String ref) {
        piece(ref);
        return new NomenclatureVue(nomenclatures.composants(ref), nomenclatures.utilisations(ref));
    }

    /** Ajoute le composant, ou change son nombre d'exemplaires s'il est déjà présent. */
    void definirComposant(String ref, String refComposant, int quantite) {
        nomenclatures.verrouiller();
        Piece composee = piece(ref);
        Piece composant = piece(refComposant);
        if (composee == composant) {
            throw conflit("Une pièce ne peut pas entrer dans sa propre composition.");
        }
        if (nomenclatures.contient(refComposant, ref)) {
            throw conflit("Boucle impossible : " + refComposant + " contient déjà " + ref + ".");
        }
        nomenclatures.findById(new Nomenclature.Cle(ref, refComposant)).ifPresentOrElse(
                n -> n.changerQuantite(quantite),
                () -> em.persist(new Nomenclature(composee, composant, quantite)));
    }

    void retirerComposant(String ref, String refComposant) {
        nomenclatures.delete(nomenclatures.findById(new Nomenclature.Cle(ref, refComposant))
                .orElseThrow(() -> introuvable(refComposant + " n'entre pas dans la composition de " + ref + ".")));
    }

    private Piece piece(String ref) {
        return pieces.findById(ref).orElseThrow(() -> introuvable("La pièce " + ref + " n'existe pas."));
    }
}
