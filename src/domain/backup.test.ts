import { describe, expect, it } from 'vitest'
import { backupFileName, backupJson, mergeRows, planImport, planSummary, readImport } from './backup'
import type { CalendarEvent, Training } from './types'

const EVENT: CalendarEvent = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Sample: Stadium match',
  start_date: '2027-03-20',
  end_date: '2027-03-20',
  category: 'sport',
  impact: 'high',
  status: 'confirmed',
  source_url: 'https://example.com/sample',
}
const OTHER: CalendarEvent = { ...EVENT, id: '9b2c1d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d', title: 'Sample: Other match' }
const TRAINING: Training = {
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  title: 'Sample: Fire safety',
  department: 'BOH',
  trainer: 'Sample Trainer',
  date: '2027-03-08',
  start_time: '14:00',
  end_time: '15:30',
  attendees: [],
  mandatory: false,
  status: 'planned',
}
const NOTHING = { events: [], trainings: [] }

describe('backupJson', () => {
  it('writes every row, deleted ones too, with the app name and the time', () => {
    const deleted = { ...OTHER, deleted_at: '2026-12-04T10:00:00.000Z' }
    const backup = JSON.parse(backupJson([EVENT, deleted], [TRAINING], '2026-12-04T10:00:00.000Z'))
    expect(backup).toEqual({
      app: 'hrc-dublin-2027-calendar',
      format: 1,
      exported_at: '2026-12-04T10:00:00.000Z',
      events: [EVENT, deleted],
      trainings: [TRAINING],
    })
    expect(backupFileName('2026-12-04')).toBe('hrc-dublin-2027-backup-2026-12-04.json')
  })

  it('reads its own backup back: nothing to write when nothing changed', () => {
    const text = backupJson([EVENT], [TRAINING], '2026-12-04T10:00:00.000Z')
    const result = readImport(text, { events: [EVENT], trainings: [TRAINING] })
    expect(result).toEqual({
      ok: true,
      plan: {
        file: { events: [EVENT], trainings: [TRAINING] },
        events: [],
        trainings: [],
        added: 0,
        changed: 0,
        unchanged: 2,
        errors: [],
      },
    })
  })
})

describe('readImport', () => {
  it('takes a bare list of events, like data/events-2027.json', () => {
    const result = readImport(JSON.stringify([EVENT, OTHER]), NOTHING)
    expect(result.ok && result.plan).toMatchObject({ events: [EVENT, OTHER], trainings: [], added: 2 })
  })

  it('takes a bare list of trainings, and an empty list as nothing to do', () => {
    const trainings = readImport(JSON.stringify([TRAINING]), NOTHING)
    expect(trainings.ok && trainings.plan).toMatchObject({ events: [], trainings: [TRAINING], added: 1 })
    const empty = readImport('[]', NOTHING)
    expect(empty.ok && empty.plan).toMatchObject({ added: 0, changed: 0, unchanged: 0 })
  })

  it('writes only new and changed rows', () => {
    const changed = { ...EVENT, impact: 'peak' as const }
    const result = readImport(JSON.stringify({ events: [changed, OTHER] }), { events: [EVENT], trainings: [] })
    expect(result.ok && result.plan).toMatchObject({ events: [changed, OTHER], added: 1, changed: 1, unchanged: 0 })
  })

  it('skips rows the schemas refuse, and says which', () => {
    const result = readImport(JSON.stringify([EVENT, { ...OTHER, start_date: '2026-01-01' }]), NOTHING)
    expect(result.ok && result.plan.events).toEqual([EVENT])
    expect(result.ok && result.plan.errors).toEqual([
      { source: 'events', index: 1, message: expect.stringContaining('start_date') },
    ])
  })

  it("keeps every valid row of the file, so the shared calendar can plan again against the server's rows (R6)", () => {
    const changed = { ...EVENT, impact: 'peak' as const }
    const result = readImport(JSON.stringify([EVENT, OTHER]), { events: [EVENT, OTHER], trainings: [] })
    expect(result.ok && result.plan).toMatchObject({ file: { events: [EVENT, OTHER], trainings: [] }, unchanged: 2 })
    // The server has another copy of EVENT now: planned again, it is written back.
    const again = result.ok ? planImport(result.plan.file, { events: [changed, OTHER], trainings: [] }) : undefined
    expect(again).toMatchObject({ events: [EVENT], added: 0, changed: 1, unchanged: 1 })
  })

  it('refuses a file that is not JSON, or has no rows in it', () => {
    expect(readImport('not json', NOTHING)).toEqual({ ok: false, message: 'This file is not JSON.' })
    expect(readImport('{"name": "x"}', NOTHING)).toEqual({ ok: false, message: 'This file has no events or trainings in it.' })
  })
})

describe('planSummary and mergeRows', () => {
  it('counts what an import will do', () => {
    const plan = { file: { events: [], trainings: [] }, events: [], trainings: [], added: 12, changed: 3, unchanged: 320, errors: [] }
    expect(planSummary(plan)).toBe('12 new, 3 changed, 320 unchanged')
    expect(planSummary({ ...plan, errors: [{ source: 'events' as const, index: 0, message: 'x' }] })).toBe(
      '12 new, 3 changed, 320 unchanged · 1 row skipped',
    )
  })

  it('replaces rows by id in place and adds the new ones at the end', () => {
    const changed = { ...EVENT, impact: 'peak' as const }
    expect(mergeRows([EVENT, OTHER], [{ ...OTHER, title: 'New' }, changed])).toEqual([changed, { ...OTHER, title: 'New' }])
    expect(mergeRows([EVENT], [OTHER])).toEqual([EVENT, OTHER])
  })
})
