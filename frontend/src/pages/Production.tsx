import { CalendarCheck, Layers, Package, Pencil, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type ChoixLot, type Lot, type PageLots, type Produit, type Profil, type SyntheseLots } from '../api'
import { EnTete } from '../composants/Cadre'
import { dateFr, Indicateur, nb, Puce } from '../composants/Commun'
import { Formulaire } from '../composants/Formulaire'

type Saisie =
  | { type: 'produit'; produit?: Produit }
  | { type: 'lot'; lot?: Lot; choix: ChoixLot }

/** Espace insécable normale : l'espace fine de fr-FR se voit à peine dans cette police. */
const nombre = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')
const fcfa = (n: number) => `${nombre(n)} FCFA`
/** Date locale du poste au format des champs date (toISOString donnerait la date UTC). */
const aujourdhui = () => new Date().toLocaleDateString('sv-SE')

export function PageProduction({ profil }: { profil: Profil }) {
  const [produits, setProduits] = useState<Produit[] | null>(null)
  const [synthese, setSynthese] = useState<SyntheseLots | null>(null)
  const [resultat, setResultat] = useState<PageLots | null>(null)
  const [filtre, setFiltre] = useState<{ produit: string | null; page: number }>({ produit: null, page: 0 })
  const [saisie, setSaisie] = useState<Saisie | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const responsable = profil.role === 'RESPONSABLE_ATELIER'
  const produit = produits?.find(p => p.refProduit === filtre.produit)

  useEffect(() => {
    let actif = true
    Promise.all([api<Produit[]>('/produits'), api<SyntheseLots>('/lots/synthese')]).then(
      ([p, s]) => { if (actif) { setProduits(p); setSynthese(s) } },
      (e: Error) => { if (actif) setErreur(e.message) },
    )
    return () => { actif = false }
  }, [version])

  useEffect(() => {
    let actif = true
    const parametres = new URLSearchParams({ page: String(filtre.page) })
    if (filtre.produit) parametres.set('produit', filtre.produit)
    api<PageLots>(`/lots?${parametres}`).then(
      r => {
        if (!actif) return
        setErreur(null)
        // Le dernier lot de la dernière page vient d'être supprimé.
        if (r.page > 0 && r.page >= r.pages) setFiltre(f => ({ ...f, page: Math.max(r.pages - 1, 0) }))
        else setResultat(r)
      },
      (e: Error) => { if (actif) setErreur(e.message) },
    )
    return () => { actif = false }
  }, [filtre, version])

  async function ouvrirLot(lot?: Lot) {
    try {
      setSaisie({ type: 'lot', lot, choix: await api<ChoixLot>('/lots/choix') })
    } catch (e) {
      setErreur((e as Error).message)
    }
  }

  async function enregistrer(chemin: string, methode: string, corps?: unknown) {
    await api(chemin, methode, corps)
    setSaisie(null)
    setVersion(v => v + 1)
  }

  const titre = 'Gestion de la production & des lots'
  if (!produits || !synthese || !resultat) {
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

  const valeurStock = produits.reduce((s, p) => s + p.prixVenteUnitaire * p.qteStock, 0)

  return (
    <>
      <EnTete fil="Opérations" titre={titre}>
        <button className="bouton" disabled={!produits.length} title={produits.length ? undefined : "Aucun produit au catalogue"}
          onClick={() => ouvrirLot()}><Plus size={16} />Nouveau lot</button>
      </EnTete>
      <div className="contenu">
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        <div className="indicateurs">
          <Indicateur titre="Lots produits aujourd'hui" valeur={nb(synthese.lotsJour, 'lot')} icone={CalendarCheck}>
            <span className="puce bleu">{nb(synthese.lotsSemaine, 'lot')}</span> sur 7 jours</Indicateur>
          <Indicateur titre="Unités produites (7 jours)" valeur={nombre(synthese.quantiteSemaine)} icone={Layers}>
            <span className="puce vert">Stock mis à jour à chaque lot</span></Indicateur>
          <Indicateur titre="Valeur du stock" valeur={fcfa(valeurStock)} icone={Package}>
            <span className="puce mauve">{nb(produits.length, 'produit')}</span> au catalogue</Indicateur>
        </div>

        <div className="colonnes">
          <section className="carte">
            <div className="titre-carte"><h2>Catalogue produits</h2>
              {responsable && <button className="bouton doux" onClick={() => setSaisie({ type: 'produit' })}>
                <Plus size={15} />Nouveau produit</button>}</div>
            <div className="pile">
              <button className="choix" aria-pressed={!produit} onClick={() => setFiltre({ produit: null, page: 0 })}>
                <strong>Tous les produits</strong>
                <span className="discret">{nb(produits.length, 'référence')}</span>
              </button>
              {produits.map(p => (
                <button key={p.refProduit} className="choix" aria-pressed={p === produit}
                  onClick={() => setFiltre({ produit: p.refProduit, page: 0 })}>
                  <span className="ligne-haut"><strong>{p.refProduit} • {p.designation}</strong>
                    {p.qteStock === 0 && <Puce etat={['Épuisé', 'rouge']} />}</span>
                  <span className="discret">{fcfa(p.prixVenteUnitaire)} • {nombre(p.qteStock)} en stock</span>
                </button>
              ))}
            </div>
          </section>

          <section className="carte">
            <div className="titre-carte">
              <h2>Lots de production{produit && ` — ${produit.refProduit} ${produit.designation}`} ({nombre(resultat.total)})</h2>
              {responsable && produit && <button className="bouton doux" onClick={() => setSaisie({ type: 'produit', produit })}>
                <Pencil size={14} />Modifier le produit</button>}
            </div>
            <p className="regle"><strong>Règle RG04</strong>
              Un lot associe un ou plusieurs ouvriers, une ligne, une date et un produit.</p>
            {!resultat.lots.length
              ? <p className="vide">Aucun lot enregistré{produit && ' pour ce produit'}.</p>
              : <div className="defilement"><table>
                  <thead><tr><th>Lot</th><th>Date</th><th>Produit</th><th>Ligne</th><th className="nombre">Quantité</th><th>Ouvriers</th>
                    {responsable && <th><span className="lecteur">Actions</span></th>}</tr></thead>
                  <tbody>{resultat.lots.map(l => (
                    <tr key={l.idLot}>
                      <td><strong>{l.idLot}</strong></td>
                      <td>{dateFr(l.dateProduction)}</td>
                      <td>{l.designation}<div className="discret">{l.refProduit}</div></td>
                      <td><span className="bleu">{l.numLigne}</span><div className="discret">{l.numAtelier}</div></td>
                      <td className="nombre">{nombre(l.quantite)}</td>
                      <td>{l.ouvriers.map(o => o.nom).join(', ')}</td>
                      {responsable && <td className="fin">{l.modifiable && <button className="icone" title="Modifier"
                        aria-label={`Modifier ${l.idLot}`} onClick={() => ouvrirLot(l)}><Pencil size={15} /></button>}</td>}
                    </tr>))}</tbody>
                </table></div>}
            {resultat.pages > 1 && (
              <nav className="pages" aria-label="Pages">
                <button className="bouton clair" disabled={resultat.page === 0}
                  onClick={() => setFiltre(f => ({ ...f, page: resultat.page - 1 }))}>Précédent</button>
                <span>Page {resultat.page + 1} / {resultat.pages}</span>
                <button className="bouton clair" disabled={resultat.page + 1 >= resultat.pages}
                  onClick={() => setFiltre(f => ({ ...f, page: resultat.page + 1 }))}>Suivant</button>
              </nav>
            )}
          </section>
        </div>
      </div>

      {saisie?.type === 'produit' && (
        <Formulaire titre={saisie.produit ? `Modifier ${saisie.produit.refProduit}` : 'Nouveau produit'}
          valider="Enregistrer le produit" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'refProduit', libelle: 'Référence', valeur: saisie.produit?.refProduit, code: true, fige: !!saisie.produit, aide: saisie.produit ? undefined : 'Exemple : PRD-405' },
            { nom: 'designation', libelle: 'Désignation', valeur: saisie.produit?.designation },
            { nom: 'prixVenteUnitaire', libelle: 'Prix de vente unitaire (FCFA)', type: 'number', de: 0, valeur: saisie.produit?.prixVenteUnitaire },
            saisie.produit
              ? { nom: 'correctionStock', libelle: 'Correction du stock (+/−)', type: 'number', de: -1000000, a: 1000000, facultatif: true,
                  aide: `Stock actuel : ${nombre(saisie.produit.qteStock)}. Exemple : -5 pour retirer 5 unités. Laissez vide pour ne rien changer.` }
              : { nom: 'qteStock', libelle: 'Stock initial', type: 'number', de: 0, valeur: 0 },
          ]}
          onValider={v => saisie.produit
            ? enregistrer(`/produits/${saisie.produit.refProduit}`, 'PUT', { ...v, correctionStock: v.correctionStock || null })
            : enregistrer('/produits', 'POST', v)}
          onSupprimer={saisie.produit && (() => enregistrer(`/produits/${saisie.produit!.refProduit}`, 'DELETE'))} />
      )}
      {saisie?.type === 'lot' && (
        <Formulaire titre={saisie.lot ? `Modifier ${saisie.lot.idLot}` : 'Nouveau lot de production'}
          regle={saisie.lot
            ? 'Corriger la quantité ou supprimer le lot ajuste le stock du produit.'
            : `La quantité sera ajoutée au stock du produit.${responsable ? '' : ' Vous serez inscrit comme ouvrier du lot.'}`}
          valider="Enregistrer le lot" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'numLigne', libelle: 'Ligne de production', valeur: saisie.lot?.numLigne, fige: !!saisie.lot,
              options: saisie.choix.lignes.map(l => ({ valeur: l.numLigne, texte: `${l.numLigne} • ${l.libelle}` })) },
            { nom: 'refProduit', libelle: 'Produit fabriqué', valeur: saisie.lot?.refProduit ?? produit?.refProduit, fige: !!saisie.lot,
              options: produits.map(p => ({ valeur: p.refProduit, texte: `${p.refProduit} • ${p.designation}` })) },
            { nom: 'dateProduction', libelle: 'Date de production', type: 'date', a: aujourdhui(), valeur: saisie.lot?.dateProduction ?? aujourdhui() },
            { nom: 'quantite', libelle: 'Quantité produite', type: 'number', a: 1000000, valeur: saisie.lot?.quantite },
            ...(responsable ? [{
              nom: 'matricules', libelle: 'Ouvriers ayant travaillé sur le lot', multiple: true,
              valeur: saisie.lot?.ouvriers.map(o => o.matricule).join(','),
              options: saisie.choix.ouvriers.map(o => ({ valeur: o.matricule, texte: `${o.nom} (${o.matricule})` })),
            }] : []),
          ]}
          onValider={async v => {
            const corps = { ...v, matricules: v.matricules ? v.matricules.split(',') : [] }
            await (saisie.lot
              ? enregistrer(`/lots/${saisie.lot.idLot}`, 'PUT', corps)
              : enregistrer('/lots', 'POST', corps))
          }}
          onSupprimer={saisie.lot && (() => enregistrer(`/lots/${saisie.lot!.idLot}`, 'DELETE'))} />
      )}
    </>
  )
}
