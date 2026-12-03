import { DataWarnings } from './components/DataWarnings'
import { loadSampleData } from './data/sampleData'
import { YearPoster } from './views/YearPoster'

const data = loadSampleData()

function App() {
  return (
    <main className="min-h-dvh bg-ink p-4">
      <DataWarnings errors={data.errors} />
      <YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} />
    </main>
  )
}

export default App
