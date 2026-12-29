import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Atelier, type JourActivite, type Ligne, type Piece, type Profil, type TableauDeBord } from '../api'
import { EnTete } from '../composants/Cadre'
import { alerteStock, Chargement, dateFr, duree, fcfa, Indicateur, Jauge, nb, nombre, Puce } from '../composants/Commun'
import { ETAT_LIGNE, STATUT_INCIDENT, STATUT_MAINTENANCE } from '../etats'

const ACTUALISATION = 60_000

interface Donnees { tableau: TableauDeBord; atelier?: Atelier; lignes: Ligne[]; pieces: Piece[] }

/** Midi : à l'abri des décalages de fuseau. */
const jourCourt = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')

/** Une mesure, une échelle : lots et minutes ont chacun leur graphique, alignés sur les mêmes jours. */
function Barres({ titre, jours, valeur, couleur, detail }: {
  titre: string; jours: JourActivite[]; valeur(j: JourActivite): number; couleur: string; detail(j: JourActivite): string
}) {
  const max = Math.max(...jours.map(valeur), 1)
  return (
    <figure className={`graphique ${couleur}`}>
      <figcaption>{titre}</figcaption>
      <ol>{jours.map((j, i) => (
        <li key={j.jour}>
          <span className="lecteur">{dateFr(j.jour)} : {detail(j)}</span>
          <div className="colonne" aria-hidden="true">
            <b>{valeur(j) ? nombre(valeur(j)) : '–'}</b>
            <i style={{ height: `${valeur(j) / max * 100}%` }} />
          </div>
          <small aria-hidden="true">{i === jours.length - 1 ? 'Auj.' : jourCourt(j.jour)}</small>
          <span className="bulle" aria-hidden="true"><strong>{dateFr(j.jour)}</strong>{detail(j)}</span>
        </li>))}</ol>
    </figure>
  )
}

export function PageTableauDeBord({ profil }: { profil: Profil }) {
  const [donnees, setDonnees] = useState<Donnees | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const minuterie = setInterval(() => setVersion(v => v + 1), ACTUALISATION)
    return () => clearInterval(minuterie)
  }, [])

  useEffect(() => {
    let actif = true
    Promise.all([api<TableauDeBord>('/tableau-de-bord'), api<Atelier[]>('/ateliers'),
      api<Ligne[]>(`/ateliers/${profil.numAtelier}/lignes`), api<Piece[]>('/pieces')]).then(
      ([tableau, ateliers, lignes, pieces]) => {
        if (!actif) return
        setDonnees({ tableau, atelier: ateliers.find(a => a.numAtelier === profil.numAtelier), lignes, pieces })
        setErreur(null)
      },
      (e: Error) => { if (actif) setErreur(e.message) },
    )
    return () => { actif = false }
  }, [profil.numAtelier, version])

  const titre = <>{donnees?.atelier?.libelle ?? 'Atelier'} <span className="insecable">{profil.numAtelier}</span></>
  const alerteErreur = erreur && <p className="alerte" role="alert">{erreur}{' '}
    <button className="lien" onClick={() => setVersion(v => v + 1)}>Réessayer</button></p>
  if (!donnees) {
    return (
      <>
        <EnTete titre={titre} />
        <div className="contenu">{alerteErreur || <Chargement />}</div>
      </>
    )
  }

  const { tableau: { jours, machines, journal }, lignes, pieces } = donnees
  const jour = jours[jours.length - 1]
  const precedents = jours.slice(0, -1)
  const moyenne = precedents.reduce((s, j) => s + j.lots, 0) / precedents.length
  const ecart = moyenne ? Math.round((jour.lots / moyenne - 1) * 100) : null
  const semaine = jours.slice(1)
  const alertes = pieces.filter(p => alerteStock(p)).sort((a, b) => a.qteStock / a.seuilAlerte - b.qteStock / b.seuilAlerte)

  return (
    <>
      <EnTete titre={titre}>
        <Link className="bouton" to="/production" state={{ nouveauLot: true }}><Plus size={16} />Nouveau lot</Link>
      </EnTete>
      <div className="contenu">
        {alerteErreur}
        <div className="indicateurs">
          <Indicateur titre="Lots aujourd'hui" valeur={nombre(jour.lots)}>
            {ecart === null ? 'aucun lot les 7 jours précédents'
              : <><span className={`puce ${ecart < 0 ? 'orange' : 'vert'}`}>{ecart > 0 && '+'}{ecart} %</span> sur la moyenne de 7 jours</>}
          </Indicateur>
          <Indicateur titre="Machines disponibles"
            valeur={machines.total ? `${(machines.enService / machines.total * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %` : '—'}>
            {machines.enService} sur {machines.total}
            <span className="parc" aria-hidden="true">{Array.from({ length: machines.total }, (_, i) =>
              <i key={i} className={i < machines.enService ? undefined : 'arret'} />)}</span></Indicateur>
          <Indicateur titre="Arrêts aujourd'hui" valeur={duree(jour.minutesArret)}>
            {jour.incidents ? <span className="puce rouge">{nb(jour.incidents, 'incident')}</span> : 'aucun incident'}</Indicateur>
          <Indicateur titre="Stock de pièces" valeur={fcfa(pieces.reduce((s, p) => s + p.prixUnitaireHT * p.qteStock, 0))}>
            {alertes.length ? <span className="puce orange">{nb(alertes.length, 'pièce')} sous le seuil</span> : 'aucune alerte'}</Indicateur>
        </div>

        <div className="colonnes tableau">
          <section className="carte">
            <div className="titre-carte"><h2>7 derniers jours</h2></div>
            <Barres titre="Lots produits" couleur="lots" jours={semaine} valeur={j => j.lots}
              detail={j => `${nb(j.lots, 'lot')}, ${nb(j.unites, 'unité')}`} />
            <Barres titre="Temps d'arrêt (min)" couleur="arrets" jours={semaine} valeur={j => j.minutesArret}
              detail={j => `${duree(j.minutesArret)} d'arrêt, ${nb(j.incidents, 'incident')}`} />
          </section>

          <section className="carte">
            <div className="titre-carte"><h2>État des lignes</h2><Link className="lien" to="/ateliers">Ouvrir le parc</Link></div>
            {!lignes.length ? <p className="vide">Aucune ligne dans cet atelier.</p>
              : <ul className="liens">{lignes.map(l => (
                  <li key={l.numLigne}><div>{l.libelle}<p className="discret">{l.numLigne}, {nb(l.nbMachines, 'machine')}</p></div>
                    <Puce etat={ETAT_LIGNE[l.etat]} /></li>))}</ul>}
          </section>

          <section className="carte">
            <div className="titre-carte"><h2>Incidents et maintenances récents</h2></div>
            {!journal.length ? <p className="vide">Aucun incident ni maintenance dans cet atelier.</p>
              : <div className="defilement"><table>
                  <thead><tr><th>Référence</th><th>Cible</th><th>Type / pièces</th><th className="nombre">Durée</th><th>Statut</th></tr></thead>
                  <tbody>{journal.map(e => (
                    <tr key={e.reference}>
                      <td><Link className="lien insecable" to={e.reference.startsWith('INC') ? '/incidents' : '/maintenances'}>{e.reference}</Link>
                        <div className="discret">{dateFr(e.date)}</div></td>
                      <td>{e.cible}</td>
                      <td className="discret">{e.detail}</td>
                      <td className="nombre">{duree(e.duree)}</td>
                      <td><Puce etat={{ ...STATUT_INCIDENT, ...STATUT_MAINTENANCE }[e.statut]} /></td>
                    </tr>))}</tbody>
                </table></div>}
          </section>

          <section className="carte">
            <div className="titre-carte"><h2>À réapprovisionner</h2>
              <Link className="lien" to="/pieces">{alertes.length > 4 ? `Voir les ${alertes.length}` : 'Voir les pièces'}</Link></div>
            {!alertes.length ? <p className="vide">Tous les stocks sont suffisants.</p>
              : <ul className="liens">{alertes.slice(0, 4).map(p => (
                  <li key={p.refPiece}><div><Link className="lien" to={`/pieces?ouvrir=${p.refPiece}`}>{p.refPiece}</Link> {p.libelle}
                      <p className="discret">{alerteStock(p)![0]}</p></div>
                    <span className="nombre">{nombre(p.qteStock)} / {nombre(p.seuilAlerte)}<Jauge piece={p} /></span></li>))}</ul>}
          </section>
        </div>
      </div>
    </>
  )
}
