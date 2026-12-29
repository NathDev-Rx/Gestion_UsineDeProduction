-- Jeu de démonstration (profil Spring « demo » uniquement), repris des maquettes.
-- Mot de passe de tous les comptes : fabricore

INSERT INTO equipe (num_equipe, libelle) VALUES
('EQ-01', 'Équipe Assemblage'),
('EQ-02', 'Équipe Usinage'),
('EQ-03', 'Équipe Thermique & Conditionnement');

INSERT INTO operateur (matricule, nom, prenom, date_entree, num_equipe) VALUES
('OP-001', 'Kassamba', 'B. Idriss', '2019-03-04', 'EQ-01'),
('OP-002', 'Koné', 'Moussa', '2018-09-17', 'EQ-02'),
('OP-003', 'Yao', 'Adjoua', '2020-01-13', 'EQ-03'),
('OP-004', 'Konan', 'R.', '2021-06-01', 'EQ-02'),
('OP-005', 'Bamba', 'Seydou', '2017-11-20', 'EQ-03'),
('OP-008', 'Bamba', 'K.', '2022-02-14', 'EQ-03'),
('OP-012', 'Kouadio', 'M.', '2022-10-03', 'EQ-01'),
('OP-015', 'Diallo', 'S.', '2023-04-11', 'EQ-01'),
('OP-019', 'Traoré', 'A.', '2024-01-08', 'EQ-02');

UPDATE equipe SET responsable = 'OP-012' WHERE num_equipe = 'EQ-01';
UPDATE equipe SET responsable = 'OP-004' WHERE num_equipe = 'EQ-02';
UPDATE equipe SET responsable = 'OP-008' WHERE num_equipe = 'EQ-03';

INSERT INTO atelier (num_atelier, libelle, responsable) VALUES
('AT-01', 'Assemblage Mécanique', 'OP-001'),
('AT-02', 'Usinage CNC', 'OP-002'),
('AT-03', 'Traitement Thermique', 'OP-003'),
('AT-04', 'Conditionnement', 'OP-005');

INSERT INTO ligne_fabrication (num_ligne, libelle, nb_operateurs, etat, num_atelier) VALUES
('LIG-101', 'Assemblage châssis', 4, 'ACTIVE', 'AT-01'),
('LIG-102', 'Soudure robotisée', 3, 'INCIDENT', 'AT-01'),
('LIG-103', 'Usinage de précision', 2, 'MAINTENANCE', 'AT-01'),
('LIG-104', 'Contrôle & finition', 2, 'ACTIVE', 'AT-01'),
('LIG-201', 'Usinage 5 axes', 3, 'ACTIVE', 'AT-02'),
('LIG-202', 'Fraisage', 2, 'ACTIVE', 'AT-02'),
('LIG-203', 'Tournage', 2, 'ACTIVE', 'AT-02'),
('LIG-301', 'Trempe', 2, 'ACTIVE', 'AT-03'),
('LIG-302', 'Cémentation', 2, 'ACTIVE', 'AT-03'),
('LIG-303', 'Grenaillage', 1, 'ACTIVE', 'AT-03'),
('LIG-401', 'Emballage', 3, 'ACTIVE', 'AT-04'),
('LIG-402', 'Palettisation', 2, 'ACTIVE', 'AT-04');

INSERT INTO machine (id_machine, designation, etat, num_ligne) VALUES
('MAC-01', 'Presse hydraulique 60T', 'EN_SERVICE', 'LIG-101'),
('MAC-02', 'Visseuse pneumatique V4', 'EN_SERVICE', 'LIG-101'),
('MAC-03', 'Presse hydraulique 40T', 'EN_SERVICE', 'LIG-101'),
('MAC-04', 'Banc d''étanchéité B2', 'REVISION', 'LIG-101'),
('MAC-05', 'Convoyeur à rouleaux R8', 'EN_SERVICE', 'LIG-101'),
('MAC-06', 'Robot de soudure S1', 'EN_SERVICE', 'LIG-102'),
('MAC-07', 'Robot de soudure S2', 'EN_SERVICE', 'LIG-102'),
('MAC-08', 'Tour CNC', 'EN_SERVICE', 'LIG-102'),
('MAC-09', 'Positionneur rotatif P3', 'EN_SERVICE', 'LIG-102'),
('MAC-10', 'Rectifieuse plane', 'EN_SERVICE', 'LIG-103'),
('MAC-11', 'Fraiseuse de précision F2', 'EN_SERVICE', 'LIG-103'),
('MAC-12', 'Perceuse à colonne', 'EN_SERVICE', 'LIG-103'),
('MAC-13', 'Banc de contrôle dimensionnel', 'EN_SERVICE', 'LIG-104'),
('MAC-14', 'Cabine de finition', 'EN_SERVICE', 'LIG-104'),
('MAC-15', 'Centre d''usinage 5 axes', 'EN_SERVICE', 'LIG-201'),
('MAC-16', 'Tour CNC T2', 'EN_SERVICE', 'LIG-201'),
('MAC-17', 'Scie à ruban', 'EN_SERVICE', 'LIG-201'),
('MAC-18', 'Fraiseuse CNC F5', 'EN_SERVICE', 'LIG-202'),
('MAC-19', 'Fraiseuse CNC F6', 'EN_SERVICE', 'LIG-202'),
('MAC-20', 'Affûteuse', 'EN_SERVICE', 'LIG-202'),
('MAC-21', 'Tour CNC T3', 'EN_SERVICE', 'LIG-203'),
('MAC-22', 'Ébavureuse', 'EN_SERVICE', 'LIG-203'),
('MAC-23', 'Laveuse de pièces', 'EN_SERVICE', 'LIG-203'),
('MAC-24', 'Four de trempe', 'EN_SERVICE', 'LIG-301'),
('MAC-25', 'Bac de refroidissement', 'EN_SERVICE', 'LIG-301'),
('MAC-26', 'Four de revenu', 'EN_SERVICE', 'LIG-301'),
('MAC-27', 'Four de cémentation', 'EN_SERVICE', 'LIG-302'),
('MAC-28', 'Générateur d''atmosphère', 'EN_SERVICE', 'LIG-302'),
('MAC-29', 'Grenailleuse', 'EN_SERVICE', 'LIG-303'),
('MAC-30', 'Banc de dureté', 'EN_SERVICE', 'LIG-303'),
('MAC-31', 'Encartonneuse', 'EN_SERVICE', 'LIG-401'),
('MAC-32', 'Étiqueteuse', 'EN_SERVICE', 'LIG-401'),
('MAC-33', 'Fardeleuse', 'EN_SERVICE', 'LIG-401'),
('MAC-34', 'Palettiseur', 'EN_SERVICE', 'LIG-402'),
('MAC-35', 'Banderoleuse', 'EN_SERVICE', 'LIG-402');
