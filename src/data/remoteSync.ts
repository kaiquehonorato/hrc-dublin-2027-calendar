import type { Change } from '../domain/history'
import type { CalendarEvent, Training } from '../domain/types'
import type { Entity, EntityRow } from './dbRows'
import type { Fetched, FetchedRows, LiveBackend, WriteResult } from './remote'

/*
 * Keeps one screen in step with the shared database (Phase 6).
 *
 * Saving: every change is shown at once, then saved in order, one at a time,
 * "where version = the version I last saw". If someone else saved that row
 * first, or a save fails, nothing is merged: the queue is dropped, the screen
 * reloads every row from the server and says what wasn't saved.
 *
 * Live updates: Realtime says which row changed; the row is then read back
 * through the API (so it passes the same policies and schemas as a load). A
 * version we already have is ignored, which is how our own saves coming back
 * are recognised. While a save of that row is still waiting, the newer copy
 * waits too, so a slow reply can't put an older version on screen.
 *
 * Plain TypeScript, no React: App.tsx creates one per live session.
 */

export type SyncStatus = 'saved' | 'saving' | 'offline'

/**
 * The row to save for a history step: what the step leaves on screen. Undoing
 * an add saves the row soft-deleted (at `at`), as the database never deletes.
 */
export function savedRow(change: Change, side: 'before' | 'after', at: string): EntityRow {
  if (change.entity === 'event') {
    return { entity: 'event', row: side === 'after' ? change.after : (change.before ?? { ...change.after, deleted_at: at }) }
  }
  return { entity: 'training', row: side === 'after' ? change.after : (change.before ?? { ...change.after, deleted_at: at }) }
}

/** "Sam changed Coldplay": the notice for someone else's save. `local` is the row as this screen had it. */
export function remoteNotice(target: EntityRow, local: CalendarEvent | Training | undefined): string {
  const who = target.row.updated_by ?? 'Someone'
  const { title } = target.row
  if (!local || local.deleted_at) return target.row.deleted_at ? `${who} deleted ${title}` : `${who} added ${title}`
  return target.row.deleted_at ? `${who} deleted ${title}` : `${who} changed ${title}`
}

export interface SyncCallbacks {
  /** Every row from the server: the first load after a failure, and after an import. */
  onReset(rows: FetchedRows): void
  /** One row changed on the server. `quiet` when it was found by a catch-up, not announced live. */
  onRemote(target: EntityRow, quiet: boolean): void
  onStatus(status: SyncStatus): void
  /** Live updates connected (true) or interrupted (false). */
  onLive(live: boolean): void
  /** A save was refused or failed. The rows are being reloaded. */
  onFailure(message: string): void
  /** Bad rows found while catching up, replacing the last list. */
  onErrors(errors: FetchedRows['errors']): void
}

interface Waiting extends Fetched {
  quiet: boolean
}

function failureMessage(target: EntityRow, result: Extract<WriteResult, { ok: false }>): string {
  if (result.conflict) return `Not saved: someone else changed ${target.row.title} first. You now see their version.`
  return `Not saved: ${target.row.title} (${result.message}). The calendar was reloaded.`
}

export class RemoteSync {
  private readonly backend: LiveBackend
  private readonly callbacks: SyncCallbacks
  private readonly who: () => string
  private versions: Map<string, number>
  private queue: EntityRow[] = []
  private running = false
  private stopped = false
  /** True while an import writes and reloads: its rows are read back all at once, not one by one. */
  private importing = false
  /** The newest server copy of a row whose save is still queued, by id. */
  private readonly waiting = new Map<string, Waiting>()
  private unsubscribe: () => void = () => undefined

  constructor(backend: LiveBackend, callbacks: SyncCallbacks, versions: ReadonlyMap<string, number>, who: () => string) {
    this.backend = backend
    this.callbacks = callbacks
    this.versions = new Map(versions)
    this.who = who
  }

  /** Connects live updates. Each time they (re)connect, rows changed in the meantime are caught up. */
  start(): void {
    this.unsubscribe = this.backend.subscribe(
      (entity, id) => void this.refresh(entity, id),
      (live) => {
        if (this.stopped) return
        this.callbacks.onLive(live)
        if (live) void this.catchUp()
      },
    )
  }

  stop(): void {
    this.stopped = true
    this.unsubscribe()
  }

  /** True while a save is waiting or under way. */
  get pending(): boolean {
    return this.queue.length > 0
  }

  /** Queues a row to save as it is now. */
  save(target: EntityRow): void {
    if (this.stopped) return
    this.queue.push(target)
    void this.run()
  }

  /**
   * Import: writes the rows, then reads every row again. Live updates for the
   * imported rows are ignored meanwhile, so hundreds of rows don't come back one
   * by one, each with a notice. Throws when the write fails.
   */
  async importRows(events: readonly CalendarEvent[], trainings: readonly Training[]): Promise<void> {
    this.importing = true
    try {
      await this.backend.importRows(events, trainings, this.who())
      await this.reload()
    } finally {
      this.importing = false
    }
  }

  /** Reads every row again and replaces the screen's rows. Offline when the server can't be reached. */
  async reload(): Promise<void> {
    try {
      const rows = await this.backend.fetchAll()
      if (this.stopped) return
      this.versions = new Map(rows.versions)
      this.waiting.clear()
      this.callbacks.onReset(rows)
      this.callbacks.onStatus(this.pending ? 'saving' : 'saved')
    } catch {
      if (!this.stopped) this.callbacks.onStatus('offline')
    }
  }

  private async run(): Promise<void> {
    if (this.running) return
    this.running = true
    this.callbacks.onStatus('saving')
    while (this.queue.length > 0) {
      const target = this.queue[0]
      if (!target) break
      let result: WriteResult
      try {
        result = await this.backend.write(target, this.versions.get(target.row.id), this.who())
      } catch (error) {
        result = { ok: false, conflict: false, message: error instanceof Error ? error.message : 'no connection' }
      }
      if (this.stopped) return
      if (!result.ok) {
        this.queue = []
        this.running = false
        this.callbacks.onFailure(failureMessage(target, result))
        await this.reload()
        return
      }
      this.raise(target.row.id, result.version)
      this.queue.shift()
      this.release(target.row.id)
    }
    this.running = false
    this.callbacks.onStatus('saved')
  }

  /** Never lowers a version: a late reply must not undo a newer copy we already have. */
  private raise(id: string, version: number): void {
    if (version > (this.versions.get(id) ?? 0)) this.versions.set(id, version)
  }

  private receive(fetched: Fetched, quiet: boolean): void {
    const id = fetched.target.row.id
    if (fetched.version <= (this.versions.get(id) ?? 0)) return
    if (this.queue.some((target) => target.row.id === id)) {
      const held = this.waiting.get(id)
      if (!held || held.version < fetched.version) this.waiting.set(id, { ...fetched, quiet: quiet && (held?.quiet ?? true) })
      return
    }
    this.versions.set(id, fetched.version)
    this.callbacks.onRemote(fetched.target, quiet)
  }

  /** Once a row's saves are done, the newest copy that waited for them goes on screen, if it is still newer. */
  private release(id: string): void {
    if (this.queue.some((target) => target.row.id === id)) return
    const held = this.waiting.get(id)
    if (!held) return
    this.waiting.delete(id)
    this.receive(held, held.quiet)
  }

  private async refresh(entity: Entity, id: string): Promise<void> {
    // The reload at the end of an import reads this row, at this version or newer.
    if (this.importing) return
    try {
      const fetched = await this.backend.fetchRow(entity, id)
      if (this.stopped || fetched === null) return
      // A row the schemas refuse: a full read lists it in the warnings.
      if (fetched === 'invalid') await this.catchUp()
      else this.receive(fetched, false)
    } catch {
      // Missed: the next reconnect catches it up.
    }
  }

  /** Reads every row and takes the ones newer than ours, without starting the history over. */
  private async catchUp(): Promise<void> {
    try {
      const rows = await this.backend.fetchAll()
      if (this.stopped) return
      const version = (id: string) => rows.versions.get(id) ?? 0
      for (const row of rows.events) this.receive({ target: { entity: 'event', row }, version: version(row.id) }, true)
      for (const row of rows.trainings) this.receive({ target: { entity: 'training', row }, version: version(row.id) }, true)
      this.callbacks.onErrors(rows.errors)
    } catch {
      // Still connecting: live updates call catchUp again when they connect.
    }
  }
}
