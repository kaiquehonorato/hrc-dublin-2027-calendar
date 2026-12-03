import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { loadSampleData } from '../data/sampleData'
import { YearPoster } from './YearPoster'

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const data = loadSampleData()

describe('YearPoster', () => {
  it('renders 12 month regions named "January 2027" to "December 2027"', () => {
    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} />)
    for (const name of MONTH_NAMES) {
      expect(screen.getByRole('region', { name: `${name} 2027` })).toBeInTheDocument()
    }
  })

  it('shows a known sample bar by its description', () => {
    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} />)
    expect(
      screen.getByText('Sample: Arena concert, 12 to 14 Jun, peak impact, TBC'),
    ).toBeInTheDocument()
  })

  it('shows the +2 overflow count on the crowded day', () => {
    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} />)
    expect(screen.getByText('+2')).toBeInTheDocument()
  })

  it('shows the sample badge when the data is sample data', () => {
    render(<YearPoster events={data.events} trainings={data.trainings} isSample />)
    expect(screen.getByText('SAMPLE DATA · not real events')).toBeInTheDocument()
  })

  it('hides the sample badge when the data is not sample data', () => {
    render(<YearPoster events={data.events} trainings={data.trainings} isSample={false} />)
    expect(screen.queryByText('SAMPLE DATA · not real events')).not.toBeInTheDocument()
  })
})
