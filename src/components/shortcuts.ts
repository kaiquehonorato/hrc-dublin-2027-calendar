/* Undo and redo keys. Pure, so they can be tested without a browser. */

export interface KeyPress {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
}

/**
 * Ctrl or Cmd + Z undoes; Ctrl or Cmd + Shift + Z, or Ctrl + Y, redoes. Inside a
 * text field the browser's own undo wins, so nothing is returned there.
 */
export function historyShortcut(press: KeyPress, inTextField: boolean): 'undo' | 'redo' | undefined {
  if (inTextField || press.altKey || !(press.ctrlKey || press.metaKey)) return undefined
  const key = press.key.toLowerCase()
  if (key === 'z') return press.shiftKey ? 'redo' : 'undo'
  if (key === 'y' && !press.shiftKey) return 'redo'
  return undefined
}

/** Input types with no text to undo: Ctrl/Cmd+Z there undoes the calendar edit. */
const NON_TEXT_INPUTS = ['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit']

/**
 * True where the browser's own text undo applies: text-like inputs, text areas
 * and editable content. Selects, checkboxes and buttons are not text fields (R5).
 */
export function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable || target instanceof HTMLTextAreaElement) return true
  return target instanceof HTMLInputElement && !NON_TEXT_INPUTS.includes(target.type)
}
