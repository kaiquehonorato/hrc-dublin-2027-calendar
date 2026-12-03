import { useMemo } from 'react'
import { DataWarnings } from './components/DataWarnings'
import { dataSourceFromSearch, loadData } from './data/loadData'
import { YearPoster } from './views/YearPoster'

function App() {
  // Loaded inside the component, so the ErrorBoundary also covers the loader.
  const data = useMemo(() => loadData(dataSourceFromSearch(window.location.search)), [])
  return (
    <main className="min-h-dvh bg-ink p-4">
      <DataWarnings errors={data.errors} />
      <YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} />
    </main>
  )
}

export default App
