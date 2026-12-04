import { useState, type FormEvent } from 'react'
import type { SignInResult } from '../data/remote'
import { FormField } from './FormField'
import { INPUT, PRIMARY_BUTTON } from './formStyles'

interface LoginFormProps {
  onSignIn: (password: string) => Promise<SignInResult>
}

/** The shared team password (Phase 6). The team login's email comes from the settings, so only the password is asked. */
export function LoginForm({ onSignIn }: LoginFormProps) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (password === '') {
      setError('Type the team password.')
      return
    }
    setBusy(true)
    setError('')
    const result = await onSignIn(password)
    // On success the next step replaces this form.
    if (!result.ok) {
      setError(result.message)
      setBusy(false)
    }
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-3">
      <FormField id="team-password" label="Team password">
        <input
          id="team-password"
          type="password"
          autoComplete="current-password"
          value={password}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'team-password-error' : undefined}
          onChange={(event) => setPassword(event.target.value)}
          className={INPUT}
        />
      </FormField>
      {error && (
        <p id="team-password-error" role="alert" className="text-sm text-alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={`self-start disabled:opacity-60 ${PRIMARY_BUTTON}`}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  )
}
