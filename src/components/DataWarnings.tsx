import type { LoadedData } from '../data/loadData'

interface DataWarningsProps {
  errors: LoadedData['errors']
}

/** Shown above the poster when some rows were skipped. Renders nothing otherwise. */
export function DataWarnings({ errors }: DataWarningsProps) {
  if (errors.length === 0) {
    return null
  }
  const count = `${errors.length} ${errors.length === 1 ? 'row' : 'rows'} skipped`
  return (
    <div role="status" className="mb-4 border border-gold bg-panel p-3 text-bone print:hidden">
      <p className="font-medium">{count}</p>
      <details className="mt-2">
        <summary className="cursor-pointer text-gold">Show details</summary>
        <ul className="mt-2 list-disc pl-5 text-sm">
          {errors.map((error) => (
            <li key={`${error.source}-${error.index}-${error.message}`}>
              {error.index < 0
                ? `${error.source}: ${error.message}`
                : `${error.source} row ${error.index}: ${error.message}`}
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}
