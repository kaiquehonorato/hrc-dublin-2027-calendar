import { useEffect, useMemo, useReducer, useState } from 'react'
import { AppBar } from './components/AppBar'
import { CalendarDnd } from './components/CalendarDnd'
import { DataWarnings } from './components/DataWarnings'
import { EditBar } from './components/EditBar'
import { EventDrawer } from './components/EventDrawer'
import { FilterBar } from './components/FilterBar'
import { historyShortcut, isTextField } from './components/shortcuts'
import { newId, nowIso } from './data/clock'
import { dataSourceFromSearch, loadData } from './data/loadData'
import { addEventChange, deleteEventChange, editEventChange, grabbedDay, moveEvent } from './domain/eventEdits'
import { draftFromEvent, newEventDraft, type EventDraft, type NewEventKind } from './domain/eventForm'
import { isFiltering, filterEvents, type EventFilters } from './domain/filters'
import { findGaps, quietWeekends } from './domain/gaps'
import { editorReducer, initEditor, liveRows, type Change } from './domain/history'
import { IMPACT_LABEL } from './domain/labels'
import { trainingClash } from './domain/training'
import { moveTraining } from './domain/trainingEdits'
import type { CalendarEvent, Department, Training } from './domain/types'
import { Dashboard } from './views/Dashboard'
import { MonthView } from './views/MonthView'
import { WeekView } from './views/WeekView'
import { YearPoster } from './views/YearPoster'
import {
  changeMonth,
  changeWeek,
  contextDate,
  openWeek,
  parseViewState,
  serializeViewState,
  switchView,
  type View,
  type ViewState,
} from './views/viewState'

/** What the drawer shows: an existing event, or a blank form with the id the new event will get. */
type DrawerState = { mode: 'edit'; event: CalendarEvent } | { mode: 'new'; id: string; draft: EventDraft }

function App() {
  // Loaded inside the component, so the ErrorBoundary also covers the loader.
  const data = useMemo(() => loadData(dataSourceFromSearch(window.location.search)), [])
  const [state, setState] = useState<ViewState>(() => parseViewState(window.location.search))
  // Every edit goes through the history, so it can be undone. Local only until Phase 6.
  const [editor, dispatch] = useReducer(editorReducer, data, (loaded) => initEditor(loaded.events, loaded.trainings))
  const [drawer, setDrawer] = useState<DrawerState | null>(null)
  const [notice, setNotice] = useState('')

  // The URL holds the screen, so a reload or a shared link opens the same view. replaceState keeps typing out of the
  // history. The hash is kept for links that use one.
  useEffect(() => {
    const search = serializeViewState(state, data.isSample)
    const { pathname, hash } = window.location
    window.history.replaceState(null, '', pathname + (search ? `?${search}` : '') + hash)
  }, [state, data.isSample])

  const events = useMemo(() => liveRows(editor.events), [editor.events])
  const trainings = useMemo(() => liveRows(editor.trainings), [editor.trainings])
  const shown = useMemo(() => filterEvents(events, state.filters), [events, state.filters])
  // Gaps and quiet weekends always use every event, so filters never invent quiet days.
  const gaps = useMemo(() => findGaps(events, state.gapMinDays), [events, state.gapMinDays])
  const weekends = useMemo(() => quietWeekends(events), [events])

  const commit = (change: Change, notice = change.label) => {
    dispatch({ type: 'commit', change })
    setNotice(notice)
  }
  const undo = () => {
    const change = editor.past.at(-1)
    if (!change) return
    dispatch({ type: 'undo' })
    setNotice(`Undone: ${change.label}`)
  }
  const redo = () => {
    const change = editor.future[0]
    if (!change) return
    dispatch({ type: 'redo' })
    setNotice(`Redone: ${change.label}`)
  }

  // Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z, except in text fields and while the drawer is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (drawer) return
      const action = historyShortcut(event, isTextField(event.target))
      if (!action) return
      event.preventDefault()
      if (action === 'undo') undo()
      else redo()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  // Edits live only in this tab until Phase 6, so ask before the page is left with edits in it.
  const hasEdits = editor.past.length > 0
  useEffect(() => {
    if (!hasEdits) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasEdits])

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
  const handleSave = (saved: CalendarEvent) => {
    commit(drawer?.mode === 'edit' ? editEventChange(drawer.event, saved) : addEventChange(saved))
    setDrawer(null)
  }
  const handleDelete = () => {
    if (drawer?.mode !== 'edit') return
    commit(deleteEventChange(drawer.event, nowIso()))
    setDrawer(null)
  }

  const setView = (view: View) => setState((current) => switchView(current, view))
  const setFilters = (filters: EventFilters) => setState((current) => ({ ...current, filters }))
  const showWeek = (iso: string) => setState((current) => openWeek(current, iso))

  return (
    <main className="min-h-dvh bg-ink p-4">
      <AppBar view={state.view} onViewChange={setView} isSample={data.isSample} />
      <DataWarnings errors={data.errors} />
      <FilterBar filters={state.filters} onChange={setFilters} shownCount={shown.length} totalCount={events.length} />

      <CalendarDnd
        events={events}
        trainings={trainings}
        onMoveEvent={handleMove}
        onMoveTraining={handleMoveTraining}
        onDropFuture={(iso) => openNew(iso, 'future')}
      >
        <EditBar
          canUndo={editor.past.length > 0}
          canRedo={editor.future.length > 0}
          onUndo={undo}
          onRedo={redo}
          onAddEvent={() => openNew(contextDate(state), 'event')}
          onAddFuture={() => openNew(contextDate(state), 'future')}
          notice={notice}
        />

        {state.view === 'year' && (
          <YearPoster events={shown} trainings={trainings} isSample={data.isSample} onOpenEvent={openEvent} />
        )}
        {state.view === 'month' && (
          <MonthView
            month={state.month}
            events={shown}
            trainings={trainings}
            gaps={gaps}
            gapMinDays={state.gapMinDays}
            onMonthChange={(month) => setState((current) => changeMonth(current, month))}
            onOpenWeek={showWeek}
            onOpenEvent={openEvent}
          />
        )}
        {state.view === 'week' && (
          <WeekView
            weekStart={state.week}
            events={shown}
            trainings={trainings}
            gaps={gaps}
            onWeekChange={(week) => setState((current) => changeWeek(current, week))}
            onOpenEvent={openEvent}
          />
        )}
        {state.view === 'dashboard' && (
          <Dashboard
            events={shown}
            isFiltering={isFiltering(state.filters)}
            gaps={gaps}
            gapMinDays={state.gapMinDays}
            quietWeekends={weekends}
            onGapMinDaysChange={(gapMinDays) => setState((current) => ({ ...current, gapMinDays }))}
            onOpenWeek={showWeek}
            onAddFuture={(iso) => openNew(iso, 'future')}
          />
        )}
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
        />
      )}
    </main>
  )
}

export default App
