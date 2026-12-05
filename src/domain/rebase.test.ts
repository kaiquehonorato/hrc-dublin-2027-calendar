import { describe, expect, it } from 'vitest'
import { conflictMessage, rebaseDraft } from './rebase'

describe('rebaseDraft', () => {
  const opened = { title: 'Gig', impact: 'peak', notes: '', mandatory: false, start: '2027-03-01', end: '2027-03-03' }
  const DATES = [['start', 'end']] as const

  it('keeps the fields I changed and takes theirs for the rest', () => {
    const mine = { ...opened, title: 'Big gig', mandatory: true }
    const theirs = { ...opened, impact: 'low', notes: 'Moved to the main stage' }
    expect(rebaseDraft(opened, mine, theirs)).toEqual({
      draft: { ...opened, title: 'Big gig', impact: 'low', notes: 'Moved to the main stage', mandatory: true },
      both: [],
    })
  })

  it('is their version when I changed nothing', () => {
    const theirs = { ...opened, impact: 'low' }
    expect(rebaseDraft(opened, { ...opened }, theirs)).toEqual({ draft: theirs, both: [] })
  })

  it('keeps my value for a field we both changed, and names it so their change is never saved over unseen', () => {
    const mine = { ...opened, notes: 'Sean' }
    const theirs = { ...opened, notes: 'Aoife' }
    expect(rebaseDraft(opened, mine, theirs)).toEqual({ draft: mine, both: ['notes'] })
  })

  it("doesn't name a field we both changed to the same value", () => {
    const mine = { ...opened, notes: 'Doors 6pm' }
    expect(rebaseDraft(opened, mine, { ...mine }).both).toEqual([])
  })

  it('takes a date range whole from one person, never a mix of the two', () => {
    // I extend the end; they move the whole event. Mixed, it would be 2 to 5 March, which nobody entered.
    const mine = { ...opened, end: '2027-03-05' }
    const theirs = { ...opened, start: '2027-03-02', end: '2027-03-04' }
    expect(rebaseDraft(opened, mine, theirs, DATES)).toEqual({ draft: mine, both: ['start', 'end'] })
    // A range only they changed is theirs, whole.
    expect(rebaseDraft(opened, { ...opened, title: 'Big gig' }, theirs, DATES).draft).toMatchObject({ start: '2027-03-02', end: '2027-03-04' })
  })

  it('counts a field as mine only when the typed text differs, so trailing spaces in their row never count', () => {
    const stored = { ...opened, notes: 'Doors 7pm\n' }
    const mine = { ...stored, title: 'Big gig' }
    const theirs = { ...stored, notes: 'Doors 6pm' }
    expect(rebaseDraft(stored, mine, theirs).draft.notes).toBe('Doors 6pm')
  })
})

describe('conflictMessage', () => {
  it('names the row and says what to do next', () => {
    expect(conflictMessage('Gig', 'save')).toMatch(/^Not saved: someone else changed Gig while it was open\..*Save again/)
    expect(conflictMessage('Gig', 'delete')).toMatch(/^Not deleted: someone else changed Gig while it was open\..*Delete it again/)
  })

  it('names the fields we both changed', () => {
    expect(conflictMessage('Gig', 'save', ['Attendees'])).toContain('You both changed Attendees: the form shows yours, and saving replaces theirs.')
    expect(conflictMessage('Gig', 'save', ['Start date', 'End date', 'Notes'])).toContain('You both changed Start date, End date and Notes:')
  })
})
