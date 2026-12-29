import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { api, type Role, type Synthese } from '../api'
import { Logo, Marque } from '../composants/Cadre'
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
        <Marque />
        <Logo taille={640} />
        {synthese && (
          <dl>
            <div><dt>ateliers</dt><dd>{synthese.ateliers}</dd></div>
            <div><dt>lignes</dt><dd>{synthese.lignes}</dd></div>
            <div><dt>machines</dt><dd>{synthese.machines}</dd></div>
          </dl>
        )}
      </section>
      <main>
        <form onSubmit={soumettre}>
          <h1>Connexion</h1>
          <fieldset>
            <legend>Profil</legend>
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
            <label htmlFor="login">Identifiant</label>
            <input id="login" name="login" required autoFocus autoComplete="username" />
          </div>
          <div className="champ">
            <label htmlFor="mdp">Mot de passe</label>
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
          </button>
          <p className="discret signature">ESATIC, Licence 3 DASI</p>
        </form>
      </main>
    </div>
  )
}
