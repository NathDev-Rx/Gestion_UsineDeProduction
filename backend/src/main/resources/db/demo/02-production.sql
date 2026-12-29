-- Les jointures écartent les lots dont la ligne ou l'ouvrier a été supprimé depuis l'installation de la démo.
INSERT INTO produit (ref_produit, designation, prix_vente_unitaire, qte_stock) VALUES
('PRD-401', 'Châssis soudé', 185000, 64),
('PRD-402', 'Piston', 24500, 420),
('PRD-403', 'Arbre de transmission', 78000, 135),
('PRD-404', 'Carter usiné', 52000, 88);

INSERT INTO lot_production (id_lot, date_production, quantite, num_ligne, ref_produit)
SELECT v.id, current_date - v.jours, v.qte, v.ligne, v.produit
FROM (VALUES
    ('LOT-128', 6, 40, 'LIG-101', 'PRD-401'), ('LOT-129', 6, 120, 'LIG-103', 'PRD-402'),
    ('LOT-130', 5, 30, 'LIG-201', 'PRD-404'), ('LOT-131', 5, 45, 'LIG-203', 'PRD-403'),
    ('LOT-132', 4, 110, 'LIG-103', 'PRD-402'), ('LOT-133', 4, 25, 'LIG-101', 'PRD-401'),
    ('LOT-134', 3, 35, 'LIG-202', 'PRD-404'), ('LOT-135', 3, 50, 'LIG-203', 'PRD-403'),
    ('LOT-136', 2, 130, 'LIG-103', 'PRD-402'), ('LOT-137', 2, 28, 'LIG-101', 'PRD-401'),
    ('LOT-138', 1, 32, 'LIG-201', 'PRD-404'), ('LOT-139', 1, 38, 'LIG-101', 'PRD-401'),
    ('LOT-140', 1, 60, 'LIG-203', 'PRD-403'), ('LOT-141', 0, 115, 'LIG-103', 'PRD-402'),
    ('LOT-142', 0, 90, 'LIG-102', 'PRD-402')
) AS v (id, jours, qte, ligne, produit)
JOIN ligne_fabrication l ON l.num_ligne = v.ligne;

INSERT INTO lot_ouvrier (id_lot, matricule)
SELECT l.id_lot, o.matricule
FROM (VALUES
    ('LIG-101', 'OP-012'), ('LIG-101', 'OP-015'), ('LIG-102', 'OP-012'), ('LIG-103', 'OP-015'),
    ('LIG-201', 'OP-004'), ('LIG-202', 'OP-019'), ('LIG-203', 'OP-004'), ('LIG-203', 'OP-019')
) AS v (ligne, matricule)
JOIN lot_production l ON l.num_ligne = v.ligne
JOIN operateur o ON o.matricule = v.matricule;

DELETE FROM lot_production l WHERE NOT EXISTS (SELECT 1 FROM lot_ouvrier o WHERE o.id_lot = l.id_lot);

SELECT setval('lot_numero', 142);
