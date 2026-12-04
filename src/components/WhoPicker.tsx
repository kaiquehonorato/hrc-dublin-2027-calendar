import { useEffect, useState, type FormEvent } from 'react'
import type { LiveBackend } from '../data/remote'
import { NAME_MAX, cleanName } from '../data/who'
import { FormField } from './FormField'
import { BUTTON, INPUT, PRIMARY_BUTTON } from './formStyles'

interface WhoPickerProps {
  backend: Pick<LiveBackend, 'staffNames' | 'addStaffName'>
  onPick: (name: string) => void
}

/**
 * "Who's here?" (Phase 6): pick your name from the team's list, or add it. Every
 * save is stamped with it in the audit log. Names are self-reported, so this is
 * an honesty log, not accounts. The screen around it gives the heading.
 */
export function WhoPicker({ backend, onPick }: WhoPickerProps) {
  const [names, setNames] = useState<string[] | 'loading' | 'failed'>('loading')
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let current = true
    backend.staffNames().then(
      (list) => current && setNames(list),
      () => current && setNames('failed'),
    )
    return () => {
      current = false
    }
  }, [backend])

  const add = async (event: FormEvent) => {
    event.preventDefault()
    const name = cleanName(draft)
    if (!name) {
      setError(`Type your name: 1 to ${NAME_MAX} characters.`)
      return
    }
    setBusy(true)
    setError('')
    try {
      onPick(await backend.addStaffName(name))
    } catch (caught) {
      setError(`Couldn't add the name: ${caught instanceof Error ? caught.message : 'no connection'}`)
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm">Pick your name. Every change you make is saved with it, so the team can see who did what.</p>
      {names === 'loading' && <p className="text-sm text-bone/70">Loading names…</p>}
      {names === 'failed' && (
        <p role="alert" className="text-sm text-alert">
          Couldn't load the names. You can still add yours below.
        </p>
      )}
      {Array.isArray(names) && names.length > 0 && (
        <ul aria-label="Names" className="flex flex-wrap gap-2">
          {names.map((name) => (
            <li key={name}>
              <button type="button" onClick={() => onPick(name)} className={BUTTON}>
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form noValidate onSubmit={(event) => void add(event)} className="flex flex-col gap-2">
        <FormField id="who-new-name" label="Not on the list? Add your name">
          <input
            id="who-new-name"
            value={draft}
            maxLength={NAME_MAX}
            autoComplete="name"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'who-new-name-error' : undefined}
            onChange={(event) => setDraft(event.target.value)}
            className={INPUT}
          />
        </FormField>
        {error && (
          <p id="who-new-name-error" role="alert" className="text-sm text-alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={`self-start disabled:opacity-60 ${PRIMARY_BUTTON}`}>
          Add my name
        </button>
      </form>
    </div>
  )
}
