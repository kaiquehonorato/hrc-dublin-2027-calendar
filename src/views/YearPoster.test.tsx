import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { loadSampleData } from '../data/loadData'
import { trainingClashes } from '../domain/training'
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
    render(<YearPoster clashes={new Map()} events={data.events} trainings={data.trainings} isSample={data.isSample} siteUrl={null} onOpenEvent={vi.fn()} />)
    for (const name of MONTH_NAMES) {
      expect(screen.getByRole('region', { name: `${name} 2027` })).toBeInTheDocument()
    }
  })

  it('shows a known sample bar by its description', () => {
    render(<YearPoster clashes={new Map()} events={data.events} trainings={data.trainings} isSample={data.isSample} siteUrl={null} onOpenEvent={vi.fn()} />)
    expect(
      screen.getByText('Sample: Arena concert, 12 to 14 June, peak impact, TBC'),
    ).toBeInTheDocument()
  })

  it('opens an event when its bar is clicked', () => {
    const onOpenEvent = vi.fn()
    render(<YearPoster clashes={new Map()} events={data.events} trainings={data.trainings} isSample={data.isSample} siteUrl={null} onOpenEvent={onOpenEvent} />)
    fireEvent.click(screen.getByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' }))
    expect(onOpenEvent).toHaveBeenCalledWith('1902b5b9-c4f4-4b21-b75f-4fe74299bbd1')
  })

  it('shows the +2 overflow count on the crowded day', () => {
    render(<YearPoster clashes={new Map()} events={data.events} trainings={data.trainings} isSample={data.isSample} siteUrl={null} onOpenEvent={vi.fn()} />)
    expect(screen.getByText('+2')).toBeInTheDocument()
  })

  it('still lists events hidden by overflow for screen readers', () => {
    render(<YearPoster clashes={new Map()} events={data.events} trainings={data.trainings} isSample={data.isSample} siteUrl={null} onOpenEvent={vi.fn()} />)
    const september = screen.getByRole('list', { name: 'Events, September 2027' })
    expect(september).toHaveTextContent(
      'Sample: Trade show, 25 September, medium impact, TBC, not shown: day full',
    )
  })

  it('renders all 12 months with no events and no trainings', () => {
    render(<YearPoster clashes={new Map()} events={[]} trainings={[]} isSample={false} siteUrl={null} onOpenEvent={vi.fn()} />)
    expect(screen.getAllByRole('region')).toHaveLength(12)
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })

  it('shows the sample badge when the data is sample data', () => {
    render(<YearPoster clashes={new Map()} events={data.events} trainings={data.trainings} isSample siteUrl={null} onOpenEvent={vi.fn()} />)
    expect(screen.getByText('SAMPLE DATA · not real events')).toBeInTheDocument()
  })

  it('hides the sample badge when the data is not sample data', () => {
    render(<YearPoster clashes={new Map()} events={data.events} trainings={data.trainings} isSample={false} siteUrl={null} onOpenEvent={vi.fn()} />)
    expect(screen.queryByText('SAMPLE DATA · not real events')).not.toBeInTheDocument()
  })

  it('shows a QR code to the live site, captioned with its host, only when the address is set (Phase 7)', () => {
    const { rerender } = render(
      <YearPoster clashes={new Map()} events={[]} trainings={[]} isSample={false} siteUrl={null} onOpenEvent={vi.fn()} />,
    )
    expect(screen.queryByRole('img', { name: /^QR code/ })).not.toBeInTheDocument()
    rerender(
      <YearPoster
        clashes={new Map()}
        events={[]}
        trainings={[]}
        isSample={false}
        siteUrl="https://hrc-dublin.netlify.app/"
        onOpenEvent={vi.fn()}
      />,
    )
    expect(screen.getByRole('img', { name: 'QR code for https://hrc-dublin.netlify.app/' })).toBeInTheDocument()
    expect(screen.getByText('hrc-dublin.netlify.app')).toBeInTheDocument()
  })

  it('marks the June session on a Peak day as a clash in the training band', () => {
    const clashes = trainingClashes(data.events, data.trainings)
    render(<YearPoster events={data.events} trainings={data.trainings} clashes={clashes} isSample={data.isSample} siteUrl={null} onOpenEvent={vi.fn()} />)
    expect(screen.getByRole('list', { name: 'Training, June 2027' })).toHaveTextContent('clash: Peak day')
  })
})
