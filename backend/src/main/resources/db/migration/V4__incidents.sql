-- Incidents (RG05) : chaque incident concerne un et un seul lot et possède un type

CREATE TABLE type_incident (
    code_type VARCHAR(20)  PRIMARY KEY,
    libelle   VARCHAR(100) NOT NULL
);

CREATE SEQUENCE incident_numero;

CREATE TABLE incident (
    num_incident     VARCHAR(20) PRIMARY KEY,
    temps_arret      INTEGER     NOT NULL CHECK (temps_arret > 0), -- minutes
    observations     VARCHAR(500),
    statut           VARCHAR(20) NOT NULL DEFAULT 'OUVERT' CHECK (statut IN ('OUVERT', 'SUIVI', 'RESOLU')),
    date_declaration DATE        NOT NULL,
    id_lot           VARCHAR(20) NOT NULL REFERENCES lot_production,
    code_type        VARCHAR(20) NOT NULL REFERENCES type_incident,
    declarant        VARCHAR(20) NOT NULL REFERENCES operateur
);
CREATE INDEX idx_incident_date ON incident (date_declaration);
CREATE INDEX idx_incident_lot ON incident (id_lot);
CREATE INDEX idx_incident_type ON incident (code_type);
CREATE INDEX idx_incident_declarant ON incident (declarant);
