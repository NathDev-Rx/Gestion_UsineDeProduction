package ci.esatic.fabricore.personnel;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.time.LocalDate;

/** RG03 : un opérateur appartient à une et une seule équipe. */
@Entity
public class Operateur {
    @Id
    private String matricule;
    private String nom;
    private String prenom;
    private LocalDate dateEntree;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "num_equipe")
    private Equipe equipe;

    protected Operateur() {}

    Operateur(String matricule, String nom, String prenom, LocalDate dateEntree, Equipe equipe) {
        this.matricule = matricule;
        modifier(nom, prenom, dateEntree, equipe);
    }

    void modifier(String nom, String prenom, LocalDate dateEntree, Equipe equipe) {
        this.nom = nom;
        this.prenom = prenom;
        this.dateEntree = dateEntree;
        this.equipe = equipe;
    }

    public String getMatricule() { return matricule; }
    public String getNom() { return nom; }
    public String getPrenom() { return prenom; }
    public LocalDate getDateEntree() { return dateEntree; }
    public Equipe getEquipe() { return equipe; }
    public String getNomComplet() { return nom + " " + prenom; }
}
