import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export const nb = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

/** Espace insécable normale : l'espace fine de fr-FR se voit à peine dans cette police. */
export const nombre = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')

/** « 2026-01-05 » → « 05/01/2026 », sans passer par Date (décalage de fuseau). */
export const dateFr = (iso: string) => iso.split('-').reverse().join('/')

/** etat : [texte, classe de couleur] */
export function Puce({ etat: [texte, couleur] }: { etat: [string, string] }) {
  return <span className={`puce ${couleur}`}><i />{texte}</span>
}

export function Indicateur({ titre, valeur, icone: Icone, children }: { titre: string; valeur: string; icone: LucideIcon; children: ReactNode }) {
  return (
    <div className="carte indicateur">
      <p>{titre}<span><Icone size={16} /></span></p>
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
