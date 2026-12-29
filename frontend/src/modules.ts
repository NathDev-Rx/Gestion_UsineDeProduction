import { Boxes, Factory, Layers, LayoutDashboard, TriangleAlert, Truck, UserRound, Users, Wrench, type LucideIcon } from 'lucide-react'
import type { Role } from './api'

const A: Role = 'ADMIN', R: Role = 'RESPONSABLE_ATELIER', O: Role = 'OPERATEUR'

interface Module { chemin: string; nom: string; groupe: string; icone: LucideIcon; roles: Role[] }

/** Droits d'accès : tableau des acteurs, §3.2 du rapport (Pièces en lecture pour l'opérateur : figure 6). */
export const MODULES: Module[] = [
  { chemin: '/tableau-de-bord', nom: 'Tableau de bord', groupe: 'Pilotage', icone: LayoutDashboard, roles: [R] },
  { chemin: '/ateliers', nom: 'Ateliers & Machines', groupe: 'Structure & RH', icone: Factory, roles: [A, R] },
  { chemin: '/personnel', nom: 'Personnel & Équipes', groupe: 'Structure & RH', icone: Users, roles: [A] },
  { chemin: '/production', nom: 'Production & Lots', groupe: 'Opérations', icone: Layers, roles: [R, O] },
  { chemin: '/incidents', nom: 'Incidents', groupe: 'Opérations', icone: TriangleAlert, roles: [R, O] },
  { chemin: '/maintenances', nom: 'Maintenances', groupe: 'Opérations', icone: Wrench, roles: [R, O] },
  { chemin: '/pieces', nom: 'Pièces & Stocks', groupe: 'Logistique', icone: Boxes, roles: [R, O] },
  { chemin: '/fournisseurs', nom: 'Fournisseurs & Achats', groupe: 'Logistique', icone: Truck, roles: [A, R] },
  // En dernier : le premier module de la liste est la page d'accueil du rôle.
  { chemin: '/mon-equipe', nom: 'Mon équipe', groupe: 'Structure & RH', icone: UserRound, roles: [R, O] },
]

export const modulesDe = (role: Role) => MODULES.filter(m => m.roles.includes(role))

export const accueilDe = (role: Role) => modulesDe(role)[0].chemin

export const NOM_ROLE: Record<Role, string> = {
  ADMIN: 'Administrateur', RESPONSABLE_ATELIER: "Responsable d'atelier", OPERATEUR: 'Opérateur',
}
