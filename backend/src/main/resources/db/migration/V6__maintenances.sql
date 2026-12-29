-- Maintenances (RG06) : une machine, un ou plusieurs intervenants, des pièces éventuellement consommées

CREATE SEQUENCE maintenance_numero;

CREATE TABLE maintenance (
    id_maintenance VARCHAR(20) PRIMARY KEY,
    date_debut     DATE        NOT NULL,
    heure_debut    TIME        NOT NULL,
    duree          INTEGER     NOT NULL CHECK (duree > 0), -- minutes
    id_machine     VARCHAR(20) NOT NULL REFERENCES machine
);
CREATE INDEX idx_maintenance_date ON maintenance (date_debut);
CREATE INDEX idx_maintenance_machine ON maintenance (id_machine);

-- Association « effectue » : au moins un intervenant, contrôlé par le service.
CREATE TABLE maintenance_intervenant (
    id_maintenance VARCHAR(20) REFERENCES maintenance,
    matricule      VARCHAR(20) REFERENCES operateur,
    PRIMARY KEY (id_maintenance, matricule)
);
CREATE INDEX idx_maintenance_intervenant_matricule ON maintenance_intervenant (matricule);

CREATE TABLE consommation (
    id_maintenance VARCHAR(20) REFERENCES maintenance,
    ref_piece      VARCHAR(20) REFERENCES piece,
    qte_consommee  INTEGER NOT NULL CHECK (qte_consommee > 0),
    PRIMARY KEY (id_maintenance, ref_piece)
);
CREATE INDEX idx_consommation_piece ON consommation (ref_piece);
