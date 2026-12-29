package ci.esatic.fabricore.commun;

import org.springframework.http.HttpStatus;

/** Erreur fonctionnelle dont le message est destiné à l'utilisateur. */
public class RegleMetierException extends RuntimeException {
    private final HttpStatus statut;

    private RegleMetierException(HttpStatus statut, String message) {
        super(message);
        this.statut = statut;
    }

    public static RegleMetierException introuvable(String message) {
        return new RegleMetierException(HttpStatus.NOT_FOUND, message);
    }

    public static RegleMetierException invalide(String message) {
        return new RegleMetierException(HttpStatus.BAD_REQUEST, message);
    }

    public static RegleMetierException conflit(String message) {
        return new RegleMetierException(HttpStatus.CONFLICT, message);
    }

    public static RegleMetierException interdit(String message) {
        return new RegleMetierException(HttpStatus.FORBIDDEN, message);
    }

    public static RegleMetierException nonAuthentifie(String message) {
        return new RegleMetierException(HttpStatus.UNAUTHORIZED, message);
    }

    public HttpStatus getStatut() {
        return statut;
    }
}
