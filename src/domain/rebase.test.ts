import { describe, expect, it } from 'vitest'
import { conflictMessage, rebaseDraft } from './rebase'

describe('rebaseDraft', () => {
  const opened = { title: 'Gig', impact: 'peak', notes: '', mandatory: false }

  it('keeps the fields I changed and takes theirs for the rest', () => {
    const mine = { ...opened, title: 'Big gig', mandatory: true }
    const theirs = { ...opened, impact: 'low', notes: 'Moved to the main stage' }
    expect(rebaseDraft(opened, mine, theirs)).toEqual({
      title: 'Big gig',
      impact: 'low',
      notes: 'Moved to the main stage',
      mandatory: true,
    })
  })

  it('keeps my value when we both changed the same field: the form shows what I typed', () => {
    const mine = { ...opened, title: 'Big gig' }
    const theirs = { ...opened, title: 'Small gig' }
    expect(rebaseDraft(opened, mine, theirs).title).toBe('Big gig')
  })

  it('is their version when I changed nothing', () => {
    const theirs = { ...opened, impact: 'low' }
    expect(rebaseDraft(opened, { ...opened }, theirs)).toEqual(theirs)
  })
})

describe('conflictMessage', () => {
  it('names the row and says what to do next', () => {
    expect(conflictMessage('Gig', 'save')).toMatch(/^Not saved: someone else changed Gig while it was open\..*Save again/)
    expect(conflictMessage('Gig', 'delete')).toMatch(/^Not deleted: someone else changed Gig while it was open\..*Delete it again/)
  })
})
