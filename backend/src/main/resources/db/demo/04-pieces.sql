INSERT INTO piece (ref_piece, libelle, prix_unitaire_ht, qte_stock, seuil_alerte) VALUES
('P-014', 'Roulement SKF 6204', 18500, 6, 20),
('P-052', 'Joint torique Viton', 3200, 15, 30),
('P-061', 'Vérin hydraulique', 165000, 9, 4),
('P-088', 'Capteur inductif M12', 42000, 3, 12),
('P-095', 'Relais 24V', 8500, 48, 20),
('P-109', 'Courroie trapézoïdale', 14750, 5, 15),
('P-120', 'Réducteur', 210000, 7, 3),
('P-130', 'Motoréducteur complet', 480000, 4, 2);

INSERT INTO nomenclature (composee, composant, quantite) VALUES
('P-061', 'P-052', 4),
('P-120', 'P-014', 2),
('P-120', 'P-052', 2),
('P-130', 'P-120', 1),
('P-130', 'P-109', 1),
('P-130', 'P-088', 1);
