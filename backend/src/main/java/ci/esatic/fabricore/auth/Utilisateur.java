package ci.esatic.fabricore.auth;

import ci.esatic.fabricore.personnel.Operateur;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
    @Enumerated(EnumType.STRING)
    private Role role;
    /** Absent uniquement pour un administrateur qui n'est pas un collaborateur enregistré. */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "matricule")
    private Operateur operateur;

    protected Utilisateur() {}

    public Utilisateur(String login, String motDePasse, Role role, Operateur operateur) {
        this.login = login;
        this.motDePasse = motDePasse;
        this.role = role;
        this.operateur = operateur;
    }

    public String getLogin() { return login; }
    public String getMotDePasse() { return motDePasse; }
    public Role getRole() { return role; }
    public Operateur getOperateur() { return operateur; }
}
