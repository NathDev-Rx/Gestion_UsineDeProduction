import { ArrowDown, ArrowUp, Pencil, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, type LienPiece, type NomenclaturePiece, type Piece, type Profil } from '../api'
import { EnTete } from '../composants/Cadre'
import { alerteStock, Chargement, fcfa, Indicateur, Jauge, nb, nombre, normaliser, Puce } from '../composants/Commun'
import { Formulaire } from '../composants/Formulaire'

type Saisie = { type: 'piece'; piece?: Piece } | { type: 'composant'; lien?: LienPiece }

type Colonne = 'refPiece' | 'libelle' | 'qteStock' | 'prixUnitaireHT'
const COLONNES: { cle: Colonne; texte: string; nombre?: boolean }[] = [
  { cle: 'refPiece', texte: 'Référence' }, { cle: 'libelle', texte: 'Libellé' },
  { cle: 'qteStock', texte: 'Stock / seuil', nombre: true }, { cle: 'prixUnitaireHT', texte: 'Prix HT', nombre: true },
]

export function PagePieces({ profil }: { profil: Profil }) {
  const [parametres] = useSearchParams()
  const [pieces, setPieces] = useState<Piece[] | null>(null)
  const [detail, setDetail] = useState<{ ref: string; nomenclature: NomenclaturePiece } | null>(null)
  const [choix, setChoix] = useState(parametres.get('ouvrir'))
  const [tri, setTri] = useState<{ cle: Colonne; sens: 1 | -1 }>({ cle: 'refPiece', sens: 1 })
  const volet = useRef<HTMLElement>(null)
  const [recherche, setRecherche] = useState('')
  const [alertesSeules, setAlertesSeules] = useState(false)
  const [saisie, setSaisie] = useState<Saisie | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const responsable = profil.role === 'RESPONSABLE_ATELIER'
  const piece = pieces?.find(p => p.refPiece === choix) ?? pieces?.[0]
  const ref = piece?.refPiece
  const nomenclature = detail && detail.ref === ref ? detail.nomenclature : null

  useEffect(() => {
    let actif = true
    api<Piece[]>('/pieces').then(
      p => { if (actif) { setPieces(p); setErreur(null) } },
      (e: Error) => { if (actif) setErreur(e.message) },
    )
    return () => { actif = false }
  }, [version])

  useEffect(() => {
    if (!ref) return
    let actif = true
    api<NomenclaturePiece>(`/pieces/${ref}/nomenclature`).then(
      n => { if (actif) setDetail({ ref, nomenclature: n }) },
      (e: Error) => { if (actif) setErreur(e.message) },
    )
    return () => { actif = false }
  }, [ref, version])

  function choisir(refPiece: string) {
    setChoix(refPiece)
    // Écran étroit : le détail est sous le tableau.
    if (matchMedia('(max-width: 1080px)').matches) volet.current?.scrollIntoView({ block: 'start' })
  }

  async function enregistrer(chemin: string, methode: string, corps?: unknown) {
    await api(chemin, methode, corps)
    setSaisie(null)
    setVersion(v => v + 1)
  }

  const titre = 'Pièces & Stocks'
  if (!pieces) {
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

  const alertes = pieces.filter(p => alerteStock(p))
  const affichees = (alertesSeules ? alertes : pieces)
    .filter(p => normaliser(`${p.refPiece} ${p.libelle}`).includes(normaliser(recherche.trim())))
    .sort((a, b) => tri.sens * (typeof a[tri.cle] === 'number' ? Number(a[tri.cle]) - Number(b[tri.cle])
      : String(a[tri.cle]).localeCompare(String(b[tri.cle]), 'fr')))
  const valeur = pieces.reduce((s, p) => s + p.prixUnitaireHT * p.qteStock, 0)
  const etat = piece && alerteStock(piece)
  const ajoutables = pieces.filter(p => p.refPiece !== ref && !nomenclature?.composants.some(c => c.refPiece === p.refPiece))

  return (
    <>
      <EnTete titre={titre}>
        {responsable && <button className="bouton" onClick={() => setSaisie({ type: 'piece' })}><Plus size={16} />Nouvelle pièce</button>}
      </EnTete>
      <div className="contenu">
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        <div className="indicateurs">
          <Indicateur titre="Pièces référencées" valeur={nombre(pieces.length)}>{pieces.filter(p => p.nbComposants).length} avec nomenclature</Indicateur>
          <Indicateur titre="Sous le seuil" valeur={nombre(alertes.length)}>{alertes.length ? 'à réapprovisionner' : 'stocks suffisants'}</Indicateur>
          <Indicateur titre="Valeur du stock" valeur={fcfa(valeur)}>hors taxes</Indicateur>
        </div>

        <div className="colonnes detail">
          <section className="carte">
            <div className="outils">
              <input className="filtre" type="search" placeholder="Référence, libellé…" aria-label="Rechercher une pièce"
                value={recherche} onChange={e => setRecherche(e.target.value)} />
              <label><input type="checkbox" checked={alertesSeules} onChange={e => setAlertesSeules(e.target.checked)} />
                Sous le seuil uniquement</label>
              <span className="discret">{nb(affichees.length, 'pièce')}</span>
            </div>
            {!affichees.length ? <p className="vide">{pieces.length ? 'Aucune pièce ne correspond.' : 'Aucune pièce enregistrée.'}</p>
              : <div className="defilement"><table className="selection">
                  <thead><tr>{COLONNES.map(c => (
                    <th key={c.cle} className={c.nombre ? 'nombre' : undefined}
                      aria-sort={tri.cle !== c.cle ? undefined : tri.sens === 1 ? 'ascending' : 'descending'}>
                      <button onClick={() => setTri({ cle: c.cle, sens: tri.cle === c.cle && tri.sens === 1 ? -1 : 1 })}>
                        {c.texte}{tri.cle === c.cle && (tri.sens === 1 ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}</button></th>))}
                    <th>État</th></tr></thead>
                  <tbody>{affichees.map(p => (
                    <tr key={p.refPiece} aria-selected={p === piece} onClick={() => choisir(p.refPiece)}>
                      <td><button className="lien">{p.refPiece}</button></td>
                      <td>{p.libelle}</td>
                      <td className="nombre">{nombre(p.qteStock)}{p.seuilAlerte > 0 && ` / ${nombre(p.seuilAlerte)}`}<Jauge piece={p} /></td>
                      <td className="nombre">{fcfa(p.prixUnitaireHT)}</td>
                      <td><Puce etat={alerteStock(p) ?? ['Suffisant', 'vert']} /></td>
                    </tr>))}</tbody>
                </table></div>}
          </section>

          {piece && (
            <aside className="carte volet-detail" ref={volet} aria-label={`Détail de ${piece.refPiece}`}>
              <div className="titre-carte">
                <div><p className="discret">{piece.refPiece}</p><h2>{piece.libelle}</h2></div>
                {responsable && <button className="bouton clair" onClick={() => setSaisie({ type: 'piece', piece })}>Modifier la pièce</button>}
              </div>
              <dl className="fiche">
                <div><dt>État</dt><dd><Puce etat={etat ?? ['Suffisant', 'vert']} /></dd></div>
                <div><dt>En stock</dt><dd>{nombre(piece.qteStock)}</dd></div>
                <div><dt>Seuil d'alerte</dt><dd>{piece.seuilAlerte ? nombre(piece.seuilAlerte) : 'Aucun'}</dd></div>
                <div><dt>Prix unitaire HT</dt><dd>{fcfa(piece.prixUnitaireHT)}</dd></div>
                <div><dt>Valeur en stock</dt><dd>{fcfa(piece.prixUnitaireHT * piece.qteStock)}</dd></div>
              </dl>

              <div className="titre-carte">
                <h2>Nomenclature{nomenclature && ` (${nomenclature.composants.length})`}</h2>
                {responsable && nomenclature && ajoutables.length > 0 &&
                  <button className="bouton clair" onClick={() => setSaisie({ type: 'composant' })}>Ajouter un composant</button>}
              </div>
              {!nomenclature ? <Chargement />
                : !nomenclature.composants.length ? <p className="discret">Cette pièce n'est pas composée d'autres pièces.</p>
                : <ul className="liens">
                    {nomenclature.composants.map(c => (
                      <li key={c.refPiece}>
                        <div><button className="lien" onClick={() => choisir(c.refPiece)}>{c.refPiece}</button> {c.libelle}
                          <p className="discret">{nombre(c.quantite)} × {fcfa(c.prixUnitaireHT)}</p></div>
                        <span className="nombre">{fcfa(c.prixUnitaireHT * c.quantite)}</span>
                        {responsable && <button className="icone" title="Modifier" aria-label={`Modifier ${c.refPiece}`}
                          onClick={() => setSaisie({ type: 'composant', lien: c })}><Pencil size={14} /></button>}
                      </li>))}
                    <li className="total"><div>Coût des composants</div>
                      <strong className="nombre">{fcfa(nomenclature.composants.reduce((s, c) => s + c.prixUnitaireHT * c.quantite, 0))}</strong></li>
                  </ul>}

              {nomenclature && nomenclature.utilisations.length > 0 && <>
                <div className="titre-carte"><h2>Entre dans la composition de</h2></div>
                <ul className="liens">{nomenclature.utilisations.map(u => (
                  <li key={u.refPiece}><div><button className="lien" onClick={() => choisir(u.refPiece)}>{u.refPiece}</button> {u.libelle}</div>
                    <span className="nombre">{nb(u.quantite, 'exemplaire')}</span></li>))}</ul>
              </>}
            </aside>
          )}
        </div>
      </div>

      {saisie?.type === 'piece' && (
        <Formulaire titre={saisie.piece ? `Modifier ${saisie.piece.refPiece}` : 'Nouvelle pièce'}
          regle={saisie.piece ? undefined : "La nomenclature, facultative, se renseigne une fois la pièce enregistrée."}
          valider="Enregistrer la pièce" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'refPiece', libelle: 'Référence', valeur: saisie.piece?.refPiece, code: true, fige: !!saisie.piece, aide: saisie.piece ? undefined : 'Exemple : P-140' },
            { nom: 'libelle', libelle: 'Libellé', valeur: saisie.piece?.libelle },
            { nom: 'prixUnitaireHT', libelle: 'Prix unitaire HT (FCFA)', type: 'number', de: 0, valeur: saisie.piece?.prixUnitaireHT },
            saisie.piece
              ? { nom: 'correctionStock', libelle: 'Correction du stock (+/−)', type: 'number', de: -1000000, a: 1000000, facultatif: true,
                  aide: `Stock actuel : ${nombre(saisie.piece.qteStock)}. Exemple : -5 pour retirer 5 unités. Laissez vide pour ne rien changer.` }
              : { nom: 'qteStock', libelle: 'Quantité en stock', type: 'number', de: 0, valeur: 0 },
            { nom: 'seuilAlerte', libelle: "Seuil d'alerte", type: 'number', de: 0, valeur: saisie.piece?.seuilAlerte ?? 0,
              aide: 'Alerte quand le stock passe sous ce nombre. 0 pour ne jamais alerter.' },
          ]}
          onValider={async v => {
            await (saisie.piece
              ? enregistrer(`/pieces/${saisie.piece.refPiece}`, 'PUT', { ...v, correctionStock: v.correctionStock || null })
              : enregistrer('/pieces', 'POST', v))
            setChoix(v.refPiece)
          }}
          onSupprimer={saisie.piece && (async () => {
            const { refPiece } = saisie.piece!
            await enregistrer(`/pieces/${refPiece}`, 'DELETE')
            setPieces(liste => liste!.filter(p => p.refPiece !== refPiece))
          })} />
      )}
      {saisie?.type === 'composant' && piece && (
        <Formulaire titre={saisie.lien ? `${saisie.lien.refPiece} dans ${piece.refPiece}` : `Ajouter un composant à ${piece.refPiece}`}
          regle="RG07 : une pièce peut entrer, à un ou plusieurs exemplaires, dans la composition d'une autre."
          valider="Enregistrer le composant" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'composant', libelle: 'Pièce composante', valeur: saisie.lien?.refPiece, fige: !!saisie.lien,
              options: (saisie.lien ? pieces : ajoutables).map(p => ({ valeur: p.refPiece, texte: `${p.refPiece} • ${p.libelle}` })) },
            { nom: 'quantite', libelle: "Nombre d'exemplaires", type: 'number', a: 10000, valeur: saisie.lien?.quantite ?? 1 },
          ]}
          onValider={v => enregistrer(`/pieces/${piece.refPiece}/composants/${v.composant}`, 'PUT', { quantite: v.quantite })}
          onSupprimer={saisie.lien && (() => enregistrer(`/pieces/${piece.refPiece}/composants/${saisie.lien!.refPiece}`, 'DELETE'))} />
      )}
    </>
  )
}
