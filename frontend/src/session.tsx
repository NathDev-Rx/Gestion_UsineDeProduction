import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, ErreurApi, jeton, SESSION_EXPIREE, type Profil, type Role, type Session } from './api'

interface Contexte {
  profil: Profil | null
  connecter(login: string, motDePasse: string, profil: Role, durable: boolean): Promise<void>
  deconnecter(): void
}

const SessionContexte = createContext<Contexte | null>(null)

export function useSession() {
  const contexte = useContext(SessionContexte)
  if (!contexte) throw new Error('useSession doit être utilisé dans FournisseurSession')
  return contexte
}

export function FournisseurSession({ children }: { children: ReactNode }) {
  const [profil, setProfil] = useState<Profil | null>(null)
  const [pret, setPret] = useState(() => !jeton.lire())
  const [erreur, setErreur] = useState<string | null>(null)

  function deconnecter() {
    jeton.oublier()
    setProfil(null)
  }

  useEffect(() => {
    window.addEventListener(SESSION_EXPIREE, deconnecter)
    if (jeton.lire()) {
      api<Profil>('/auth/moi').then(setProfil, (e: ErreurApi) => {
        // Serveur en panne : on garde le jeton et on propose de réessayer.
        if (e.statut !== 401) setErreur(e.message)
      }).finally(() => setPret(true))
    }
    return () => window.removeEventListener(SESSION_EXPIREE, deconnecter)
  }, [])

  async function connecter(login: string, motDePasse: string, role: Role, durable: boolean) {
    const session = await api<Session>('/auth/connexion', 'POST', { login, motDePasse, profil: role })
    jeton.garder(session.jeton, durable)
    setProfil(session.utilisateur)
  }

  if (!pret) return <p className="plein-ecran">Chargement…</p>
  if (erreur) {
    return (
      <div className="plein-ecran">
        <p>{erreur}</p>
        <button className="bouton" onClick={() => location.reload()}>Réessayer</button>
      </div>
    )
  }
  return <SessionContexte value={{ profil, connecter, deconnecter }}>{children}</SessionContexte>
}
