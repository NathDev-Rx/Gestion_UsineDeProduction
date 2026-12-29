import { X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type EtatMachine, type Ligne, type Machine } from '../api'
import { ETAT_LIGNE, ETAT_MACHINE } from '../etats'
import { ChoixEtat, dateFr } from './Commun'
import { notifier } from './Notification'

export async function lireParc(numAtelier: string) {
  const lignes = await api<Ligne[]>(`/ateliers/${numAtelier}/lignes`)
  const machines = await Promise.all(lignes.map(l => api<Machine[]>(`/lignes/${l.numLigne}/machines`)))
  return { numAtelier, lignes, machines: machines.flat() }
}

export async function changerEtatLigne(l: Ligne, etat: Ligne['etat']) {
  await api(`/lignes/${l.numLigne}`, 'PUT', { libelle: l.libelle, nbOperateurs: l.nbOperateurs, etat })
  notifier(`${l.numLigne} : ${ETAT_LIGNE[etat][0]}`)
}

export async function changerEtatMachine(m: Machine, etat: EtatMachine) {
  await api(`/machines/${m.idMachine}`, 'PUT', { designation: m.designation, numLigne: m.numLigne, etat })
  notifier(`${m.idMachine} : ${ETAT_MACHINE[etat][0]}`)
}

/** Schéma de l'atelier : les machines sont posées le long de leur ligne, on agit en cliquant dessus. */
export function Plan({ lignes, machines, agir }: {
  lignes: Ligne[]; machines: Machine[]
  /** Exécute le changement, recharge les données et affiche l'erreur éventuelle. */
  agir(action: () => Promise<void>): Promise<void>
}) {
  const [choix, setChoix] = useState<string | null>(null)
  return (
    <div className="plan">
      {lignes.map(l => {
        const postes = machines.filter(m => m.numLigne === l.numLigne)
        const machine = postes.find(m => m.idMachine === choix)
        return (
          <section key={l.numLigne} className="voie" aria-label={l.libelle}>
            <header>
              <h2>{l.libelle}</h2>
              <div><span className="discret">{l.numLigne}</span>
                <ChoixEtat libelle={`État de ${l.numLigne}`} etat={l.etat} etats={ETAT_LIGNE}
                  changer={etat => agir(() => changerEtatLigne(l, etat))} /></div>
            </header>
            <ol>
              {postes.map(m => (
                <li key={m.idMachine}>
                  <button className={ETAT_MACHINE[m.etat][1]} aria-expanded={m === machine}
                    onClick={() => setChoix(m === machine ? null : m.idMachine)}>
                    <b>{m.idMachine}</b>{m.etat !== 'EN_SERVICE' && <em>{ETAT_MACHINE[m.etat][0]}</em>}
                    <span>{m.designation}</span></button>
                </li>))}
              {!postes.length && <li className="discret">Aucune machine</li>}
            </ol>
            <div className="gestes">
              <Link className="bouton clair" to="/production" state={{ faire: true, ligne: l.numLigne }}>Produire</Link>
              <Link className="bouton clair" to="/incidents" state={{ faire: true, ligne: l.numLigne }}>Signaler</Link>
            </div>
            {machine && (
              <div className="machine" role="group" aria-label={machine.idMachine}>
                <p><strong>{machine.designation}</strong>
                  <span className="discret">{machine.derniereMaintenance ? `Maintenance le ${dateFr(machine.derniereMaintenance)}` : 'Jamais de maintenance'}</span></p>
                <div className="etats">{(Object.keys(ETAT_MACHINE) as EtatMachine[]).map(e => (
                  <button key={e} className={ETAT_MACHINE[e][1]} aria-pressed={e === machine.etat}
                    onClick={() => { if (e !== machine.etat) agir(() => changerEtatMachine(machine, e)) }}>{ETAT_MACHINE[e][0]}</button>))}</div>
                <Link className="bouton" to="/maintenances" state={{ faire: true, machine: machine.idMachine }}>Enregistrer une maintenance</Link>
                <Link className="lien" to={`/maintenances?machine=${machine.idMachine}`}>Historique</Link>
                <button className="icone" aria-label="Fermer" onClick={() => setChoix(null)}><X size={17} /></button>
              </div>
            )}
          </section>)
      })}
    </div>
  )
}
