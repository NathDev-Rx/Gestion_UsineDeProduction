import { LogOut } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import type { Profil } from '../api'
import { MODULES, modulesDe, NOM_ROLE } from '../modules'
import { useSession } from '../session'
import { Avatar } from './Commun'
import { Notification } from './Notification'

/** Un « F » en usine : cheminée, toit en dents de scie et cœur mauve. Même tracé que public/favicon.svg. */
export function Logo({ taille = 32 }: { taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="5 5 22 22" aria-hidden="true">
      <path fill="#fff" d="M7 26V6h5v5.500L18.500 6v5.500L25 6v6H12v3.500h9v5h-9V26z" />
      <rect x="20" y="21" width="5" height="5" rx="1" fill="#c58ab4" />
    </svg>
  )
}

export function Marque() {
  return (
    <div className="marque">
      <Logo taille={36} />
      <div><strong>FabriCore</strong><span>Gestion Usine</span></div>
    </div>
  )
}

export function Cadre({ profil }: { profil: Profil }) {
  const { deconnecter } = useSession()
  const modules = modulesDe(profil.role)
  const { pathname } = useLocation()
  const menu = useRef<HTMLElement>(null)

  // Sur téléphone le menu défile horizontalement : le module ouvert doit rester visible.
  useEffect(() => {
    const actif = menu.current?.querySelector<HTMLElement>('a.active')
    if (actif) menu.current!.scrollLeft = actif.offsetLeft - menu.current!.offsetLeft - 16
  }, [pathname])

  return (
    <div className="cadre">
      <aside className="barre">
        <Marque />
        <p className="role"><i />{NOM_ROLE[profil.role]}</p>
        <nav aria-label="Modules" ref={menu}>
          {[...new Set(modules.map(m => m.groupe))].map(groupe => (
            <section key={groupe}>
              <h2>{groupe}</h2>
              {modules.filter(m => m.groupe === groupe).map(({ chemin, nom, icone: Icone }) => (
                <NavLink key={chemin} to={chemin}><Icone size={17} />{nom}</NavLink>
              ))}
            </section>
          ))}
        </nav>
        <div className="utilisateur">
          <Avatar nom={profil.nom} />
          <div>
            <strong>{profil.nom}</strong>
            <span>{profil.numAtelier ? `Atelier ${profil.numAtelier}` : profil.matricule ?? profil.login}</span>
          </div>
          <button onClick={deconnecter} aria-label="Se déconnecter" title="Se déconnecter"><LogOut size={16} /></button>
        </div>
      </aside>
      <main key={pathname}><Outlet /></main>
      <Notification />
    </div>
  )
}

export function EnTete({ fil, titre, children }: { fil: string; titre: string; children?: ReactNode }) {
  const { pathname } = useLocation()
  const Icone = MODULES.find(m => m.chemin === pathname)?.icone
  return (
    <header className="entete">
      {Icone && <span className="embleme"><Icone size={21} strokeWidth={1.8} /></span>}
      <div className="intitule"><p>FabriCore / {fil}</p><h1>{titre}</h1></div>
      {children}
    </header>
  )
}
