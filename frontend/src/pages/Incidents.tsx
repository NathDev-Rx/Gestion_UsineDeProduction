import { CircleAlert, Clock, Gauge, Pencil, Plus, Tag } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api, type Incident, type LotChoix, type PageIncidents as Resultat, type Profil, type StatutIncident, type SyntheseIncidents, type TypeIncident } from '../api'
import { EnTete } from '../composants/Cadre'
import { dateFr, Indicateur, nb, nombre, Pagination, Puce } from '../composants/Commun'
import { Formulaire, type Champ } from '../composants/Formulaire'

const STATUT: Record<StatutIncident, [string, string]> = {
  OUVERT: ['Ouvert', 'rouge'], SUIVI: ['Suivi', 'orange'], RESOLU: ['Résolu', 'vert'],
}
const COULEURS = ['rouge', 'orange', 'bleu', 'mauve']
/** Objectif d'arrêt moyen par incident affiché sur la maquette, en minutes. */
const CIBLE = 45

/** 580 → « 9h 40min » */
const duree = (minutes: number) => minutes < 60 ? `${minutes} min`
  : `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${String(minutes % 60).padStart(2, '0')}min` : ''}`

type Saisie = { type: 'type'; typeIncident?: TypeIncident } | { type: 'incident'; incident: Incident }

export function PageIncidents({ profil }: { profil: Profil }) {
  const [reference, setReference] = useState<{ types: TypeIncident[]; synthese: SyntheseIncidents; lots: LotChoix[] } | null>(null)
  const [resultat, setResultat] = useState<Resultat | null>(null)
  const [filtre, setFiltre] = useState<{ type: string | null; page: number }>({ type: null, page: 0 })
  const [saisie, setSaisie] = useState<Saisie | null>(null)
  const [declare, setDeclare] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const panneau = useRef<HTMLElement>(null)

  const responsable = profil.role === 'RESPONSABLE_ATELIER'

  useEffect(() => {
    let actif = true
    Promise.all([api<TypeIncident[]>('/types-incident'), api<SyntheseIncidents>('/incidents/synthese'), api<LotChoix[]>('/incidents/lots')]).then(
      ([types, synthese, lots]) => { if (actif) setReference({ types, synthese, lots }) },
      (e: Error) => { if (actif) setErreur(e.message) },
    )
    return () => { actif = false }
  }, [version])

  useEffect(() => {
    let actif = true
    const parametres = new URLSearchParams({ page: String(filtre.page) })
    if (filtre.type) parametres.set('type', filtre.type)
    api<Resultat>(`/incidents?${parametres}`).then(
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

  async function enregistrer(chemin: string, methode: string, corps?: unknown) {
    await api(chemin, methode, corps)
    setSaisie(null)
    setVersion(v => v + 1)
  }

  async function declarer(valeurs: Record<string, string>) {
    const { numIncident } = await api<{ numIncident: string }>('/incidents', 'POST', valeurs)
    setDeclare(numIncident)
    setFiltre({ type: null, page: 0 })
    setVersion(v => v + 1)
  }

  const titre = "Gestion des incidents & temps d'arrêt"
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

  const { types, synthese, lots } = reference
  const typeChoisi = types.find(t => t.codeType === filtre.type)
  const principal = types.reduce<TypeIncident | null>((max, t) => t.casMois > (max?.casMois ?? 0) ? t : max, null)
  const moyenne = synthese.incidents ? Math.round(synthese.tempsArret / synthese.incidents) : null
  const evolution = synthese.incidentsPrecedents
    ? Math.round((synthese.incidents / synthese.incidentsPrecedents - 1) * 100) : null

  const champsIncident = (i?: Incident): Champ[] => [
    { nom: 'codeType', libelle: "Type d'incident", valeur: i?.codeType,
      options: types.map(t => ({ valeur: t.codeType, texte: `${t.codeType} • ${t.libelle}` })) },
    { nom: 'tempsArret', libelle: "Temps d'arrêt engendré (minutes)", type: 'number', a: 43200, valeur: i?.tempsArret },
    { nom: 'observations', libelle: 'Observations (facultatif)', type: 'textarea', max: 500, facultatif: true, valeur: i?.observations ?? '' },
  ]

  return (
    <>
      <EnTete fil="Opérations" titre={titre}>
        <button className="bouton" onClick={() => {
          panneau.current?.scrollIntoView({ block: 'nearest' })
          panneau.current?.querySelector('select')?.focus()
        }}><Plus size={16} />Déclarer un incident</button>
      </EnTete>
      <div className="contenu">
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        <div className="indicateurs">
          <Indicateur titre="Incidents déclarés (mois)" valeur={nb(synthese.incidents, 'incident')} icone={CircleAlert}>
            {evolution === null ? 'Aucun sur la même période du mois dernier'
              : <><span className={`puce ${evolution > 0 ? 'rouge' : 'vert'}`}>{evolution > 0 && '+'}{evolution} %</span> vs même période du mois dernier</>}
          </Indicateur>
          <Indicateur titre="Temps d'arrêt cumulé (mois)" valeur={duree(synthese.tempsArret)} icone={Clock}>
            <span className="puce rouge">{nombre(synthese.tempsArret)} min</span> total mesuré</Indicateur>
          <Indicateur titre="Arrêt moyen / incident" valeur={moyenne === null ? '—' : duree(moyenne)} icone={Gauge}>
            <span className="puce bleu">cible &lt; {CIBLE} min</span>
            {moyenne !== null && (moyenne < CIBLE ? " dans l'objectif" : ' hors objectif')}</Indicateur>
          <Indicateur titre="Type principal (mois)" valeur={principal?.codeType ?? '—'} icone={Tag}>
            {principal
              ? <><span className="puce orange">{principal.casMois} cas ({Math.round(principal.casMois / synthese.incidents * 100)} %)</span> {principal.libelle}</>
              : 'Aucun incident ce mois-ci'}</Indicateur>
        </div>

        <div className="colonnes formulaire-droite">
          <div className="pile large">
            <section className="carte">
              <div className="titre-carte"><h2>Référentiel des types d'incidents</h2>
                {responsable && typeChoisi && <button className="bouton doux" onClick={() => setSaisie({ type: 'type', typeIncident: typeChoisi })}>
                  <Pencil size={14} />Modifier {typeChoisi.codeType}</button>}
                {responsable && <button className="bouton doux" onClick={() => setSaisie({ type: 'type' })}>
                  <Plus size={15} />Nouveau type</button>}</div>
              {types.length
                ? <div className="grille-types">{types.map((t, i) => (
                    <button key={t.codeType} className={`type ${COULEURS[i % COULEURS.length]}`} aria-pressed={t === typeChoisi}
                      onClick={() => setFiltre({ type: t === typeChoisi ? null : t.codeType, page: 0 })}>
                      <strong>{t.codeType}</strong><span>{t.libelle}</span>
                      <small>{t.casMois} cas ce mois • {nombre(t.casTotal)} au total</small>
                    </button>))}</div>
                : <p className="vide">Aucun type d'incident.{responsable ? ' Créez-en un pour permettre les déclarations.' : ''}</p>}
            </section>

            <section className="carte">
              <div className="titre-carte">
                <h2>Historique des incidents{typeChoisi && ` — ${typeChoisi.codeType}`} ({nombre(resultat.total)})</h2>
                {typeChoisi && <button className="lien" onClick={() => setFiltre({ type: null, page: 0 })}>Voir tous les types</button>}
              </div>
              {!resultat.incidents.length ? <p className="vide">Aucun incident déclaré.</p>
                : <div className="defilement"><table>
                    <thead><tr><th>N° inc.</th><th>Lot unique</th><th>Type</th><th>Arrêt</th><th>Déclaré par</th><th>Statut</th>
                      {responsable && <th><span className="lecteur">Actions</span></th>}</tr></thead>
                    <tbody>{resultat.incidents.map(i => (
                      <tr key={i.numIncident}>
                        <td><strong>{i.numIncident}</strong><div className="discret">{dateFr(i.dateDeclaration)}</div></td>
                        <td><span className="bleu">{i.idLot}</span><div className="discret">{i.numLigne}</div></td>
                        <td>{i.libelleType}{i.observations && <div className="discret">{i.observations}</div>}</td>
                        <td className="nombre">{duree(i.tempsArret)}</td>
                        <td>{i.nomDeclarant}<div className="discret">{i.matricule}</div></td>
                        <td><Puce etat={STATUT[i.statut]} /></td>
                        {responsable && <td className="fin">{i.modifiable && <button className="icone" title="Suivre ou modifier"
                          aria-label={`Modifier ${i.numIncident}`} onClick={() => setSaisie({ type: 'incident', incident: i })}><Pencil size={15} /></button>}</td>}
                      </tr>))}</tbody>
                  </table></div>}
              <Pagination page={resultat.page} pages={resultat.pages} aller={page => setFiltre(f => ({ ...f, page }))} />
            </section>
          </div>

          <section className="carte" ref={panneau}>
            {declare && <p className="regle succes" role="status">Incident {declare} enregistré.</p>}
            {!lots.length || !types.length
              ? <><h2>Déclarer un incident</h2><p className="vide">
                  {lots.length ? "Il faut d'abord créer un type d'incident." : 'Aucun lot de production sur lequel déclarer un incident.'}</p></>
              : <Formulaire key={declare} titre="Déclarer un incident"
                  regle="RG05 : un incident concerne un et un seul lot et exige un temps d'arrêt. Le numéro et la date sont automatiques."
                  valider="Enregistrer l'incident" onValider={declarer}
                  champs={[
                    { nom: 'idLot', libelle: 'Lot de production concerné',
                      options: lots.map(l => ({ valeur: l.idLot, texte: `${l.idLot} • ${l.numLigne} • ${l.refProduit} ${l.designation}` })) },
                    ...champsIncident(),
                  ]} />}
          </section>
        </div>
      </div>

      {saisie?.type === 'type' && (
        <Formulaire titre={saisie.typeIncident ? `Modifier ${saisie.typeIncident.codeType}` : "Nouveau type d'incident"}
          valider="Enregistrer le type" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'codeType', libelle: 'Code type', valeur: saisie.typeIncident?.codeType, code: true, fige: !!saisie.typeIncident, aide: saisie.typeIncident ? undefined : 'Exemple : INC-SEC' },
            { nom: 'libelle', libelle: 'Libellé', valeur: saisie.typeIncident?.libelle },
          ]}
          onValider={v => saisie.typeIncident
            ? enregistrer(`/types-incident/${saisie.typeIncident.codeType}`, 'PUT', v)
            : enregistrer('/types-incident', 'POST', v)}
          onSupprimer={saisie.typeIncident && (async () => {
            await enregistrer(`/types-incident/${saisie.typeIncident!.codeType}`, 'DELETE')
            setFiltre({ type: null, page: 0 })
          })} />
      )}
      {saisie?.type === 'incident' && (
        <Formulaire titre={`${saisie.incident.numIncident} — ${saisie.incident.idLot}`}
          regle={`Déclaré par ${saisie.incident.nomDeclarant} le ${dateFr(saisie.incident.dateDeclaration)}. Le lot ne peut pas changer (RG05).`}
          valider="Enregistrer le suivi" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'statut', libelle: 'Statut', valeur: saisie.incident.statut,
              options: Object.entries(STATUT).map(([valeur, [texte]]) => ({ valeur, texte })) },
            ...champsIncident(saisie.incident),
          ]}
          onValider={v => enregistrer(`/incidents/${saisie.incident.numIncident}`, 'PUT', v)}
          onSupprimer={() => enregistrer(`/incidents/${saisie.incident.numIncident}`, 'DELETE')} />
      )}
    </>
  )
}
