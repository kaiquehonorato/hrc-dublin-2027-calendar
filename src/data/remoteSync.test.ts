import { describe, expect, it, vi } from 'vitest'
import type { CalendarEvent } from '../domain/types'
import type { EntityRow } from './dbRows'
import type { FetchedRows, LiveBackend, WriteResult } from './remote'
import { RemoteSync, remoteNotice, savedRow, type SyncCallbacks } from './remoteSync'

const A: CalendarEvent = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Sample: Stadium match',
  start_date: '2027-03-20',
  end_date: '2027-03-20',
  category: 'sport',
  impact: 'high',
  status: 'confirmed',
  source_url: 'https://example.com/sample',
}
const B: CalendarEvent = { ...A, id: '9b2c1d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d', title: 'Sample: Other match' }
const event = (row: CalendarEvent): EntityRow => ({ entity: 'event', row })

/** A promise the test settles by hand. */
function deferred<T>() {
  let resolve: (value: T) => void = () => undefined
  let reject: (error: Error) => void = () => undefined
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

function rows(events: CalendarEvent[], versions: Record<string, number>, errors: FetchedRows['errors'] = []): FetchedRows {
  return { events, trainings: [], versions: new Map(Object.entries(versions)), errors }
}

/** A backend whose writes and reads the test answers, and a sync wired to recording callbacks. */
function setup(versions: Record<string, number> = { [A.id]: 1, [B.id]: 1 }) {
  const writes: { target: EntityRow; expected: number | undefined; who: string; reply: ReturnType<typeof deferred<WriteResult>> }[] = []
  let onChange: (entity: 'event' | 'training', id: string) => void = () => undefined
  let onLive: (live: boolean) => void = () => undefined
  const backend = {
    write: vi.fn((target: EntityRow, expected: number | undefined, who: string) => {
      const reply = deferred<WriteResult>()
      writes.push({ target, expected, who, reply })
      return reply.promise
    }),
    fetchAll: vi.fn(async () => rows([A, B], { [A.id]: 1, [B.id]: 1 })),
    fetchRow: vi.fn(async () => null as Awaited<ReturnType<LiveBackend['fetchRow']>>),
    importRows: vi.fn(async () => undefined),
    subscribe: vi.fn((change: typeof onChange, live: typeof onLive) => {
      onChange = change
      onLive = live
      return vi.fn()
    }),
  }
  const callbacks = {
    onReset: vi.fn(),
    onRemote: vi.fn(),
    onStatus: vi.fn(),
    onLive: vi.fn(),
    onFailure: vi.fn(),
    onErrors: vi.fn(),
  } satisfies SyncCallbacks
  const sync = new RemoteSync(backend as unknown as LiveBackend, callbacks, new Map(Object.entries(versions)), () => 'Sam')
  sync.start()
  return { sync, backend, callbacks, writes, change: (id: string) => onChange('event', id), live: (on: boolean) => onLive(on) }
}

describe('RemoteSync: saving', () => {
  it('saves with the version it last saw and the name, then reports saved', async () => {
    const { sync, writes, callbacks } = setup()
    sync.save(event({ ...A, impact: 'peak' }))
    expect(sync.pending).toBe(true)
    expect(callbacks.onStatus).toHaveBeenLastCalledWith('saving')
    expect(writes[0]).toMatchObject({ expected: 1, who: 'Sam' })
    writes[0]?.reply.resolve({ ok: true, version: 2 })
    await flush()
    expect(sync.pending).toBe(false)
    expect(callbacks.onStatus).toHaveBeenLastCalledWith('saved')
  })

  it('saves in order, one at a time, each with the version the last save returned', async () => {
    const { sync, writes } = setup()
    sync.save(event({ ...A, impact: 'peak' }))
    sync.save(event({ ...A, impact: 'low' }))
    expect(writes).toHaveLength(1)
    writes[0]?.reply.resolve({ ok: true, version: 2 })
    await flush()
    expect(writes[1]).toMatchObject({ expected: 2, target: { row: { impact: 'low' } } })
  })

  it('saves a row it has never seen as new (no expected version)', () => {
    const { sync, writes } = setup({})
    sync.save(event(A))
    expect(writes[0]?.expected).toBeUndefined()
  })

  it('on a conflict, drops the queue, says so and reloads every row', async () => {
    const { sync, writes, backend, callbacks } = setup()
    sync.save(event({ ...A, impact: 'peak' }))
    sync.save(event({ ...B, impact: 'peak' }))
    writes[0]?.reply.resolve({ ok: false, conflict: true, message: 'Someone else saved this first.' })
    await flush()
    expect(callbacks.onFailure).toHaveBeenCalledWith(
      'Not saved: someone else changed Sample: Stadium match first. You now see their version.',
    )
    expect(backend.fetchAll).toHaveBeenCalledOnce()
    expect(callbacks.onReset).toHaveBeenCalledWith(rows([A, B], { [A.id]: 1, [B.id]: 1 }))
    expect(writes).toHaveLength(1)
    expect(sync.pending).toBe(false)
    expect(callbacks.onStatus).toHaveBeenLastCalledWith('saved')
  })

  it('on a failed save that also cannot reload, goes offline; reload() tries again', async () => {
    const { sync, writes, backend, callbacks } = setup()
    backend.fetchAll.mockRejectedValueOnce(new Error('Failed to fetch'))
    sync.save(event(A))
    writes[0]?.reply.reject(new Error('Failed to fetch'))
    await flush()
    expect(callbacks.onFailure).toHaveBeenCalledWith('Not saved: Sample: Stadium match (Failed to fetch). The calendar was reloaded.')
    expect(callbacks.onStatus).toHaveBeenLastCalledWith('offline')
    await sync.reload()
    expect(callbacks.onReset).toHaveBeenCalledOnce()
    expect(callbacks.onStatus).toHaveBeenLastCalledWith('saved')
  })
})

describe('RemoteSync: live updates', () => {
  it('shows a newer row from someone else, and ignores a version it already has (its own save coming back)', async () => {
    const { change, backend, callbacks } = setup()
    backend.fetchRow.mockResolvedValueOnce({ target: event(A), version: 1 })
    change(A.id)
    await flush()
    expect(callbacks.onRemote).not.toHaveBeenCalled()
    backend.fetchRow.mockResolvedValueOnce({ target: event({ ...A, impact: 'peak' }), version: 2 })
    change(A.id)
    await flush()
    expect(callbacks.onRemote).toHaveBeenCalledWith(event({ ...A, impact: 'peak' }), false)
  })

  it("holds a row's newer copy while its save is under way, and drops it if the save made it old", async () => {
    const { sync, change, backend, writes, callbacks } = setup()
    sync.save(event({ ...A, impact: 'peak' }))
    // Our own save, announced before its reply arrives.
    backend.fetchRow.mockResolvedValueOnce({ target: event({ ...A, impact: 'peak' }), version: 2 })
    change(A.id)
    await flush()
    expect(callbacks.onRemote).not.toHaveBeenCalled()
    writes[0]?.reply.resolve({ ok: true, version: 2 })
    await flush()
    expect(callbacks.onRemote).not.toHaveBeenCalled()
  })

  it('shows a held copy once the save is done, when it is newer than the save', async () => {
    const { sync, change, backend, writes, callbacks } = setup()
    sync.save(event({ ...A, impact: 'peak' }))
    backend.fetchRow.mockResolvedValueOnce({ target: event({ ...A, impact: 'low' }), version: 3 })
    change(A.id)
    await flush()
    writes[0]?.reply.resolve({ ok: true, version: 2 })
    await flush()
    expect(callbacks.onRemote).toHaveBeenCalledWith(event({ ...A, impact: 'low' }), false)
  })

  it('catches up quietly when live updates connect, taking only newer rows and reporting bad ones', async () => {
    const { live, backend, callbacks } = setup()
    const error = { source: 'events' as const, index: 2, message: 'start_date: Must be within 2027' }
    backend.fetchAll.mockResolvedValueOnce(rows([A, { ...B, impact: 'peak' }], { [A.id]: 1, [B.id]: 4 }, [error]))
    live(true)
    await flush()
    expect(callbacks.onLive).toHaveBeenCalledWith(true)
    expect(callbacks.onRemote).toHaveBeenCalledTimes(1)
    expect(callbacks.onRemote).toHaveBeenCalledWith(event({ ...B, impact: 'peak' }), true)
    expect(callbacks.onErrors).toHaveBeenCalledWith([error])
  })

  it('reads everything when a changed row fails the schemas, so the warning lists it', async () => {
    const { change, backend } = setup()
    backend.fetchRow.mockResolvedValueOnce('invalid')
    change(A.id)
    await flush()
    expect(backend.fetchAll).toHaveBeenCalledOnce()
  })

  it('ignores live updates while an import writes, then reads every row once', async () => {
    const { sync, change, backend, callbacks } = setup()
    const written = deferred<undefined>()
    backend.importRows.mockReturnValueOnce(written.promise)
    const importing = sync.importRows([{ ...A, impact: 'peak' }], [])
    expect(backend.importRows).toHaveBeenCalledWith([{ ...A, impact: 'peak' }], [], 'Sam')
    backend.fetchAll.mockResolvedValueOnce(rows([{ ...A, impact: 'peak' }, B], { [A.id]: 2, [B.id]: 1 }))
    backend.fetchRow.mockResolvedValue({ target: event({ ...A, impact: 'peak' }), version: 2 })
    change(A.id)
    expect(backend.fetchRow).not.toHaveBeenCalled()
    written.resolve(undefined)
    await importing
    expect(backend.fetchAll).toHaveBeenCalledOnce()
    expect(callbacks.onReset).toHaveBeenCalledOnce()
    // An announcement that arrives late finds a version the reload already has.
    change(A.id)
    await flush()
    expect(backend.fetchRow).toHaveBeenCalledOnce()
    expect(callbacks.onRemote).not.toHaveBeenCalled()
  })

  it('says nothing more once stopped', async () => {
    const { sync, change, backend, callbacks } = setup()
    backend.fetchRow.mockResolvedValueOnce({ target: event({ ...A, impact: 'peak' }), version: 2 })
    change(A.id)
    sync.stop()
    await flush()
    expect(callbacks.onRemote).not.toHaveBeenCalled()
  })
})

describe('savedRow and remoteNotice', () => {
  it('saves what a step leaves on screen; undoing an add soft-deletes the row', () => {
    const moved = { ...A, start_date: '2027-03-21', end_date: '2027-03-21' }
    expect(savedRow({ entity: 'event', label: 'Moved', before: A, after: moved }, 'after', 'now')).toEqual(event(moved))
    expect(savedRow({ entity: 'event', label: 'Moved', before: A, after: moved }, 'before', 'now')).toEqual(event(A))
    expect(savedRow({ entity: 'event', label: 'Added', before: null, after: A }, 'before', '2026-12-04T10:00:00.000Z')).toEqual(
      event({ ...A, deleted_at: '2026-12-04T10:00:00.000Z' }),
    )
  })

  it('names who did what', () => {
    const byAlex = { ...A, updated_by: 'Alex' }
    expect(remoteNotice(event(byAlex), undefined)).toBe('Alex added Sample: Stadium match')
    expect(remoteNotice(event({ ...byAlex, impact: 'peak' }), A)).toBe('Alex changed Sample: Stadium match')
    expect(remoteNotice(event({ ...byAlex, deleted_at: '2026-12-04T10:00:00+00:00' }), A)).toBe('Alex deleted Sample: Stadium match')
    expect(remoteNotice(event(byAlex), { ...A, deleted_at: '2026-12-04T10:00:00Z' })).toBe('Alex added Sample: Stadium match')
    expect(remoteNotice(event(A), A)).toBe('Someone changed Sample: Stadium match')
  })
})
