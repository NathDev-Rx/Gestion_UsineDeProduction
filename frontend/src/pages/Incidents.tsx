import { Pencil, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type Incident, type LotChoix, type PageIncidents as Resultat, type Profil, type SyntheseIncidents, type TypeIncident } from '../api'
import { EnTete } from '../composants/Cadre'
import { Chargement, ChoixEtat, dateFr, duree, Indicateur, nombre, Pagination, Puce } from '../composants/Commun'
import { Formulaire, type Champ } from '../composants/Formulaire'
import { notifier } from '../composants/Notification'
import { STATUT_INCIDENT } from '../etats'
import { useGeste } from '../modules'

/** Objectif d'arrêt moyen par incident affiché sur la maquette, en minutes. */
const CIBLE = 45

type Saisie = { type: 'type'; typeIncident?: TypeIncident } | { type: 'incident'; incident: Incident } | { type: 'declaration'; ligne?: string }

export function PageIncidents({ profil }: { profil: Profil }) {
  const [reference, setReference] = useState<{ types: TypeIncident[]; synthese: SyntheseIncidents; lots: LotChoix[] } | null>(null)
  const [resultat, setResultat] = useState<Resultat | null>(null)
  const [filtre, setFiltre] = useState<{ type: string | null; page: number }>({ type: null, page: 0 })
  const [saisie, setSaisie] = useState<Saisie | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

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

  useGeste(!!reference?.lots.length && !!reference.types.length, ({ ligne }) => setSaisie({ type: 'declaration', ligne }))

  async function enregistrer(chemin: string, methode: string, corps?: unknown) {
    await api(chemin, methode, corps)
    setSaisie(null)
    setVersion(v => v + 1)
  }

  async function changerStatut(i: Incident, statut: Incident['statut']) {
    try {
      await enregistrer(`/incidents/${i.numIncident}`, 'PUT',
        { codeType: i.codeType, tempsArret: i.tempsArret, observations: i.observations ?? '', statut })
      notifier(`${i.numIncident} : ${STATUT_INCIDENT[statut][0]}`)
    } catch (e) {
      setErreur((e as Error).message)
    }
  }

  async function declarer(valeurs: Record<string, string>) {
    const { numIncident } = await api<{ numIncident: string }>('/incidents', 'POST', valeurs)
    setFiltre({ type: null, page: 0 })
    setSaisie(null)
    setVersion(v => v + 1)
    return `Incident ${numIncident} enregistré`
  }

  const titre = 'Incidents'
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
      <EnTete titre={titre}>
        {responsable && <button className="bouton clair" onClick={() => setSaisie({ type: 'type' })}>Nouveau type</button>}
        <button className="bouton" disabled={!lots.length || !types.length}
          title={!types.length ? "Il faut d'abord créer un type d'incident" : !lots.length ? 'Aucun lot de production enregistré' : undefined}
          onClick={() => setSaisie({ type: 'declaration' })}><Plus size={16} />Déclarer un incident</button>
      </EnTete>
      <div className="contenu">
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        <div className="indicateurs">
          <Indicateur titre="Incidents ce mois" valeur={nombre(synthese.incidents)}>
            {evolution === null ? 'aucun à la même date le mois dernier'
              : <><span className={`puce ${evolution > 0 ? 'rouge' : 'vert'}`}>{evolution > 0 && '+'}{evolution} %</span> sur un mois</>}
          </Indicateur>
          <Indicateur titre="Temps d'arrêt ce mois" valeur={duree(synthese.tempsArret)}>{nombre(synthese.tempsArret)} min au total</Indicateur>
          <Indicateur titre="Arrêt moyen" valeur={moyenne === null ? '—' : duree(moyenne)}>
            <span className={moyenne === null ? undefined : `puce ${moyenne < CIBLE ? 'vert' : 'rouge'}`}>
              objectif {moyenne !== null && (moyenne < CIBLE ? 'tenu' : 'dépassé')} : moins de {CIBLE} min</span></Indicateur>
          <Indicateur titre="Cause principale" valeur={principal?.libelle ?? '—'}>
            {principal ? `${principal.casMois} cas sur ${synthese.incidents}` : 'aucun incident ce mois-ci'}</Indicateur>
        </div>

        <section className="carte">
          <div className="onglets" role="group" aria-label="Filtrer par type">
            <button aria-pressed={!typeChoisi} onClick={() => setFiltre({ type: null, page: 0 })}>Tous</button>
            {types.map(t => (
              <button key={t.codeType} aria-pressed={t === typeChoisi} title={t.codeType}
                onClick={() => setFiltre({ type: t.codeType, page: 0 })}>{t.libelle}<small>{nombre(t.casTotal)}</small></button>))}
          </div>
              <div className="titre-carte">
                <h2>{typeChoisi ? typeChoisi.libelle : 'Tous les incidents'} ({nombre(resultat.total)})</h2>
                {responsable && typeChoisi && <button className="bouton clair" onClick={() => setSaisie({ type: 'type', typeIncident: typeChoisi })}>
                  Modifier {typeChoisi.codeType}</button>}
              </div>
              {!resultat.incidents.length ? <p className="vide">Aucun incident déclaré.</p>
                : <div className="defilement"><table>
                    <thead><tr><th>N° inc.</th><th>Lot unique</th><th>Type</th><th className="nombre">Arrêt</th><th>Déclaré par</th><th>Statut</th>
                      {responsable && <th><span className="lecteur">Actions</span></th>}</tr></thead>
                    <tbody>{resultat.incidents.map(i => (
                      <tr key={i.numIncident}>
                        <td><strong>{i.numIncident}</strong><div className="discret">{dateFr(i.dateDeclaration)}</div></td>
                        <td><span className="bleu">{i.idLot}</span><div className="discret">{i.numLigne}</div></td>
                        <td>{i.libelleType}{i.observations && <div className="discret">{i.observations}</div>}</td>
                        <td className="nombre">{duree(i.tempsArret)}</td>
                        <td>{i.nomDeclarant}<div className="discret">{i.matricule}</div></td>
                        <td>{responsable && i.modifiable
                          ? <ChoixEtat libelle={`Statut de ${i.numIncident}`} etat={i.statut} etats={STATUT_INCIDENT}
                              changer={statut => changerStatut(i, statut)} />
                          : <Puce etat={STATUT_INCIDENT[i.statut]} />}</td>
                        {responsable && <td className="fin">{i.modifiable && <button className="icone" title="Suivre ou modifier"
                          aria-label={`Modifier ${i.numIncident}`} onClick={() => setSaisie({ type: 'incident', incident: i })}><Pencil size={15} /></button>}</td>}
                      </tr>))}</tbody>
                  </table></div>}
              <Pagination page={resultat.page} pages={resultat.pages} aller={page => setFiltre(f => ({ ...f, page }))} />
        </section>
      </div>

      {saisie?.type === 'declaration' && (
        <Formulaire titre="Déclarer un incident"
          regle="RG05 : un incident concerne un et un seul lot et exige un temps d'arrêt. Le numéro et la date sont automatiques."
          valider="Enregistrer l'incident" onFermer={() => setSaisie(null)} onValider={declarer}
          champs={[
            { nom: 'idLot', libelle: 'Lot de production concerné', valeur: saisie.ligne && lots.find(l => l.numLigne === saisie.ligne)?.idLot,
              options: lots.map(l => ({ valeur: l.idLot, texte: `${l.idLot} • ${l.numLigne} • ${l.refProduit} ${l.designation}` })) },
            ...champsIncident(),
          ]} />
      )}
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
              options: Object.entries(STATUT_INCIDENT).map(([valeur, [texte]]) => ({ valeur, texte })) },
            ...champsIncident(saisie.incident),
          ]}
          onValider={v => enregistrer(`/incidents/${saisie.incident.numIncident}`, 'PUT', v)}
          onSupprimer={() => enregistrer(`/incidents/${saisie.incident.numIncident}`, 'DELETE')} />
      )}
    </>
  )
}
