-- Pièces détachées et nomenclature (RG07)

CREATE TABLE piece (
    ref_piece        VARCHAR(20)    PRIMARY KEY,
    libelle          VARCHAR(100)   NOT NULL,
    prix_unitaire_ht NUMERIC(14, 2) NOT NULL CHECK (prix_unitaire_ht >= 0),
    qte_stock        INTEGER        NOT NULL CHECK (qte_stock >= 0),
    -- La pièce est en alerte quand son stock passe sous ce seuil ; 0 = jamais.
    seuil_alerte     INTEGER        NOT NULL DEFAULT 0 CHECK (seuil_alerte >= 0)
);

-- « composee » contient « quantite » exemplaires de « composant ». L'absence de boucle est contrôlée par le service.
CREATE TABLE nomenclature (
    composee  VARCHAR(20) REFERENCES piece,
    composant VARCHAR(20) REFERENCES piece,
    quantite  INTEGER NOT NULL CHECK (quantite > 0),
    PRIMARY KEY (composee, composant),
    CHECK (composee <> composant)
);
CREATE INDEX idx_nomenclature_composant ON nomenclature (composant);
