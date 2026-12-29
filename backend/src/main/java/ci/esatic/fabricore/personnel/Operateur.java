package ci.esatic.fabricore.personnel;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import java.time.LocalDate;

/** RG03. L'équipe sera mappée avec le module Gestion du personnel (US-03). */
@Entity
public class Operateur {
    @Id
    private String matricule;
    private String nom;
    private String prenom;
    private LocalDate dateEntree;

    protected Operateur() {}

    public String getMatricule() { return matricule; }
    public String getNom() { return nom; }
    public String getPrenom() { return prenom; }
    public LocalDate getDateEntree() { return dateEntree; }
    public String getNomComplet() { return nom + " " + prenom; }
}
