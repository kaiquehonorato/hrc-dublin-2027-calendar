import { describe, expect, it } from 'vitest'
import { addTrainingChange, deleteTrainingChange, editTrainingChange, moveTraining } from './trainingEdits'
import type { Training } from './types'

const SESSION: Training = {
  id: 't',
  title: 'Sample: Briefing',
  department: 'FOH',
  trainer: 'Sample Trainer',
  date: '2027-03-08',
  start_time: '10:00',
  end_time: '11:00',
  attendees: [],
  mandatory: false,
  status: 'planned',
}

describe('moveTraining', () => {
  it('moves a session to another day and keeps its times', () => {
    expect(moveTraining(SESSION, '2027-03-10')).toEqual({
      ok: true,
      change: {
        entity: 'training',
        label: 'Moved Sample: Briefing to Wednesday 10 March',
        before: SESSION,
        after: { ...SESSION, date: '2027-03-10' },
      },
      moved: { ...SESSION, date: '2027-03-10' },
    })
  })

  it('names the new department when the row changes', () => {
    const result = moveTraining(SESSION, '2027-03-08', 'Bar')
    expect(result.ok && result.change.label).toBe('Moved Sample: Briefing to Monday 8 March, Bar')
    expect(result.ok && result.moved).toEqual({ ...SESSION, department: 'Bar' })
  })

  it('does nothing in the same slot and refuses days outside 2027', () => {
    expect(moveTraining(SESSION, '2027-03-08')).toEqual({ ok: false, reason: 'same-slot' })
    expect(moveTraining(SESSION, '2028-01-01')).toEqual({ ok: false, reason: 'outside-2027' })
  })
})

describe('changes', () => {
  it('labels add, edit and delete, and deletes softly', () => {
    const renamed = { ...SESSION, title: 'Sample: Refresher' }
    expect(addTrainingChange(SESSION)).toEqual({ entity: 'training', label: 'Added Sample: Briefing', before: null, after: SESSION })
    expect(editTrainingChange(SESSION, renamed).label).toBe('Edited Sample: Refresher')
    expect(deleteTrainingChange(SESSION, '2027-01-01T10:00:00.000Z')).toEqual({
      entity: 'training',
      label: 'Deleted Sample: Briefing',
      before: SESSION,
      after: { ...SESSION, deleted_at: '2027-01-01T10:00:00.000Z' },
    })
  })
})
