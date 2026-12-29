package ci.esatic.fabricore.maintenances;

import ci.esatic.fabricore.ateliers.Machine;
import ci.esatic.fabricore.personnel.Operateur;
import ci.esatic.fabricore.pieces.Piece;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapKeyJoinColumn;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.hibernate.annotations.BatchSize;

/** RG06. La machine est définitive. */
@Entity
public class Maintenance {
    /** Déduit de la date, de l'heure et de la durée : jamais saisi ni stocké. */
    public enum Statut { PLANIFIEE, EN_COURS, CLOTUREE }

    @Id
    private String idMaintenance;
    private LocalDate dateDebut;
    private LocalTime heureDebut;
    /** En minutes. */
    private int duree;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_machine")
    private Machine machine;
    @ManyToMany
    @JoinTable(name = "maintenance_intervenant", joinColumns = @JoinColumn(name = "id_maintenance"),
            inverseJoinColumns = @JoinColumn(name = "matricule"))
    @BatchSize(size = 50)
    private Set<Operateur> intervenants = new HashSet<>();
    /** Classe d'association Consommation : pièce → quantité consommée. */
    @ElementCollection
    @CollectionTable(name = "consommation", joinColumns = @JoinColumn(name = "id_maintenance"))
    @MapKeyJoinColumn(name = "ref_piece")
    @Column(name = "qte_consommee")
    @BatchSize(size = 50)
    private Map<Piece, Integer> consommations = new HashMap<>();

    protected Maintenance() {}

    Maintenance(String idMaintenance, Machine machine) {
        this.idMaintenance = idMaintenance;
        this.machine = machine;
    }

    void modifier(LocalDate dateDebut, LocalTime heureDebut, int duree, Set<Operateur> intervenants,
                  Map<Piece, Integer> consommations) {
        this.dateDebut = dateDebut;
        this.heureDebut = heureDebut;
        this.duree = duree;
        this.intervenants.retainAll(intervenants);
        this.intervenants.addAll(intervenants);
        this.consommations.keySet().retainAll(consommations.keySet());
        this.consommations.putAll(consommations);
    }

    Statut statut(LocalDateTime instant) {
        LocalDateTime debut = dateDebut.atTime(heureDebut);
        return instant.isBefore(debut) ? Statut.PLANIFIEE
                : instant.isBefore(debut.plusMinutes(duree)) ? Statut.EN_COURS : Statut.CLOTUREE;
    }

    public String getIdMaintenance() { return idMaintenance; }
    public LocalDate getDateDebut() { return dateDebut; }
    public LocalTime getHeureDebut() { return heureDebut; }
    public int getDuree() { return duree; }
    public Machine getMachine() { return machine; }
    public Set<Operateur> getIntervenants() { return intervenants; }
    public Map<Piece, Integer> getConsommations() { return consommations; }
}
