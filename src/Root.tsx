import { useState } from 'react'
import App from './App'
import { LiveGate } from './LiveGate'
import { NotConnected } from './components/NotConnected'
import { dataSourceFromSearch, loadSampleData } from './data/loadData'
import { createLiveBackend } from './data/remote'
import { createSupabase, supabaseSettings } from './data/supabase'

/**
 * Picks what the page shows (Phase 6): `?sample` opens the sample data, edited
 * in this tab only. Otherwise the shared calendar, behind the team login, or a
 * "not connected" page when .env.local has no Supabase settings.
 */
export function Root() {
  // Read once: the page reloads to switch between them.
  const [sample] = useState(() =>
    dataSourceFromSearch(window.location.search) === 'sample' ? loadSampleData() : null,
  )
  const [backend] = useState(() => {
    const settings = supabaseSettings(import.meta.env)
    return settings ? createLiveBackend(createSupabase(settings), settings.teamEmail) : null
  })

  if (sample) return <App data={sample} />
  if (!backend) return <NotConnected />
  return <LiveGate backend={backend} />
}
