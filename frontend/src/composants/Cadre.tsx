import { LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import type { Profil } from '../api'
import { modulesDe, NOM_ROLE } from '../modules'
import { useSession } from '../session'

export function Marque() {
  return (
    <div className="marque">
      <img src="/favicon.svg" alt="" width={34} height={34} />
      <div><strong>FabriCore</strong><span>Gestion Usine</span></div>
    </div>
  )
}

const initiales = (nom: string) => nom.split(/\s+/).slice(0, 2).map(m => m[0]).join('').toUpperCase()

export function Cadre({ profil }: { profil: Profil }) {
  const { deconnecter } = useSession()
  const modules = modulesDe(profil.role)
  return (
    <div className="cadre">
      <aside className="barre">
        <Marque />
        <p className="role"><i />{NOM_ROLE[profil.role]}</p>
        <nav aria-label="Modules">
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
          <span className="avatar">{initiales(profil.nom)}</span>
          <div>
            <strong>{profil.nom}</strong>
            <span>{profil.numAtelier ? `Atelier ${profil.numAtelier}` : profil.matricule ?? profil.login}</span>
          </div>
          <button onClick={deconnecter} aria-label="Se déconnecter" title="Se déconnecter"><LogOut size={16} /></button>
        </div>
      </aside>
      <main><Outlet /></main>
    </div>
  )
}

export function EnTete({ fil, titre, children }: { fil: string; titre: string; children?: ReactNode }) {
  return (
    <header className="entete">
      <div><p>FabriCore / {fil}</p><h1>{titre}</h1></div>
      {children}
    </header>
  )
}
