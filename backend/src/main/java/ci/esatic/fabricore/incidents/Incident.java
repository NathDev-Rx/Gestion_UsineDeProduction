package ci.esatic.fabricore.incidents;

import ci.esatic.fabricore.personnel.Operateur;
import ci.esatic.fabricore.production.LotProduction;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.time.LocalDate;

/** RG05 : rattaché à un et un seul lot, définitif comme le déclarant et la date. */
@Entity
public class Incident {
    public enum Statut { OUVERT, SUIVI, RESOLU }

    @Id
    private String numIncident;
    /** En minutes. */
    private int tempsArret;
    private String observations;
    @Enumerated(EnumType.STRING)
    private Statut statut;
    private LocalDate dateDeclaration;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_lot")
    private LotProduction lot;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "code_type")
    private TypeIncident type;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "declarant")
    private Operateur declarant;

    protected Incident() {}

    Incident(String numIncident, LotProduction lot, Operateur declarant, LocalDate dateDeclaration,
             TypeIncident type, int tempsArret, String observations) {
        this.numIncident = numIncident;
        this.lot = lot;
        this.declarant = declarant;
        this.dateDeclaration = dateDeclaration;
        modifier(type, tempsArret, observations, Statut.OUVERT);
    }

    void modifier(TypeIncident type, int tempsArret, String observations, Statut statut) {
        this.type = type;
        this.tempsArret = tempsArret;
        this.observations = observations;
        this.statut = statut;
    }

    public String getNumIncident() { return numIncident; }
    public int getTempsArret() { return tempsArret; }
    public String getObservations() { return observations; }
    public Statut getStatut() { return statut; }
    public LocalDate getDateDeclaration() { return dateDeclaration; }
    public LotProduction getLot() { return lot; }
    public TypeIncident getType() { return type; }
    public Operateur getDeclarant() { return declarant; }
}
