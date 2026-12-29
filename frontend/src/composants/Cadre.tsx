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
      <header className="barre">
        <NavLink to="/" className="accueil" aria-label="FabriCore, accueil"><Marque /></NavLink>
        <nav aria-label="Modules" ref={menu}>
          {modules.map(({ chemin, nom }) => <NavLink key={chemin} to={chemin}>{nom}</NavLink>)}
        </nav>
        <button className="chercher" onClick={() => setRecherche(true)} aria-label="Que voulez-vous faire ?">
          <Search size={16} /><span>Que voulez-vous faire ?</span><kbd>{MAC ? '⌘' : 'Ctrl'} K</kbd></button>
        <div className="utilisateur">
          <span title={NOM_ROLE[profil.role]}>{profil.nom}</span>
          <button className="icone" onClick={deconnecter} aria-label="Se déconnecter" title="Se déconnecter"><LogOut size={17} /></button>
        </div>
      </header>
      <main key={pathname + search}><Outlet /></main>
      {recherche && <Palette profil={profil} fermer={() => setRecherche(false)} />}
      <Notification />
    </div>
  )
}

export function EnTete({ titre, children }: { titre: ReactNode; children?: ReactNode }) {
  return <header className="entete"><h1>{titre}</h1>{children}</header>
}
