import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Role } from '../api'
import { Marque } from '../composants/Cadre'
import { NOM_ROLE } from '../modules'
import { useSession } from '../session'

const PROFILS: { role: Role; acces: string }[] = [
  { role: 'OPERATEUR', acces: 'Je produis, je signale un incident, je répare une machine' },
  { role: 'RESPONSABLE_ATELIER', acces: 'Je suis mon atelier, ses machines, ses stocks et ses achats' },
  { role: 'ADMIN', acces: "Je gère les ateliers, le personnel et les comptes d'accès" },
]
const CLE_PROFIL = 'fabricore:dernier-profil'

/** Trois bandes, une par profil : celle que l'on choisit s'ouvre et contient les champs. */
export function PageConnexion() {
  const { connecter } = useSession()
  const [role, setRole] = useState(() => PROFILS.find(p => p.role === localStorage.getItem(CLE_PROFIL))?.role ?? null)
  const [login, setLogin] = useState('')
  const [mdp, setMdp] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)
  const [visible, setVisible] = useState(false)
  const [oubli, setOubli] = useState(false)
  const identifiant = useRef<HTMLInputElement>(null)

  useEffect(() => identifiant.current?.focus(), [role])

  async function soumettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!role) return
    const durable = new FormData(e.currentTarget).has('rester')
    setEnCours(true)
    setErreur(null)
    try {
      await connecter(login, mdp, role, durable)
      localStorage.setItem(CLE_PROFIL, role)
    } catch (err) {
      setErreur((err as Error).message)
      setEnCours(false)
    }
  }

  return (
    <form className="connexion" onSubmit={soumettre}>
      <header><h1>Qui êtes-vous ?</h1><Marque /></header>
      <div className="bandes" role="radiogroup" aria-label="Profil">
        {PROFILS.map(p => (
          <section key={p.role} className={`bande${p.role === role ? ' ouverte' : ''}`}>
            <label>
              <input type="radio" name="profil" checked={p.role === role} onChange={() => { setRole(p.role); setErreur(null) }} />
              <strong>{NOM_ROLE[p.role]}</strong>
              <span>{p.acces}</span>
            </label>
            {p.role === role && (
              <div className="acces">
                <div className="champ">
                  <label htmlFor="login">Identifiant</label>
                  <input id="login" ref={identifiant} value={login} onChange={e => setLogin(e.target.value)} required autoComplete="username" />
                </div>
                <div className="champ">
                  <label htmlFor="mdp">Mot de passe</label>
                  <div className="secret">
                    <input id="mdp" type={visible ? 'text' : 'password'} value={mdp} onChange={e => setMdp(e.target.value)} required autoComplete="current-password" />
                    <button type="button" className="icone" onClick={() => setVisible(v => !v)}
                      aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
                      {visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                  </div>
                </div>
                <button className="bouton large" disabled={enCours}>{enCours ? 'Connexion…' : 'Entrer'}</button>
                <div className="options">
                  <label><input type="checkbox" name="rester" /> Rester connecté sur ce poste</label>
                  <button type="button" onClick={() => setOubli(true)}>Mot de passe oublié ?</button>
                </div>
                {oubli && <p role="status">Demandez à l'administrateur de l'usine de réinitialiser votre mot de passe.</p>}
                {erreur && <p className="alerte" role="alert">{erreur}</p>}
              </div>
            )}
          </section>
        ))}
      </div>
    </form>
  )
}
