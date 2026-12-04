import { useEffect, useState } from 'react'
import App from './App'
import { Drawer } from './components/Drawer'
import { GateScreen } from './components/GateScreen'
import { LoginForm } from './components/LoginForm'
import { WhoPicker } from './components/WhoPicker'
import { BUTTON, PRIMARY_BUTTON } from './components/formStyles'
import type { LoadedData } from './data/loadData'
import type { LiveBackend } from './data/remote'
import { rememberName, rememberedName } from './data/who'

/*
 * The way into the shared calendar (Phase 6): the team password, then "Who's
 * here?", then every row is read and the calendar opens. Logging out (here, in
 * another tab, or an expired login) comes back to the password.
 */

type Stage =
  | { name: 'busy'; text: string }
  | { name: 'login' }
  | { name: 'not-team' }
  | { name: 'who' }
  | { name: 'failed'; message: string }
  | { name: 'ready'; who: string; data: LoadedData; versions: ReadonlyMap<string, number> }

const OPENING: Stage = { name: 'busy', text: 'Opening the calendar…' }

/** For a logged-in session: is it on the team list, who is here, then every row. */
async function enter(backend: LiveBackend, who: string | null): Promise<Stage> {
  try {
    if (!(await backend.isTeam())) return { name: 'not-team' }
    if (!who) return { name: 'who' }
    const rows = await backend.fetchAll()
    return {
      name: 'ready',
      who,
      data: { events: rows.events, trainings: rows.trainings, errors: rows.errors, isSample: false },
      versions: rows.versions,
    }
  } catch (error) {
    return { name: 'failed', message: error instanceof Error ? error.message : 'no connection' }
  }
}

export function LiveGate({ backend }: { backend: LiveBackend }) {
  const [stage, setStage] = useState<Stage>({ name: 'busy', text: 'Checking the login…' })
  // "Who's here?" again, from the app bar, while the calendar stays open.
  const [renaming, setRenaming] = useState(false)

  useEffect(() => {
    let current = true
    const show = (next: Stage) => {
      if (current) setStage(next)
    }
    backend.hasSession().then(
      async (has) => show(has ? await enter(backend, rememberedName()) : { name: 'login' }),
      () => show({ name: 'login' }),
    )
    const stop = backend.onSignedOut(() => {
      rememberName(null)
      setRenaming(false)
      show({ name: 'login' })
    })
    return () => {
      current = false
      stop()
    }
  }, [backend])

  const open = async (who: string | null) => {
    setStage(OPENING)
    setStage(await enter(backend, who))
  }
  const signIn = async (password: string) => {
    const result = await backend.signIn(password)
    if (result.ok) await open(rememberedName())
    return result
  }
  const pick = (who: string) => {
    rememberName(who)
    if (stage.name === 'ready') {
      setStage({ ...stage, who })
      setRenaming(false)
    } else {
      void open(who)
    }
  }
  // The sign-out event also lands on the login screen; this covers a sign-out that fails offline.
  const logOut = async () => {
    rememberName(null)
    setRenaming(false)
    setStage({ name: 'busy', text: 'Logging out…' })
    await backend.signOut().catch(() => undefined)
    setStage({ name: 'login' })
  }

  switch (stage.name) {
    case 'busy':
      return (
        <GateScreen heading="One moment">
          <p aria-live="polite" className="text-sm">
            {stage.text}
          </p>
        </GateScreen>
      )
    case 'login':
      return (
        <GateScreen heading="Log in">
          <p className="text-sm">The calendar is for the Hard Rock Cafe Dublin team. Ask a manager for the password.</p>
          <LoginForm onSignIn={signIn} />
        </GateScreen>
      )
    case 'not-team':
      return (
        <GateScreen heading="Not on the team list">
          <p className="text-sm">
            This login works, but the database doesn't let it see the calendar yet. A manager adds it to the team list
            (step 5 of <code>docs/supabase-setup.md</code>).
          </p>
          <button type="button" onClick={() => void logOut()} className={`self-start ${BUTTON}`}>
            Log out
          </button>
        </GateScreen>
      )
    case 'who':
      return (
        <GateScreen heading="Who's here?">
          <WhoPicker backend={backend} onPick={pick} />
        </GateScreen>
      )
    case 'failed':
      return (
        <GateScreen heading="Can't open the calendar">
          <p role="alert" className="text-sm text-alert">
            {`Couldn't read the calendar: ${stage.message}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void open(rememberedName())} className={PRIMARY_BUTTON}>
              Try again
            </button>
            <button type="button" onClick={() => void logOut()} className={BUTTON}>
              Log out
            </button>
          </div>
        </GateScreen>
      )
    case 'ready':
      return (
        <>
          <App
            data={stage.data}
            live={{
              backend,
              who: stage.who,
              versions: stage.versions,
              onChangeName: () => setRenaming(true),
              onLogOut: () => void logOut(),
            }}
          />
          {renaming && (
            <Drawer heading="Who's here?" onClose={() => setRenaming(false)}>
              <WhoPicker backend={backend} onPick={pick} />
            </Drawer>
          )}
        </>
      )
  }
}
