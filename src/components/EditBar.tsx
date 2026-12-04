import { useDraggable } from '@dnd-kit/core'
import type { DragData } from './dragDrop'
import { BUTTON } from './formStyles'

interface EditBarProps {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  /** Opens a blank form for an outside event. */
  onAddEvent: () => void
  /** Opens a blank placeholder form (a click on the Future event chip). */
  onAddFuture: () => void
  /** The last thing that happened, read out politely. */
  notice: string
  /** True on the shared calendar, where every change is saved as it is made (Phase 6). */
  isLive?: boolean
  /** True on the sample data. Neither: a backup file opened in this tab (Phase 7). */
  isSample?: boolean
}

/** Add, the Future event chip, Undo and Redo, and the status line. */
export function EditBar({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onAddEvent,
  onAddFuture,
  notice,
  isLive = false,
  isSample = true,
}: EditBarProps) {
  return (
    <div className="mb-4 flex flex-col gap-2 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onAddEvent} className={BUTTON}>
          Add event
        </button>
        <FutureChip onAdd={onAddFuture} />
        <button type="button" aria-keyshortcuts="Control+Z" disabled={!canUndo} onClick={onUndo} className={BUTTON}>
          Undo
        </button>
        <button
          type="button"
          aria-keyshortcuts="Control+Shift+Z"
          disabled={!canRedo}
          onClick={onRedo}
          className={BUTTON}
        >
          Redo
        </button>
        <p aria-live="polite" className="text-sm text-gold">
          {notice}
        </p>
      </div>
      <p className="text-xs text-bone/60">
        {isLive
          ? 'Drag events to move them. Every change is saved for the whole team as you make it.'
          : isSample
            ? 'Drag events to move them. This is sample data: edits stay in this browser tab, and reloading the page discards them.'
            : 'Drag events to move them. This is a backup file: edits stay in this browser tab and are never saved to the shared calendar.'}
      </p>
    </div>
  )
}

/** Drag it onto a day to plan a placeholder there, or click it to plan one from a form. */
function FutureChip({ onAdd }: { onAdd: () => void }) {
  const data: DragData = { kind: 'future' }
  const { setNodeRef, listeners } = useDraggable({ id: 'future', data })
  return (
    <button
      ref={setNodeRef}
      {...listeners}
      type="button"
      aria-label="Add future event"
      title="Drag onto a day, or click"
      onClick={onAdd}
      className="cursor-grab border border-dotted border-gold px-3 py-1 text-sm italic text-gold-soft focus-visible:outline-2 focus-visible:outline-gold"
    >
      Future event
    </button>
  )
}
