import { Plus, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ErreurApi } from '../api'
import { notifier } from './Notification'

export interface Champ {
  nom: string
  libelle: string
  valeur?: string | number
  type?: 'textarea' | 'text' | 'number' | 'date' | 'time' | 'password'
  /** Présent : liste déroulante. */
  options?: { valeur: string; texte: string }[]
  /** Avec `options` : cases à cocher ; la valeur est la liste des choix séparés par des virgules. */
  multiple?: boolean
  /** Avec `options` : lignes choix + quantité ; la valeur s'écrit « P-014:2,P-052:1 ». */
  quantites?: { ajouter: string; element: string }
  /** Identifiant : majuscules, non modifiable après création. */
  code?: boolean
  fige?: boolean
  /** Champ non obligatoire ; pour une liste, texte du choix vide. */
  facultatif?: string | true
  /** Longueur maximale. */
  max?: number
  /** Bornes d'un nombre ou d'une date. */
  de?: number | string
  a?: number | string
  aide?: string
}

interface Props {
  titre: string
  regle?: ReactNode
  champs: Champ[]
  valider: string
  /** Peut renvoyer le message de confirmation à afficher. */
  onValider(valeurs: Record<string, string>): Promise<string | void>
  /** Absent en création. */
  onSupprimer?(): Promise<void>
  onFermer(): void
}

/** Une ligne par élément choisi, chacun avec sa quantité. Un champ caché porte la valeur du formulaire. */
function Quantites({ champ }: { champ: Champ }) {
  const { ajouter, element } = champ.quantites!
  const [lignes, setLignes] = useState(() => String(champ.valeur ?? '').split(',').filter(Boolean).map((l, cle) => {
    const [choix, quantite] = l.split(':')
    return { cle, choix, quantite }
  }))
  const changer = (cle: number, modif: { choix?: string; quantite?: string }) =>
    setLignes(ls => ls.map(l => l.cle === cle ? { ...l, ...modif } : l))
  return (
    <div className="quantites">
      <input type="hidden" name={champ.nom} value={lignes.map(l => `${l.choix}:${l.quantite}`).join(',')} />
      {lignes.map((l, i) => (
        <div key={l.cle}>
          <select aria-label={`${element} ${i + 1}`} required value={l.choix} onChange={e => changer(l.cle, { choix: e.target.value })}>
            <option value="" disabled>Choisir…</option>
            {champ.options!.filter(o => o.valeur === l.choix || !lignes.some(x => x.choix === o.valeur))
              .map(o => <option key={o.valeur} value={o.valeur}>{o.texte}</option>)}
          </select>
          <input aria-label={`Quantité ${i + 1}`} type="number" required min={1} max={champ.a} value={l.quantite}
            onChange={e => changer(l.cle, { quantite: e.target.value })} />
          <button type="button" className="icone" title="Retirer" aria-label={`Retirer ${element.toLowerCase()} ${i + 1}`}
            onClick={() => setLignes(ls => ls.filter(x => x.cle !== l.cle))}><X size={16} /></button>
        </div>
      ))}
      {lignes.length < champ.options!.length && <button type="button" className="lien"
        onClick={() => setLignes(ls => [...ls, { cle: Math.max(-1, ...ls.map(l => l.cle)) + 1, choix: '', quantite: '1' }])}>
        <Plus size={14} /> {ajouter}</button>}
    </div>
  )
}

/** Volet de saisie commun à tous les modules : erreurs par champ, suppression confirmée. */
export function Formulaire({ titre, regle, champs, valider, onValider, onSupprimer, onFermer }: Props) {
  const dialogue = useRef<HTMLDialogElement>(null)
  const id = useId()
  const [erreur, setErreur] = useState<ErreurApi | null>(null)
  const [enCours, setEnCours] = useState(false)
  const [confirmation, setConfirmation] = useState(false)

  useEffect(() => {
    const d = dialogue.current!
    d.showModal()
    // showModal place sinon le curseur sur « Fermer ».
    d.querySelector<HTMLElement>('.champ :is(input, select, textarea):enabled:not([type=hidden])')?.focus()
    return () => d.close()
  }, [])

  async function executer(action: () => Promise<string | void>, succes: string) {
    setEnCours(true)
    setErreur(null)
    try {
      notifier(await action() || succes)
    } catch (e) {
      setErreur(e instanceof ErreurApi ? e : new ErreurApi('Erreur inattendue.', 0))
      setConfirmation(false)
      setEnCours(false)
    }
  }

  function soumettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const donnees = new FormData(e.currentTarget)
    executer(() => onValider(Object.fromEntries(champs.map(c => {
      if (c.multiple) return [c.nom, donnees.getAll(c.nom).join(',')]
      const brut = String(donnees.get(c.nom) ?? c.valeur ?? '')
      const v = c.type === 'password' ? brut : brut.trim()
      return [c.nom, c.code ? v.toUpperCase() : v]
    }))), onSupprimer ? 'Modifications enregistrées' : 'Enregistrement effectué')
  }

  return (
    <dialog ref={dialogue} className="volet" aria-labelledby={id} onCancel={e => { e.preventDefault(); if (!enCours) onFermer() }}>
      <form aria-labelledby={id} onSubmit={soumettre}>
        <header><h2 id={id}>{titre}</h2>
          <button type="button" className="icone" aria-label="Fermer" title="Fermer" disabled={enCours} onClick={onFermer}><X size={17} /></button></header>
        <div className="formulaire">
        {regle && <p className="regle">{regle}</p>}
        {champs.map(c => {
          const message = erreur?.champs[c.nom]
          const communs = {
            id: `${id}-${c.nom}`, name: c.nom, defaultValue: c.valeur ?? '', disabled: c.fige, required: !c.facultatif,
            'aria-invalid': message ? true : undefined,
            'aria-describedby': message || c.aide ? `${id}-${c.nom}-aide` : undefined,
          }
          if (c.quantites) {
            return (
              <fieldset className="champ" key={c.nom} aria-describedby={communs['aria-describedby']}>
                <legend>{c.libelle}</legend>
                <Quantites champ={c} />
                {(message || c.aide) &&
                  <small id={`${id}-${c.nom}-aide`} className={message ? 'erreur' : undefined}>{message ?? c.aide}</small>}
              </fieldset>
            )
          }
          if (c.multiple) {
            const coches = String(c.valeur ?? '').split(',')
            return (
              <fieldset className="champ" key={c.nom} aria-describedby={communs['aria-describedby']}>
                <legend>{c.libelle}</legend>
                <div className="cases">
                  {c.options!.map(o => (
                    <label key={o.valeur}><input type="checkbox" name={c.nom} value={o.valeur}
                      defaultChecked={coches.includes(o.valeur)} />{o.texte}</label>))}
                </div>
                {(message || c.aide) &&
                  <small id={`${id}-${c.nom}-aide`} className={message ? 'erreur' : undefined}>{message ?? c.aide}</small>}
              </fieldset>
            )
          }
          return (
            <div className="champ" key={c.nom}>
              <label htmlFor={communs.id}>{c.libelle}</label>
              {c.options
                ? <select {...communs}>
                    {c.facultatif ? <option value="">{c.facultatif}</option>
                      : !c.valeur && <option value="" disabled>Choisir…</option>}
                    {c.options.map(o => <option key={o.valeur} value={o.valeur}>{o.texte}</option>)}
                  </select>
                : c.type === 'textarea'
                ? <textarea {...communs} maxLength={c.max} rows={3} />
                : <input {...communs} type={c.type ?? 'text'} min={c.de ?? (c.type === 'number' ? 1 : undefined)} max={c.a}
                    maxLength={c.max ?? (c.code ? 20 : 100)} className={c.code ? 'code' : undefined} autoComplete={c.type === 'password' ? 'new-password' : 'off'} />}
              {(message || c.aide) &&
                <small id={`${id}-${c.nom}-aide`} className={message ? 'erreur' : undefined}>{message ?? c.aide}</small>}
            </div>
          )
        })}
        {erreur && <p className="alerte" role="alert">{erreur.message}</p>}
        </div>
        <div className="actions">
          {onSupprimer && (confirmation
            ? <button type="button" className="bouton danger" disabled={enCours} onClick={() => executer(onSupprimer, 'Suppression effectuée')}>
                Confirmer la suppression
              </button>
            : <button type="button" className="bouton lien-danger" disabled={enCours}
                onClick={() => setConfirmation(true)}>Supprimer</button>)}
          <span />
          <button type="button" className="bouton clair" disabled={enCours} onClick={onFermer}>Annuler</button>
          <button className="bouton" disabled={enCours}>{valider}</button>
        </div>
      </form>
    </dialog>
  )
}
