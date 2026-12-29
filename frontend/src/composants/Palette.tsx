import { Command } from 'cmdk'
import { Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type Atelier, type Fournisseur, type Piece, type Profil } from '../api'
import { gestesDe, modulesDe } from '../modules'
import { normaliser } from './Commun'

interface Resultat { groupe: string; code: string; nom: string; vers: string }

/** Chaque mot saisi doit figurer dans la fiche, sans tenir compte des accents. */
const correspond = (valeur: string, saisie: string) =>
  normaliser(saisie).split(/\s+/).every(m => normaliser(valeur).includes(m))

const valeurDe = (r: Resultat) => `${r.code} ${r.nom}`

/** Recherche globale (Ctrl K) : gestes, modules, ateliers, pièces et fournisseurs accessibles au rôle. */
export function Palette({ profil, fermer }: { profil: Profil; fermer(): void }) {
  const dialogue = useRef<HTMLDialogElement>(null)
  const naviguer = useNavigate()
  const [fiches, setFiches] = useState<Resultat[] | null>(null)
  const [saisie, setSaisie] = useState('')
  /** Entrée pressée avant l'arrivée des fiches : le premier résultat s'ouvrira dès qu'il est là. */
  const [attente, setAttente] = useState(false)
  const modules = modulesDe(profil.role)
  const gestes = gestesDe(profil.role)

  useEffect(() => {
    const d = dialogue.current!
    d.showModal()
    return () => d.close()
  }, [])

  useEffect(() => {
    let actif = true
    const lire = async <T,>(module: string, chemin: string, fiche: (t: T) => Resultat) =>
      modulesDe(profil.role).some(m => m.chemin === module) ? (await api<T[]>(chemin)).map(fiche) : []
    // Une source en échec n'empêche pas de chercher dans les autres.
    Promise.allSettled([
      lire<Atelier>('/ateliers', '/ateliers', a => ({ groupe: 'Ateliers', code: a.numAtelier, nom: a.libelle, vers: `/ateliers?ouvrir=${a.numAtelier}` })),
      lire<Piece>('/pieces', '/pieces', p => ({ groupe: 'Pièces', code: p.refPiece, nom: p.libelle, vers: `/pieces?ouvrir=${p.refPiece}` })),
      lire<Fournisseur>('/fournisseurs', '/fournisseurs', f => ({ groupe: 'Fournisseurs', code: f.codeFournisseur, nom: f.raisonSociale, vers: `/fournisseurs?ouvrir=${f.codeFournisseur}` })),
    ]).then(r => { if (actif) setFiches(r.flatMap(x => x.status === 'fulfilled' ? x.value : [])) })
    return () => { actif = false }
  }, [profil.role])

  useEffect(() => {
    if (!fiches || !attente) return
    setAttente(false)
    const trouvee = fiches.find(f => correspond(valeurDe(f), saisie))
    if (trouvee) aller(trouvee.vers)
  }, [fiches, attente])

  function aller(vers: string, state?: unknown) {
    fermer()
    naviguer(vers, { state })
  }

  return (
    <dialog ref={dialogue} className="palette" aria-label="Rechercher"
      onCancel={e => { e.preventDefault(); fermer() }}
      onClick={e => { if (e.target === dialogue.current) fermer() }}>
      <Command label="Rechercher" loop
        onKeyDown={e => { if (e.key === 'Enter' && !fiches && ![...modules, ...gestes].some(m => correspond(m.nom, saisie))) setAttente(true) }}
        filter={(valeur, texte) => correspond(valeur, texte) ? 1 : 0}>
        <Command.Input autoFocus value={saisie} onValueChange={v => { setSaisie(v); setAttente(false) }} placeholder="Produire, signaler, une pièce, un atelier…" />
        <Command.List>
          <Command.Empty>{fiches ? 'Aucun résultat.' : 'Chargement…'}</Command.Empty>
          <Command.Group heading="Faire">
            {gestes.map(g => <Command.Item key={g.nom} value={g.nom} onSelect={() => aller(g.chemin, { faire: true })}><Plus size={15} />{g.nom}</Command.Item>)}
          </Command.Group>
          <Command.Group heading="Voir">
            {modules.map(({ chemin, nom, icone: Icone }) => (
              <Command.Item key={chemin} value={nom} onSelect={() => aller(chemin)}><Icone size={15} strokeWidth={1.75} />{nom}</Command.Item>))}
          </Command.Group>
          {fiches && [...new Set(fiches.map(f => f.groupe))].map(groupe => (
            <Command.Group key={groupe} heading={groupe}>
              {fiches.filter(f => f.groupe === groupe).map(f => (
                <Command.Item key={f.code} value={valeurDe(f)} onSelect={() => aller(f.vers)}><b>{f.code}</b>{f.nom}</Command.Item>))}
            </Command.Group>))}
        </Command.List>
      </Command>
    </dialog>
  )
}
