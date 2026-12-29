<img src="frontend/public/favicon.svg" alt="Logo FabriCore" width="84">

# Gestion_UsineDeProduction
Conçu avec la méthode agile

**FabriCore** : application web de gestion intégrée d'une usine.
Java 21 / Spring Boot · React / TypeScript · PostgreSQL 16

![Page de connexion](docs/connexion.png)

![Plan de l'atelier du responsable](docs/tableau-de-bord.png)

![Accueil de l'opérateur](docs/operateur.png)

![Ateliers et machines](docs/ateliers.png)

![Pièces et nomenclature](docs/pieces.png)

## Avancement

| Module | User stories | État |
|---|---|---|
| Authentification par rôle | US-01 | ✅ |
| Ateliers, lignes & machines | US-02, US-04 | ✅ |
| Personnel, équipes & comptes | US-03 | ✅ |
| Production & lots | US-05, US-06 | ✅ |
| Incidents | US-07 | ✅ |
| Maintenances | US-08 | ✅ |
| Pièces & nomenclature | US-09 | ✅ |
| Fournisseurs & achats | US-10 | ✅ |
| Tableau de bord | figure 18 | ✅ |
| Mon équipe | figure 2 | ✅ |

## Démarrer

Prérequis : JDK 21, Maven, Node 22, Docker (ou un PostgreSQL local avec les bases `fabricore` et `fabricore_test`).

```bash
docker compose up -d

cd backend
SPRING_PROFILES_ACTIVE=demo mvn spring-boot:run
# PowerShell : $env:SPRING_PROFILES_ACTIVE="demo"; mvn spring-boot:run

cd frontend          # dans un autre terminal
npm install
npm run dev          # http://localhost:5173
```

Le profil `demo` charge les données des maquettes si la base est vide. Mot de passe commun : `fabricore`.

| Profil | Identifiant |
|---|---|
| Administrateur | `admin@esatic.ci` |
| Responsable AT-01 | `kassamba.idriss@esatic.ci` |
| Responsable AT-02 | `kone.moussa@esatic.ci` |
| Opérateur | `kouadio.m@esatic.ci` |

Tests : `cd backend && mvn test` (base `fabricore_test`).

## Configuration hors démonstration

Variables : `DB_URL`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET` (32 caractères minimum), et
`ADMIN_LOGIN` / `ADMIN_PASSWORD` pour créer le premier administrateur sur une base vide.
Ne pas activer le profil `demo` : ses mots de passe sont publics.

## Organisation

- `backend/src/main/java/ci/esatic/fabricore/` : un paquet par module (`auth`, `ateliers`, `personnel`…)
- `backend/src/main/resources/db/migration/` : schéma versionné par Flyway, une migration par module
- `frontend/src/modules.ts` : menu et droits d'accès par rôle
- `frontend/src/pages/` : un écran par module
- `frontend/src/styles.css` : toute la charte graphique (couleurs en tête de fichier)

## Droits du module Ateliers

| Action | Administrateur | Responsable d'atelier | Opérateur |
|---|---|---|---|
| Consulter ateliers, lignes, machines | oui | oui | non |
| Gérer les ateliers | oui | non | non |
| Gérer les lignes et machines | non | son atelier uniquement | non |

## Personnel et comptes (administrateur uniquement)

- Le responsable d'une équipe est choisi parmi ses membres ; il ne peut changer d'équipe ou être supprimé qu'une fois remplacé.
- L'administrateur crée le compte d'accès d'un opérateur (identifiant, mot de passe).
- Le profil n'est pas saisi : un opérateur qui dirige un atelier est « Responsable d'atelier », sinon « Opérateur ».
- Changer un mot de passe ou supprimer un compte ferme immédiatement les sessions ouvertes.

## Production

| Action | Responsable d'atelier | Opérateur |
|---|---|---|
| Consulter le catalogue et les lots | oui | oui |
| Gérer le catalogue, corriger un stock | oui | non |
| Enregistrer un lot | lignes de son atelier, choisit les ouvriers | toutes les lignes, inscrit d'office comme ouvrier |
| Corriger ou supprimer un lot, affecter les ouvriers | son atelier uniquement | non |

- Enregistrer un lot ajoute sa quantité au stock du produit ; le corriger ou le supprimer ajuste le stock d'autant.
- Le stock ne peut pas devenir négatif.
- Un produit, une ligne ou un opérateur lié à un lot ne peut plus être supprimé.

## Incidents

| Action | Responsable d'atelier | Opérateur |
|---|---|---|
| Consulter types et historique | oui | oui |
| Déclarer un incident | lots de son atelier | tous les lots |
| Suivre (statut), corriger, supprimer | son atelier uniquement | non |
| Gérer les types d'incidents | oui | non |

- Numéro, date et déclarant sont remplis par le système ; l'incident est créé « Ouvert ».
- Le lot d'un incident est définitif (RG05). Un lot ou un type utilisé par un incident ne peut plus être supprimé.
- Les indicateurs portent sur le mois en cours, comparé à la même période du mois précédent.
- L'état d'une ligne reste géré à la main dans « Ateliers & Machines ».

## Pièces et nomenclature

- Le responsable d'atelier gère les pièces ; l'opérateur les consulte (figure 6).
- Une pièce est en alerte quand son stock passe sous son seuil : « À réappro. », « Stock bas » (moins de 50 % du seuil), « Critique » (25 % ou moins), « Rupture » (0). Un seuil à 0 désactive l'alerte.
- Une pièce peut en contenir d'autres sur plusieurs niveaux (RG07). Les boucles sont refusées.
- Une pièce qui entre dans la composition d'une autre ne peut pas être supprimée.

## Maintenances

| Action | Responsable d'atelier | Opérateur |
|---|---|---|
| Consulter l'historique | oui | oui |
| Enregistrer ou planifier | machines de son atelier, choisit les intervenants | toutes les machines, inscrit d'office comme intervenant |
| Modifier, saisir les pièces | son atelier, ou s'il est intervenant | s'il est intervenant |
| Supprimer | son atelier uniquement | non |

- Les pièces saisies sortent aussitôt du stock, même pour une maintenance planifiée. Corriger ou supprimer la maintenance réajuste le stock.
- Une quantité supérieure au stock est refusée.
- « Planifiée », « En cours » et « Clôturée » se déduisent de la date, de l'heure et de la durée.
- Une machine, une pièce ou un opérateur lié à une maintenance ne peut plus être supprimé.
- L'état d'une machine ou d'une ligne reste géré à la main dans « Ateliers & Machines ».

## Fournisseurs et achats (figure 7)

| Action | Administrateur | Responsable d'atelier |
|---|---|---|
| Consulter fournisseurs et historique des achats | oui | oui |
| Créer, modifier, supprimer un fournisseur | oui | non |
| Associer des pièces à un fournisseur | oui | oui |
| Enregistrer, corriger, supprimer un achat | non | oui |

- Une pièce s'achète seulement chez un fournisseur auquel elle est associée.
- Un achat ajoute sa quantité au stock de la pièce ; le corriger ou le supprimer ajuste le stock, qui ne peut pas devenir négatif.
- Le prix d'achat est unitaire et hors taxes. Il ne modifie pas le prix unitaire de la fiche pièce.
- Un fournisseur, une pièce ou une association lié à un achat ne peut plus être supprimé.

## Tableau de bord (responsable d'atelier)

- Page d'accueil du responsable, actualisée toutes les minutes.
- Lots, machines, temps d'arrêt, lignes, incidents et maintenances : son atelier uniquement. Stock de pièces : toute l'usine.
- « vs moyenne 7 jours » compare la journée en cours à la moyenne des 7 jours précédents.
- Disponibilité : part des machines à l'état « En service ».
- Lots et temps d'arrêt ont chacun leur graphique, car ils n'ont pas la même unité.

## Mon équipe (figure 2)

- Consultation seule, pour l'opérateur et le responsable d'atelier : son équipe, son responsable et ses membres.
- Le responsable d'équipe et le responsable d'atelier y voient aussi toutes les lignes de fabrication de l'usine.

## Compléments apportés au diagramme de classes

- `LigneFabrication.libelle`, `LigneFabrication.etat` et `Machine.etat` : présents sur les maquettes, absents du diagramme.
- `LotProduction.quantite` : indispensable à la mise à jour du stock.
- `Incident` : statut, observations, date de déclaration et déclarant, présents sur la maquette.
- `Piece.seuilAlerte` : nécessaire aux alertes de stock de la maquette 02.
- `Achat.quantite` : nécessaire pour que l'achat alimente le stock.
- Association directe entre `Fournisseur` et `Piece` : le scénario 3.4.6 associe les pièces avant tout achat.
- Classe `Utilisateur` (login, mot de passe haché, administrateur ou non, opérateur lié) : nécessaire à US-01.
- Un atelier, une ligne ou une équipe peut être créé vide (le diagramme indique `1..*`), puisqu'on saisit le parent avant ses éléments. Une équipe sans membre n'a donc pas encore de responsable.
