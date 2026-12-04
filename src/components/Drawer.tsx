import { useEffect, useRef, useState, type ReactNode } from 'react'

interface DrawerProps {
  /** Visible heading; also the dialog's name. */
  heading: string
  onClose: () => void
  children: ReactNode
}

/**
 * A modal side panel on the native <dialog>: the rest of the page is inert while
 * it is open, Tab stays inside, Esc closes it. Mount it to open it, unmount it to
 * close it. Focus goes to the first field, and back to what opened it afterwards.
 */
export function Drawer({ heading, onClose, children }: DrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // What had focus before the drawer opened. Read once, on the first render.
  const [opener] = useState(() => document.activeElement)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    dialog?.querySelector<HTMLElement>('input, select, textarea')?.focus()
    return () => {
      // The dialog has left the page by now; give focus back to what opened it.
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
      else focusViewHeading()
    }
  }, [opener])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="drawer-heading"
      onCancel={(event) => {
        // Esc: let React close it, so there is one way out.
        event.preventDefault()
        onClose()
      }}
      className="my-0 mr-0 ml-auto h-dvh max-h-none w-full max-w-md overflow-y-auto border-l border-line bg-panel p-4 text-bone backdrop:bg-ink/70"
    >
      <h2 id="drawer-heading" className="mb-4 font-display text-xl uppercase tracking-widest text-gold">
        {heading}
      </h2>
      {children}
    </dialog>
  )
}

/**
 * When what opened the drawer is gone (a deleted event, a chip that moved to
 * another day), focus goes to the view's heading instead of the page body, so
 * the next Tab carries on from the top of the view (Phase 8). The heading takes
 * focus only from script, and the page stays where it was.
 */
function focusViewHeading(): void {
  const heading = document.querySelector<HTMLElement>('main h1')
  if (!heading) return
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
  heading.focus({ preventScroll: true })
}
