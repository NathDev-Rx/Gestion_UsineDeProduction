import { Banknote, Clock, Layers, Plus, Settings2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Atelier, type JourActivite, type Ligne, type Piece, type Profil, type TableauDeBord } from '../api'
import { EnTete } from '../composants/Cadre'
import { alerteStock, dateFr, duree, fcfa, Indicateur, Jauge, nb, nombre, Puce } from '../composants/Commun'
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
      <figcaption><i />{titre}</figcaption>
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

  const titre = `Tableau de bord — ${donnees?.atelier?.libelle ?? 'Atelier'} ${profil.numAtelier}`
  const alerteErreur = erreur && <p className="alerte" role="alert">{erreur}{' '}
    <button className="lien" onClick={() => setVersion(v => v + 1)}>Réessayer</button></p>
  if (!donnees) {
    return (
      <>
        <EnTete fil="Supervision" titre={titre} />
        <div className="contenu">{alerteErreur || <p className="vide">Chargement…</p>}</div>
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
      <EnTete fil="Supervision" titre={titre}>
        <Link className="bouton" to="/production" state={{ nouveauLot: true }}><Plus size={16} />Nouveau lot</Link>
      </EnTete>
      <div className="contenu">
        {alerteErreur}
        <div className="indicateurs">
          <Indicateur titre="Lots produits (jour)" valeur={nb(jour.lots, 'lot')} icone={Layers}>
            {ecart === null ? 'Aucun lot les 7 jours précédents'
              : <><span className={`puce ${ecart < 0 ? 'orange' : 'vert'}`}>{ecart > 0 && '+'}{ecart} %</span> vs moyenne 7 jours</>}
          </Indicateur>
          <Indicateur titre="Disponibilité machines" icone={Settings2}
            valeur={machines.total ? `${(machines.enService / machines.total * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %` : '—'}>
            <span className="puce bleu">{machines.enService} / {machines.total}</span> en service</Indicateur>
          <Indicateur titre="Temps d'arrêt (jour)" valeur={duree(jour.minutesArret)} icone={Clock}>
            <span className={`puce ${jour.incidents ? 'rouge' : 'vert'}`}>{nb(jour.incidents, 'incident')}</span> aujourd'hui</Indicateur>
          <Indicateur titre="Valeur du stock de pièces" icone={Banknote}
            valeur={fcfa(pieces.reduce((s, p) => s + p.prixUnitaireHT * p.qteStock, 0))}>
            <span className={`puce ${alertes.length ? 'orange' : 'vert'}`}>{nb(alertes.length, 'alerte')}</span> sous le seuil</Indicateur>
        </div>

        <div className="colonnes tableau">
          <section className="carte">
            <div className="titre-carte"><h2>Production et temps d'arrêt (7 jours)</h2></div>
            <Barres titre="Lots produits" couleur="lots" jours={semaine} valeur={j => j.lots}
              detail={j => `${nb(j.lots, 'lot')}, ${nb(j.unites, 'unité')}`} />
            <Barres titre="Temps d'arrêt (min)" couleur="arrets" jours={semaine} valeur={j => j.minutesArret}
              detail={j => `${duree(j.minutesArret)} d'arrêt, ${nb(j.incidents, 'incident')}`} />
          </section>

          <section className="carte">
            <div className="titre-carte"><h2>État des lignes</h2>
              <Link className="lien" to="/ateliers">{nb(lignes.length, 'ligne')} • {nb(machines.total, 'machine')}</Link></div>
            <div className="pile">
              {lignes.map(l => (
                <div key={l.numLigne} className="choix fixe">
                  <span className="ligne-haut"><strong>{l.numLigne} • {l.libelle}</strong><Puce etat={ETAT_LIGNE[l.etat]} /></span>
                  <span className="discret">{l.nbOperateurs} op. requis • {nb(l.nbMachines, 'machine')}</span>
                </div>
              ))}
              {!lignes.length && <p className="vide">Aucune ligne dans cet atelier.</p>}
            </div>
          </section>

          <section className="carte">
            <div className="titre-carte"><h2>Derniers incidents & maintenances</h2></div>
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
            <div className="titre-carte"><h2>Alertes de stock</h2>
              <Link className="lien" to="/pieces">{alertes.length > 4 ? `Voir les ${alertes.length}` : 'Voir les pièces'}</Link></div>
            <div className="pile">
              {alertes.slice(0, 4).map(p => (
                <div key={p.refPiece} className="choix fixe">
                  <span className="ligne-haut"><strong>{p.refPiece} • {p.libelle}</strong><Puce etat={alerteStock(p)!} /></span>
                  <span className="discret">{fcfa(p.prixUnitaireHT)} HT • {nombre(p.qteStock)} / {nombre(p.seuilAlerte)} en stock</span>
                  <Jauge piece={p} />
                </div>
              ))}
              {!alertes.length && <p className="vide">Tous les stocks sont suffisants.</p>}
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
