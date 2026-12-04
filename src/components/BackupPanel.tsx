import { useRef, useState } from 'react'
import { newId, nowIso, todayIso } from '../data/clock'
import { backupFileName, backupJson, planSummary, readImport, type ImportPlan } from '../domain/backup'
import type { CalendarEvent, Training } from '../domain/types'
import { BUTTON, PRIMARY_BUTTON } from './formStyles'

interface BackupPanelProps {
  /** Every row the app holds, deleted ones too. */
  events: readonly CalendarEvent[]
  trainings: readonly Training[]
  /** False while saves are under way: an import waits for them. */
  canImport: boolean
  /**
   * Writes the plan's rows and returns what was written: on the shared calendar
   * the file is planned again against the server's rows first (R6). Throws when it fails.
   */
  onImport: (plan: ImportPlan) => Promise<ImportPlan>
}

const SECTION_HEADING = 'font-display text-lg uppercase tracking-widest text-gold'

/**
 * On the Dashboard (Phase 6). Export downloads every row as one JSON file.
 * Import reads a backup, or a research file such as data/events-2027.json,
 * shows what it would change, and writes it only after a second click.
 */
export function BackupPanel({ events, trainings, canImport, onImport }: BackupPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  // The file input gets a new key after each choice, so picking the same file again still fires.
  const [fileKey, setFileKey] = useState(() => newId())
  const [plan, setPlan] = useState<ImportPlan | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const exportBackup = () => {
    const blob = new Blob([backupJson(events, trainings, nowIso())], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = backupFileName(todayIso())
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage(`Exported ${events.length} events and ${trainings.length} training sessions.`)
  }

  const choose = async (file: File | undefined) => {
    setFileKey(newId())
    if (!file) return
    const result = readImport(await file.text(), { events, trainings })
    setPlan(result.ok ? result.plan : null)
    setMessage(result.ok ? '' : result.message)
  }

  const runImport = async () => {
    if (!plan) return
    setBusy(true)
    try {
      const done = await onImport(plan)
      setMessage(`Imported ${done.added} new and ${done.changed} changed rows.`)
      setPlan(null)
    } catch (caught) {
      // Rows written before the failure stay written; the calendar was read again, so they show.
      setMessage(
        `Import failed: ${caught instanceof Error ? caught.message : 'no connection'}. Nothing was lost; the calendar shows every row saved so far.`,
      )
    }
    setBusy(false)
  }

  const rowsToWrite = plan ? plan.events.length + plan.trainings.length : 0

  return (
    <section aria-labelledby="backup-heading" className="mt-8 flex flex-col gap-3 print:hidden">
      <h2 id="backup-heading" className={SECTION_HEADING}>
        Backup
      </h2>
      <p className="text-sm text-bone/70">
        Export saves every event and training session, deleted ones too, as one file. Import adds or replaces the rows
        in a backup or a research file. It never deletes anything.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={exportBackup} className={BUTTON}>
          Export backup
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className={BUTTON}>
          Import backup
        </button>
        <input
          key={fileKey}
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          aria-label="Backup file"
          hidden
          onChange={(event) => void choose(event.target.files?.[0])}
        />
      </div>
      {plan && (
        <div className="flex flex-col gap-2 border border-line bg-panel p-3 text-sm">
          <p>{`This file: ${planSummary(plan)}.`}</p>
          {plan.errors.length > 0 && (
            <details>
              <summary className="cursor-pointer text-gold">Skipped rows</summary>
              <ul className="mt-2 list-disc pl-5">
                {plan.errors.map((error) => (
                  <li key={`${error.source}-${error.index}`}>{`${error.source} row ${error.index}: ${error.message}`}</li>
                ))}
              </ul>
            </details>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || !canImport || rowsToWrite === 0}
              onClick={() => void runImport()}
              className={`disabled:opacity-60 ${PRIMARY_BUTTON}`}
            >
              {`Import ${rowsToWrite} ${rowsToWrite === 1 ? 'row' : 'rows'}`}
            </button>
            <button type="button" disabled={busy} onClick={() => setPlan(null)} className={BUTTON}>
              Cancel
            </button>
          </div>
        </div>
      )}
      <p aria-live="polite" className="text-sm text-gold">
        {message}
      </p>
    </section>
  )
}
