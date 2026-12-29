import type { EtatLigne, EtatMachine, StatutIncident, StatutMaintenance } from './api'

/** [texte, couleur] de chaque état, identiques sur tous les écrans. */
type Etats<E extends string> = Record<E, [string, string]>

export const ETAT_LIGNE: Etats<EtatLigne> = {
  ACTIVE: ['Active', 'vert'], INCIDENT: ['Incident', 'rouge'], MAINTENANCE: ['Maintenance', 'bleu'],
}
export const ETAT_MACHINE: Etats<EtatMachine> = {
  EN_SERVICE: ['En service', 'vert'], REVISION: ['Révision', 'orange'], EN_PANNE: ['En panne', 'rouge'],
}
export const STATUT_INCIDENT: Etats<StatutIncident> = {
  OUVERT: ['Ouvert', 'rouge'], SUIVI: ['Suivi', 'orange'], RESOLU: ['Résolu', 'vert'],
}
export const STATUT_MAINTENANCE: Etats<StatutMaintenance> = {
  PLANIFIEE: ['Planifiée', 'gris'], EN_COURS: ['En cours', 'bleu'], CLOTUREE: ['Clôturée', 'vert'],
}
