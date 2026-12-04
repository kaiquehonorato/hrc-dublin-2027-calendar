import { describe, expect, it } from 'vitest'
import {
  draftFromTraining,
  duplicateDraft,
  newTrainingDraft,
  parseAttendees,
  sameTrainingFields,
  trainingFromDraft,
  type TrainingDraftResult,
} from './trainingForm'
import type { Training } from './types'

const SESSION: Training = {
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  title: 'Sample: Allergen refresher',
  department: 'FOH',
  trainer: 'Sample Trainer',
  date: '2027-03-08',
  start_time: '10:00',
  end_time: '11:30',
  location: 'Upstairs bar',
  capacity: 12,
  attendees: ['Sample Person A', 'Sample Person B'],
  mandatory: true,
  status: 'confirmed',
  notes: 'Bring the allergen folder',
  created_by: 'Sample Person',
}

const DRAFT = draftFromTraining(SESSION)

function errorsOf(result: TrainingDraftResult) {
  return result.ok ? {} : result.errors
}

describe('draftFromTraining and trainingFromDraft', () => {
  it('round-trips a session with every field set', () => {
    expect(DRAFT.attendees).toBe('Sample Person A\nSample Person B')
    expect(trainingFromDraft(DRAFT, SESSION)).toEqual({ ok: true, training: SESSION })
  })

  it('turns blanks into "not set" and keeps fields the form does not show', () => {
    const result = trainingFromDraft({ ...DRAFT, location: ' ', capacity: '', notes: '' }, { id: SESSION.id, created_by: 'Sample Person' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.training.location).toBeUndefined()
    expect(result.training.capacity).toBeUndefined()
    expect(result.training.notes).toBeUndefined()
    expect(result.training.created_by).toBe('Sample Person')
  })
})

describe('trainingFromDraft errors', () => {
  it('asks for a title and a trainer', () => {
    expect(errorsOf(trainingFromDraft({ ...DRAFT, title: ' ', trainer: '' }, SESSION))).toEqual({
      title: 'Required',
      trainer: 'Required',
    })
  })

  it('wants the end after the start', () => {
    expect(errorsOf(trainingFromDraft({ ...DRAFT, end_time: '10:00' }, SESSION))).toEqual({
      end_time: 'End must be after the start',
    })
  })

  it('wants a whole capacity of 1 or more', () => {
    for (const capacity of ['0', '2.5', 'abc', '1e', '12-']) {
      expect(errorsOf(trainingFromDraft({ ...DRAFT, capacity }, SESSION))).toEqual({
        capacity: 'Enter a whole number, 1 or more',
      })
    }
  })

  it('wants a time in each time field', () => {
    expect(errorsOf(trainingFromDraft({ ...DRAFT, start_time: '' }, SESSION))).toEqual({
      start_time: 'Must be a time in HH:mm format',
    })
  })
})

describe('sameTrainingFields', () => {
  it('is true when the form would show the same values, so Save changes nothing (R5)', () => {
    const saved = trainingFromDraft(DRAFT, SESSION)
    expect(saved.ok && sameTrainingFields(SESSION, saved.training)).toBe(true)
    expect(sameTrainingFields(SESSION, { ...SESSION, attendees: ['Sample Person A'] })).toBe(false)
    expect(sameTrainingFields(SESSION, { ...SESSION, department: 'Bar' })).toBe(false)
  })
})

describe('parseAttendees', () => {
  it('keeps one trimmed name per line, without blanks or repeats', () => {
    expect(parseAttendees(' Ann \n\nBo\nAnn\n')).toEqual(['Ann', 'Bo'])
    expect(parseAttendees('')).toEqual([])
  })
})

describe('new and duplicate drafts', () => {
  it('starts a new session at 10:00 to 11:00, planned, for All', () => {
    expect(newTrainingDraft('2027-03-10')).toEqual({
      title: '',
      department: 'All',
      trainer: '',
      date: '2027-03-10',
      start_time: '10:00',
      end_time: '11:00',
      location: '',
      capacity: '',
      attendees: '',
      mandatory: false,
      status: 'planned',
      notes: '',
    })
    expect(newTrainingDraft('2027-03-10', 'Bar').department).toBe('Bar')
  })

  it('duplicates a session as a planned copy', () => {
    expect(duplicateDraft(SESSION)).toEqual({ ...DRAFT, status: 'planned' })
  })
})
