import { Boxes, Factory, House, Layers, TriangleAlert, Truck, UserRound, Users, Wrench, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { Role } from './api'

const A: Role = 'ADMIN', R: Role = 'RESPONSABLE_ATELIER', O: Role = 'OPERATEUR'

interface Module { chemin: string; nom: string; icone: LucideIcon; roles: Role[] }

/** Droits d'accès : tableau des acteurs, §3.2 du rapport (Pièces en lecture pour l'opérateur : figure 6).
    Le premier module d'un rôle est sa page d'accueil. */
export const MODULES: Module[] = [
  { chemin: '/tableau-de-bord', nom: 'Mon atelier', icone: House, roles: [R] },
  { chemin: '/poste', nom: 'Accueil', icone: House, roles: [O] },
  { chemin: '/ateliers', nom: 'Usine', icone: Factory, roles: [A, R] },
  { chemin: '/personnel', nom: 'Personnel', icone: Users, roles: [A] },
  { chemin: '/production', nom: 'Production', icone: Layers, roles: [R, O] },
  { chemin: '/incidents', nom: 'Incidents', icone: TriangleAlert, roles: [R, O] },
  { chemin: '/maintenances', nom: 'Maintenances', icone: Wrench, roles: [R, O] },
  { chemin: '/pieces', nom: 'Pièces', icone: Boxes, roles: [R, O] },
  { chemin: '/fournisseurs', nom: 'Achats', icone: Truck, roles: [A, R] },
  { chemin: '/mon-equipe', nom: 'Mon équipe', icone: UserRound, roles: [R, O] },
]

/** Gestes proposés par la recherche : la page s'ouvre avec le volet de saisie. */
const GESTES: { nom: string; chemin: string; roles: Role[] }[] = [
  { nom: 'Produire un lot', chemin: '/production', roles: [R, O] },
  { nom: 'Signaler un incident', chemin: '/incidents', roles: [R, O] },
  { nom: 'Enregistrer une maintenance', chemin: '/maintenances', roles: [R, O] },
  { nom: 'Enregistrer un achat', chemin: '/fournisseurs', roles: [R] },
  { nom: 'Ajouter un opérateur', chemin: '/personnel', roles: [A] },
  { nom: 'Créer un atelier', chemin: '/ateliers', roles: [A] },
]

export const modulesDe = (role: Role) => MODULES.filter(m => m.roles.includes(role))
export const gestesDe = (role: Role) => GESTES.filter(g => g.roles.includes(role))
export const accueilDe = (role: Role) => modulesDe(role)[0].chemin

export const NOM_ROLE: Record<Role, string> = {
  ADMIN: 'Administrateur', RESPONSABLE_ATELIER: "Responsable d'atelier", OPERATEUR: 'Opérateur',
}

/** Ouvre la saisie demandée par un autre écran ; la demande est effacée pour ne pas revenir au rechargement. */
export function useGeste(pret: boolean, ouvrir: (contexte: { ligne?: string; machine?: string }) => void) {
  const { state } = useLocation()
  const naviguer = useNavigate()
  useEffect(() => {
    if (!state?.faire || !pret) return
    naviguer('.', { replace: true, state: null })
    ouvrir(state)
  }, [state, pret, naviguer])
}
