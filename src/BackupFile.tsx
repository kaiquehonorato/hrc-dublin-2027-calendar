import { useState } from 'react'
import App from './App'
import { GateScreen } from './components/GateScreen'
import type { LoadedData } from './data/loadData'
import { readImport } from './domain/backup'

/*
 * ?backup (Phase 7): a backup from the Dashboard, or a research file such as
 * data/events-2027.json, opened in this tab only. For printing the A1 poster
 * without logging in, and for `npm run poster`. Nothing reaches the shared
 * calendar: the rows come from the file, through the same zod checks as an
 * import, and edits stay in the tab.
 */
export function BackupFile() {
  const [data, setData] = useState<LoadedData | null>(null)
  const [message, setMessage] = useState('')
  // A new key after each choice, so picking the same file again (fixed on disk, say) still fires (Phase 8 fix).
  const [inputKey, setInputKey] = useState(0)

  const choose = async (file: File | undefined) => {
    if (!file) return
    setInputKey((key) => key + 1)
    let text: string
    try {
      text = await file.text()
    } catch (error) {
      // The file was moved or deleted after picking, or the disk is gone (Phase 8 fix).
      setMessage(`Couldn't read ${file.name}: ${error instanceof Error ? error.message : String(error)}`)
      return
    }
    const result = readImport(text, { events: [], trainings: [] })
    if (!result.ok) {
      setMessage(result.message)
      return
    }
    // Deleted rows come too, as in the backup; the views show only the others.
    const { file: rows, errors } = result.plan
    setData({ events: rows.events, trainings: rows.trainings, errors, source: 'backup' })
  }

  if (data) return <App data={data} />
  return (
    <GateScreen heading="Open a backup">
      <p className="text-sm">
        Shows a backup from the Dashboard, or a research file, in this tab: to print the A1 poster or to look back.
        Nothing is saved to the shared calendar.
      </p>
      <label className="flex flex-col gap-2 text-sm">
        Backup file
        <input
          key={inputKey}
          type="file"
          accept=".json,application/json"
          onChange={(event) => void choose(event.target.files?.[0])}
          className="text-bone file:mr-3 file:border file:border-gold file:bg-panel file:px-3 file:py-1 file:font-display file:text-sm file:uppercase file:tracking-widest file:text-gold"
        />
      </label>
      {message && (
        <p role="alert" className="text-sm text-alert">
          {message}
        </p>
      )}
    </GateScreen>
  )
}
