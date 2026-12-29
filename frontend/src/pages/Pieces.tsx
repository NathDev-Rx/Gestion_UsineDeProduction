import { Banknote, Boxes, Pencil, Plus, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type LienPiece, type NomenclaturePiece, type Piece, type Profil } from '../api'
import { EnTete } from '../composants/Cadre'
import { alerteStock, fcfa, Indicateur, nb, nombre, normaliser, Puce } from '../composants/Commun'
import { Formulaire } from '../composants/Formulaire'

type Saisie = { type: 'piece'; piece?: Piece } | { type: 'composant'; lien?: LienPiece }

function Jauge({ piece }: { piece: Piece }) {
  if (!piece.seuilAlerte) return null
  const largeur = Math.min(piece.qteStock / piece.seuilAlerte, 1) * 100
  return <span className={`jauge ${alerteStock(piece)?.[1] ?? 'vert'}`}><i style={{ width: `${largeur}%` }} /></span>
}

export function PagePieces({ profil }: { profil: Profil }) {
  const [pieces, setPieces] = useState<Piece[] | null>(null)
  const [detail, setDetail] = useState<{ ref: string; nomenclature: NomenclaturePiece } | null>(null)
  const [choix, setChoix] = useState<string | null>(null)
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

  async function enregistrer(chemin: string, methode: string, corps?: unknown) {
    await api(chemin, methode, corps)
    setSaisie(null)
    setVersion(v => v + 1)
  }

  const titre = 'Gestion des pièces & de la nomenclature'
  if (!pieces) {
    return (
      <>
        <EnTete fil="Logistique" titre={titre} />
        <div className="contenu">{erreur
          ? <p className="alerte" role="alert">{erreur}{' '}
              <button className="lien" onClick={() => setVersion(v => v + 1)}>Réessayer</button></p>
          : <p className="vide">Chargement…</p>}</div>
      </>
    )
  }

  const alertes = pieces.filter(p => alerteStock(p))
  const affichees = (alertesSeules ? alertes : pieces)
    .filter(p => normaliser(`${p.refPiece} ${p.libelle}`).includes(normaliser(recherche.trim())))
  const valeur = pieces.reduce((s, p) => s + p.prixUnitaireHT * p.qteStock, 0)
  const etat = piece && alerteStock(piece)
  const ajoutables = pieces.filter(p => p.refPiece !== ref && !nomenclature?.composants.some(c => c.refPiece === p.refPiece))

  return (
    <>
      <EnTete fil="Logistique" titre={titre}>
        {responsable && <button className="bouton" onClick={() => setSaisie({ type: 'piece' })}><Plus size={16} />Nouvelle pièce</button>}
      </EnTete>
      <div className="contenu">
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        <div className="indicateurs">
          <Indicateur titre="Pièces référencées" valeur={nb(pieces.length, 'pièce')} icone={Boxes}>
            <span className="puce bleu">{pieces.filter(p => p.nbComposants).length}</span> avec nomenclature</Indicateur>
          <Indicateur titre="Alertes de stock" valeur={nb(alertes.length, 'alerte')} icone={TriangleAlert}>
            <span className={`puce ${alertes.length ? 'orange' : 'vert'}`}>{alertes.length ? 'sous le seuil' : 'stocks suffisants'}</span></Indicateur>
          <Indicateur titre="Valeur du stock" valeur={fcfa(valeur)} icone={Banknote}>
            <span className="puce mauve">Hors taxes</span></Indicateur>
        </div>

        <div className="colonnes">
          <section className="carte">
            <div className="titre-carte"><h2>Pièces ({affichees.length})</h2></div>
            <div className="outils">
              <input className="filtre" type="search" placeholder="Référence, libellé…" aria-label="Rechercher une pièce"
                value={recherche} onChange={e => setRecherche(e.target.value)} />
              <label><input type="checkbox" checked={alertesSeules} onChange={e => setAlertesSeules(e.target.checked)} />
                Alertes de stock uniquement</label>
            </div>
            <div className="pile liste-defilante">
              {affichees.map(p => {
                const alerte = alerteStock(p)
                return (
                  <button key={p.refPiece} className="choix" aria-pressed={p === piece} onClick={() => setChoix(p.refPiece)}>
                    <span className="ligne-haut"><strong>{p.refPiece} • {p.libelle}</strong>{alerte && <Puce etat={alerte} />}</span>
                    <span className="discret">{fcfa(p.prixUnitaireHT)} HT • {nombre(p.qteStock)}{p.seuilAlerte > 0 && ` / ${nombre(p.seuilAlerte)}`} en stock</span>
                    <Jauge piece={p} />
                  </button>
                )
              })}
              {!affichees.length && <p className="vide">{pieces.length ? 'Aucune pièce ne correspond.' : 'Aucune pièce enregistrée.'}</p>}
            </div>
          </section>

          {piece && (
            <div className="pile large">
              <section className="carte">
                <div className="titre-carte">
                  <h2>{piece.refPiece} — {piece.libelle}</h2>
                  {responsable && <button className="bouton doux" onClick={() => setSaisie({ type: 'piece', piece })}>
                    <Pencil size={14} />Modifier la pièce</button>}
                </div>
                <dl className="fiche">
                  <div><dt>Prix unitaire HT</dt><dd>{fcfa(piece.prixUnitaireHT)}</dd></div>
                  <div><dt>En stock</dt><dd>{nombre(piece.qteStock)}</dd></div>
                  <div><dt>Seuil d'alerte</dt><dd>{piece.seuilAlerte ? nombre(piece.seuilAlerte) : 'Aucun'}</dd></div>
                  <div><dt>État</dt><dd><Puce etat={etat ?? ['Suffisant', 'vert']} /></dd></div>
                </dl>
              </section>

              <section className="carte">
                <div className="titre-carte">
                  <h2>Nomenclature{nomenclature && ` (${nomenclature.composants.length})`}</h2>
                  {responsable && nomenclature && ajoutables.length > 0 &&
                    <button className="bouton" onClick={() => setSaisie({ type: 'composant' })}><Plus size={15} />Ajouter un composant</button>}
                </div>
                <p className="regle"><strong>Règle RG07</strong>
                  Une pièce peut entrer, à un ou plusieurs exemplaires, dans la composition d'une autre.</p>
                {!nomenclature ? <p className="vide">Chargement…</p>
                  : !nomenclature.composants.length ? <p className="vide">Cette pièce n'est pas composée d'autres pièces.</p>
                  : <div className="defilement"><table>
                      <thead><tr><th>Composant</th><th>Libellé</th><th className="nombre">Exemplaires</th><th className="nombre">Prix HT</th>
                        <th className="nombre">Total HT</th>{responsable && <th><span className="lecteur">Actions</span></th>}</tr></thead>
                      <tbody>{nomenclature.composants.map(c => (
                        <tr key={c.refPiece}>
                          <td className="bleu"><button className="lien" onClick={() => setChoix(c.refPiece)}>{c.refPiece}</button></td>
                          <td>{c.libelle}</td>
                          <td className="nombre">{nombre(c.quantite)}</td>
                          <td className="nombre">{fcfa(c.prixUnitaireHT)}</td>
                          <td className="nombre">{fcfa(c.prixUnitaireHT * c.quantite)}</td>
                          {responsable && <td className="fin"><button className="icone" title="Modifier" aria-label={`Modifier ${c.refPiece}`}
                            onClick={() => setSaisie({ type: 'composant', lien: c })}><Pencil size={15} /></button></td>}
                        </tr>))}</tbody>
                      <tfoot><tr><td colSpan={4}>Coût des composants</td>
                        <td className="nombre"><strong>{fcfa(nomenclature.composants.reduce((s, c) => s + c.prixUnitaireHT * c.quantite, 0))}</strong></td>
                        {responsable && <td />}</tr></tfoot>
                    </table></div>}
              </section>

              {nomenclature && nomenclature.utilisations.length > 0 && (
                <section className="carte">
                  <div className="titre-carte"><h2>Entre dans la composition de</h2></div>
                  <div className="grille-lignes">{nomenclature.utilisations.map(u => (
                    <button key={u.refPiece} className="choix" onClick={() => setChoix(u.refPiece)}>
                      <strong>{u.refPiece} • {u.libelle}</strong>
                      <span className="discret">{nb(u.quantite, 'exemplaire')}</span>
                    </button>))}</div>
                </section>
              )}
            </div>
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
