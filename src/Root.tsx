import { useState } from 'react'
import App from './App'
import { LiveGate } from './LiveGate'
import { NotConnected } from './components/NotConnected'
import { dataSourceFromSearch, loadSampleData, type LoadedData } from './data/loadData'
import { createLiveBackend, type LiveBackend } from './data/remote'
import { createSupabase, supabaseSettings } from './data/supabase'

/**
 * Picks what the page shows (Phase 6): `?sample` opens the sample data, edited
 * in this tab only. Otherwise the shared calendar, behind the team login, or a
 * "not connected" page when .env.local has no Supabase settings.
 */
type Page =
  | { kind: 'sample'; data: LoadedData }
  | { kind: 'live'; backend: LiveBackend }
  | { kind: 'not-connected'; problem?: string }

/** Read once: the page reloads to switch between them. */
function choosePage(search: string, env: Record<string, unknown>): Page {
  if (dataSourceFromSearch(search) === 'sample') return { kind: 'sample', data: loadSampleData() }
  const settings = supabaseSettings(env)
  if (!settings) return { kind: 'not-connected' }
  // supabase-js throws on a URL it can't use. That shows here, and the sample data still opens (R6).
  try {
    return { kind: 'live', backend: createLiveBackend(createSupabase(settings), settings.teamEmail) }
  } catch (error) {
    return { kind: 'not-connected', problem: error instanceof Error ? error.message : String(error) }
  }
}

export function Root() {
  const [page] = useState(() => choosePage(window.location.search, import.meta.env))
  if (page.kind === 'sample') return <App data={page.data} />
  if (page.kind === 'not-connected') return <NotConnected problem={page.problem} />
  return <LiveGate backend={page.backend} />
}
