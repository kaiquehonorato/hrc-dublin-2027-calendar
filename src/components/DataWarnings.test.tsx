import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DataWarnings } from './DataWarnings'

describe('DataWarnings', () => {
  it('renders nothing when there are no errors', () => {
    const { container } = render(<DataWarnings errors={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows the skipped row count and the list of rows', () => {
    render(
      <DataWarnings
        errors={[
          { source: 'events', index: 3, message: 'start_date: Not a real calendar date' },
          { source: 'trainings', index: 0, message: 'end_time: end_time must be after start_time' },
        ]}
      />,
    )
    expect(screen.getByRole('status')).toHaveTextContent('2 rows skipped')
    expect(screen.getByText('events row 3: start_date: Not a real calendar date')).toBeInTheDocument()
    expect(screen.getByText('trainings row 0: end_time: end_time must be after start_time')).toBeInTheDocument()
  })
})
