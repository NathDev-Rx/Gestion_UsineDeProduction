-- Fournisseurs fictifs. Les stocks de démonstration tiennent déjà compte de ces achats.
INSERT INTO fournisseur (code_fournisseur, raison_sociale, adresse, telephone) VALUES
('FRN-01', 'Ivoire Roulements', 'Zone 3, Marcory, Abidjan', '+225 00 00 00 00 01'),
('FRN-02', 'Hydraulique du Golfe', 'Zone industrielle de Yopougon, Abidjan', '+225 00 00 00 00 02'),
('FRN-03', 'Électro Composants CI', 'Boulevard de Vridi, Port-Bouët, Abidjan', '+225 00 00 00 00 03');

INSERT INTO piece_fournisseur (code_fournisseur, ref_piece)
SELECT v.code, p.ref_piece
FROM (VALUES
    ('FRN-01', 'P-014'), ('FRN-01', 'P-109'), ('FRN-02', 'P-014'), ('FRN-02', 'P-052'), ('FRN-02', 'P-061'),
    ('FRN-03', 'P-088'), ('FRN-03', 'P-095')
) AS v (code, piece)
JOIN piece p ON p.ref_piece = v.piece;

INSERT INTO achat (date_achat, prix_achat, quantite, code_fournisseur, ref_piece)
SELECT current_date - v.jours, v.prix, v.qte, a.code_fournisseur, a.ref_piece
FROM (VALUES
    (95, 17200, 10, 'FRN-01', 'P-014'), (62, 19000, 5, 'FRN-02', 'P-014'), (48, 3050, 40, 'FRN-02', 'P-052'),
    (40, 158000, 4, 'FRN-02', 'P-061'), (33, 41500, 6, 'FRN-03', 'P-088'), (21, 18100, 8, 'FRN-01', 'P-014'),
    (12, 14200, 6, 'FRN-01', 'P-109'), (4, 8300, 30, 'FRN-03', 'P-095')
) AS v (jours, prix, qte, code, piece)
JOIN piece_fournisseur a ON a.code_fournisseur = v.code AND a.ref_piece = v.piece
ORDER BY v.jours DESC;
