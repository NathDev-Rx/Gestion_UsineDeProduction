export type Role = 'ADMIN' | 'RESPONSABLE_ATELIER' | 'OPERATEUR'
export type EtatLigne = 'ACTIVE' | 'INCIDENT' | 'MAINTENANCE'
export type EtatMachine = 'EN_SERVICE' | 'REVISION' | 'EN_PANNE'

export interface Profil { login: string; nom: string; role: Role; matricule: string | null; numAtelier: string | null }
export interface Session { jeton: string; utilisateur: Profil }
export interface Synthese { ateliers: number; lignes: number; lignesActives: number; machines: number }
export interface Atelier {
  numAtelier: string; libelle: string; matriculeResponsable: string; nomResponsable: string
  nbLignes: number; nbLignesActives: number; nbMachines: number
}
export interface Ligne {
  numLigne: string; libelle: string; nbOperateurs: number; etat: EtatLigne; numAtelier: string; nbMachines: number
}
export interface Machine { idMachine: string; designation: string; etat: EtatMachine; numLigne: string; derniereMaintenance: string | null }
export interface ResponsablePossible { matricule: string; nom: string }

export interface Equipe {
  numEquipe: string; libelle: string; matriculeResponsable: string | null; nomResponsable: string | null; effectif: number
}
export interface Operateur {
  matricule: string; nom: string; prenom: string; dateEntree: string; numEquipe: string
  equipeDirigee: string | null; atelierDirige: string | null; login: string | null
}

export interface Produit { refProduit: string; designation: string; prixVenteUnitaire: number; qteStock: number }
export interface Ouvrier { matricule: string; nom: string }
export interface Lot {
  idLot: string; dateProduction: string; quantite: number; numLigne: string; numAtelier: string
  refProduit: string; designation: string; ouvriers: Ouvrier[]; modifiable: boolean
}
export interface PageLots { lots: Lot[]; page: number; pages: number; total: number }
export interface ChoixLot { lignes: { numLigne: string; libelle: string }[]; ouvriers: Ouvrier[] }
export interface SyntheseLots { lotsJour: number; lotsSemaine: number; quantiteSemaine: number }

export interface TypeIncident { codeType: string; libelle: string; casMois: number; casTotal: number }
export type StatutIncident = 'OUVERT' | 'SUIVI' | 'RESOLU'
export interface Incident {
  numIncident: string; dateDeclaration: string; tempsArret: number; observations: string | null; statut: StatutIncident
  idLot: string; numLigne: string; codeType: string; libelleType: string; matricule: string; nomDeclarant: string
  modifiable: boolean
}
export interface PageIncidents { incidents: Incident[]; page: number; pages: number; total: number }
export interface LotChoix { idLot: string; numLigne: string; refProduit: string; designation: string }
export interface SyntheseIncidents { incidents: number; incidentsPrecedents: number; tempsArret: number }

export interface Piece {
  refPiece: string; libelle: string; prixUnitaireHT: number; qteStock: number; seuilAlerte: number; nbComposants: number
}
export interface LienPiece { refPiece: string; libelle: string; prixUnitaireHT: number; quantite: number }
export interface NomenclaturePiece { composants: LienPiece[]; utilisations: LienPiece[] }

export type StatutMaintenance = 'PLANIFIEE' | 'EN_COURS' | 'CLOTUREE'
export interface Maintenance {
  idMaintenance: string; dateDebut: string; heureDebut: string; duree: number; statut: StatutMaintenance
  idMachine: string; designation: string; numLigne: string; intervenants: Ouvrier[]
  pieces: { refPiece: string; libelle: string; quantite: number }[]; modifiable: boolean; supprimable: boolean
}
export interface PageMaintenances { maintenances: Maintenance[]; page: number; pages: number; total: number }
export interface ChoixMaintenance {
  machines: { idMachine: string; designation: string; numLigne: string; autorisee: boolean }[]
  operateurs: Ouvrier[]; pieces: { refPiece: string; libelle: string; qteStock: number }[]
}
export interface SyntheseMaintenances {
  interventions: number; minutes: number; enCours: number; planifiees: number; piecesConsommees: number
}

export interface PieceFournie { refPiece: string; libelle: string; dernierPrix: number | null; dernierAchat: string | null }
export interface Fournisseur {
  codeFournisseur: string; raisonSociale: string; adresse: string; telephone: string; pieces: PieceFournie[]
}
export interface Achat {
  idAchat: number; dateAchat: string; prixAchat: number; quantite: number
  codeFournisseur: string; raisonSociale: string; refPiece: string; libelle: string
}
export interface PageAchats { achats: Achat[]; page: number; pages: number; total: number }
export interface SyntheseAchats { achats: number; unites: number; depenses: number }

export interface MonEquipe {
  numEquipe: string; libelle: string; matriculeResponsable: string | null; membres: { matricule: string; nom: string }[]
  /** null pour un opérateur qui ne dirige ni atelier ni équipe. */
  lignes: { numLigne: string; libelle: string; nbOperateurs: number; etat: EtatLigne; numAtelier: string; atelier: string }[] | null
}

export interface JourActivite { jour: string; lots: number; unites: number; incidents: number; minutesArret: number }
export interface TableauDeBord {
  jours: JourActivite[]; machines: { enService: number; total: number }
  journal: { reference: string; date: string; cible: string; detail: string; duree: number; statut: StatutIncident | StatutMaintenance }[]
}

export class ErreurApi extends Error {
  constructor(message: string, readonly statut: number, readonly champs: Record<string, string> = {}) {
    super(message)
  }
}

const CLE = 'fabricore.jeton'

/** « Rester connecté » garde le jeton après fermeture du navigateur ; sinon il vit le temps de l'onglet. */
export const jeton = {
  lire: () => sessionStorage.getItem(CLE) ?? localStorage.getItem(CLE),
  garder(valeur: string, durable: boolean) {
    jeton.oublier()
    ;(durable ? localStorage : sessionStorage).setItem(CLE, valeur)
  },
  oublier() {
    sessionStorage.removeItem(CLE)
    localStorage.removeItem(CLE)
  },
}

/** Déclenché quand le serveur refuse le jeton (expiré ou révoqué). */
export const SESSION_EXPIREE = 'fabricore:session-expiree'

export async function api<T = void>(chemin: string, methode = 'GET', corps?: unknown): Promise<T> {
  const entetes: Record<string, string> = {}
  const courant = jeton.lire()
  if (courant && chemin !== '/auth/connexion') entetes.Authorization = `Bearer ${courant}`
  if (corps !== undefined) entetes['Content-Type'] = 'application/json'

  let reponse: Response
  try {
    reponse = await fetch(`/api${chemin}`, {
      method: methode, headers: entetes, body: corps === undefined ? undefined : JSON.stringify(corps),
    })
  } catch {
    throw new ErreurApi('Serveur injoignable. Vérifiez votre connexion.', 0)
  }
  const texte = await reponse.text()
  if (!reponse.ok) {
    if (reponse.status === 401 && entetes.Authorization) window.dispatchEvent(new Event(SESSION_EXPIREE))
    let probleme: { detail?: string; erreurs?: Record<string, string> } = {}
    try { probleme = JSON.parse(texte) } catch { /* réponse sans corps JSON (proxy, 401, 403) */ }
    const defaut = reponse.status === 403 ? "Vous n'avez pas les droits pour cette action."
      : reponse.status >= 500 ? 'Le serveur est indisponible. Réessayez dans un instant.'
      : 'La demande a été refusée.'
    throw new ErreurApi(probleme.detail ?? defaut, reponse.status, probleme.erreurs)
  }
  return (texte ? JSON.parse(texte) : undefined) as T
}
