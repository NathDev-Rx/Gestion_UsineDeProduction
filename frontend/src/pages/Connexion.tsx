import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { api, type Role, type Synthese } from '../api'
import { Marque } from '../composants/Cadre'
import { Usine } from '../composants/Usine'
import { useSession } from '../session'

const PROFILS: { role: Role; court: string; espace: string; acces: string }[] = [
  { role: 'ADMIN', court: 'Admin', espace: 'Administration', acces: 'Ateliers, personnel, équipes et référentiel fournisseurs' },
  { role: 'RESPONSABLE_ATELIER', court: 'Resp. Atelier', espace: 'Atelier', acces: 'Lignes, machines, produits, incidents, pièces et achats' },
  { role: 'OPERATEUR', court: 'Opérateur', espace: 'Opérateur', acces: "Lots de production, déclaration d'incidents et maintenances" },
]

export function PageConnexion() {
  const { connecter } = useSession()
  const [role, setRole] = useState<Role>('RESPONSABLE_ATELIER')
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)
  const [visible, setVisible] = useState(false)
  const [oubli, setOubli] = useState(false)
  const [synthese, setSynthese] = useState<Synthese | null>(null)

  const choisi = PROFILS.find(p => p.role === role)!

  // Purement informatif : en cas d'échec, le bandeau reste masqué.
  useEffect(() => { api<Synthese>('/public/synthese').then(setSynthese, () => {}) }, [])

  async function soumettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setEnCours(true)
    setErreur(null)
    try {
      await connecter(String(f.get('login')), String(f.get('mdp')), role, f.has('rester'))
    } catch (err) {
      setErreur((err as Error).message)
      setEnCours(false)
    }
  }

  return (
    <div className="connexion">
      <section className="vitrine">
        <Usine />
        <Marque />
        <div className="accroche">
          <h1>Pilotez votre usine industrielle avec rigueur et traçabilité</h1>
          <p>Accès sécurisé par profil métier : supervisez ateliers, lignes de fabrication, lots de production,
            incidents, maintenances et stocks de pièces détachées.</p>
        </div>
        {synthese && (
          <dl>
            <div><dt>Ateliers</dt><dd>{synthese.ateliers}</dd></div>
            <div><dt>Lignes de fab.</dt><dd>{synthese.lignes}</dd></div>
            <div><dt>Machines suivies</dt><dd>{synthese.machines}</dd></div>
          </dl>
        )}
      </section>
      <main>
        <form className="carte" onSubmit={soumettre}>
          <h2>Connexion à FabriCore</h2>
          <p className="discret">Sélectionnez votre profil et saisissez vos identifiants d'accès.</p>
          <fieldset>
            <legend>Profil de session (accès filtré par rôle)</legend>
            <div className="segments">
              {PROFILS.map(p => (
                <label key={p.role}>
                  <input type="radio" name="profil" checked={role === p.role} onChange={() => setRole(p.role)} />
                  <span>{p.court}</span>
                </label>
              ))}
            </div>
            <p className="discret">{choisi.acces}</p>
          </fieldset>
          <div className="champ">
            <label htmlFor="login">Identifiant (login)</label>
            <input id="login" name="login" required autoFocus autoComplete="username" />
          </div>
          <div className="champ">
            <label htmlFor="mdp">Mot de passe (mdp)</label>
            <div className="secret">
              <input id="mdp" name="mdp" type={visible ? 'text' : 'password'} required autoComplete="current-password" />
              <button type="button" className="icone" onClick={() => setVisible(v => !v)}
                aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
          </div>
          <div className="options">
            <label><input type="checkbox" name="rester" /> Rester connecté sur ce poste</label>
            <button type="button" className="lien" onClick={() => setOubli(true)}>Mot de passe oublié ?</button>
          </div>
          {oubli && <p className="regle" role="status">Contactez l'administrateur de l'usine pour réinitialiser votre mot de passe.</p>}
          {erreur && <p className="alerte" role="alert">{erreur}</p>}
          <button className="bouton large" disabled={enCours}>
            {enCours ? 'Connexion…' : `Se connecter à l'espace ${choisi.espace}`}
            {!enCours && <ArrowRight size={17} />}
          </button>
          <p className="discret signature">ESATIC • AGL • Licence 3 DASI</p>
        </form>
      </main>
    </div>
  )
}
