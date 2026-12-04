import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { loadSampleData } from './data/loadData'

describe('App', () => {
  beforeEach(() => {
    // The sample file has a fixed 25 events, so the counts are stable.
    window.history.replaceState(null, '', '/?sample')
  })

  it('shows the poster by default', () => {
    render(<App data={loadSampleData()} />)
    expect(screen.getByTestId('year-poster')).toBeInTheDocument()
  })

  it('switches to the month view and writes it to the URL', () => {
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getByRole('button', { name: /^Month$/  }))
    expect(screen.getByRole('heading', { level: 1, name: 'January 2027' })).toBeInTheDocument()
    expect(window.location.search).toBe('?sample&view=month')
  })

  it('switches to the dashboard', () => {
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getByRole('button', { name: /^Dashboard$/ }))
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
  })

  it('narrows the count when a search is typed', () => {
    render(<App data={loadSampleData()} />)
    expect(screen.getByText('Showing 25 of 25 events')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search events' }), { target: { value: 'cruise' } })
    expect(screen.getByText('Showing 1 of 25 events')).toBeInTheDocument()
  })
})

describe('App editing', () => {
  beforeEach(() => window.history.replaceState(null, '', '/?sample&view=month&month=6'))

  it('edits, undoes and redoes an event from the Month view', () => {
    render(<App data={loadSampleData()} />)
    const chips = screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })
    expect(chips).toHaveLength(3)
    fireEvent.click(chips[0]!)
    const dialog = screen.getByRole('dialog', { name: 'Edit event' })
    const title = within(dialog).getByRole('textbox', { name: 'Title' })
    expect(title).toHaveValue('Sample: Arena concert')
    fireEvent.change(title, { target: { value: 'Sample: Arena gig' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Sample: Arena gig, 12 to 14 June, peak impact, TBC' })).toHaveLength(3)
    expect(screen.getByText('Edited Sample: Arena gig')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })).toHaveLength(3)
    expect(screen.getByText('Undone: Edited Sample: Arena gig')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true, shiftKey: true })
    expect(screen.getAllByRole('button', { name: /^Sample: Arena gig/ })).toHaveLength(3)
  })

  it('still asks before leaving after an import into the sample data, which lives only in this tab (R6)', async () => {
    const arena = loadSampleData().events.find((event) => event.title === 'Sample: Arena concert')
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getByRole('button', { name: /^Dashboard$/ }))
    fireEvent.change(screen.getByLabelText('Backup file'), {
      target: { files: [new File([JSON.stringify([{ ...arena, impact: 'low' }])], 'backup.json')] },
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Import 1 row' }))
    expect(await screen.findByText('Imported 0 new and 1 changed rows.')).toBeInTheDocument()
    const leaving = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(leaving)
    expect(leaving.defaultPrevented).toBe(true)
  })

  it('adds no undo step when Save changes nothing (R5)', () => {
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getAllByRole('button', { name: /^Sample: Arena concert/ })[0]!)
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Edit event' })).getByRole('button', { name: 'Save' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('No changes to Sample: Arena concert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  })

  it('deletes an event and brings it back with Ctrl+Z', () => {
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getAllByRole('button', { name: /^Sample: Arena concert/ })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.queryByRole('button', { name: /^Sample: Arena concert/ })).not.toBeInTheDocument()
    expect(screen.getByText('Showing 24 of 24 events')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true })
    expect(screen.getByText('Showing 25 of 25 events')).toBeInTheDocument()
  })

  it('moves focus to the view heading when the event it opened from is deleted (Phase 8)', async () => {
    render(<App data={loadSampleData()} />)
    const chip = screen.getAllByRole('button', { name: /^Sample: Arena concert/ })[0]!
    chip.focus()
    fireEvent.click(chip)
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'June 2027' })).toHaveFocus())
  })

  it('gives focus back to the chip it opened from when it is still there', async () => {
    render(<App data={loadSampleData()} />)
    const chip = screen.getAllByRole('button', { name: /^Sample: Arena concert/ })[0]!
    chip.focus()
    fireEvent.click(chip)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(chip).toHaveFocus())
  })

  it('adds a future event and shows errors until the form is valid', () => {
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add future event' }))
    const dialog = screen.getByRole('dialog', { name: 'New event' })
    expect(within(dialog).getByLabelText('Start date')).toHaveValue('2027-06-01')
    expect(within(dialog).getByRole('combobox', { name: 'Status' })).toHaveValue('placeholder')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Check Title.')
    expect(within(dialog).getByRole('textbox', { name: 'Title' })).toHaveAttribute('aria-invalid', 'true')
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: Tribute night' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Showing 26 of 26 events')).toBeInTheDocument()
    expect(screen.getByText('Added Sample: Tribute night')).toBeInTheDocument()
  })

  it('asks for a source when an outside event is confirmed', () => {
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add event' }))
    const dialog = screen.getByRole('dialog', { name: 'New event' })
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: New gig' } })
    fireEvent.change(within(dialog).getByRole('combobox', { name: 'Status' }), { target: { value: 'confirmed' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(within(dialog).getByText('Confirmed concert events need a source_url')).toBeInTheDocument()
    expect(within(dialog).getByRole('textbox', { name: 'Source URL' })).toHaveAccessibleDescription(
      'Needed when the status is Confirmed, except for HRC promo and Private event. Confirmed concert events need a source_url',
    )
  })
})

describe('App training', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/?sample&view=training&month=6')
  })

  it('moves a session to a quieter day from its drawer, and undoes it', () => {
    render(<App data={loadSampleData()} />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Sample: Management briefing, Management, 09:00 to 10:00, 12 June, clash: Peak day' }),
    )
    const dialog = screen.getByRole('dialog', { name: 'Edit training' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Thu 10 Jun' }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Edited Sample: Management briefing')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Sample: Management briefing, Management, 09:00 to 10:00, 12 June, clash: Peak day' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Sample: Management briefing, Management, 09:00 to 10:00, 10 June' }),
    ).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true })
    expect(screen.getByText('Undone: Edited Sample: Management briefing')).toBeInTheDocument()
  })

  it('adds no undo step when a session is saved unchanged (R5)', () => {
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit Sample: Management briefing, Saturday 12 June' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Edit training' })).getByRole('button', { name: 'Save' }))
    expect(screen.getByText('No changes to Sample: Management briefing')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  })

  it('adds a session on the first of the month', () => {
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add training' }))
    const dialog = screen.getByRole('dialog', { name: 'New training' })
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: Refresher' } })
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Trainer' }), { target: { value: 'Sample Trainer' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    const edit = screen.getByRole('button', { name: 'Edit Sample: Refresher, Tuesday 1 June' })
    expect(edit.closest('tr')).toHaveTextContent('Tue 1 Jun')
  })

  it('duplicates a session as a planned copy', () => {
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate Sample: Management briefing, Saturday 12 June' }))
    const dialog = screen.getByRole('dialog', { name: 'New training' })
    expect(within(dialog).getByRole('textbox', { name: 'Title' })).toHaveValue('Sample: Management briefing')
    expect(within(dialog).getByRole('combobox', { name: 'Status' })).toHaveValue('planned')
  })
})

describe('App switches, Day view and printing', () => {
  beforeEach(() => window.history.replaceState(null, '', '/?sample&view=month&month=6'))

  it('hides a category with its switch and writes it to the URL', () => {
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getByRole('switch', { name: 'Concert' }))
    expect(screen.queryByRole('button', { name: /^Sample: Arena concert/ })).not.toBeInTheDocument()
    expect(window.location.search).toContain('hide=concert')
  })

  it('hides training in the calendar views, but never in the Training view', () => {
    render(<App data={loadSampleData()} />)
    const briefing = /^Sample: Management briefing, Management/
    expect(screen.getByRole('button', { name: briefing })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('switch', { name: 'Training' }))
    expect(screen.queryByRole('button', { name: briefing })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Training$/ }))
    expect(screen.getByRole('button', { name: briefing })).toBeInTheDocument()
    // The Training view has no switches: they don't change it.
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  })

  it('opens the Day view from a day heading in the Week view', () => {
    window.history.replaceState(null, '', '/?sample&view=week&week=2027-06-07')
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Sat 12 Jun' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Saturday 12 June 2027' })).toBeInTheDocument()
    expect(window.location.search).toContain('view=day')
    expect(window.location.search).toContain('day=2027-06-12')
  })

  it('adds an event on the day the Day view shows, from the edit bar', () => {
    window.history.replaceState(null, '', '/?sample&view=day&day=2027-06-12')
    render(<App data={loadSampleData()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add event' }))
    expect(screen.getByLabelText('Start date')).toHaveValue('2027-06-12')
  })

  it('prints with the browser, on the paper the view needs', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
    render(<App data={loadSampleData()} />)
    expect(screen.getByText('A4 landscape')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Print' }))
    expect(print).toHaveBeenCalledOnce()
    print.mockRestore()
  })

  it('lets the Year view print on A3', () => {
    window.history.replaceState(null, '', '/?sample')
    const { container } = render(<App data={loadSampleData()} />)
    fireEvent.change(screen.getByRole('combobox', { name: 'Paper' }), { target: { value: 'A3' } })
    expect(container.querySelector('style')?.textContent).toContain('size: A3 landscape')
  })

  it('has no Print button on the Dashboard', () => {
    window.history.replaceState(null, '', '/?sample&view=dashboard')
    render(<App data={loadSampleData()} />)
    expect(screen.queryByRole('button', { name: 'Print' })).not.toBeInTheDocument()
  })

  it('writes a print header that names the view and what is hidden', () => {
    window.history.replaceState(null, '', '/?sample&view=month&month=6&hide=cruise,training')
    render(<App data={loadSampleData()} />)
    expect(screen.getByText('HRC Dublin 2027 · June 2027')).toBeInTheDocument()
    expect(screen.getByText(/^Hidden: Cruise, Training · Printed /)).toBeInTheDocument()
  })

  it('dates the print when printing starts, not when the page was opened (R5V fix)', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      vi.setSystemTime(new Date(2026, 11, 4, 18, 0))
      render(<App data={loadSampleData()} />)
      expect(screen.getByText(/Printed 4 December 2026$/)).toBeInTheDocument()
      // The tab stays open overnight; the next morning someone prints.
      vi.setSystemTime(new Date(2026, 11, 5, 9, 0))
      act(() => {
        window.dispatchEvent(new Event('beforeprint'))
      })
      expect(screen.getByText(/Printed 5 December 2026$/)).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })
})


describe('App paper', () => {
  beforeEach(() => window.history.replaceState(null, '', '/?sample'))

  it('puts the paper on <html>, where tokens.css keeps the A1 poster black and gold in print (Phase 8)', () => {
    const { unmount } = render(<App data={loadSampleData()} />)
    expect(document.documentElement.dataset.paper).toBe('A4')
    fireEvent.change(screen.getByRole('combobox', { name: 'Paper' }), { target: { value: 'A1' } })
    expect(document.documentElement.dataset.paper).toBe('A1')
    unmount()
    expect(document.documentElement).not.toHaveAttribute('data-paper')
  })
})
