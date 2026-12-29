import { LogOut, Search } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import type { Profil } from '../api'
import { modulesDe, NOM_ROLE } from '../modules'
import { useSession } from '../session'
import { Notification } from './Notification'
import { Palette } from './Palette'

/** Un « F » découpé dans une tôle : deux bras à la même coupe oblique. Même tracé que public/favicon.svg. */
export function Logo({ taille = 20 }: { taille?: number }) {
  return (
    <svg width={taille * 0.9} height={taille} viewBox="8 6 18 20" aria-hidden="true">
      <path fill="currentColor" d="M8 6h18l-5.500 5.500h-8V26H8zM15 14.500h9L18.500 20H15z" />
    </svg>
  )
}

export function Marque() {
  return <div className="marque"><Logo /><strong>FabriCore</strong></div>
}

const MAC = /Mac|iPhone|iPad/.test(navigator.userAgent)

export function Cadre({ profil }: { profil: Profil }) {
  const { deconnecter } = useSession()
  const modules = modulesDe(profil.role)
  const { pathname, search } = useLocation()
  const menu = useRef<HTMLElement>(null)
  const [recherche, setRecherche] = useState(false)

  // Sur téléphone le menu défile horizontalement : le module ouvert doit rester visible.
  useEffect(() => {
    const actif = menu.current?.querySelector<HTMLElement>('a.active')
    if (actif) menu.current!.scrollLeft = actif.offsetLeft - menu.current!.offsetLeft - 16
  }, [pathname])

  useEffect(() => {
    const raccourci = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      // Un formulaire ouvert garde la main : la saisie en cours serait perdue.
      if (!document.querySelector('dialog[open]')) setRecherche(true)
    }
    addEventListener('keydown', raccourci)
    return () => removeEventListener('keydown', raccourci)
  }, [])

  return (
    <div className="cadre">
      <aside className="barre">
        <Marque />
        <button className="chercher" onClick={() => setRecherche(true)} aria-label="Rechercher">
          <Search size={15} /><span>Rechercher</span><kbd>{MAC ? '⌘' : 'Ctrl'} K</kbd></button>
        <nav aria-label="Modules" ref={menu}>
          {[...new Set(modules.map(m => m.groupe))].map(groupe => (
            <section key={groupe}>
              <h2>{groupe}</h2>
              {modules.filter(m => m.groupe === groupe).map(({ chemin, nom, icone: Icone }) => (
                <NavLink key={chemin} to={chemin}><Icone size={16} strokeWidth={1.75} />{nom}</NavLink>
              ))}
            </section>
          ))}
        </nav>
        <div className="utilisateur">
          <div>
            <strong>{profil.nom}</strong>
            <span>{NOM_ROLE[profil.role]}{profil.numAtelier && <> <span className="insecable">{profil.numAtelier}</span></>}</span>
          </div>
          <button className="icone" onClick={deconnecter} aria-label="Se déconnecter" title="Se déconnecter"><LogOut size={16} /></button>
        </div>
      </aside>
      <main key={pathname + search}><Outlet /></main>
      {recherche && <Palette profil={profil} fermer={() => setRecherche(false)} />}
      <Notification />
    </div>
  )
}

export function EnTete({ titre, children }: { titre: ReactNode; children?: ReactNode }) {
  return <header className="entete"><h1>{titre}</h1>{children}</header>
}
