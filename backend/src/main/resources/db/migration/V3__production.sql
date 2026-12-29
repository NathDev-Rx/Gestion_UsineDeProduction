-- Production (RG04) : catalogue des produits finis, lots et ouvriers ayant œuvré sur chaque lot

CREATE TABLE produit (
    ref_produit         VARCHAR(20)    PRIMARY KEY,
    designation         VARCHAR(100)   NOT NULL,
    prix_vente_unitaire NUMERIC(14, 2) NOT NULL CHECK (prix_vente_unitaire >= 0),
    qte_stock           INTEGER        NOT NULL CHECK (qte_stock >= 0)
);

CREATE SEQUENCE lot_numero;

CREATE TABLE lot_production (
    id_lot          VARCHAR(20) PRIMARY KEY,
    date_production DATE        NOT NULL,
    quantite        INTEGER     NOT NULL CHECK (quantite > 0),
    num_ligne       VARCHAR(20) NOT NULL REFERENCES ligne_fabrication,
    ref_produit     VARCHAR(20) NOT NULL REFERENCES produit
);
CREATE INDEX idx_lot_date ON lot_production (date_production);
CREATE INDEX idx_lot_ligne ON lot_production (num_ligne);
CREATE INDEX idx_lot_produit ON lot_production (ref_produit);

-- Association « oeuvre » : au moins un ouvrier par lot, contrôlé par le service.
CREATE TABLE lot_ouvrier (
    id_lot    VARCHAR(20) REFERENCES lot_production,
    matricule VARCHAR(20) REFERENCES operateur,
    PRIMARY KEY (id_lot, matricule)
);
CREATE INDEX idx_lot_ouvrier_matricule ON lot_ouvrier (matricule);
