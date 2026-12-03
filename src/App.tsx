import { useEffect, useMemo, useState } from 'react'
import { AppBar } from './components/AppBar'
import { DataWarnings } from './components/DataWarnings'
import { FilterBar } from './components/FilterBar'
import { dataSourceFromSearch, loadData } from './data/loadData'
import { isFiltering, filterEvents, type EventFilters } from './domain/filters'
import { findGaps, quietWeekends } from './domain/gaps'
import { Dashboard } from './views/Dashboard'
import { MonthView } from './views/MonthView'
import { WeekView } from './views/WeekView'
import { YearPoster } from './views/YearPoster'
import {
  changeMonth,
  changeWeek,
  openWeek,
  parseViewState,
  serializeViewState,
  switchView,
  type View,
  type ViewState,
} from './views/viewState'

function App() {
  // Loaded inside the component, so the ErrorBoundary also covers the loader.
  const data = useMemo(() => loadData(dataSourceFromSearch(window.location.search)), [])
  const [state, setState] = useState<ViewState>(() => parseViewState(window.location.search))

  // The URL holds the screen, so a reload or a shared link opens the same view. replaceState keeps typing out of the
  // history. The hash is kept for links that use one.
  useEffect(() => {
    const search = serializeViewState(state, data.isSample)
    const { pathname, hash } = window.location
    window.history.replaceState(null, '', pathname + (search ? `?${search}` : '') + hash)
  }, [state, data.isSample])

  const shown = useMemo(() => filterEvents(data.events, state.filters), [data.events, state.filters])
  // Gaps and quiet weekends always use every event, so filters never invent quiet days.
  const gaps = useMemo(() => findGaps(data.events, state.gapMinDays), [data.events, state.gapMinDays])
  const weekends = useMemo(() => quietWeekends(data.events), [data.events])

  const setView = (view: View) => setState((current) => switchView(current, view))
  const setFilters = (filters: EventFilters) => setState((current) => ({ ...current, filters }))

  return (
    <main className="min-h-dvh bg-ink p-4">
      <AppBar view={state.view} onViewChange={setView} isSample={data.isSample} />
      <DataWarnings errors={data.errors} />
      <FilterBar filters={state.filters} onChange={setFilters} shownCount={shown.length} totalCount={data.events.length} />

      {state.view === 'year' && <YearPoster events={shown} trainings={data.trainings} isSample={data.isSample} />}
      {state.view === 'month' && (
        <MonthView
          month={state.month}
          events={shown}
          trainings={data.trainings}
          gaps={gaps}
          gapMinDays={state.gapMinDays}
          onMonthChange={(month) => setState((current) => changeMonth(current, month))}
          onOpenWeek={(iso) => setState((current) => openWeek(current, iso))}
        />
      )}
      {state.view === 'week' && (
        <WeekView
          weekStart={state.week}
          events={shown}
          trainings={data.trainings}
          gaps={gaps}
          onWeekChange={(week) => setState((current) => changeWeek(current, week))}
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
          onOpenWeek={(iso) => setState((current) => openWeek(current, iso))}
        />
      )}
    </main>
  )
}

export default App
