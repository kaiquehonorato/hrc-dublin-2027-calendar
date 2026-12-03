import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { loadData } from '../data/loadData'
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

const data = loadData('sample')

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
      screen.getByText('Sample: Arena concert, 12 to 14 June, peak impact, TBC'),
    ).toBeInTheDocument()
  })

  it('shows the +2 overflow count on the crowded day', () => {
    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} />)
    expect(screen.getByText('+2')).toBeInTheDocument()
  })

  it('still lists events hidden by overflow for screen readers', () => {
    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} />)
    const september = screen.getByRole('list', { name: 'Events, September 2027' })
    expect(september).toHaveTextContent(
      'Sample: Trade show, 25 September, medium impact, TBC, not shown: day full',
    )
  })

  it('renders all 12 months with no events and no trainings', () => {
    render(<YearPoster events={[]} trainings={[]} isSample={false} />)
    expect(screen.getAllByRole('region')).toHaveLength(12)
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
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
