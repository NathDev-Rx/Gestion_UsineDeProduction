import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export const nb = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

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
