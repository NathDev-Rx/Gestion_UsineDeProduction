import { Command } from 'cmdk'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type Atelier, type Fournisseur, type Piece, type Profil } from '../api'
import { modulesDe } from '../modules'
import { normaliser } from './Commun'

interface Resultat { groupe: string; code: string; nom: string; vers: string }

/** Recherche globale (Ctrl K) : modules, ateliers, pièces et fournisseurs accessibles au rôle. */
export function Palette({ profil, fermer }: { profil: Profil; fermer(): void }) {
  const dialogue = useRef<HTMLDialogElement>(null)
  const naviguer = useNavigate()
  const [fiches, setFiches] = useState<Resultat[]>([])
  const modules = modulesDe(profil.role)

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

  function aller(vers: string) {
    fermer()
    naviguer(vers)
  }

  return (
    <dialog ref={dialogue} className="palette" aria-label="Rechercher"
      onCancel={e => { e.preventDefault(); fermer() }}
      onClick={e => { if (e.target === dialogue.current) fermer() }}>
      <Command label="Rechercher" loop
        filter={(valeur, texte) => normaliser(texte).split(/\s+/).every(m => normaliser(valeur).includes(m)) ? 1 : 0}>
        <Command.Input autoFocus placeholder="Module, atelier, pièce, fournisseur…" />
        <Command.List>
          <Command.Empty>Aucun résultat.</Command.Empty>
          <Command.Group heading="Aller à">
            {modules.map(({ chemin, nom, icone: Icone }) => (
              <Command.Item key={chemin} value={nom} onSelect={() => aller(chemin)}><Icone size={15} strokeWidth={1.75} />{nom}</Command.Item>))}
          </Command.Group>
          {[...new Set(fiches.map(f => f.groupe))].map(groupe => (
            <Command.Group key={groupe} heading={groupe}>
              {fiches.filter(f => f.groupe === groupe).map(f => (
                <Command.Item key={f.code} value={`${f.code} ${f.nom}`} onSelect={() => aller(f.vers)}><b>{f.code}</b>{f.nom}</Command.Item>))}
            </Command.Group>))}
        </Command.List>
      </Command>
    </dialog>
  )
}
