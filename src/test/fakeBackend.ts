import { vi } from 'vitest'
import type { Entity } from '../data/dbRows'
import { loadSampleData } from '../data/loadData'
import type { FetchedRows, LiveBackend, SignInResult, StaffNames, WriteResult } from '../data/remote'

/**
 * A LiveBackend for tests, answering at once from the sample data: logged in,
 * on the team list, every save accepted with the next version. Change an answer
 * with the mocks (backend.write.mockResolvedValueOnce(...)). `change`, `live`
 * and `signOutElsewhere` play the server's side.
 */
export function fakeBackend() {
  const sample = loadSampleData()
  const rows: FetchedRows = {
    events: sample.events,
    trainings: sample.trainings,
    versions: new Map([...sample.events, ...sample.trainings].map((row) => [row.id, 1])),
    errors: [],
  }
  let onChange: (entity: Entity, id: string) => void = () => undefined
  let onLive: (live: boolean) => void = () => undefined
  let onSignedOut: () => void = () => undefined
  const backend = {
    hasSession: vi.fn(async () => true),
    signIn: vi.fn(async (): Promise<SignInResult> => ({ ok: true })),
    signOut: vi.fn(async () => onSignedOut()),
    onSignedOut: vi.fn((callback: () => void) => {
      onSignedOut = callback
      return () => undefined
    }),
    isTeam: vi.fn(async () => true),
    fetchAll: vi.fn(async () => rows),
    fetchRow: vi.fn(async (): ReturnType<LiveBackend['fetchRow']> => null),
    write: vi.fn(async (...[, expected]: Parameters<LiveBackend['write']>): Promise<WriteResult> => ({
      ok: true,
      version: (expected ?? 0) + 1,
    })),
    importRows: vi.fn(async () => undefined),
    subscribe: vi.fn((change: typeof onChange, live: typeof onLive) => {
      onChange = change
      onLive = live
      return () => undefined
    }),
    staffNames: vi.fn(async (): Promise<StaffNames> => ({ names: ['Alex', 'Sam'], skipped: 0 })),
    addStaffName: vi.fn(async (name: string) => name),
    recentChanges: vi.fn(async () => ({ entries: [], skipped: 0 })),
  } satisfies LiveBackend
  return {
    backend,
    rows,
    change: (entity: Entity, id: string) => onChange(entity, id),
    live: (on: boolean) => onLive(on),
    signOutElsewhere: () => onSignedOut(),
  }
}
