import { createClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import type { CalendarEvent } from '../domain/types'
import { createLiveBackend } from './remote'

/*
 * The real supabase-js, with a fetch the test answers: checks the requests the
 * backend makes and how it reads the replies, without a server.
 */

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

interface Request {
  method: string
  path: string
  body: unknown
  prefer: string | null
}

/** A backend whose server replies with `reply(request)`, recording every request. */
function backendAnswering(reply: (request: Request) => { status: number; body: unknown }) {
  const requests: Request[] = []
  const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    const headers = new Headers(init?.headers)
    const request = {
      method: init?.method ?? 'GET',
      path: decodeURIComponent(url.pathname + url.search),
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      prefer: headers.get('Prefer'),
    }
    requests.push(request)
    const { status, body } = reply(request)
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
  }
  const client = createClient('http://supabase.test', 'public-anon-key', {
    global: { fetch },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return { backend: createLiveBackend(client, 'team@example.com'), requests, client }
}

describe('createLiveBackend: saving', () => {
  it('updates only where the version is the one it last saw, stamped with the name', async () => {
    const { backend, requests } = backendAnswering(() => ({ status: 200, body: [{ id: EVENT.id, version: 4 }] }))
    expect(await backend.write({ entity: 'event', row: EVENT }, 3, 'Sam')).toEqual({ ok: true, version: 4 })
    expect(requests[0]).toMatchObject({
      method: 'PATCH',
      path: `/rest/v1/events?id=eq.${EVENT.id}&version=eq.3&select=id,version`,
      body: { title: EVENT.title, venue: null, updated_by: 'Sam', created_by: 'Sam' },
    })
  })

  it('reads an update that matched no row as a conflict', async () => {
    const { backend } = backendAnswering(() => ({ status: 200, body: [] }))
    expect(await backend.write({ entity: 'event', row: EVENT }, 3, 'Sam')).toEqual({
      ok: false,
      conflict: true,
      message: 'Someone else saved this first.',
    })
  })

  it('inserts a row it has no version for, and reports a refused save', async () => {
    const { backend, requests } = backendAnswering(() => ({
      status: 400,
      body: { code: '23514', message: 'new row violates check constraint "events_confirmed_source"' },
    }))
    expect(await backend.write({ entity: 'event', row: EVENT }, undefined, 'Sam')).toEqual({
      ok: false,
      conflict: false,
      message: 'new row violates check constraint "events_confirmed_source"',
    })
    expect(requests[0]).toMatchObject({ method: 'POST', path: '/rest/v1/events?select=id,version' })
  })

  it('imports in chunks of 200 rows, adding or replacing by id', async () => {
    const { backend, requests } = backendAnswering(() => ({ status: 201, body: [] }))
    const events = Array.from({ length: 250 }, (_, index) => ({
      ...EVENT,
      id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      title: `Sample ${index}`,
    }))
    await backend.importRows(events, [], 'Sam')
    // supabase-js adds a columns= list, so a column a row leaves out takes its default.
    const sent = requests.map((request) => [request.method, request.path.split('&')[0], (request.body as unknown[]).length])
    expect(sent).toEqual([
      ['POST', '/rest/v1/events?on_conflict=id', 200],
      ['POST', '/rest/v1/events?on_conflict=id', 50],
    ])
    expect(requests[0]?.prefer).toContain('resolution=merge-duplicates')
  })
})

describe('createLiveBackend: reading', () => {
  it('reads every page of both tables, keeps the versions and skips bad rows with a warning', async () => {
    const good = { ...EVENT, version: 2, updated_at: '2026-12-04T10:00:00.123456+00:00', venue: null }
    const bad = { ...EVENT, id: '9b2c1d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d', start_date: '2026-01-01', version: 1 }
    const { backend, requests } = backendAnswering((request) => {
      if (request.path.startsWith('/rest/v1/events') && request.path.includes('offset=0')) return { status: 200, body: [good, bad] }
      return { status: 200, body: [] }
    })
    const rows = await backend.fetchAll()
    expect(rows.events).toEqual([{ ...EVENT, updated_at: good.updated_at }])
    expect(rows.versions.get(EVENT.id)).toBe(2)
    expect(rows.errors).toEqual([{ source: 'events', index: 1, message: expect.stringContaining('start_date') }])
    expect(requests.map((request) => request.path)).toEqual([
      '/rest/v1/events?select=*&order=id.asc&offset=0&limit=1000',
      '/rest/v1/trainings?select=*&order=id.asc&offset=0&limit=1000',
      '/rest/v1/events?select=*&order=id.asc&offset=2&limit=1000',
    ])
  })

  it('lists the audit log newest first and skips rows it cannot read', async () => {
    const entry = {
      id: 7,
      at: '2026-12-04T14:03:00.123456+00:00',
      who: 'Sam',
      entity: 'event',
      row_id: EVENT.id,
      action: 'insert',
      before: null,
      after: EVENT,
    }
    const { backend, requests } = backendAnswering(() => ({ status: 200, body: [entry, { ...entry, action: 'drop' }] }))
    expect(await backend.recentChanges(30)).toEqual({ entries: [entry], skipped: 1 })
    expect(requests[0]?.path).toBe('/rest/v1/audit_log?select=*&order=id.desc&limit=30')
  })
})

describe('createLiveBackend: logging in and names', () => {
  it('says when the password is wrong', async () => {
    const { backend, requests } = backendAnswering(() => ({
      status: 400,
      body: { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' },
    }))
    expect(await backend.signIn('wrong')).toEqual({ ok: false, message: 'That password is not right.' })
    expect(requests[0]).toMatchObject({
      method: 'POST',
      path: '/auth/v1/token?grant_type=password',
      body: { email: 'team@example.com', password: 'wrong' },
    })
  })

  it("gives an unconfirmed login's real reason instead of a wrong password (R6)", async () => {
    const { backend } = backendAnswering(() => ({
      status: 400,
      body: { code: 400, error_code: 'email_not_confirmed', msg: 'Email not confirmed' },
    }))
    expect(await backend.signIn('right')).toEqual({
      ok: false,
      message: "The team login isn't confirmed. A manager fixes it: step 4 of docs/supabase-setup.md.",
    })
  })

  it('shows the reason of any other refused login (R6)', async () => {
    const { backend } = backendAnswering(() => ({
      status: 400,
      body: { code: 400, error_code: 'validation_failed', msg: 'Unsupported email' },
    }))
    expect(await backend.signIn('right')).toEqual({ ok: false, message: "Couldn't log in: Unsupported email" })
  })

  it('logs out this browser only, as every device shares the login (R6)', async () => {
    const { backend, client } = backendAnswering(() => ({ status: 204, body: null }))
    const signOut = vi.spyOn(client.auth, 'signOut')
    await backend.signOut()
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' })
  })

  it('lists the names, skipping and counting a row the schema refuses (R6)', async () => {
    const { backend } = backendAnswering(() => ({ status: 200, body: [{ name: 'Alex' }, { name: '' }, { name: 'Sam' }] }))
    expect(await backend.staffNames()).toEqual({ names: ['Alex', 'Sam'], skipped: 1 })
  })

  it('says when there were too many tries', async () => {
    const { backend } = backendAnswering(() => ({
      status: 429,
      body: { code: 429, error_code: 'over_request_rate_limit', msg: 'Request rate limit reached' },
    }))
    expect(await backend.signIn('guess')).toEqual({ ok: false, message: 'Too many tries. Wait a few minutes, then try again.' })
  })

  it('asks the database whether this login is on the team list', async () => {
    const { backend, requests } = backendAnswering(() => ({ status: 200, body: false }))
    expect(await backend.isTeam()).toBe(false)
    expect(requests[0]).toMatchObject({ method: 'POST', path: '/rest/v1/rpc/is_team' })
  })

  it('returns the stored spelling when a name is already on the list in another case', async () => {
    const { backend } = backendAnswering((request) =>
      request.method === 'POST'
        ? { status: 409, body: { code: '23505', message: 'duplicate key value violates unique constraint' } }
        : { status: 200, body: [{ name: 'Alex' }, { name: 'Sam' }] },
    )
    expect(await backend.addStaffName('sam')).toBe('Sam')
  })
})
