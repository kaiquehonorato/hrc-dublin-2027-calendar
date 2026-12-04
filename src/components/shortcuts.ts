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

/** True for inputs, text areas, selects and editable content. */
export function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}
