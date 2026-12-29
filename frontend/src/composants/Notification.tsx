import { CircleCheck } from 'lucide-react'
import { useEffect, useState } from 'react'

const DUREE = 3500
let afficher: ((message: string) => void) | null = null

/** Confirme brièvement une action réussie, depuis n'importe quel écran. */
export const notifier = (message: string) => afficher?.(message)

export function Notification() {
  const [annonce, setAnnonce] = useState<{ message: string; cle: number } | null>(null)

  useEffect(() => {
    afficher = message => setAnnonce({ message, cle: Date.now() })
    return () => { afficher = null }
  }, [])

  useEffect(() => {
    if (!annonce) return
    const minuterie = setTimeout(() => setAnnonce(null), DUREE)
    return () => clearTimeout(minuterie)
  }, [annonce])

  return (
    <div className="notifications" role="status">
      {annonce && <p key={annonce.cle}><CircleCheck size={18} />{annonce.message}</p>}
    </div>
  )
}
