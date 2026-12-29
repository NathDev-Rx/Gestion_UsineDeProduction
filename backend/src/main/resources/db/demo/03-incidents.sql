INSERT INTO type_incident (code_type, libelle) VALUES
('INC-MEC', 'Panne mécanique'),
('INC-ELEC', 'Défaut électrique'),
('INC-MAT', 'Rupture matière'),
('INC-QUAL', 'Non-conformité');

-- Les jointures écartent les incidents dont le lot ou le déclarant a été supprimé.
INSERT INTO incident (num_incident, temps_arret, observations, statut, date_declaration, id_lot, code_type, declarant)
SELECT v.num, v.arret, v.obs, v.statut, l.date_production, l.id_lot, v.type, o.matricule
FROM (VALUES
    ('INC-200', 70, 'Surchauffe', 'RESOLU', 'LOT-128', 'INC-MEC', 'OP-008'),
    ('INC-201', 25, 'Tolérance dépassée', 'SUIVI', 'LOT-131', 'INC-QUAL', 'OP-004'),
    ('INC-202', 55, 'Bobine acier', 'RESOLU', 'LOT-135', 'INC-MAT', 'OP-019'),
    ('INC-203', 30, 'Relais 24V', 'RESOLU', 'LOT-139', 'INC-ELEC', 'OP-015'),
    ('INC-204', 45, 'Blocage vérin', 'OUVERT', 'LOT-142', 'INC-MEC', 'OP-012')
) AS v (num, arret, obs, statut, lot, type, declarant)
JOIN lot_production l ON l.id_lot = v.lot
JOIN operateur o ON o.matricule = v.declarant;

SELECT setval('incident_numero', 204);
