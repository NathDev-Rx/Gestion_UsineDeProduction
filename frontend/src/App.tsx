import { Navigate, Route, Routes } from 'react-router-dom'
import { Cadre, EnTete } from './composants/Cadre'
import { accueilDe, modulesDe } from './modules'
import { PageAteliers } from './pages/Ateliers'
import { PageConnexion } from './pages/Connexion'
import { useSession } from './session'

export function App() {
  const { profil } = useSession()
  if (!profil) return <PageConnexion />
  return (
    <Routes>
      <Route element={<Cadre profil={profil} />}>
        {modulesDe(profil.role).map(m => (
          <Route key={m.chemin} path={m.chemin} element={m.prevu
            ? <AVenir nom={m.nom} groupe={m.groupe} prevu={m.prevu} />
            : <PageAteliers profil={profil} />} />
        ))}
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
