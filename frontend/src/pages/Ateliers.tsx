import { Factory, Layers, Pencil, Plus, Settings2, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { api, type Atelier, type EtatLigne, type EtatMachine, type Ligne, type Machine, type Profil, type ResponsablePossible } from '../api'
import { EnTete } from '../composants/Cadre'
import { Formulaire } from '../composants/Formulaire'

const ETAT_LIGNE: Record<EtatLigne, [string, string]> = {
  ACTIVE: ['Active', 'vert'], INCIDENT: ['Incident', 'rouge'], MAINTENANCE: ['Maintenance', 'mauve'],
}
const ETAT_MACHINE: Record<EtatMachine, [string, string]> = {
  EN_SERVICE: ['En service', 'vert'], REVISION: ['Révision', 'orange'], EN_PANNE: ['En panne', 'rouge'],
}
const options = (etats: Record<string, [string, string]>) =>
  Object.entries(etats).map(([valeur, [texte]]) => ({ valeur, texte }))
const nb = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

function Puce({ etat: [texte, couleur] }: { etat: [string, string] }) {
  return <span className={`puce ${couleur}`}><i />{texte}</span>
}

type Saisie =
  | { type: 'atelier'; atelier?: Atelier; responsables: ResponsablePossible[] }
  | { type: 'ligne'; ligne?: Ligne }
  | { type: 'machine'; machine?: Machine }

export function PageAteliers({ profil }: { profil: Profil }) {
  const [ateliers, setAteliers] = useState<Atelier[] | null>(null)
  const [lignes, setLignes] = useState<Ligne[]>([])
  const [machines, setMachines] = useState<Machine[]>([])
  const [choixAtelier, setChoixAtelier] = useState(profil.numAtelier)
  const [choixLigne, setChoixLigne] = useState<string | null>(null)
  const [saisie, setSaisie] = useState<Saisie | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const atelier = ateliers?.find(a => a.numAtelier === choixAtelier) ?? ateliers?.[0]
  const numAtelier = atelier?.numAtelier
  // Les lignes d'un autre atelier peuvent rester en mémoire le temps du chargement.
  const lignesAtelier = lignes.filter(l => l.numAtelier === numAtelier)
  const ligne = lignesAtelier.find(l => l.numLigne === choixLigne) ?? lignesAtelier[0]
  const numLigne = ligne?.numLigne
  const machinesLigne = machines.filter(m => m.numLigne === numLigne)

  const admin = profil.role === 'ADMIN'
  const dirige = profil.role === 'RESPONSABLE_ATELIER' && numAtelier !== undefined && numAtelier === profil.numAtelier

  /** `actif` évite qu'une réponse tardive remplace celle d'une sélection plus récente. */
  const charger = useCallback(<T,>(chemin: string, recevoir: (donnees: T) => void) => {
    let actif = true
    api<T>(chemin).then(
      d => { if (actif) { recevoir(d); setErreur(null) } },
      (e: Error) => { if (actif) setErreur(e.message) },
    )
    return () => { actif = false }
  }, [])

  useEffect(() => charger('/ateliers', setAteliers), [charger, version])
  useEffect(() => {
    if (numAtelier) return charger(`/ateliers/${numAtelier}/lignes`, setLignes)
  }, [charger, numAtelier, version])
  useEffect(() => {
    if (numLigne) return charger(`/lignes/${numLigne}/machines`, setMachines)
  }, [charger, numLigne, version])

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

  if (!ateliers) {
    return (
      <>
        <EnTete fil="Structure & Parc" titre="Gestion des ateliers, lignes & machines" />
        <div className="contenu">{erreur
          ? <p className="alerte" role="alert">{erreur}{' '}
              <button className="lien" onClick={() => setVersion(v => v + 1)}>Réessayer</button></p>
          : <p className="vide">Chargement…</p>}</div>
      </>
    )
  }

  const total = (cle: 'nbLignes' | 'nbLignesActives' | 'nbMachines') => ateliers.reduce((s, a) => s + a[cle], 0)

  return (
    <>
      <EnTete fil="Structure & Parc" titre="Gestion des ateliers, lignes & machines">
        {admin && <button className="bouton" onClick={() => ouvrirAtelier()}><Plus size={16} />Nouvel atelier</button>}
      </EnTete>
      <div className="contenu">
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        <div className="indicateurs">
          <Indicateur titre="Ateliers" valeur={nb(ateliers.length, 'atelier')} icone={Factory}>
            <span className="puce bleu">1 responsable par atelier</span> RG01</Indicateur>
          <Indicateur titre="Lignes de fabrication" valeur={nb(total('nbLignes'), 'ligne')} icone={Layers}>
            <span className="puce vert">{total('nbLignesActives')} / {total('nbLignes')} actives</span></Indicateur>
          <Indicateur titre="Parc machines" valeur={nb(total('nbMachines'), 'machine')} icone={Settings2}>
            <span className="puce mauve">1 ligne max par machine</span> RG02</Indicateur>
        </div>

        <div className="colonnes">
          <section className="carte">
            <div className="titre-carte"><h2>Ateliers</h2></div>
            <div className="pile">
              {ateliers.map(a => (
                <button key={a.numAtelier} className="choix" aria-pressed={a === atelier}
                  onClick={() => setChoixAtelier(a.numAtelier)}>
                  <span className="ligne-haut"><strong>{a.numAtelier} • {a.libelle}</strong>
                    <Puce etat={a.nbLignesActives ? ['Actif', 'vert'] : a.nbLignes ? ["À l'arrêt", 'orange'] : ['Sans ligne', 'gris']} />
                  </span>
                  <span>Resp. : {a.nomResponsable}</span>
                  <span className="discret">{nb(a.nbLignes, 'ligne')} • {nb(a.nbMachines, 'machine')}</span>
                </button>
              ))}
              {!ateliers.length && <p className="vide">Aucun atelier enregistré.</p>}
            </div>
            <p className="regle mauve"><strong>Règle RG01 — Responsable unique</strong>
              Chaque atelier est dirigé par un seul collaborateur responsable.</p>
          </section>

          {atelier && (
            <div className="pile large">
              <section className="carte">
                <div className="titre-carte">
                  <div><h2>Lignes de fabrication — {atelier.numAtelier} {atelier.libelle}</h2>
                    <p className="discret">Responsable unique : {atelier.nomResponsable} ({atelier.matriculeResponsable})</p></div>
                  {admin && <button className="bouton doux" onClick={() => ouvrirAtelier(atelier)}>
                    <Pencil size={14} />Modifier l'atelier</button>}
                  {dirige && <button className="bouton doux" onClick={() => setSaisie({ type: 'ligne' })}>
                    <Plus size={15} />Ajouter une ligne</button>}
                </div>
                <div className="grille-lignes">
                  {lignesAtelier.map(l => (
                    <button key={l.numLigne} className="choix" aria-pressed={l === ligne}
                      onClick={() => setChoixLigne(l.numLigne)}>
                      <span className="ligne-haut">{l.numLigne}<Puce etat={ETAT_LIGNE[l.etat]} /></span>
                      <strong>{l.libelle}</strong>
                      <span className="discret">{l.nbOperateurs} op. requis • {nb(l.nbMachines, 'machine')}</span>
                    </button>
                  ))}
                </div>
                {!atelier.nbLignes && <p className="vide">Cet atelier n'a pas encore de ligne de fabrication.
                  {admin && " C'est au responsable d'atelier de les créer."}</p>}
              </section>

              {ligne && (
                <section className="carte">
                  <div className="titre-carte">
                    <h2>Machines rattachées à {ligne.numLigne} ({ligne.nbMachines})</h2>
                    {dirige && <>
                      <button className="bouton doux" onClick={() => setSaisie({ type: 'ligne', ligne })}>
                        <Pencil size={14} />Modifier la ligne</button>
                      <button className="bouton" onClick={() => setSaisie({ type: 'machine' })}>
                        <Plus size={15} />Rattacher une machine</button>
                    </>}
                  </div>
                  <p className="regle"><strong>Contrainte RG02</strong>
                    Chaque machine n'appartient qu'à une et une seule ligne de fabrication.</p>
                  {ligne.nbMachines === 0
                    ? <p className="vide">Aucune machine rattachée à cette ligne.</p>
                    : <div className="defilement"><table>
                        <thead><tr><th>ID machine</th><th>Désignation</th><th>Ligne unique</th><th>État</th>
                          {dirige && <th><span className="lecteur">Actions</span></th>}</tr></thead>
                        <tbody>{machinesLigne.map(m => (
                          <tr key={m.idMachine}>
                            <td><strong>{m.idMachine}</strong></td><td>{m.designation}</td>
                            <td className="bleu">{m.numLigne}</td><td><Puce etat={ETAT_MACHINE[m.etat]} /></td>
                            {dirige && <td className="fin"><button className="icone" title="Modifier"
                              aria-label={`Modifier ${m.idMachine}`}
                              onClick={() => setSaisie({ type: 'machine', machine: m })}><Pencil size={15} /></button></td>}
                          </tr>))}</tbody>
                      </table></div>}
                </section>
              )}
            </div>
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
            setChoixLigne(v.numLigne)
          }}
          onSupprimer={saisie.ligne && (async () => {
            const { numLigne: num } = saisie.ligne!
            await enregistrer(`/lignes/${num}`, 'DELETE')
            setLignes(liste => liste.filter(l => l.numLigne !== num))
          })} />
      )}
      {saisie?.type === 'machine' && ligne && (
        <Formulaire titre={saisie.machine ? `Modifier ${saisie.machine.idMachine}` : `Rattacher une machine à ${ligne.numLigne}`}
          regle="RG02 : une machine n'appartient qu'à une ligne. Changer de ligne la retire de l'ancienne."
          valider="Enregistrer la machine" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'idMachine', libelle: 'Identifiant', valeur: saisie.machine?.idMachine, code: true, fige: !!saisie.machine, aide: saisie.machine ? undefined : 'Exemple : MAC-36' },
            { nom: 'designation', libelle: 'Désignation', valeur: saisie.machine?.designation },
            { nom: 'etat', libelle: 'État', valeur: saisie.machine?.etat ?? 'EN_SERVICE', options: options(ETAT_MACHINE) },
            { nom: 'numLigne', libelle: 'Ligne', valeur: ligne.numLigne, fige: !saisie.machine,
              options: lignesAtelier.map(l => ({ valeur: l.numLigne, texte: `${l.numLigne} • ${l.libelle}` })) },
          ]}
          onValider={v => saisie.machine
            ? enregistrer(`/machines/${saisie.machine.idMachine}`, 'PUT', v)
            : enregistrer(`/lignes/${ligne.numLigne}/machines`, 'POST', v)}
          onSupprimer={saisie.machine && (() => enregistrer(`/machines/${saisie.machine!.idMachine}`, 'DELETE'))} />
      )}
    </>
  )
}

function Indicateur({ titre, valeur, icone: Icone, children }: { titre: string; valeur: string; icone: LucideIcon; children: ReactNode }) {
  return (
    <div className="carte indicateur">
      <p>{titre}<span><Icone size={16} /></span></p>
      <strong>{valeur}</strong>
      <div className="discret">{children}</div>
    </div>
  )
}
