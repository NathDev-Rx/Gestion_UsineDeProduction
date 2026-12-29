import type { ComponentType } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import type { Profil } from './api'
import { Cadre } from './composants/Cadre'
import { accueilDe, modulesDe } from './modules'
import { PageAteliers } from './pages/Ateliers'
import { PageConnexion } from './pages/Connexion'
import { PageFournisseurs } from './pages/Fournisseurs'
import { PageIncidents } from './pages/Incidents'
import { PageMaintenances } from './pages/Maintenances'
import { PageMonEquipe } from './pages/MonEquipe'
import { PagePersonnel } from './pages/Personnel'
import { PagePieces } from './pages/Pieces'
import { PagePoste } from './pages/Poste'
import { PageProduction } from './pages/Production'
import { PageTableauDeBord } from './pages/TableauDeBord'
import { useSession } from './session'

const PAGES: Record<string, ComponentType<{ profil: Profil }>> = {
  '/tableau-de-bord': PageTableauDeBord,
  '/poste': PagePoste,
  '/ateliers': PageAteliers,
  '/personnel': PagePersonnel,
  '/production': PageProduction,
  '/incidents': PageIncidents,
  '/maintenances': PageMaintenances,
  '/pieces': PagePieces,
  '/fournisseurs': PageFournisseurs,
  '/mon-equipe': PageMonEquipe,
}

export function App() {
  const { profil } = useSession()
  if (!profil) return <PageConnexion />
  return (
    <Routes>
      <Route element={<Cadre profil={profil} />}>
        {modulesDe(profil.role).map(m => {
          const Page = PAGES[m.chemin]
          return <Route key={m.chemin} path={m.chemin} element={<Page profil={profil} />} />
        })}
        <Route path="*" element={<Navigate to={accueilDe(profil.role)} replace />} />
      </Route>
    </Routes>
  )
}
