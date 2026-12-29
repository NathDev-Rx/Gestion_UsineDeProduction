import { KeyRound, Pencil, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, type Equipe, type Operateur } from '../api'
import { EnTete } from '../composants/Cadre'
import { Chargement, dateFr, Indicateur, nb, nombre, normaliser, Puce } from '../composants/Commun'
import { Formulaire } from '../composants/Formulaire'
import { useGeste } from '../modules'

type Saisie =
  | { type: 'equipe'; equipe?: Equipe }
  | { type: 'operateur'; operateur?: Operateur }
  | { type: 'compte'; operateur: Operateur }

const nomComplet = (o: Operateur) => `${o.nom} ${o.prenom}`
export function PagePersonnel() {
  const [donnees, setDonnees] = useState<{ equipes: Equipe[]; operateurs: Operateur[] } | null>(null)
  const [choix, setChoix] = useState<string | null>(null)
  const [recherche, setRecherche] = useState('')
  const [saisie, setSaisie] = useState<Saisie | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let actif = true
    Promise.all([api<Equipe[]>('/equipes'), api<Operateur[]>('/operateurs')]).then(
      ([equipes, operateurs]) => { if (actif) { setDonnees({ equipes, operateurs }); setErreur(null) } },
      (e: Error) => { if (actif) setErreur(e.message) },
    )
    return () => { actif = false }
  }, [version])

  useGeste(!!donnees?.equipes.length, () => setSaisie({ type: 'operateur' }))

  async function enregistrer(chemin: string, methode: string, corps?: unknown) {
    await api(chemin, methode, corps)
    setSaisie(null)
    setVersion(v => v + 1)
  }

  const titre = 'Personnel'
  if (!donnees) {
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

  const { equipes, operateurs } = donnees
  const equipe = equipes.find(e => e.numEquipe === choix)
  const affiches = operateurs.filter(o => (!equipe || o.numEquipe === equipe.numEquipe)
    && normaliser(`${o.matricule} ${nomComplet(o)} ${o.prenom} ${o.nom} ${o.login ?? ''}`).includes(normaliser(recherche.trim())))
  const dirigees = equipes.filter(e => e.matriculeResponsable).length
  const comptes = operateurs.filter(o => o.login).length

  return (
    <>
      <EnTete titre={titre}>
        <button className="bouton" disabled={!equipes.length} title={equipes.length ? undefined : "Créez d'abord une équipe"}
          onClick={() => setSaisie({ type: 'operateur' })}><Plus size={16} />Nouvel opérateur</button>
      </EnTete>
      <div className="contenu">
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        <div className="indicateurs">
          <Indicateur titre="Équipes" valeur={nombre(equipes.length)}>
            {dirigees === equipes.length ? 'toutes avec un responsable'
              : <span className="puce orange">{equipes.length - dirigees} sans responsable</span>}</Indicateur>
          <Indicateur titre="Opérateurs" valeur={nombre(operateurs.length)}>une seule équipe chacun</Indicateur>
          <Indicateur titre="Comptes d'accès" valeur={nombre(comptes)}>{operateurs.length - comptes} sans accès</Indicateur>
        </div>

        <div className="colonnes">
          <section className="carte liste">
            <div className="titre-carte"><h2>Équipes</h2>
              <button className="bouton clair" onClick={() => setSaisie({ type: 'equipe' })}>Nouvelle équipe</button></div>
            <div className="pile">
              <button className="choix" aria-pressed={!equipe} onClick={() => setChoix(null)}>
                <strong>Toutes les équipes</strong>
                <span className="discret">{nb(operateurs.length, 'opérateur')}</span>
              </button>
              {equipes.map(e => (
                <button key={e.numEquipe} className="choix" aria-pressed={e === equipe} onClick={() => setChoix(e.numEquipe)}>
                  <span className="ligne-haut"><strong>{e.libelle}</strong><span className="discret">{e.numEquipe}</span></span>
                  {e.nomResponsable ? <span className="discret">{e.nomResponsable}</span>
                    : <span><Puce etat={['Responsable à désigner', 'orange']} /></span>}
                  <span className="discret">{nb(e.effectif, 'opérateur')}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="carte">
            <div className="titre-carte">
              <div><h2>{equipe ? `${equipe.numEquipe} ${equipe.libelle}` : 'Tous les opérateurs'} ({affiches.length})</h2>
                {equipe && <p className="discret">Responsable : {equipe.nomResponsable ?? 'à désigner'}</p>}</div>
              {equipe && <button className="bouton clair" onClick={() => setSaisie({ type: 'equipe', equipe })}>Modifier l'équipe</button>}
              <input className="filtre" type="search" placeholder="Nom, matricule…" aria-label="Rechercher un opérateur"
                value={recherche} onChange={e => setRecherche(e.target.value)} />
            </div>
            {!affiches.length
              ? <p className="vide">{recherche.trim() ? 'Aucun opérateur ne correspond à la recherche.' : 'Aucun opérateur dans cette équipe.'}</p>
              : <div className="defilement"><table>
                  <thead><tr><th>Matricule</th><th>Nom</th><th>Équipe</th><th>Entrée</th><th>Accès</th>
                    <th><span className="lecteur">Actions</span></th></tr></thead>
                  <tbody>{affiches.map(o => (
                    <tr key={o.matricule}>
                      <td><strong>{o.matricule}</strong></td>
                      <td>{nomComplet(o)}
                        {(o.atelierDirige || o.equipeDirigee) && <div className="puces">
                          {o.atelierDirige && <span className="discret">Dirige {o.atelierDirige}</span>}
                          {o.equipeDirigee && <span className="discret">Chef {o.equipeDirigee}</span>}</div>}</td>
                      <td className="bleu">{o.numEquipe}</td>
                      <td>{dateFr(o.dateEntree)}</td>
                      <td>{o.login ?? <Puce etat={['Aucun', 'gris']} />}</td>
                      <td className="fin">
                        <button className="icone" title="Compte d'accès" aria-label={`Compte de ${nomComplet(o)}`}
                          onClick={() => setSaisie({ type: 'compte', operateur: o })}><KeyRound size={15} /></button>
                        <button className="icone" title="Modifier" aria-label={`Modifier ${nomComplet(o)}`}
                          onClick={() => setSaisie({ type: 'operateur', operateur: o })}><Pencil size={15} /></button>
                      </td>
                    </tr>))}</tbody>
                </table></div>}
          </section>
        </div>
      </div>

      {saisie?.type === 'equipe' && (
        <Formulaire titre={saisie.equipe ? `Modifier ${saisie.equipe.numEquipe}` : 'Nouvelle équipe'}
          regle={saisie.equipe
            ? 'RG03 : un seul responsable, choisi parmi les membres. Il remplace le précédent.'
            : "Créez l'équipe, affectez-lui des opérateurs, puis désignez son responsable."}
          valider="Enregistrer l'équipe" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'numEquipe', libelle: "Numéro d'équipe", valeur: saisie.equipe?.numEquipe, code: true, fige: !!saisie.equipe, aide: saisie.equipe ? undefined : 'Exemple : EQ-04' },
            { nom: 'libelle', libelle: 'Libellé', valeur: saisie.equipe?.libelle },
            ...(saisie.equipe ? [{
              nom: 'matriculeResponsable', libelle: 'Responsable unique', valeur: saisie.equipe.matriculeResponsable ?? '',
              facultatif: 'À désigner',
              options: operateurs.filter(o => o.numEquipe === saisie.equipe!.numEquipe)
                .map(o => ({ valeur: o.matricule, texte: `${nomComplet(o)} (${o.matricule})` })),
            }] : []),
          ]}
          onValider={async v => {
            await (saisie.equipe
              ? enregistrer(`/equipes/${saisie.equipe.numEquipe}`, 'PUT', { ...v, matriculeResponsable: v.matriculeResponsable || null })
              : enregistrer('/equipes', 'POST', v))
            setChoix(v.numEquipe)
          }}
          onSupprimer={saisie.equipe && (() => enregistrer(`/equipes/${saisie.equipe!.numEquipe}`, 'DELETE'))} />
      )}
      {saisie?.type === 'operateur' && (
        <Formulaire titre={saisie.operateur ? `Modifier ${saisie.operateur.matricule}` : 'Nouvel opérateur'}
          regle="RG03 : une seule équipe par opérateur. Changer d'équipe le retire de l'ancienne."
          valider="Enregistrer l'opérateur" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'matricule', libelle: 'Matricule', valeur: saisie.operateur?.matricule, code: true, fige: !!saisie.operateur, aide: saisie.operateur ? undefined : 'Exemple : OP-020' },
            { nom: 'nom', libelle: 'Nom', valeur: saisie.operateur?.nom, max: 80 },
            { nom: 'prenom', libelle: 'Prénom', valeur: saisie.operateur?.prenom, max: 80 },
            { nom: 'dateEntree', libelle: "Date d'entrée", type: 'date', valeur: saisie.operateur?.dateEntree },
            { nom: 'numEquipe', libelle: 'Équipe', valeur: saisie.operateur?.numEquipe ?? equipe?.numEquipe,
              options: equipes.map(e => ({ valeur: e.numEquipe, texte: `${e.numEquipe} • ${e.libelle}` })) },
          ]}
          onValider={v => saisie.operateur
            ? enregistrer(`/operateurs/${saisie.operateur.matricule}`, 'PUT', v)
            : enregistrer('/operateurs', 'POST', v)}
          onSupprimer={saisie.operateur && (() => enregistrer(`/operateurs/${saisie.operateur!.matricule}`, 'DELETE'))} />
      )}
      {saisie?.type === 'compte' && (
        <Formulaire titre={`Compte d'accès — ${nomComplet(saisie.operateur)}`}
          regle={saisie.operateur.atelierDirige
            ? `Dirige l'atelier ${saisie.operateur.atelierDirige} : profil Responsable d'atelier.`
            : "Profil Opérateur. Il devient Responsable d'atelier dès qu'un atelier lui est confié."}
          valider="Enregistrer le compte" onFermer={() => setSaisie(null)}
          champs={[
            { nom: 'login', libelle: 'Identifiant (login)', valeur: saisie.operateur.login ?? '', max: 150, aide: 'Exemple : prenom.nom@esatic.ci' },
            { nom: 'motDePasse', libelle: saisie.operateur.login ? 'Nouveau mot de passe' : 'Mot de passe', type: 'password', max: 72,
              facultatif: saisie.operateur.login ? true : undefined,
              aide: saisie.operateur.login ? "Laissez vide pour conserver l'actuel. Le changer déconnecte l'opérateur." : '8 caractères minimum.' },
          ]}
          onValider={v => enregistrer(`/operateurs/${saisie.operateur.matricule}/compte`, 'PUT', { ...v, motDePasse: v.motDePasse || null })}
          onSupprimer={saisie.operateur.login ? () => enregistrer(`/operateurs/${saisie.operateur.matricule}/compte`, 'DELETE') : undefined} />
      )}
    </>
  )
}
