import { Boxes, Factory, Layers, LayoutDashboard, TriangleAlert, Truck, Users, Wrench, type LucideIcon } from 'lucide-react'
import type { Role } from './api'

const A: Role = 'ADMIN', R: Role = 'RESPONSABLE_ATELIER', O: Role = 'OPERATEUR'

interface Module { chemin: string; nom: string; groupe: string; icone: LucideIcon; roles: Role[]; prevu: string | null }

/** Droits d'accès : tableau des acteurs, §3.2 du rapport. `prevu` disparaît quand le module est livré. */
export const MODULES: Module[] = [
  { chemin: '/tableau-de-bord', nom: 'Tableau de bord', groupe: 'Pilotage', icone: LayoutDashboard, roles: [R], prevu: 'après les modules opérationnels' },
  { chemin: '/ateliers', nom: 'Ateliers & Machines', groupe: 'Structure & RH', icone: Factory, roles: [A, R], prevu: null },
  { chemin: '/personnel', nom: 'Personnel & Équipes', groupe: 'Structure & RH', icone: Users, roles: [A], prevu: 'Sprint 1 (US-03)' },
  { chemin: '/production', nom: 'Production & Lots', groupe: 'Opérations', icone: Layers, roles: [R, O], prevu: 'Sprint 2 (US-05, US-06)' },
  { chemin: '/incidents', nom: 'Incidents', groupe: 'Opérations', icone: TriangleAlert, roles: [R, O], prevu: 'Sprint 2 (US-07)' },
  { chemin: '/maintenances', nom: 'Maintenances', groupe: 'Opérations', icone: Wrench, roles: [R, O], prevu: 'Sprint 3 (US-08)' },
  { chemin: '/pieces', nom: 'Pièces & Stocks', groupe: 'Logistique', icone: Boxes, roles: [R], prevu: 'Sprint 3 (US-09)' },
  { chemin: '/fournisseurs', nom: 'Fournisseurs & Achats', groupe: 'Logistique', icone: Truck, roles: [A, R], prevu: 'Sprint 3 (US-10)' },
]

export const modulesDe = (role: Role) => MODULES.filter(m => m.roles.includes(role))

/** Premier module livré du rôle, à défaut le premier autorisé. */
export const accueilDe = (role: Role) => {
  const modules = modulesDe(role)
  return (modules.find(m => !m.prevu) ?? modules[0]).chemin
}

export const NOM_ROLE: Record<Role, string> = {
  ADMIN: 'Administrateur', RESPONSABLE_ATELIER: "Responsable d'atelier", OPERATEUR: 'Opérateur',
}
