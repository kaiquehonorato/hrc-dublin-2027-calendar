import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { AccountBar } from './components/AccountBar'
import { AppBar } from './components/AppBar'
import { BackupPanel } from './components/BackupPanel'
import { CalendarDnd } from './components/CalendarDnd'
import { DataWarnings } from './components/DataWarnings'
import { EditBar } from './components/EditBar'
import { EventDrawer } from './components/EventDrawer'
import { FilterBar } from './components/FilterBar'
import { OfflineDialog } from './components/OfflineDialog'
import { PrintControls } from './components/PrintControls'
import { PrintHeader } from './components/PrintHeader'
import { RecentChanges } from './components/RecentChanges'
import { TrainingDrawer } from './components/TrainingDrawer'
import { historyShortcut, isTextField } from './components/shortcuts'
import { newId, nowIso, todayIso } from './data/clock'
import type { EntityRow } from './data/dbRows'
import type { LoadedData } from './data/loadData'
import type { LiveBackend } from './data/remote'
import { siteUrlFrom } from './data/site'
import { RemoteSync, remoteNotice, savedRow, type SyncStatus } from './data/remoteSync'
import { mergeRows, type ImportPlan } from './domain/backup'
import { conflictMessage, rebaseDraft, type DrawerConflict } from './domain/rebase'
import { isInYear } from './domain/calendar'
import { addEventChange, deleteEventChange, editEventChange, grabbedDay, moveEvent } from './domain/eventEdits'
import {
  EVENT_FIELD_GROUPS,
  EVENT_FIELD_LABEL,
  draftFromEvent,
  newEventDraft,
  sameEventFields,
  type EventDraft,
  type NewEventKind,
} from './domain/eventForm'
import { isFiltering, filterEvents, type EventFilters } from './domain/filters'
import { findGaps, quietWeekends } from './domain/gaps'
import { editorReducer, hasEdits, initEditor, liveRows, sameContent, type Change, type EditorState } from './domain/history'
import { IMPACT_LABEL } from './domain/labels'
import { trainingClash, trainingClashes } from './domain/training'
import { addTrainingChange, deleteTrainingChange, editTrainingChange, moveTraining } from './domain/trainingEdits'
import {
  TRAINING_FIELD_GROUPS,
  TRAINING_FIELD_LABEL,
  duplicateDraft,
  draftFromTraining,
  newTrainingDraft,
  sameTrainingFields,
  type TrainingDraft,
} from './domain/trainingForm'
import type { CalendarEvent, Department, Training } from './domain/types'
import { Dashboard } from './views/Dashboard'
import { DayView } from './views/DayView'
import { MonthView } from './views/MonthView'
import { TrainingView } from './views/TrainingView'
import { WeekView } from './views/WeekView'
import { YearPoster } from './views/YearPoster'
import { isPrintable, pageCss, pageSetup, printScope, printTitle, type Paper } from './views/print'
import {
  changeDay,
  changeMonth,
  changeWeek,
  contextDate,
  openDay,
  openWeek,
  parseViewState,
  serializeViewState,
  switchView,
  type View,
  type ViewState,
} from './views/viewState'

/**
 * What the drawer shows: an existing event, or a blank form with the id the new event will get. An edit refused
 * because someone else saved the event meanwhile carries a conflict (Phase 8).
 */
type DrawerState =
  | { mode: 'edit'; event: CalendarEvent; conflict?: DrawerConflict<EventDraft> }
  | { mode: 'new'; id: string; draft: EventDraft }

/** The training drawer: an existing session, or a blank (or duplicated) form with the id the new session will get. */
type TrainingDrawerState =
  | { mode: 'edit'; training: Training; conflict?: DrawerConflict<TrainingDraft> }
  | { mode: 'new'; id: string; draft: TrainingDraft }

/**
 * Null while the screen still has the row a drawer opened with. Otherwise someone
 * else saved it meanwhile (R6): the drawer's copy is old, and saving it, or the
 * undo step made from it, would put their change back unseen. Then their version,
 * which the drawer shows next with the person's changes on top (Phase 8), or
 * 'gone' when they deleted the row.
 */
function changedMeanwhile<T extends CalendarEvent | Training>(opened: T, rows: readonly T[]): { now: T } | 'gone' | null {
  const now = rows.find((row) => row.id === opened.id)
  if (now && sameContent(now, opened)) return null
  return now && !now.deleted_at ? { now } : 'gone'
}

/** The notice when the row of an open drawer was deleted by someone else: there is nothing left to show. */
function goneNotice(title: string, action: 'save' | 'delete'): string {
  return action === 'save'
    ? `Not saved: someone else deleted ${title} while it was open.`
    : `${title} was already deleted by someone else.`
}

/** The shared calendar's side of the app (Phase 6). Without it, edits stay in this tab (the sample data). */
export interface LiveSession {
  backend: LiveBackend
  /** The name every save is stamped with ("Who's here?"). */
  who: string
  /** The server's version of each loaded row, by id. */
  versions: ReadonlyMap<string, number>
  onChangeName: () => void
  onLogOut: () => void
  /** The login was taken off the team list while the calendar was open (R6). */
  onLockedOut: () => void
}

interface AppProps {
  /** The rows to start from: the sample files, or the shared database's rows. */
  data: LoadedData
  live?: LiveSession
}

function App({ data, live }: AppProps) {
  const [state, setState] = useState<ViewState>(() => parseViewState(window.location.search))
  // Every edit goes through the history, so it can be undone. On the shared calendar each step is also saved.
  const [editor, dispatch] = useReducer(editorReducer, data, (loaded) => initEditor(loaded.events, loaded.trainings))
  // Rows the schemas refused: from the first load, and again after each reload or catch-up.
  const [errors, setErrors] = useState(data.errors)
  const [drawer, setDrawer] = useState<DrawerState | null>(null)
  const [trainingDrawer, setTrainingDrawer] = useState<TrainingDrawerState | null>(null)
  const [notice, setNotice] = useState('')
  // The Year prints on A4, A3 or the A1 poster; every other view has one paper (src/views/print.ts).
  const [yearPaper, setYearPaper] = useState<Paper>('A4')
  // The live site's address, for the poster's QR code (Phase 7). A build setting, read once.
  const [siteUrl] = useState(() => siteUrlFrom(import.meta.env))
  // The print header's date. It is read again as printing starts (the Print button or Ctrl+P), so a tab left open
  // overnight prints today's date. flushSync renders it before the browser lays out the page (R5V fix).
  const [printDate, setPrintDate] = useState(todayIso)
  useEffect(() => {
    const refresh = () => flushSync(() => setPrintDate(todayIso()))
    window.addEventListener('beforeprint', refresh)
    return () => window.removeEventListener('beforeprint', refresh)
  }, [])

  // The URL holds the screen, so a reload or a shared link opens the same view. replaceState keeps typing out of the
  // history. The hash is kept for links that use one.
  useEffect(() => {
    const search = serializeViewState(state, data.source)
    const { pathname, hash } = window.location
    window.history.replaceState(null, '', pathname + (search ? `?${search}` : '') + hash)
  }, [state, data.source])

  // The shared calendar: saves go through one RemoteSync per session, and other people's saves come in through it.
  const syncRef = useRef<RemoteSync | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('saved')
  const [liveUpdates, setLiveUpdates] = useState<boolean | null>(null)
  // Read by RemoteSync's callbacks, which outlive a render.
  const editorRef = useRef<EditorState>(editor)
  const whoRef = useRef(live?.who ?? '')
  const lockedOutRef = useRef(live?.onLockedOut)
  useEffect(() => {
    editorRef.current = editor
    whoRef.current = live?.who ?? ''
    lockedOutRef.current = live?.onLockedOut
  })
  const backend = live?.backend
  const versions = live?.versions
  useEffect(() => {
    if (!backend || !versions) return
    const sync = new RemoteSync(
      backend,
      {
        onReset: (rows) => {
          dispatch({ type: 'reset', events: rows.events, trainings: rows.trainings })
          setErrors(rows.errors)
        },
        onRemote: (target, quiet) => {
          const current = editorRef.current
          const rows: readonly (CalendarEvent | Training)[] = target.entity === 'event' ? current.events : current.trainings
          const local = rows.find((row) => row.id === target.row.id)
          if (!quiet && !(local && sameContent(local, target.row))) setNotice(remoteNotice(target, local))
          dispatch({ type: 'remote', ...target })
        },
        onStatus: setSyncStatus,
        onLive: setLiveUpdates,
        onFailure: setNotice,
        onErrors: setErrors,
        onLockedOut: () => lockedOutRef.current?.(),
      },
      versions,
      () => whoRef.current,
    )
    syncRef.current = sync
    sync.start()
    return () => {
      sync.stop()
      syncRef.current = null
    }
  }, [backend, versions])
  const save = (target: EntityRow) => syncRef.current?.save(target)

  const events = useMemo(() => liveRows(editor.events), [editor.events])
  const trainings = useMemo(() => liveRows(editor.trainings), [editor.trainings])
  // Clashes use every live event, so a filter never hides one.
  const clashes = useMemo(() => trainingClashes(events, trainings), [events, trainings])
  const shown = useMemo(() => filterEvents(events, state.filters), [events, state.filters])
  // The Training switch empties the calendar views of sessions. The Training view, the Dashboard and the clashes
  // always use every session.
  const shownTrainings = state.filters.hideTraining ? [] : trainings
  // Gaps and quiet weekends always use every event, so filters never invent quiet days.
  const gaps = useMemo(() => findGaps(events, state.gapMinDays), [events, state.gapMinDays])
  const weekends = useMemo(() => quietWeekends(events), [events])

  const commit = (change: Change, notice = change.label) => {
    dispatch({ type: 'commit', change })
    setNotice(notice)
    save(savedRow(change, 'after', nowIso()))
  }
  const undo = () => {
    const change = editor.past.at(-1)
    if (!change) return
    dispatch({ type: 'undo' })
    setNotice(`Undone: ${change.label}`)
    save(savedRow(change, 'before', nowIso()))
  }
  const redo = () => {
    const change = editor.future[0]
    if (!change) return
    dispatch({ type: 'redo' })
    setNotice(`Redone: ${change.label}`)
    save(savedRow(change, 'after', nowIso()))
  }

  // Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z, except in text fields and while any dialog is open: the drawers, "Who's here?"
  // and Can't reach the calendar, which stops all editing (R6).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (drawer || trainingDrawer || syncStatus === 'offline' || document.querySelector('dialog[open]')) return
      const action = historyShortcut(event, isTextField(event.target))
      if (!action) return
      event.preventDefault()
      if (action === 'undo') undo()
      else redo()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  // Ask before the page is left with edits that would be lost: sample edits live only in this tab, and on the
  // shared calendar a save may still be under way.
  const unsaved = live ? syncStatus !== 'saved' : hasEdits(editor)
  useEffect(() => {
    if (!unsaved) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])

  const openEvent = (id: string) => {
    const event = events.find((candidate) => candidate.id === id)
    if (event) setDrawer({ mode: 'edit', event })
  }
  const openNew = (iso: string, kind: NewEventKind) =>
    setDrawer({ mode: 'new', id: newId(), draft: newEventDraft(iso, kind) })

  const handleMove = (event: CalendarEvent, fromIso: string | undefined, toIso: string) => {
    const result = moveEvent(event, grabbedDay(event, fromIso), toIso)
    if (result.ok) commit(result.change)
    else if (result.reason === 'outside-2027') setNotice(`${event.title} can't move outside 2027`)
  }
  // A training's notice names its clash, so the planner's warning is also in the edit bar's status line.
  const withClash = (label: string, training: Training) => {
    const clash = trainingClash(events, training)
    return clash ? `${label} · Clash: ${IMPACT_LABEL[clash]} day` : label
  }
  const handleMoveTraining = (training: Training, toIso: string, department: Department | undefined) => {
    const result = moveTraining(training, toIso, department)
    if (result.ok) commit(result.change, withClash(result.change.label, result.moved))
    else if (result.reason === 'outside-2027') setNotice(`${training.title} can't move outside 2027`)
  }
  const openTraining = (id: string) => {
    const training = trainings.find((candidate) => candidate.id === id)
    if (training) setTrainingDrawer({ mode: 'edit', training })
  }
  const openNewTraining = (iso: string, department: Department | undefined) =>
    setTrainingDrawer({ mode: 'new', id: newId(), draft: newTrainingDraft(iso, department) })
  const duplicateTraining = (id: string) => {
    const training = trainings.find((candidate) => candidate.id === id)
    if (training) setTrainingDrawer({ mode: 'new', id: newId(), draft: duplicateDraft(training) })
  }
  const handleSaveTraining = (saved: Training, typed: TrainingDraft) => {
    if (trainingDrawer?.mode === 'edit') {
      const opened = trainingDrawer.training
      const stale = changedMeanwhile(opened, editor.trainings)
      if (stale === 'gone') {
        setNotice(goneNotice(opened.title, 'save'))
      } else if (stale) {
        // Not saved, and nothing typed is lost: the drawer stays open on their version with these changes on top.
        const { draft, both } = rebaseDraft(draftFromTraining(opened), typed, draftFromTraining(stale.now), TRAINING_FIELD_GROUPS)
        const message = conflictMessage(opened.title, 'save', both.map((field) => TRAINING_FIELD_LABEL[field]))
        setTrainingDrawer({ mode: 'edit', training: stale.now, conflict: { message, draft } })
        return
      } else if (sameTrainingFields(opened, saved)) {
        // Save with nothing changed adds no undo step (and, from Phase 6, no audit row).
        setNotice(`No changes to ${saved.title}`)
      } else {
        const change = editTrainingChange(opened, saved)
        commit(change, withClash(change.label, saved))
      }
    } else {
      const change = addTrainingChange(saved)
      commit(change, withClash(change.label, saved))
    }
    setTrainingDrawer(null)
  }
  const handleDeleteTraining = () => {
    if (trainingDrawer?.mode !== 'edit') return
    const opened = trainingDrawer.training
    const stale = changedMeanwhile(opened, editor.trainings)
    if (stale === 'gone') {
      setNotice(goneNotice(opened.title, 'delete'))
    } else if (stale) {
      const draft = draftFromTraining(stale.now)
      setTrainingDrawer({ mode: 'edit', training: stale.now, conflict: { message: conflictMessage(opened.title, 'delete'), draft } })
      return
    } else {
      commit(deleteTrainingChange(opened, nowIso()))
    }
    setTrainingDrawer(null)
  }
  const handleSave = (saved: CalendarEvent, typed: EventDraft) => {
    if (drawer?.mode === 'edit') {
      const opened = drawer.event
      const stale = changedMeanwhile(opened, editor.events)
      if (stale === 'gone') {
        setNotice(goneNotice(opened.title, 'save'))
      } else if (stale) {
        // Not saved, and nothing typed is lost: the drawer stays open on their version with these changes on top.
        // `typed` is the form as typed, so it compares field for field with the draft the drawer opened with.
        const { draft, both } = rebaseDraft(draftFromEvent(opened), typed, draftFromEvent(stale.now), EVENT_FIELD_GROUPS)
        const message = conflictMessage(opened.title, 'save', both.map((field) => EVENT_FIELD_LABEL[field]))
        setDrawer({ mode: 'edit', event: stale.now, conflict: { message, draft } })
        return
      } else if (sameEventFields(opened, saved)) {
        setNotice(`No changes to ${saved.title}`)
      } else {
        commit(editEventChange(opened, saved))
      }
    } else {
      commit(addEventChange(saved))
    }
    setDrawer(null)
  }
  // The Week view's days outside 2027 are drop targets too, so a drop there gets a notice.
  const handleDropFuture = (iso: string) => {
    if (isInYear(iso)) openNew(iso, 'future')
    else setNotice("A future event can't go outside 2027")
  }
  const handleDelete = () => {
    if (drawer?.mode !== 'edit') return
    const opened = drawer.event
    const stale = changedMeanwhile(opened, editor.events)
    if (stale === 'gone') {
      setNotice(goneNotice(opened.title, 'delete'))
    } else if (stale) {
      const draft = draftFromEvent(stale.now)
      setDrawer({ mode: 'edit', event: stale.now, conflict: { message: conflictMessage(opened.title, 'delete'), draft } })
      return
    } else {
      commit(deleteEventChange(opened, nowIso()))
    }
    setDrawer(null)
  }
  // Import (Dashboard): on the shared calendar the file is planned again against the server's rows, written, then
  // every row is read again; the sample data takes the plan in this tab. Either way the undo history starts over.
  // Returns what was written.
  const handleImport = async (plan: ImportPlan): Promise<ImportPlan> => {
    let done = plan
    if (syncRef.current) {
      done = await syncRef.current.importRows(plan.file)
    } else {
      dispatch({
        type: 'reset',
        events: mergeRows(editor.events, plan.events),
        trainings: mergeRows(editor.trainings, plan.trainings),
        // The imported rows live only in this tab, so leaving still asks first (R6).
        edited: true,
      })
    }
    const count = done.events.length + done.trainings.length
    setNotice(`Imported ${count} ${count === 1 ? 'row' : 'rows'}. Undo starts again from here.`)
    return done
  }

  const setView = (view: View) => setState((current) => switchView(current, view))
  const setFilters = (filters: EventFilters) => setState((current) => ({ ...current, filters }))
  const showWeek = (iso: string) => setState((current) => openWeek(current, iso))
  const showDay = (iso: string) => setState((current) => openDay(current, iso))
  const page = pageSetup(state.view, yearPaper)
  const isSample = data.source === 'sample'
  // The paper on <html>: every paper but the A1 poster prints in the light palette (the `light` variant in
  // tokens.css). On <html> rather than read with :has(), so a browser without :has() still prints A4 light (Phase 8).
  // A layout effect, so it is in place before a print that follows the Paper menu at once (npm run poster).
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.paper = page.paper
    return () => {
      delete root.dataset.paper
    }
  }, [page.paper])

  return (
    <main className="min-h-dvh bg-page p-4 print:min-h-0 print:p-0">
      {/* The paper for the current view. A print is what the screen shows. */}
      <style>{pageCss(page)}</style>
      <AppBar
        view={state.view}
        onViewChange={setView}
        isSample={isSample}
        account={
          live && (
            <AccountBar
              who={live.who}
              status={syncStatus}
              liveUpdates={liveUpdates}
              onChangeName={live.onChangeName}
              onLogOut={() =>
                syncStatus === 'saved' ? live.onLogOut() : setNotice('Still saving. Log out once every change is saved.')
              }
            />
          )
        }
      >
        {isPrintable(state.view) && (
          <PrintControls
            setup={page}
            canChoosePaper={state.view === 'year'}
            onPaperChange={setYearPaper}
            onPrint={() => window.print()}
          />
        )}
      </AppBar>
      <PrintHeader title={printTitle(state)} scope={printScope(state, printDate)} />
      <DataWarnings errors={errors} />
      {/* The Training view always shows every session and is busy from every event, so it has no switches. */}
      {state.view !== 'training' && (
        <FilterBar filters={state.filters} onChange={setFilters} shownCount={shown.length} totalCount={events.length} />
      )}

      <CalendarDnd
        events={events}
        trainings={trainings}
        onMoveEvent={handleMove}
        onMoveTraining={handleMoveTraining}
        onDropFuture={handleDropFuture}
      >
        <EditBar
          canUndo={editor.past.length > 0}
          canRedo={editor.future.length > 0}
          onUndo={undo}
          onRedo={redo}
          onAddEvent={() => openNew(contextDate(state), 'event')}
          onAddFuture={() => openNew(contextDate(state), 'future')}
          notice={notice}
          isLive={live !== undefined}
          isSample={isSample}
        />

        {state.view === 'year' && (
          <YearPoster
            events={shown}
            trainings={shownTrainings}
            clashes={clashes}
            isSample={isSample}
            siteUrl={siteUrl}
            onOpenEvent={openEvent}
          />
        )}
        {state.view === 'month' && (
          <MonthView
            month={state.month}
            events={shown}
            trainings={shownTrainings}
            gaps={gaps}
            gapMinDays={state.gapMinDays}
            clashes={clashes}
            onMonthChange={(month) => setState((current) => changeMonth(current, month))}
            onOpenWeek={showWeek}
            onOpenEvent={openEvent}
            onOpenTraining={openTraining}
          />
        )}
        {state.view === 'week' && (
          <WeekView
            weekStart={state.week}
            events={shown}
            trainings={shownTrainings}
            gaps={gaps}
            clashes={clashes}
            onWeekChange={(week) => setState((current) => changeWeek(current, week))}
            onOpenDay={showDay}
            onOpenEvent={openEvent}
            onOpenTraining={openTraining}
          />
        )}
        {state.view === 'day' && (
          <DayView
            day={state.day}
            events={shown}
            trainings={shownTrainings}
            trainingHidden={state.filters.hideTraining}
            gaps={gaps}
            gapMinDays={state.gapMinDays}
            clashes={clashes}
            onDayChange={(day) => setState((current) => changeDay(current, day))}
            onOpenEvent={openEvent}
            onOpenTraining={openTraining}
          />
        )}
        {state.view === 'training' && (
          <TrainingView
            month={state.month}
            events={events}
            trainings={trainings}
            clashes={clashes}
            department={state.department}
            onMonthChange={(month) => setState((current) => changeMonth(current, month))}
            onDepartmentChange={(department) => setState((current) => ({ ...current, department }))}
            onOpenTraining={openTraining}
            onAddTraining={openNewTraining}
            onDuplicateTraining={duplicateTraining}
          />
        )}
        {state.view === 'dashboard' && (
          <Dashboard
            events={shown}
            isFiltering={isFiltering(state.filters)}
            gaps={gaps}
            gapMinDays={state.gapMinDays}
            quietWeekends={weekends}
            trainings={trainings}
            clashes={clashes}
            onGapMinDaysChange={(gapMinDays) => setState((current) => ({ ...current, gapMinDays }))}
            onOpenWeek={showWeek}
            onAddFuture={(iso) => openNew(iso, 'future')}
            onOpenTraining={openTraining}
          />
        )}
        {state.view === 'dashboard' && (
          <BackupPanel
            events={editor.events}
            trainings={editor.trainings}
            canImport={syncStatus === 'saved'}
            onImport={handleImport}
          />
        )}
        {state.view === 'dashboard' && live && <RecentChanges backend={live.backend} />}
      </CalendarDnd>

      {drawer && (
        <EventDrawer
          key={drawer.mode === 'edit' ? drawer.event.id : drawer.id}
          heading={drawer.mode === 'edit' ? 'Edit event' : 'New event'}
          initial={drawer.mode === 'edit' ? draftFromEvent(drawer.event) : drawer.draft}
          base={drawer.mode === 'edit' ? drawer.event : { id: drawer.id }}
          onSave={handleSave}
          onDelete={drawer.mode === 'edit' ? handleDelete : undefined}
          onClose={() => setDrawer(null)}
          conflict={drawer.mode === 'edit' ? drawer.conflict : undefined}
        />
      )}

      {trainingDrawer && (
        <TrainingDrawer
          key={trainingDrawer.mode === 'edit' ? trainingDrawer.training.id : trainingDrawer.id}
          heading={trainingDrawer.mode === 'edit' ? 'Edit training' : 'New training'}
          initial={trainingDrawer.mode === 'edit' ? draftFromTraining(trainingDrawer.training) : trainingDrawer.draft}
          base={trainingDrawer.mode === 'edit' ? trainingDrawer.training : { id: trainingDrawer.id }}
          events={events}
          trainings={trainings}
          onSave={handleSaveTraining}
          onDelete={trainingDrawer.mode === 'edit' ? handleDeleteTraining : undefined}
          onClose={() => setTrainingDrawer(null)}
          conflict={trainingDrawer.mode === 'edit' ? trainingDrawer.conflict : undefined}
        />
      )}
      {live && syncStatus === 'offline' && <OfflineDialog onRetry={() => syncRef.current?.reload() ?? Promise.resolve()} />}
    </main>
  )
}

export default App
