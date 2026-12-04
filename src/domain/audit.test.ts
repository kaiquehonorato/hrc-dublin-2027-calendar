import { describe, expect, it } from 'vitest'
import { AuditEntrySchema, changedFields, describeAudit, formatAuditTime, type AuditEntry } from './audit'

const ROW = { id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301', title: 'Coldplay', start_date: '2027-06-12', end_date: '2027-06-12', impact: 'high' }

function entry(action: AuditEntry['action'], before: Record<string, unknown> | null, after: Record<string, unknown>): AuditEntry {
  return { id: 1, at: '2026-12-04T14:03:00.123456+00:00', who: 'Sam', entity: 'event', row_id: ROW.id, action, before, after }
}

describe('AuditEntrySchema', () => {
  it('reads a row as PostgREST returns it', () => {
    expect(AuditEntrySchema.safeParse(entry('insert', null, ROW)).success).toBe(true)
    expect(AuditEntrySchema.safeParse({ ...entry('insert', null, ROW), action: 'drop' }).success).toBe(false)
  })
})

describe('describeAudit', () => {
  it('says what happened to which row', () => {
    expect(describeAudit(entry('insert', null, ROW))).toBe('Added Coldplay')
    expect(describeAudit(entry('delete', ROW, ROW))).toBe('Deleted Coldplay')
    expect(describeAudit(entry('restore', ROW, ROW))).toBe('Restored Coldplay')
  })

  it('names the fields an update changed, in plain words, once each', () => {
    const moved = { ...ROW, start_date: '2027-06-13', end_date: '2027-06-14', impact: 'peak', version: 4, updated_by: 'Sam' }
    expect(changedFields(ROW, moved)).toEqual(['dates', 'impact'])
    expect(describeAudit(entry('update', ROW, moved))).toBe('Changed dates and impact of Coldplay')
    expect(describeAudit(entry('update', ROW, { ...ROW, notes: 'x', venue: 'y', impact: 'low' }))).toBe(
      'Changed venue, impact and notes of Coldplay',
    )
    expect(describeAudit(entry('update', ROW, { ...ROW, version: 2 }))).toBe('Saved Coldplay')
  })

  it('shows the time in local time', () => {
    expect(formatAuditTime('2026-12-04T14:03:00.123456+00:00')).toMatch(/^[45] Dec, \d{2}:03$/)
  })
})
