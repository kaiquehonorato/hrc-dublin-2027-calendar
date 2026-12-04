import type { SyncStatus } from '../data/remoteSync'
import { BUTTON } from './formStyles'

interface AccountBarProps {
  who: string
  status: SyncStatus
  /** null while live updates first connect; false when they dropped. */
  liveUpdates: boolean | null
  onChangeName: () => void
  onLogOut: () => void
}

const STATUS_TEXT: Record<SyncStatus, string> = {
  saved: 'All changes saved',
  saving: 'Saving…',
  offline: 'Not connected',
}

/** In the app bar of the shared calendar (Phase 6): who is editing, whether it is saved, and the way out. */
export function AccountBar({ who, status, liveUpdates, onChangeName, onLogOut }: AccountBarProps) {
  return (
    <div className="ml-auto flex flex-wrap items-center gap-2 text-sm">
      <p aria-live="polite" className="text-bone/70">
        {STATUS_TEXT[status]}
        {liveUpdates === false && ' · Live updates paused'}
      </p>
      <p className="text-bone">{who}</p>
      <button type="button" onClick={onChangeName} className={BUTTON}>
        Who's here?
      </button>
      <button type="button" onClick={onLogOut} className={BUTTON}>
        Log out
      </button>
    </div>
  )
}
