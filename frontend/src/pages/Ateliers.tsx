import { Pencil, Plus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, type Atelier, type Ligne, type Machine, type Profil, type ResponsablePossible } from '../api'
import { EnTete } from '../composants/Cadre'
import { Chargement, ChoixEtat, dateFr, Indicateur, nb, nombre, Puce } from '../composants/Commun'
import { Formulaire } from '../composants/Formulaire'
import { notifier } from '../composants/Notification'
import { ETAT_LIGNE, ETAT_MACHINE } from '../etats'

const options = (etats: Record<string, [string, string]>) =>
  Object.entries(etats).map(([valeur, [texte]]) => ({ valeur, texte }))

type Saisie =
  | { type: 'atelier'; atelier?: Atelier; responsables: ResponsablePossible[] }
  | { type: 'ligne'; ligne?: Ligne }
  | { type: 'machine'; ligne: Ligne; machine?: Machine }

export function PageAteliers({ profil }: { profil: Profil }) {
  const [ateliers, setAteliers] = useState<Atelier[] | null>(null)
  const [parc, setParc] = useState<{ numAtelier: string; lignes: Ligne[]; machines: Machine[] } | null>(null)
  const [parametres] = useSearchParams()
  const [choixAtelier, setChoixAtelier] = useState(parametres.get('ouvrir') ?? profil.numAtelier)
  const [saisie, setSaisie] = useState<Saisie | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const atelier = ateliers?.find(a => a.numAtelier === choixAtelier) ?? ateliers?.[0]
  const numAtelier = atelier?.numAtelier
  // Le parc d'un autre atelier peut rester en mémoire le temps du chargement.
  const charge = parc?.numAtelier === numAtelier ? parc : null
  const lignes = charge?.lignes ?? []

  const admin = profil.role === 'ADMIN'
  const dirige = profil.role === 'RESPONSABLE_ATELIER' && numAtelier !== undefined && numAtelier === profil.numAtelier

  /** `actif` évite qu'une réponse tardive remplace celle d'une sélection plus récente. */
  const charger = useCallback(<T,>(donnees: Promise<T>, recevoir: (donnees: T) => void) => {
    let actif = true
    donnees.then(
      d => { if (actif) { recevoir(d); setErreur(null) } },
      (e: Error) => { if (actif) setErreur(e.message) },
    )
    return () => { actif = false }
  }, [])

  useEffect(() => charger(api<Atelier[]>('/ateliers'), setAteliers), [charger, version])
  useEffect(() => {
    if (!numAtelier) return
    const lire = async () => {
      const lignes = await api<Ligne[]>(`/ateliers/${numAtelier}/lignes`)
      const machines = await Promise.all(lignes.map(l => api<Machine[]>(`/lignes/${l.numLigne}/machines`)))
      return { numAtelier, lignes, machines: machines.flat() }
    }
    return charger(lire(), setParc)
  }, [charger, numAtelier, version])

  async function ouvrirAtelier(modifie?: Atelier) {
    try {
      const responsables = await api<ResponsablePossible[]>('/ateliers/responsables-possibles')
      if (modifie) responsables.unshift({ matricule: modifie.matriculeResponsable, nom: modifie.nomResponsable })
      setSaisie({ type: 'atelier', atelier: modifie, responsables })
    } catch (e) {
      setErreur((e as Error).message)
    }
  }

  async function enregistrer(chemin: string, methode: string, corps?: unknown) {
    await api(chemin, methode, corps)
    setSaisie(null)
    setVersion(v => v + 1)
  }

  async function changerEtat(chemin: string, corps: unknown, message: string) {
    try {
      await enregistrer(chemin, 'PUT', corps)
      setErreur(null)
      notifier(message)
    } catch (e) {
      setErreur((e as Error).message)
    }
  }

  if (!ateliers) {
    return (
      <>
        <EnTete titre="Ateliers & Machines" />
        <div className="contenu">{erreur
          ? <p className="alerte" role="alert">{erreur}{' '}
              <button className="lien" onClick={() => setVersion(v => v + 1)}>Réessayer</button></p>
          : <Chargement />}</div>
      </>
    )
  }

  const total = (cle: 'nbLignes' | 'nbLignesActives' | 'nbMachines') => ateliers.reduce((s, a) => s + a[cle], 0)

  return (
    <>
      <EnTete titre="Ateliers & Machines">
        {admin && <button className="bouton" onClick={() => ouvrirAtelier()}><Plus size={16} />Nouvel atelier</button>}
      </EnTete>
      <div className="contenu">
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        <div className="indicateurs">
          <Indicateur titre="Ateliers" valeur={nombre(ateliers.length)}>un responsable chacun</Indicateur>
          <Indicateur titre="Lignes de fabrication" valeur={nombre(total('nbLignes'))}>{total('nbLignesActives')} actives</Indicateur>
          <Indicateur titre="Machines" valeur={nombre(total('nbMachines'))}>une seule ligne par machine</Indicateur>
        </div>

        <div className="colonnes">
          <section className="carte liste">
            <div className="titre-carte"><h2>Ateliers</h2></div>
            <div className="pile">
              {ateliers.map(a => (
                <button key={a.numAtelier} className="choix" aria-pressed={a === atelier}
                  onClick={() => setChoixAtelier(a.numAtelier)}>
                  <span className="ligne-haut"><strong>{a.libelle}</strong><span className="discret">{a.numAtelier}</span></span>
                  <span className="discret">{a.nomResponsable}</span>
                  <span className="discret">{nb(a.nbLignes, 'ligne')}, {nb(a.nbMachines, 'machine')}
                    {a.nbLignes > 0 && !a.nbLignesActives && ", à l'arrêt"}</span>
                </button>
              ))}
              {!ateliers.length && <p className="vide">Aucun atelier enregistré.</p>}
            </div>
          </section>

          {atelier && (
            <section className="carte">
              <div className="titre-carte">
                <div><h2>{atelier.libelle}</h2>
                  <p className="discret">{atelier.numAtelier}, dirigé par {atelier.nomResponsable} ({atelier.matriculeResponsable})</p></div>
                {admin && <button className="bouton clair" onClick={() => ouvrirAtelier(atelier)}>Modifier l'atelier</button>}
                {dirige && <button className="bouton" onClick={() => setSaisie({ type: 'ligne' })}>Ajouter une ligne</button>}
              </div>
              {!charge ? <Chargement />
                : !lignes.length ? <p className="vide">Cet atelier n'a pas encore de ligne de fabrication.
                    {admin && " C'est au responsable d'atelier de les créer."}</p>
                : <div className="defilement"><table className="arbre">
                    <thead><tr><th>Ligne et machines</th><th>Désignation</th><th>Dernière maintenance</th><th>État</th>
                      {dirige && <th><span className="lecteur">Actions</span></th>}</tr></thead>
                    {lignes.map(l => {
                      const machines = charge.machines.filter(m => m.numLigne === l.numLigne)
                      return (
                        <tbody key={l.numLigne}>
                          <tr className="groupe">
                            <th scope="rowgroup">{l.numLigne}</th>
                            <td><strong>{l.libelle}</strong></td>
                            <td className="discret">{nb(l.nbOperateurs, 'opérateur')}, {nb(machines.length, 'machine')}</td>
                            <td>{!dirige ? <Puce etat={ETAT_LIGNE[l.etat]} />
                              : <ChoixEtat libelle={`État de ${l.numLigne}`} etat={l.etat} etats={ETAT_LIGNE}
                                  changer={etat => changerEtat(`/lignes/${l.numLigne}`, { libelle: l.libelle, nbOperateurs: l.nbOperateurs, etat },
                                    `${l.numLigne} : ${ETAT_LIGNE[etat][0]}`)} />}</td>
                            {dirige && <td className="fin">
                              <button className="icone" title="Rattacher une machine" aria-label={`Rattacher une machine à ${l.numLigne}`}
                                onClick={() => setSaisie({ type: 'machine', ligne: l })}><Plus size={16} /></button>
                              <button className="icone" title="Modifier la ligne" aria-label={`Modifier ${l.numLigne}`}
                                onClick={() => setSaisie({ type: 'ligne', ligne: l })}><Pencil size={15} /></button></td>}
                          </tr>
                          {machines.map(m => (
                            <tr key={m.idMachine}>
                              <td>{m.idMachine}</td><td>{m.designation}</td>
                              <td>{m.derniereMaintenance ? dateFr(m.derniereMaintenance) : <span className="discret">Aucune</span>}</td>
                              <td>{!dirige ? <Puce etat={ETAT_MACHINE[m.etat]} />
                                : <ChoixEtat libelle={`État de ${m.idMachine}`} etat={m.etat} etats={ETAT_MACHINE}
                                    changer={etat => changerEtat(`/machines/${m.idMachine}`, { designation: m.designation, numLigne: m.numLigne, etat },
                                      `${m.idMachine} : ${ETAT_MACHINE[etat][0]}`)} />}</td>
                              {dirige && <td className="fin"><button className="icone" title="Modifier" aria-label={`Modifier ${m.idMachine}`}
                                onClick={() => setSaisie({ type: 'machine', ligne: l, machine: m })}><Pencil size={15} /></button></td>}
                            </tr>))}
                          {!machines.length && <tr><td colSpan={dirige ? 5 : 4} className="discret">Aucune machine rattachée</td></tr>}
                        </tbody>)
                    })}
                  </table></div>}
            </section>
          )}
        </div>
      </div>

      {saisie?.type === 'atelier' && (
        <Formulaire titre={saisie.atelier ? `Modifier ${saisie.atelier.numAtelier}` : 'Nouvel atelier'}
          regle="RG01 : un seul responsable. Les collaborateurs qui dirigent déjà un atelier ne sont pas proposés."
          valider="Enregistrer l'atelier" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'numAtelier', libelle: "Numéro d'atelier", valeur: saisie.atelier?.numAtelier, code: true, fige: !!saisie.atelier, aide: saisie.atelier ? undefined : 'Exemple : AT-05' },
            { nom: 'libelle', libelle: 'Libellé', valeur: saisie.atelier?.libelle },
            { nom: 'matriculeResponsable', libelle: 'Responsable unique', valeur: saisie.atelier?.matriculeResponsable,
              options: saisie.responsables.map(r => ({ valeur: r.matricule, texte: `${r.nom} (${r.matricule})` })) },
          ]}
          onValider={async v => {
            await (saisie.atelier
              ? enregistrer(`/ateliers/${saisie.atelier.numAtelier}`, 'PUT', v)
              : enregistrer('/ateliers', 'POST', v))
            setChoixAtelier(v.numAtelier)
          }}
          onSupprimer={saisie.atelier && (async () => {
            const { numAtelier: num } = saisie.atelier!
            await enregistrer(`/ateliers/${num}`, 'DELETE')
            // Retiré tout de suite, sinon le rechargement demanderait les lignes d'un atelier disparu.
            setAteliers(liste => liste!.filter(a => a.numAtelier !== num))
          })} />
      )}
      {saisie?.type === 'ligne' && atelier && (
        <Formulaire titre={saisie.ligne ? `Modifier ${saisie.ligne.numLigne}` : `Nouvelle ligne — ${atelier.numAtelier}`}
          valider="Enregistrer la ligne" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'numLigne', libelle: 'Numéro de ligne', valeur: saisie.ligne?.numLigne, code: true, fige: !!saisie.ligne, aide: saisie.ligne ? undefined : 'Exemple : LIG-105' },
            { nom: 'libelle', libelle: 'Libellé', valeur: saisie.ligne?.libelle },
            { nom: 'nbOperateurs', libelle: "Nombre d'opérateurs nécessaires", type: 'number', valeur: saisie.ligne?.nbOperateurs },
            { nom: 'etat', libelle: 'État', valeur: saisie.ligne?.etat ?? 'ACTIVE', options: options(ETAT_LIGNE) },
          ]}
          onValider={async v => {
            const corps = { ...v, nbOperateurs: Number(v.nbOperateurs) }
            await (saisie.ligne
              ? enregistrer(`/lignes/${saisie.ligne.numLigne}`, 'PUT', corps)
              : enregistrer(`/ateliers/${atelier.numAtelier}/lignes`, 'POST', corps))
          }}
          onSupprimer={saisie.ligne && (() => enregistrer(`/lignes/${saisie.ligne!.numLigne}`, 'DELETE'))} />
      )}
      {saisie?.type === 'machine' && (
        <Formulaire titre={saisie.machine ? `Modifier ${saisie.machine.idMachine}` : `Rattacher une machine à ${saisie.ligne.numLigne}`}
          regle="RG02 : une machine n'appartient qu'à une ligne. Changer de ligne la retire de l'ancienne."
          valider="Enregistrer la machine" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'idMachine', libelle: 'Identifiant', valeur: saisie.machine?.idMachine, code: true, fige: !!saisie.machine, aide: saisie.machine ? undefined : 'Exemple : MAC-36' },
            { nom: 'designation', libelle: 'Désignation', valeur: saisie.machine?.designation },
            { nom: 'etat', libelle: 'État', valeur: saisie.machine?.etat ?? 'EN_SERVICE', options: options(ETAT_MACHINE) },
            { nom: 'numLigne', libelle: 'Ligne', valeur: saisie.ligne.numLigne, fige: !saisie.machine,
              options: lignes.map(l => ({ valeur: l.numLigne, texte: `${l.numLigne} • ${l.libelle}` })) },
          ]}
          onValider={v => saisie.machine
            ? enregistrer(`/machines/${saisie.machine.idMachine}`, 'PUT', v)
            : enregistrer(`/lignes/${saisie.ligne.numLigne}/machines`, 'POST', v)}
          onSupprimer={saisie.machine && (() => enregistrer(`/machines/${saisie.machine!.idMachine}`, 'DELETE'))} />
      )}
    </>
  )
}
