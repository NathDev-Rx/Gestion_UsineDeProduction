import type { ComponentType } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import type { Profil } from './api'
import { Cadre, EnTete } from './composants/Cadre'
import { accueilDe, modulesDe } from './modules'
import { PageAteliers } from './pages/Ateliers'
import { PageConnexion } from './pages/Connexion'
import { PageFournisseurs } from './pages/Fournisseurs'
import { PageIncidents } from './pages/Incidents'
import { PageMaintenances } from './pages/Maintenances'
import { PagePersonnel } from './pages/Personnel'
import { PagePieces } from './pages/Pieces'
import { PageProduction } from './pages/Production'
import { useSession } from './session'

/** Écrans livrés ; les autres modules affichent leur sprint prévu. */
const PAGES: Record<string, ComponentType<{ profil: Profil }>> = {
  '/ateliers': PageAteliers,
  '/personnel': PagePersonnel,
  '/production': PageProduction,
  '/incidents': PageIncidents,
  '/maintenances': PageMaintenances,
  '/pieces': PagePieces,
  '/fournisseurs': PageFournisseurs,
}

export function App() {
  const { profil } = useSession()
  if (!profil) return <PageConnexion />
  return (
    <Routes>
      <Route element={<Cadre profil={profil} />}>
        {modulesDe(profil.role).map(m => {
          const Page = PAGES[m.chemin]
          return <Route key={m.chemin} path={m.chemin} element={Page
            ? <Page profil={profil} />
            : <AVenir nom={m.nom} groupe={m.groupe} prevu={m.prevu ?? ''} />} />
        })}
        <Route path="*" element={<Navigate to={accueilDe(profil.role)} replace />} />
      </Route>
    </Routes>
  )
}

function AVenir({ nom, groupe, prevu }: { nom: string; groupe: string; prevu: string }) {
  return (
    <>
      <EnTete fil={groupe} titre={nom} />
      <div className="contenu"><p className="carte vide">Ce module n'est pas encore développé. Prévu : {prevu}.</p></div>
    </>
  )
}
