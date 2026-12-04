import { MONTH_NAMES } from '../domain/labels'

interface MonthNavProps {
  /** The h1 text, e.g. "June 2027". */
  title: string
  /** 0-based month of 2027. */
  month: number
  onMonthChange: (month: number) => void
}

/** The month header shared by the Month and Training views: the title, Previous, Next and a month picker. Prints only the title. */
export function MonthNav({ title, month, onMonthChange }: MonthNavProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <h1 className="mr-auto font-display text-3xl uppercase tracking-widest text-gold">{title}</h1>
      <button
        type="button"
        aria-label="Previous month"
        disabled={month === 0}
        onClick={() => onMonthChange(month - 1)}
        className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold print:hidden"
      >
        Previous
      </button>
      <button
        type="button"
        aria-label="Next month"
        disabled={month === 11}
        onClick={() => onMonthChange(month + 1)}
        className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold print:hidden"
      >
        Next
      </button>
      <select
        aria-label="Month"
        value={month}
        onChange={(event) => onMonthChange(Number(event.target.value))}
        className="border border-line bg-panel px-2 py-1 text-sm text-bone focus-visible:outline-2 focus-visible:outline-gold print:hidden"
      >
        {MONTH_NAMES.map((name, index) => (
          <option key={name} value={index}>
            {name}
          </option>
        ))}
      </select>
    </div>
  )
}
