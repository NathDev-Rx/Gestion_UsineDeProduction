import { Banknote, PackageX, Pencil, Plus, ShoppingCart, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type Achat, type Fournisseur, type PageAchats, type Profil, type SyntheseAchats } from '../api'
import { EnTete } from '../composants/Cadre'
import { aujourdhui, dateFr, fcfa, Indicateur, nb, nombre, normaliser, Pagination } from '../composants/Commun'
import { Formulaire } from '../composants/Formulaire'

interface Reference { fournisseurs: Fournisseur[]; pieces: { refPiece: string; libelle: string }[]; synthese: SyntheseAchats }
type Saisie =
  | { type: 'fournisseur'; fournisseur?: Fournisseur }
  | { type: 'pieces'; fournisseur: Fournisseur }
  | { type: 'achat'; achat?: Achat }

export function PageFournisseurs({ profil }: { profil: Profil }) {
  const [reference, setReference] = useState<Reference | null>(null)
  const [resultat, setResultat] = useState<PageAchats | null>(null)
  const [filtre, setFiltre] = useState({ fournisseur: '', piece: '', page: 0 })
  const [recherche, setRecherche] = useState('')
  const [saisie, setSaisie] = useState<Saisie | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const admin = profil.role === 'ADMIN'
  const choisir = (fournisseur: string) => setFiltre({ fournisseur, piece: '', page: 0 })

  useEffect(() => {
    let actif = true
    Promise.all([api<Fournisseur[]>('/fournisseurs'), api<Reference['pieces']>('/fournisseurs/pieces'), api<SyntheseAchats>('/achats/synthese')]).then(
      ([fournisseurs, pieces, synthese]) => { if (actif) setReference({ fournisseurs, pieces, synthese }) },
      (e: Error) => { if (actif) setErreur(e.message) },
    )
    return () => { actif = false }
  }, [version])

  useEffect(() => {
    let actif = true
    const parametres = new URLSearchParams({ page: String(filtre.page) })
    if (filtre.fournisseur) parametres.set('fournisseur', filtre.fournisseur)
    if (filtre.piece) parametres.set('piece', filtre.piece)
    api<PageAchats>(`/achats?${parametres}`).then(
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

  const titre = 'Gestion des fournisseurs & des achats'
  if (!reference || !resultat) {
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

  const { fournisseurs, pieces, synthese } = reference
  const fournisseur = fournisseurs.find(f => f.codeFournisseur === filtre.fournisseur)
  const affiches = fournisseurs.filter(f =>
    normaliser(`${f.codeFournisseur} ${f.raisonSociale}`).includes(normaliser(recherche.trim())))
  const fournies = new Set(fournisseurs.flatMap(f => f.pieces.map(p => p.refPiece)))
  const orphelines = pieces.filter(p => !fournies.has(p.refPiece))
  const offres = (fournisseur ? [fournisseur] : fournisseurs).flatMap(f => f.pieces
    .filter(p => !filtre.piece || p.refPiece === filtre.piece)
    .map(p => ({ valeur: `${f.codeFournisseur}|${p.refPiece}`, texte: `${p.refPiece} ${p.libelle} — ${f.raisonSociale}` })))

  return (
    <>
      <EnTete fil="Logistique" titre={titre}>
        {admin
          ? <button className="bouton" onClick={() => setSaisie({ type: 'fournisseur' })}><Plus size={16} />Nouveau fournisseur</button>
          : <button className="bouton" disabled={!offres.length} title={offres.length ? undefined : "Associez d'abord une pièce à un fournisseur"}
              onClick={() => setSaisie({ type: 'achat' })}><Plus size={16} />Enregistrer un achat</button>}
      </EnTete>
      <div className="contenu">
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        <div className="indicateurs">
          <Indicateur titre="Fournisseurs" valeur={nb(fournisseurs.length, 'fournisseur')} icone={Truck}>
            <span className="puce bleu">{nb(fournies.size, 'pièce')}</span> au catalogue</Indicateur>
          <Indicateur titre="Achats (mois)" valeur={nb(synthese.achats, 'achat')} icone={ShoppingCart}>
            <span className="puce vert">{nb(synthese.unites, 'unité')}</span> ajoutées au stock</Indicateur>
          <Indicateur titre="Dépenses (mois)" valeur={fcfa(synthese.depenses)} icone={Banknote}>
            <span className="puce mauve">Hors taxes</span></Indicateur>
          <Indicateur titre="Pièces sans fournisseur" valeur={nb(orphelines.length, 'pièce')} icone={PackageX}>
            {orphelines.length
              ? <span className="puce orange">{orphelines.slice(0, 3).map(p => p.refPiece).join(', ')}{orphelines.length > 3 && '…'}</span>
              : <span className="puce vert">toutes couvertes</span>}</Indicateur>
        </div>

        <div className="colonnes">
          <section className="carte">
            <div className="titre-carte"><h2>Fournisseurs</h2></div>
            <div className="outils">
              <input className="filtre" type="search" placeholder="Code, raison sociale…" aria-label="Rechercher un fournisseur"
                value={recherche} onChange={e => setRecherche(e.target.value)} />
            </div>
            <div className="pile liste-defilante">
              <button className="choix" aria-pressed={!fournisseur} onClick={() => choisir('')}>
                <strong>Tous les fournisseurs</strong>
                <span className="discret">Comparer les prix d'une pièce</span>
              </button>
              {affiches.map(f => (
                <button key={f.codeFournisseur} className="choix" aria-pressed={f === fournisseur} onClick={() => choisir(f.codeFournisseur)}>
                  <strong>{f.codeFournisseur} • {f.raisonSociale}</strong>
                  <span className="discret">{nb(f.pieces.length, 'pièce')} • {f.telephone}</span>
                </button>
              ))}
              {!affiches.length && <p className="vide">{fournisseurs.length ? 'Aucun fournisseur ne correspond.' : 'Aucun fournisseur enregistré.'}</p>}
            </div>
          </section>

          <div className="pile large">
            {fournisseur && (
              <section className="carte">
                <div className="titre-carte">
                  <h2>{fournisseur.codeFournisseur} — {fournisseur.raisonSociale}</h2>
                  {admin && <button className="bouton doux" onClick={() => setSaisie({ type: 'fournisseur', fournisseur })}>
                    <Pencil size={14} />Modifier la fiche</button>}
                  <button className="bouton doux" onClick={() => setSaisie({ type: 'pieces', fournisseur })}><Plus size={15} />Associer des pièces</button>
                </div>
                <p className="discret">{fournisseur.adresse} • {fournisseur.telephone}</p>
                {!fournisseur.pieces.length ? <p className="vide">Aucune pièce associée à ce fournisseur.</p>
                  : <div className="defilement"><table>
                      <thead><tr><th>Pièce fournie</th><th>Libellé</th><th className="nombre">Dernier prix HT</th><th>Dernier achat</th></tr></thead>
                      <tbody>{fournisseur.pieces.map(p => (
                        <tr key={p.refPiece}>
                          <td className="bleu">{p.refPiece}</td><td>{p.libelle}</td>
                          <td className="nombre">{p.dernierPrix === null ? '—' : fcfa(p.dernierPrix)}</td>
                          <td>{p.dernierAchat ? dateFr(p.dernierAchat) : <span className="discret">Jamais acheté</span>}</td>
                        </tr>))}</tbody>
                    </table></div>}
              </section>
            )}

            <section className="carte">
              <div className="titre-carte">
                <h2>Historique des achats ({nombre(resultat.total)})</h2>
                <select className="filtre" aria-label="Filtrer par pièce" value={filtre.piece}
                  onChange={e => setFiltre(f => ({ ...f, piece: e.target.value, page: 0 }))}>
                  <option value="">Toutes les pièces</option>
                  {(fournisseur?.pieces ?? pieces).map(p => <option key={p.refPiece} value={p.refPiece}>{p.refPiece} • {p.libelle}</option>)}
                </select>
              </div>
              <p className="regle"><strong>Règle RG08</strong>
                Une pièce peut avoir plusieurs fournisseurs ; les prix et dates d'achat sont conservés.</p>
              {!resultat.achats.length ? <p className="vide">Aucun achat enregistré.</p>
                : <div className="defilement"><table>
                    <thead><tr><th>Date</th><th>Pièce</th><th>Fournisseur</th><th className="nombre">Prix HT</th><th className="nombre">Quantité</th>
                      <th className="nombre">Total HT</th>{!admin && <th><span className="lecteur">Actions</span></th>}</tr></thead>
                    <tbody>{resultat.achats.map(a => (
                      <tr key={a.idAchat}>
                        <td>{dateFr(a.dateAchat)}</td>
                        <td>{a.libelle}<div className="discret">{a.refPiece}</div></td>
                        <td>{a.raisonSociale}<div className="discret">{a.codeFournisseur}</div></td>
                        <td className="nombre">{fcfa(a.prixAchat)}</td>
                        <td className="nombre">{nombre(a.quantite)}</td>
                        <td className="nombre">{fcfa(a.prixAchat * a.quantite)}</td>
                        {!admin && <td className="fin"><button className="icone" title="Modifier"
                          aria-label={`Modifier l'achat de ${a.refPiece} du ${dateFr(a.dateAchat)}`}
                          onClick={() => setSaisie({ type: 'achat', achat: a })}><Pencil size={15} /></button></td>}
                      </tr>))}</tbody>
                  </table></div>}
              <Pagination page={resultat.page} pages={resultat.pages} aller={page => setFiltre(f => ({ ...f, page }))} />
            </section>
          </div>
        </div>
      </div>

      {saisie?.type === 'fournisseur' && (
        <Formulaire titre={saisie.fournisseur ? `Modifier ${saisie.fournisseur.codeFournisseur}` : 'Nouveau fournisseur'}
          regle={saisie.fournisseur ? undefined : 'Les pièces fournies se renseignent une fois la fiche enregistrée.'}
          valider="Enregistrer le fournisseur" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'codeFournisseur', libelle: 'Code fournisseur', valeur: saisie.fournisseur?.codeFournisseur, code: true, fige: !!saisie.fournisseur, aide: saisie.fournisseur ? undefined : 'Exemple : FRN-04' },
            { nom: 'raisonSociale', libelle: 'Raison sociale', valeur: saisie.fournisseur?.raisonSociale },
            { nom: 'adresse', libelle: 'Adresse', max: 200, valeur: saisie.fournisseur?.adresse },
            { nom: 'telephone', libelle: 'Téléphone', max: 25, valeur: saisie.fournisseur?.telephone },
          ]}
          onValider={async v => {
            await (saisie.fournisseur
              ? enregistrer(`/fournisseurs/${saisie.fournisseur.codeFournisseur}`, 'PUT', v)
              : enregistrer('/fournisseurs', 'POST', v))
            choisir(v.codeFournisseur)
          }}
          onSupprimer={saisie.fournisseur && (async () => {
            await enregistrer(`/fournisseurs/${saisie.fournisseur!.codeFournisseur}`, 'DELETE')
            choisir('')
          })} />
      )}
      {saisie?.type === 'pieces' && (
        <Formulaire titre={`Pièces fournies par ${saisie.fournisseur.raisonSociale}`}
          regle="Une pièce déjà achetée chez ce fournisseur doit rester associée."
          valider="Enregistrer les pièces" onFermer={() => setSaisie(null)}
          champs={[{ nom: 'refs', libelle: 'Pièces', multiple: true, valeur: saisie.fournisseur.pieces.map(p => p.refPiece).join(','),
            options: pieces.map(p => ({ valeur: p.refPiece, texte: `${p.refPiece} • ${p.libelle}` })) }]}
          onValider={v => enregistrer(`/fournisseurs/${saisie.fournisseur.codeFournisseur}/pieces`, 'PUT',
            { refs: v.refs ? v.refs.split(',') : [] })} />
      )}
      {saisie?.type === 'achat' && (
        <Formulaire titre={saisie.achat ? `Achat de ${saisie.achat.refPiece} — ${saisie.achat.raisonSociale}` : 'Enregistrer un achat'}
          regle={saisie.achat ? "Corriger la quantité ou supprimer l'achat ajuste le stock de la pièce." : 'La quantité sera ajoutée au stock de la pièce.'}
          valider="Enregistrer l'achat" onFermer={() => setSaisie(null)}
          champs={[
            ...(saisie.achat ? [] : [{ nom: 'offre', libelle: 'Pièce et fournisseur', options: offres,
              valeur: offres.length === 1 ? offres[0].valeur : undefined }]),
            { nom: 'dateAchat', libelle: "Date d'achat", type: 'date', a: aujourdhui(), valeur: saisie.achat?.dateAchat ?? aujourdhui() },
            { nom: 'prixAchat', libelle: "Prix d'achat unitaire HT (FCFA)", type: 'number', valeur: saisie.achat?.prixAchat },
            { nom: 'quantite', libelle: 'Quantité achetée', type: 'number', a: 1000000, valeur: saisie.achat?.quantite },
          ]}
          onValider={({ offre, ...v }) => {
            if (saisie.achat) return enregistrer(`/achats/${saisie.achat.idAchat}`, 'PUT', v)
            const [codeFournisseur, refPiece] = offre.split('|')
            return enregistrer('/achats', 'POST', { ...v, codeFournisseur, refPiece })
          }}
          onSupprimer={saisie.achat && (() => enregistrer(`/achats/${saisie.achat!.idAchat}`, 'DELETE'))} />
      )}
    </>
  )
}
