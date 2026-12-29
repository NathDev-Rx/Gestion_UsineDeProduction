import { Pencil, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, type ChoixMaintenance, type Maintenance, type PageMaintenances as Resultat, type Profil, type SyntheseMaintenances } from '../api'
import { EnTete } from '../composants/Cadre'
import { aujourdhui, Chargement, dateFr, duree, Indicateur, nombre, Pagination, Puce } from '../composants/Commun'
import { Formulaire, type Champ } from '../composants/Formulaire'
import { STATUT_MAINTENANCE } from '../etats'
import { useGeste } from '../modules'

/** Valeurs du formulaire → corps attendu par l'API. */
const corps = ({ matricules, pieces, ...v }: Record<string, string>) => ({
  ...v,
  matricules: matricules ? matricules.split(',') : [],
  pieces: pieces ? pieces.split(',').map(p => {
    const [refPiece, quantite] = p.split(':')
    return { refPiece, quantite }
  }) : [],
})

export function PageMaintenances({ profil }: { profil: Profil }) {
  const [parametres] = useSearchParams()
  const [reference, setReference] = useState<{ synthese: SyntheseMaintenances; choix: ChoixMaintenance } | null>(null)
  const [resultat, setResultat] = useState<Resultat | null>(null)
  const [filtre, setFiltre] = useState({ machine: parametres.get('machine') ?? '', page: 0 })
  const [machine, setMachine] = useState<string>()
  const [saisie, setSaisie] = useState<Maintenance | 'nouvelle' | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const operateur = profil.role === 'OPERATEUR'

  useEffect(() => {
    let actif = true
    Promise.all([api<SyntheseMaintenances>('/maintenances/synthese'), api<ChoixMaintenance>('/maintenances/choix')]).then(
      ([synthese, choix]) => { if (actif) setReference({ synthese, choix }) },
      (e: Error) => { if (actif) setErreur(e.message) },
    )
    return () => { actif = false }
  }, [version])

  useEffect(() => {
    let actif = true
    const parametres = new URLSearchParams({ page: String(filtre.page) })
    if (filtre.machine) parametres.set('machine', filtre.machine)
    api<Resultat>(`/maintenances?${parametres}`).then(
      r => {
        if (!actif) return
        setErreur(null)
        if (r.page > 0 && r.page >= r.pages) setFiltre(f => ({ ...f, page: Math.max(r.pages - 1, 0) }))
        else setResultat(r)
      },
      (e: Error) => { if (actif) setErreur(e.message) },
    )
    return () => { actif = false }
  }, [filtre, version])

  useGeste(!!reference, contexte => { setMachine(contexte.machine); setSaisie('nouvelle') })

  async function enregistrer(chemin: string, methode: string, donnees?: unknown) {
    await api(chemin, methode, donnees)
    setSaisie(null)
    setVersion(v => v + 1)
  }

  async function creer(valeurs: Record<string, string>) {
    const { idMaintenance } = await api<{ idMaintenance: string }>('/maintenances', 'POST', corps(valeurs))
    setFiltre({ machine: '', page: 0 })
    setSaisie(null)
    setVersion(v => v + 1)
    return `Maintenance ${idMaintenance} enregistrée`
  }

  const titre = 'Maintenances'
  if (!reference || !resultat) {
    return (
      <>
        <EnTete titre={titre} />
        <div className="contenu">{erreur
          ? <p className="alerte" role="alert">{erreur}{' '}
              <button className="lien" onClick={() => setVersion(v => v + 1)}>Réessayer</button></p>
          : <Chargement />}</div>
      </>
    )
  }

  const { synthese, choix } = reference
  const autorisees = choix.machines.filter(m => m.autorisee)
  const collegues = choix.operateurs.filter(o => !operateur || o.matricule !== profil.matricule)

  const champs = (m?: Maintenance): Champ[] => [
    { nom: 'dateDebut', libelle: 'Date de début', type: 'date', valeur: m?.dateDebut ?? aujourdhui() },
    { nom: 'heureDebut', libelle: 'Heure de début', type: 'time', valeur: m?.heureDebut },
    { nom: 'duree', libelle: 'Durée (minutes)', type: 'number', a: 10080, valeur: m?.duree },
    { nom: 'matricules', libelle: operateur ? 'Autres intervenants' : 'Opérateurs intervenants', multiple: true,
      aide: operateur ? "Vous êtes inscrit d'office comme intervenant." : undefined,
      valeur: m?.intervenants.map(o => o.matricule).join(','),
      options: collegues.map(o => ({ valeur: o.matricule, texte: `${o.nom} (${o.matricule})` })) },
    { nom: 'pieces', libelle: 'Pièces consommées (facultatif)', quantites: { ajouter: 'Ajouter une pièce', element: 'Pièce' }, a: 10000,
      aide: "Elles sortent du stock dès l'enregistrement.",
      valeur: m?.pieces.map(p => `${p.refPiece}:${p.quantite}`).join(','),
      options: choix.pieces.map(p => ({ valeur: p.refPiece, texte: `${p.refPiece} (${nombre(p.qteStock)} en stock) • ${p.libelle}` })) },
  ]

  return (
    <>
      <EnTete titre={titre}>
        <button className="bouton" disabled={!autorisees.length} title={autorisees.length ? undefined : 'Aucune machine sur laquelle intervenir'}
          onClick={() => { setMachine(undefined); setSaisie('nouvelle') }}><Plus size={16} />Nouvelle maintenance</button>
      </EnTete>
      <div className="contenu">
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        <div className="indicateurs">
          <Indicateur titre="Interventions ce mois" valeur={nombre(synthese.interventions)}>{synthese.enCours} en cours</Indicateur>
          <Indicateur titre="Temps passé ce mois" valeur={duree(synthese.minutes)}>
            {synthese.interventions ? `${duree(Math.round(synthese.minutes / synthese.interventions))} en moyenne` : 'aucune intervention'}</Indicateur>
          <Indicateur titre="Planifiées" valeur={nombre(synthese.planifiees)}>à venir</Indicateur>
          <Indicateur titre="Pièces consommées ce mois" valeur={nombre(synthese.piecesConsommees)}>sorties du stock</Indicateur>
        </div>

          <section className="carte">
            <div className="titre-carte">
              <h2>Historique des maintenances ({nombre(resultat.total)})</h2>
              <select className="filtre" aria-label="Filtrer par machine" value={filtre.machine}
                onChange={e => setFiltre({ machine: e.target.value, page: 0 })}>
                <option value="">Toutes les machines</option>
                {choix.machines.map(m => <option key={m.idMachine} value={m.idMachine}>{m.idMachine} • {m.designation}</option>)}
              </select>
            </div>
            {!resultat.maintenances.length
              ? <p className="vide">Aucune maintenance enregistrée{filtre.machine && ' sur cette machine'}.</p>
              : <div className="defilement"><table>
                  <thead><tr><th>N° maint.</th><th>Machine</th><th>Intervenants</th><th>Pièces</th><th className="nombre">Durée</th><th>Statut</th>
                    <th><span className="lecteur">Actions</span></th></tr></thead>
                  <tbody>{resultat.maintenances.map(m => (
                    <tr key={m.idMaintenance}>
                      <td><strong>{m.idMaintenance}</strong><div className="discret">{dateFr(m.dateDebut)} {m.heureDebut}</div></td>
                      <td><span className="bleu">{m.idMachine}</span> {m.designation}<div className="discret">{m.numLigne}</div></td>
                      <td>{m.intervenants.map(o => o.nom).join(', ')}</td>
                      <td>{m.pieces.length
                        ? m.pieces.map(p => <div key={p.refPiece} className="insecable" title={p.libelle}>{nombre(p.quantite)} × {p.refPiece}</div>)
                        : <span className="discret">Aucune</span>}</td>
                      <td className="nombre">{duree(m.duree)}</td>
                      <td><Puce etat={STATUT_MAINTENANCE[m.statut]} /></td>
                      <td className="fin">{m.modifiable && <button className="icone" title="Modifier"
                        aria-label={`Modifier ${m.idMaintenance}`} onClick={() => setSaisie(m)}><Pencil size={15} /></button>}</td>
                    </tr>))}</tbody>
                </table></div>}
            <Pagination page={resultat.page} pages={resultat.pages} aller={page => setFiltre(f => ({ ...f, page }))} />
          </section>

      </div>

      {saisie === 'nouvelle' && (
        <Formulaire titre="Nouvelle maintenance"
          regle="RG06 : un ou plusieurs opérateurs interviennent sur une machine. Une date à venir planifie l'intervention ; les pièces pourront être ajoutées ensuite."
          valider="Enregistrer la maintenance" onFermer={() => setSaisie(null)} onValider={creer}
          champs={[
            { nom: 'idMachine', libelle: 'Machine concernée', valeur: machine,
              options: autorisees.map(m => ({ valeur: m.idMachine, texte: `${m.idMachine} • ${m.designation} (${m.numLigne})` })) },
            ...champs(),
          ]} />
      )}
      {saisie && saisie !== 'nouvelle' && (
        <Formulaire titre={`${saisie.idMaintenance} — ${saisie.idMachine} ${saisie.designation}`}
          regle={`Corriger les pièces ${saisie.supprimable ? 'ou supprimer la maintenance ' : ''}réajuste le stock.`}
          valider="Enregistrer les modifications" onFermer={() => setSaisie(null)} champs={champs(saisie)}
          onValider={v => enregistrer(`/maintenances/${saisie.idMaintenance}`, 'PUT', corps(v))}
          onSupprimer={saisie.supprimable ? () => enregistrer(`/maintenances/${saisie.idMaintenance}`, 'DELETE') : undefined} />
      )}
    </>
  )
}
