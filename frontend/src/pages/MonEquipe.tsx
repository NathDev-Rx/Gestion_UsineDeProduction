import { useEffect, useState } from 'react'
import { api, type MonEquipe, type Profil } from '../api'
import { EnTete } from '../composants/Cadre'
import { Avatar, Chargement, nb, Puce } from '../composants/Commun'
import { ETAT_LIGNE } from '../etats'

/** Figure 2 : consultation seule. Les équipes se gèrent dans « Personnel & Équipes », les lignes dans « Ateliers & Machines ». */
export function PageMonEquipe({ profil }: { profil: Profil }) {
  const [equipe, setEquipe] = useState<MonEquipe | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => { api<MonEquipe>('/mon-equipe').then(setEquipe, (e: Error) => setErreur(e.message)) }, [])

  const responsable = equipe?.membres.find(m => m.matricule === equipe.matriculeResponsable)
  return (
    <>
      <EnTete fil="Structure" titre="Mon équipe" />
      <div className="contenu">
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        {!equipe && !erreur && <Chargement />}
        {equipe && (
          <div className="pile large">
            <section className="carte">
              <div className="titre-carte"><h2>{equipe.numEquipe} • {equipe.libelle}</h2>
                <span className="discret">{nb(equipe.membres.length, 'membre')}</span></div>
              <p className="regle"><strong>Mon affectation</strong>
                {responsable?.matricule === profil.matricule ? 'Vous êtes responsable de cette équipe.'
                  : responsable ? `${responsable.nom} dirige cette équipe, dont vous êtes membre.`
                    : "Vous êtes membre de cette équipe, qui n'a pas encore de responsable."}
                {profil.numAtelier && ` Vous dirigez aussi l'atelier ${profil.numAtelier}.`}</p>
              <div className="defilement"><table>
                <thead><tr><th>Matricule</th><th>Nom</th><th>Rôle dans l'équipe</th></tr></thead>
                <tbody>{equipe.membres.map(m => (
                  <tr key={m.matricule}>
                    <td><strong>{m.matricule}</strong></td>
                    <td className="personne"><Avatar nom={m.nom} /> {m.nom}{m.matricule === profil.matricule && <span className="discret"> (vous)</span>}</td>
                    <td>{m === responsable ? <Puce etat={['Responsable', 'mauve']} /> : 'Membre'}</td>
                  </tr>))}</tbody>
              </table></div>
            </section>

            {equipe.lignes && (
              <section className="carte">
                <div className="titre-carte"><h2>Lignes de fabrication</h2>
                  <span className="discret">{nb(equipe.lignes.length, 'ligne')}</span></div>
                {!equipe.lignes.length ? <p className="vide">Aucune ligne de fabrication.</p>
                  : <div className="defilement"><table>
                      <thead><tr><th>Ligne</th><th>Atelier</th><th className="nombre">Opérateurs requis</th><th>État</th></tr></thead>
                      <tbody>{equipe.lignes.map(l => (
                        <tr key={l.numLigne}>
                          <td><strong className="insecable">{l.numLigne}</strong> {l.libelle}</td>
                          <td>{l.numAtelier} • {l.atelier}</td>
                          <td className="nombre">{l.nbOperateurs}</td>
                          <td><Puce etat={ETAT_LIGNE[l.etat]} /></td>
                        </tr>))}</tbody>
                    </table></div>}
              </section>)}
          </div>)}
      </div>
    </>
  )
}
