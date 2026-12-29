import { Boxes, CalendarClock, Clock, Pencil, Plus, Wrench } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api, type ChoixMaintenance, type Maintenance, type PageMaintenances as Resultat, type Profil, type StatutMaintenance, type SyntheseMaintenances } from '../api'
import { EnTete } from '../composants/Cadre'
import { aujourdhui, dateFr, duree, Indicateur, nb, nombre, Pagination, Puce } from '../composants/Commun'
import { Formulaire, type Champ } from '../composants/Formulaire'

const STATUT: Record<StatutMaintenance, [string, string]> = {
  PLANIFIEE: ['Planifiée', 'bleu'], EN_COURS: ['En cours', 'mauve'], CLOTUREE: ['Clôturée', 'vert'],
}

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
  const [reference, setReference] = useState<{ synthese: SyntheseMaintenances; choix: ChoixMaintenance } | null>(null)
  const [resultat, setResultat] = useState<Resultat | null>(null)
  const [filtre, setFiltre] = useState({ machine: '', page: 0 })
  const [saisie, setSaisie] = useState<Maintenance | null>(null)
  const [enregistree, setEnregistree] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const panneau = useRef<HTMLElement>(null)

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

  async function enregistrer(chemin: string, methode: string, donnees?: unknown) {
    await api(chemin, methode, donnees)
    setSaisie(null)
    setVersion(v => v + 1)
  }

  async function creer(valeurs: Record<string, string>) {
    const { idMaintenance } = await api<{ idMaintenance: string }>('/maintenances', 'POST', corps(valeurs))
    setEnregistree(idMaintenance)
    setFiltre({ machine: '', page: 0 })
    setVersion(v => v + 1)
  }

  const titre = 'Gestion des maintenances'
  if (!reference || !resultat) {
    return (
      <>
        <EnTete fil="Opérations" titre={titre} />
        <div className="contenu">{erreur
          ? <p className="alerte" role="alert">{erreur}{' '}
              <button className="lien" onClick={() => setVersion(v => v + 1)}>Réessayer</button></p>
          : <p className="vide">Chargement…</p>}</div>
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
      <EnTete fil="Opérations" titre={titre}>
        <button className="bouton" onClick={() => {
          panneau.current?.scrollIntoView({ block: 'nearest' })
          panneau.current?.querySelector('select')?.focus()
        }}><Plus size={16} />Nouvelle maintenance</button>
      </EnTete>
      <div className="contenu">
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        <div className="indicateurs">
          <Indicateur titre="Interventions (mois)" valeur={nb(synthese.interventions, 'intervention')} icone={Wrench}>
            <span className="puce mauve">{synthese.enCours}</span> en cours</Indicateur>
          <Indicateur titre="Temps de maintenance (mois)" valeur={duree(synthese.minutes)} icone={Clock}>
            {synthese.interventions
              ? <><span className="puce bleu">{duree(Math.round(synthese.minutes / synthese.interventions))}</span> en moyenne</>
              : 'Aucune intervention ce mois-ci'}</Indicateur>
          <Indicateur titre="Maintenances planifiées" valeur={nombre(synthese.planifiees)} icone={CalendarClock}>
            <span className="puce bleu">à venir</span></Indicateur>
          <Indicateur titre="Pièces consommées (mois)" valeur={nb(synthese.piecesConsommees, 'pièce')} icone={Boxes}>
            <span className="puce orange">sorties du stock</span></Indicateur>
        </div>

        <div className="colonnes formulaire-droite">
          <section className="carte">
            <div className="titre-carte">
              <h2>Historique des maintenances ({nombre(resultat.total)})</h2>
              <select className="filtre" aria-label="Filtrer par machine" value={filtre.machine}
                onChange={e => setFiltre({ machine: e.target.value, page: 0 })}>
                <option value="">Toutes les machines</option>
                {choix.machines.map(m => <option key={m.idMachine} value={m.idMachine}>{m.idMachine} • {m.designation}</option>)}
              </select>
            </div>
            <p className="regle"><strong>Règle RG06</strong>
              Un ou plusieurs opérateurs interviennent sur une machine et notent la date, l'heure, la durée et les pièces consommées.</p>
            {!resultat.maintenances.length
              ? <p className="vide">Aucune maintenance enregistrée{filtre.machine && ' sur cette machine'}.</p>
              : <div className="defilement"><table>
                  <thead><tr><th>N° maint.</th><th>Machine</th><th>Intervenants</th><th>Pièces</th><th>Durée</th><th>Statut</th>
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
                      <td><Puce etat={STATUT[m.statut]} /></td>
                      <td className="fin">{m.modifiable && <button className="icone" title="Modifier"
                        aria-label={`Modifier ${m.idMaintenance}`} onClick={() => setSaisie(m)}><Pencil size={15} /></button>}</td>
                    </tr>))}</tbody>
                </table></div>}
            <Pagination page={resultat.page} pages={resultat.pages} aller={page => setFiltre(f => ({ ...f, page }))} />
          </section>

          <section className="carte" ref={panneau}>
            {enregistree && <p className="regle succes" role="status">Maintenance {enregistree} enregistrée.</p>}
            {!autorisees.length
              ? <><h2>Enregistrer une maintenance</h2><p className="vide">Aucune machine sur laquelle intervenir.</p></>
              : <Formulaire key={enregistree} titre="Enregistrer une maintenance"
                  regle="Une date à venir planifie l'intervention : les pièces pourront être ajoutées ensuite."
                  valider="Enregistrer la maintenance" onValider={creer}
                  champs={[
                    { nom: 'idMachine', libelle: 'Machine concernée',
                      options: autorisees.map(m => ({ valeur: m.idMachine, texte: `${m.idMachine} • ${m.designation} (${m.numLigne})` })) },
                    ...champs(),
                  ]} />}
          </section>
        </div>
      </div>

      {saisie && (
        <Formulaire titre={`${saisie.idMaintenance} — ${saisie.idMachine} ${saisie.designation}`}
          regle={`Corriger les pièces ${saisie.supprimable ? 'ou supprimer la maintenance ' : ''}réajuste le stock.`}
          valider="Enregistrer les modifications" onFermer={() => setSaisie(null)} champs={champs(saisie)}
          onValider={v => enregistrer(`/maintenances/${saisie.idMaintenance}`, 'PUT', corps(v))}
          onSupprimer={saisie.supprimable ? () => enregistrer(`/maintenances/${saisie.idMaintenance}`, 'DELETE') : undefined} />
      )}
    </>
  )
}
