import { useEffect, useState } from 'react'
import type { LiveBackend } from '../data/remote'
import { describeAudit, formatAuditTime, type AuditEntry } from '../domain/audit'
import { BUTTON } from './formStyles'

interface RecentChangesProps {
  backend: Pick<LiveBackend, 'recentChanges'>
}

type Loaded = { entries: AuditEntry[]; skipped: number } | 'loading' | 'failed'

const LIMIT = 30
const SECTION_HEADING = 'font-display text-lg uppercase tracking-widest text-gold'

/** The newest entries of the audit log (Phase 6), on the Dashboard of the shared calendar. */
export function RecentChanges({ backend }: RecentChangesProps) {
  const [loaded, setLoaded] = useState<Loaded>('loading')
  // Bumped by Refresh; the effect reads the log again.
  const [round, setRound] = useState(0)

  useEffect(() => {
    let current = true
    backend.recentChanges(LIMIT).then(
      (result) => current && setLoaded(result),
      () => current && setLoaded('failed'),
    )
    return () => {
      current = false
    }
  }, [backend, round])

  const refresh = () => {
    setLoaded('loading')
    setRound((value) => value + 1)
  }

  return (
    <section aria-labelledby="changes-heading" className="mt-8 flex flex-col gap-3 print:hidden">
      <div className="flex items-center gap-3">
        <h2 id="changes-heading" className={SECTION_HEADING}>
          Recent changes
        </h2>
        <button type="button" onClick={refresh} className={BUTTON}>
          Refresh
        </button>
      </div>
      {loaded === 'loading' && <p className="text-sm text-bone/70">Loading…</p>}
      {loaded === 'failed' && (
        <p role="alert" className="text-sm text-alert">
          Couldn't load the changes.
        </p>
      )}
      {typeof loaded === 'object' && (
        <>
          {loaded.entries.length === 0 ? (
            <p className="text-sm text-bone/70">No changes yet.</p>
          ) : (
            <ol className="flex flex-col gap-1 text-sm">
              {loaded.entries.map((entry) => (
                <li key={entry.id}>
                  <span className="text-bone/70">{formatAuditTime(entry.at)}</span>
                  {' · '}
                  <span className="text-gold">{entry.who}</span>
                  {' · '}
                  {describeAudit(entry)}
                </li>
              ))}
            </ol>
          )}
          {loaded.skipped > 0 && (
            <p className="text-xs text-bone/60">{`${loaded.skipped} entries couldn't be read and are left out.`}</p>
          )}
        </>
      )}
    </section>
  )
}
