import { describe, expect, it } from 'vitest'
import liveEventRows from '../../data/events-2027.json'
import liveTrainingRows from '../../data/trainings-2027.json'
import { buildLoadedData } from './loadData'

// The research file is no longer bundled (Phase 6): it is imported into Supabase. Its checks stay.
const { events, errors } = buildLoadedData(liveEventRows, liveTrainingRows, 'live')

const IRISH_PUBLIC_HOLIDAYS: Array<[string, string]> = [
  ['2027-01-01', "New Year's Day"],
  ['2027-02-01', "St Brigid's Day"],
  ['2027-03-17', "St Patrick's Day"],
  ['2027-03-29', 'Easter Monday'],
  ['2027-05-03', 'May bank holiday'],
  ['2027-06-07', 'June bank holiday'],
  ['2027-08-02', 'August bank holiday'],
  ['2027-10-25', 'October bank holiday'],
  ['2027-12-25', 'Christmas Day'],
  ['2027-12-26', "St Stephen's Day"],
]

const SHORT_TITLE_LIMIT = 12

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

describe('data/events-2027.json: data quality', () => {
  it('parses with zero errors', () => {
    expect(errors).toEqual([])
  })

  it('has at least 60 events (a floor against an empty file, not a target)', () => {
    expect(events.length).toBeGreaterThanOrEqual(60)
  })

  it.each(IRISH_PUBLIC_HOLIDAYS)('has the Irish public holiday on %s (%s), confirmed from gov.ie or citizensinformation.ie', (date) => {
    const matches = events.filter(
      (e) => e.category === 'holiday' && e.venue === 'Ireland' && e.start_date === date && e.end_date === date,
    )
    expect(matches).toHaveLength(1)
    const row = matches[0]
    expect(row?.status).toBe('confirmed')
    expect(row?.source_url).toMatch(/^https:\/\/(www\.)?(gov\.ie|citizensinformation\.ie)(\/|$)/)
  })

  it('has no placeholder rows and no hrc_promo or private_event rows', () => {
    for (const e of events) {
      expect(e.status, e.title).not.toBe('placeholder')
      expect(e.category, e.title).not.toBe('hrc_promo')
      expect(e.category, e.title).not.toBe('private_event')
    }
  })

  it('gives every row a venue and a "Checked YYYY-MM-DD" note', () => {
    for (const e of events) {
      expect((e.venue ?? '').trim(), `${e.title} venue`).not.toBe('')
      expect(e.notes ?? '', `${e.title} notes`).toMatch(/Checked \d{4}-\d{2}-\d{2}/)
    }
  })

  it('gives every row with a title over 12 characters a short_title', () => {
    for (const e of events) {
      if (e.title.length > SHORT_TITLE_LIMIT) {
        expect(e.short_title, e.title).toBeTruthy()
      }
    }
  })

  it('gives every confirmed row an https source_url that is not wikipedia, google or bing', () => {
    for (const e of events.filter((x) => x.status === 'confirmed')) {
      expect(e.source_url, e.title).toBeTruthy()
      expect(e.source_url, e.title).toMatch(/^https:\/\//)
      expect(e.source_url, e.title).not.toMatch(/wikipedia\.org|google\.|bing\./)
    }
  })

  it('has no two rows with the same title and start_date', () => {
    const seen = new Set<string>()
    for (const e of events) {
      const key = `${e.title}|${e.start_date}`
      expect(seen.has(key), key).toBe(false)
      seen.add(key)
    }
  })

  it('is sorted by start_date, then title', () => {
    for (let i = 1; i < events.length; i++) {
      const a = events[i - 1]!
      const b = events[i]!
      const order = cmp(a.start_date, b.start_date) || cmp(a.title, b.title)
      expect(order, `${a.title} (${a.start_date}) before ${b.title} (${b.start_date})`).toBeLessThanOrEqual(0)
    }
  })

  it('has created_by "Phase 3 research" on every row', () => {
    for (const e of events) {
      expect(e.created_by, e.title).toBe('Phase 3 research')
    }
  })
})
