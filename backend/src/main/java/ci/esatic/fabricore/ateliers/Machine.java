package ci.esatic.fabricore.ateliers;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

@Entity
public class Machine {
    public enum Etat { EN_SERVICE, REVISION, EN_PANNE }

    @Id
    private String idMachine;
    private String designation;
    @Enumerated(EnumType.STRING)
    private Etat etat;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "num_ligne")
    private LigneFabrication ligne;

    protected Machine() {}

    Machine(String idMachine, String designation, Etat etat, LigneFabrication ligne) {
        this.idMachine = idMachine;
        modifier(designation, etat, ligne);
    }

    void modifier(String designation, Etat etat, LigneFabrication ligne) {
        this.designation = designation;
        this.etat = etat;
        this.ligne = ligne;
    }

    public String getIdMachine() { return idMachine; }
    public String getDesignation() { return designation; }
    public Etat getEtat() { return etat; }
    public LigneFabrication getLigne() { return ligne; }
}
