import { useEffect, useRef, useState } from 'react'
import { PRIMARY_BUTTON } from './formStyles'

interface OfflineDialogProps {
  /** Reads every row again. The dialog goes away when that works. */
  onRetry: () => Promise<void>
}

/**
 * Shown when a save failed and the rows couldn't be reloaded (Phase 6). It is
 * modal, so nothing more is edited until the calendar is back in step.
 */
export function OfflineDialog({ onRetry }: OfflineDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const retry = async () => {
    setBusy(true)
    await onRetry()
    setBusy(false)
  }

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby="offline-heading"
      aria-describedby="offline-text"
      // Esc doesn't close it: the way out is a reload that works.
      onCancel={(event) => event.preventDefault()}
      className="m-auto max-w-sm border border-alert bg-panel p-6 text-bone backdrop:bg-ink/70"
    >
      <h2 id="offline-heading" className="mb-2 font-display text-xl uppercase tracking-widest text-alert">
        Can't reach the calendar
      </h2>
      <p id="offline-text" className="mb-4 text-sm">
        Your last change may not be saved. Check the connection, then try again.
      </p>
      <button type="button" disabled={busy} onClick={() => void retry()} className={`disabled:opacity-60 ${PRIMARY_BUTTON}`}>
        {busy ? 'Trying…' : 'Try again'}
      </button>
    </dialog>
  )
}
