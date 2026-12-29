package ci.esatic.fabricore.auth;

import ci.esatic.fabricore.personnel.Operateur;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;

@Entity
public class Utilisateur {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String login;
    private String motDePasse;
    private boolean administrateur;
    private int versionJeton;
    /** Absent uniquement pour un administrateur qui n'est pas un collaborateur enregistré. */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "matricule")
    private Operateur operateur;

    protected Utilisateur() {}

    public Utilisateur(String login, String motDePasse, boolean administrateur, Operateur operateur) {
        this.login = login;
        this.motDePasse = motDePasse;
        this.administrateur = administrateur;
        this.operateur = operateur;
    }

    public void changerLogin(String login) {
        this.login = login;
    }

    public void changerMotDePasse(String empreinte) {
        this.motDePasse = empreinte;
        this.versionJeton++;
    }

    public String getLogin() { return login; }
    public String getMotDePasse() { return motDePasse; }
    public boolean isAdministrateur() { return administrateur; }
    public int getVersionJeton() { return versionJeton; }
    public Operateur getOperateur() { return operateur; }
}
