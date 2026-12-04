import { describe, expect, it } from 'vitest'
import { historyShortcut, isTextField, type KeyPress } from './shortcuts'

function press(key: string, modifiers: Partial<KeyPress> = {}): KeyPress {
  return { key, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...modifiers }
}

describe('historyShortcut', () => {
  it('undoes with Ctrl+Z or Cmd+Z', () => {
    expect(historyShortcut(press('z', { ctrlKey: true }), false)).toBe('undo')
    expect(historyShortcut(press('z', { metaKey: true }), false)).toBe('undo')
  })

  it('redoes with Ctrl+Shift+Z, Cmd+Shift+Z or Ctrl+Y', () => {
    expect(historyShortcut(press('Z', { ctrlKey: true, shiftKey: true }), false)).toBe('redo')
    expect(historyShortcut(press('Z', { metaKey: true, shiftKey: true }), false)).toBe('redo')
    expect(historyShortcut(press('y', { ctrlKey: true }), false)).toBe('redo')
  })

  it('ignores plain keys, Alt combinations and text fields', () => {
    expect(historyShortcut(press('z'), false)).toBeUndefined()
    expect(historyShortcut(press('z', { ctrlKey: true, altKey: true }), false)).toBeUndefined()
    expect(historyShortcut(press('z', { ctrlKey: true }), true)).toBeUndefined()
  })
})

function input(type: string): HTMLInputElement {
  const element = document.createElement('input')
  element.type = type
  return element
}

describe('isTextField', () => {
  it('knows text inputs and text areas', () => {
    expect(isTextField(document.createElement('input'))).toBe(true)
    expect(isTextField(input('search'))).toBe(true)
    expect(isTextField(input('date'))).toBe(true)
    expect(isTextField(document.createElement('textarea'))).toBe(true)
    expect(isTextField(document.createElement('button'))).toBe(false)
    expect(isTextField(null)).toBe(false)
  })

  it('leaves selects, checkboxes and buttons to the calendar undo (R5)', () => {
    expect(isTextField(document.createElement('select'))).toBe(false)
    expect(isTextField(input('checkbox'))).toBe(false)
    expect(isTextField(input('button'))).toBe(false)
  })
})
