package ci.esatic.fabricore.incidents;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
public class TypeIncident {
    @Id
    private String codeType;
    private String libelle;

    protected TypeIncident() {}

    TypeIncident(String codeType, String libelle) {
        this.codeType = codeType;
        this.libelle = libelle;
    }

    void renommer(String libelle) {
        this.libelle = libelle;
    }

    public String getCodeType() { return codeType; }
    public String getLibelle() { return libelle; }
}
