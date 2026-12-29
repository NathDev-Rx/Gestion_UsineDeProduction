import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export const nb = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

/** Espace insécable normale : l'espace fine de fr-FR se voit à peine dans cette police. */
export const nombre = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')

export const fcfa = (n: number) => `${nombre(n)} FCFA`

/** Recherche insensible à la casse et aux accents. */
export const normaliser = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Niveau d'alerte d'une pièce par rapport à son seuil, null si le stock est suffisant. */
export function alerteStock({ qteStock, seuilAlerte }: { qteStock: number; seuilAlerte: number }): [string, string] | null {
  if (qteStock >= seuilAlerte) return null
  const part = qteStock / seuilAlerte
  return part === 0 ? ['Rupture', 'rouge'] : part <= 0.25 ? ['Critique', 'rouge']
    : part < 0.5 ? ['Stock bas', 'orange'] : ['À réappro.', 'orange']
}

/** « 2026-01-05 » → « 05/01/2026 », sans passer par Date (décalage de fuseau). */
export const dateFr = (iso: string) => iso.split('-').reverse().join('/')

/** Date locale du poste au format des champs date (toISOString donnerait la date UTC). */
export const aujourdhui = () => new Date().toLocaleDateString('sv-SE')

/** 580 → « 9h 40min » */
export const duree = (minutes: number) => minutes < 60 ? `${minutes} min`
  : `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${String(minutes % 60).padStart(2, '0')}min` : ''}`

/** etat : [texte, classe de couleur] */
export function Puce({ etat: [texte, couleur] }: { etat: [string, string] }) {
  return <span className={`puce ${couleur}`}><i />{texte}</span>
}

const initiales = (nom: string) => nom.split(/\s+/).slice(0, 2).map(m => m[0]).join('').toUpperCase()

/** Décoratif : le nom complet est toujours écrit à côté. */
export const Avatar = ({ nom }: { nom: string }) => <span className="avatar" aria-hidden="true">{initiales(nom)}</span>

/** Silhouette de la page pendant le chargement. */
export function Chargement() {
  return (
    <div className="chargement" role="status">
      <span className="lecteur">Chargement…</span>
      <div className="indicateurs">{[0, 1, 2, 3].map(i => <i key={i} />)}</div>
      <div className="colonnes"><i /><i /></div>
    </div>
  )
}

/** Niveau du stock d'une pièce par rapport à son seuil d'alerte. */
export function Jauge({ piece }: { piece: { qteStock: number; seuilAlerte: number } }) {
  if (!piece.seuilAlerte) return null
  const largeur = Math.min(piece.qteStock / piece.seuilAlerte, 1) * 100
  return <span className={`jauge ${alerteStock(piece)?.[1] ?? 'vert'}`}><i style={{ width: `${largeur}%` }} /></span>
}

export function Indicateur({ titre, valeur, icone: Icone, children }: { titre: string; valeur: string; icone: LucideIcon; children: ReactNode }) {
  return (
    <div className="carte indicateur">
      <p>{titre}<span><Icone size={18} strokeWidth={1.9} /></span></p>
      <strong>{valeur}</strong>
      <div className="discret">{children}</div>
    </div>
  )
}

export function Pagination({ page, pages, aller }: { page: number; pages: number; aller(page: number): void }) {
  if (pages <= 1) return null
  return (
    <nav className="pages" aria-label="Pages">
      <button className="bouton clair" disabled={page === 0} onClick={() => aller(page - 1)}>Précédent</button>
      <span>Page {page + 1} / {pages}</span>
      <button className="bouton clair" disabled={page + 1 >= pages} onClick={() => aller(page + 1)}>Suivant</button>
    </nav>
  )
}
