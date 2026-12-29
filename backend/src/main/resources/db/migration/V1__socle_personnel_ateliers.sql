-- Socle : personnel (RG03), ateliers (RG01), lignes et machines (RG02), comptes (US-01)

CREATE TABLE equipe (
    num_equipe  VARCHAR(20)  PRIMARY KEY,
    libelle     VARCHAR(100) NOT NULL,
    -- Nullable : une équipe existe avant ses opérateurs, le responsable est désigné ensuite.
    -- UNIQUE : un opérateur dirige au plus une équipe (0..1).
    responsable VARCHAR(20)  UNIQUE
);

CREATE TABLE operateur (
    matricule   VARCHAR(20)  PRIMARY KEY,
    nom         VARCHAR(80)  NOT NULL,
    prenom      VARCHAR(80)  NOT NULL,
    date_entree DATE         NOT NULL,
    num_equipe  VARCHAR(20)  NOT NULL REFERENCES equipe
);
CREATE INDEX idx_operateur_equipe ON operateur (num_equipe);

ALTER TABLE equipe
    ADD CONSTRAINT fk_equipe_responsable FOREIGN KEY (responsable) REFERENCES operateur;

CREATE TABLE atelier (
    num_atelier VARCHAR(20)  PRIMARY KEY,
    libelle     VARCHAR(100) NOT NULL,
    -- RG01 : un seul responsable, qui dirige au plus un atelier.
    responsable VARCHAR(20)  NOT NULL UNIQUE REFERENCES operateur
);

CREATE TABLE ligne_fabrication (
    num_ligne     VARCHAR(20)  PRIMARY KEY,
    libelle       VARCHAR(100) NOT NULL,
    nb_operateurs INTEGER      NOT NULL CHECK (nb_operateurs > 0),
    etat          VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE'
                  CHECK (etat IN ('ACTIVE', 'INCIDENT', 'MAINTENANCE')),
    num_atelier   VARCHAR(20)  NOT NULL REFERENCES atelier
);
CREATE INDEX idx_ligne_atelier ON ligne_fabrication (num_atelier);

CREATE TABLE machine (
    id_machine  VARCHAR(20)  PRIMARY KEY,
    designation VARCHAR(100) NOT NULL,
    etat        VARCHAR(20)  NOT NULL DEFAULT 'EN_SERVICE'
                CHECK (etat IN ('EN_SERVICE', 'REVISION', 'EN_PANNE')),
    -- RG02 : une machine appartient à une et une seule ligne.
    num_ligne   VARCHAR(20)  NOT NULL REFERENCES ligne_fabrication
);
CREATE INDEX idx_machine_ligne ON machine (num_ligne);

CREATE TABLE utilisateur (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    login        VARCHAR(150) NOT NULL UNIQUE CHECK (login = lower(login)),
    mot_de_passe VARCHAR(100) NOT NULL,
    role         VARCHAR(30)  NOT NULL CHECK (role IN ('ADMIN', 'RESPONSABLE_ATELIER', 'OPERATEUR')),
    matricule    VARCHAR(20)  UNIQUE REFERENCES operateur,
    -- Seul l'administrateur peut ne pas être un collaborateur enregistré.
    CHECK (role = 'ADMIN' OR matricule IS NOT NULL)
);
