-- Le profil « responsable d'atelier » se déduit désormais de l'atelier dirigé : une seule source de vérité.
ALTER TABLE utilisateur ADD COLUMN administrateur BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE utilisateur SET administrateur = (role = 'ADMIN');
ALTER TABLE utilisateur DROP COLUMN role;
ALTER TABLE utilisateur ADD CONSTRAINT utilisateur_lie_a_un_operateur
    CHECK (administrateur OR matricule IS NOT NULL);

-- Incrémentée à chaque changement de mot de passe : les jetons déjà émis cessent d'être valables.
ALTER TABLE utilisateur ADD COLUMN version_jeton INTEGER NOT NULL DEFAULT 0;
