package ci.esatic.fabricore.commun;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Toutes les erreurs sortent au format RFC 9457, avec « erreurs » par champ pour la validation. */
@RestControllerAdvice
class GestionErreurs extends ResponseEntityExceptionHandler {

    @ExceptionHandler
    ProblemDetail regleMetier(RegleMetierException e) {
        return ProblemDetail.forStatusAndDetail(e.getStatut(), e.getMessage());
    }

    /** Filet de sécurité : deux saisies concurrentes ont passé les contrôles du service. */
    @ExceptionHandler
    ProblemDetail contrainteBase(DataIntegrityViolationException e) {
        logger.warn("Contrainte de base violée", e);
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
                "Opération refusée : doublon ou donnée encore utilisée. Actualisez puis réessayez.");
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException e, HttpHeaders headers, HttpStatusCode statut, WebRequest requete) {
        Map<String, String> erreurs = new LinkedHashMap<>();
        e.getBindingResult().getFieldErrors()
                .forEach(f -> erreurs.putIfAbsent(f.getField(), f.getDefaultMessage()));
        ProblemDetail corps = ProblemDetail.forStatusAndDetail(statut, "Certains champs sont invalides.");
        corps.setProperty("erreurs", erreurs);
        return handleExceptionInternal(e, corps, headers, statut, requete);
    }
}
