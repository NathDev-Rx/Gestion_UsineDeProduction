import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Profil, type SyntheseIncidents, type SyntheseLots, type SyntheseMaintenances } from '../api'
import { nb } from '../composants/Commun'

/** Accueil de l'opérateur : ses trois gestes, lisibles debout devant la machine. */
export function PagePoste({ profil }: { profil: Profil }) {
  const [lots, setLots] = useState<SyntheseLots | null>(null)
  const [incidents, setIncidents] = useState<SyntheseIncidents | null>(null)
  const [maintenances, setMaintenances] = useState<SyntheseMaintenances | null>(null)

  // Simples repères : sans réponse, les trois gestes restent utilisables.
  useEffect(() => {
    api<SyntheseLots>('/lots/synthese').then(setLots, () => {})
    api<SyntheseIncidents>('/incidents/synthese').then(setIncidents, () => {})
    api<SyntheseMaintenances>('/maintenances/synthese').then(setMaintenances, () => {})
  }, [])

  const gestes = [
    { vers: '/production', texte: "J'ai produit un lot", repere: lots && `${nb(lots.lotsJour, 'lot')} aujourd'hui dans l'usine` },
    { vers: '/incidents', texte: 'Il y a un incident', repere: incidents && `${nb(incidents.incidents, 'incident')} ce mois-ci` },
    { vers: '/maintenances', texte: 'Je répare une machine', repere: maintenances && `${maintenances.enCours} en cours, ${maintenances.planifiees} à venir` },
  ]
  return (
    <div className="poste">
      <h1>Bonjour {profil.nom}</h1>
      <div className="bandes">{gestes.map(g => (
        <Link key={g.vers} className="bande" to={g.vers} state={{ faire: true }}>
          <strong>{g.texte}</strong><span>{g.repere}</span><ArrowRight size={30} strokeWidth={1.5} /></Link>))}</div>
    </div>
  )
}
