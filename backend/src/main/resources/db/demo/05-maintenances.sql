-- Repris de la maquette 02. Les stocks de démonstration tiennent déjà compte de ces consommations.
-- Les jointures écartent ce qui a été supprimé depuis le premier démarrage.
INSERT INTO maintenance (id_maintenance, date_debut, heure_debut, duree, id_machine)
SELECT v.id, v.debut::date, v.debut::time, v.duree, m.id_machine
FROM (VALUES
    ('MNT-086', current_date - 6 + time '14:00', 120, 'MAC-04'),
    ('MNT-087', current_date - 3 + time '08:30', 60, 'MAC-15'),
    ('MNT-088', current_date - 1 + time '10:00', 45, 'MAC-03'),
    ('MNT-089', date_trunc('minute', localtimestamp) - interval '20 minutes', 90, 'MAC-08'),
    ('MNT-090', current_date + 2 + time '09:00', 180, 'MAC-10')
) AS v (id, debut, duree, machine)
JOIN machine m ON m.id_machine = v.machine;

INSERT INTO maintenance_intervenant (id_maintenance, matricule)
SELECT m.id_maintenance, o.matricule
FROM (VALUES
    ('MNT-086', 'OP-012'), ('MNT-086', 'OP-015'), ('MNT-087', 'OP-004'), ('MNT-088', 'OP-015'),
    ('MNT-089', 'OP-012'), ('MNT-090', 'OP-015')
) AS v (id, matricule)
JOIN maintenance m ON m.id_maintenance = v.id
JOIN operateur o ON o.matricule = v.matricule;

INSERT INTO consommation (id_maintenance, ref_piece, qte_consommee)
SELECT m.id_maintenance, p.ref_piece, v.qte
FROM (VALUES
    ('MNT-086', 'P-052', 4), ('MNT-087', 'P-109', 1), ('MNT-089', 'P-014', 2)
) AS v (id, piece, qte)
JOIN maintenance m ON m.id_maintenance = v.id
JOIN piece p ON p.ref_piece = v.piece;

SELECT setval('maintenance_numero', 90);
