import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { loadSampleData } from '../data/loadData'
import { draftFromTraining, newTrainingDraft } from '../domain/trainingForm'
import type { Training } from '../domain/types'
import { TrainingDrawer } from './TrainingDrawer'

const { events, trainings } = loadSampleData()
const BRIEFING = trainings.find((training) => training.title === 'Sample: Management briefing') as Training

function renderDrawer(overrides: Partial<Parameters<typeof TrainingDrawer>[0]> = {}) {
  const props = {
    heading: 'Edit training',
    initial: draftFromTraining(BRIEFING),
    base: BRIEFING,
    events,
    trainings,
    onSave: vi.fn(),
    onDelete: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }
  const view = render(<TrainingDrawer {...props} />)
  return { ...props, rerender: (next: Partial<typeof props>) => view.rerender(<TrainingDrawer {...props} {...next} />) }
}

describe('TrainingDrawer', () => {
  it('opens as a dialog named by its heading, with the title field focused', () => {
    renderDrawer()
    expect(screen.getByRole('dialog', { name: 'Edit training' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveFocus()
  })

  it('warns of the clash on the briefing day and offers quieter days in order', () => {
    renderDrawer()
    const status = screen.getByRole('status')
    expect(within(status).getByText('Peak day (Sample: Arena concert). Staff will be busy.')).toBeInTheDocument()
    const offered = within(status)
      .getAllByRole('button')
      .map((button) => button.textContent)
    expect(offered).toEqual(['Thu 10 Jun', 'Wed 9 Jun', 'Tue 15 Jun'])
  })

  it('moves the session to a suggested day, and the warning goes', () => {
    renderDrawer()
    fireEvent.click(within(screen.getByRole('status')).getByRole('button', { name: 'Thu 10 Jun' }))
    expect(screen.getByLabelText('Date')).toHaveValue('2027-06-10')
    expect(screen.queryByText('Peak day (Sample: Arena concert). Staff will be busy.')).not.toBeInTheDocument()
  })

  it('drops the warning when the session is cancelled', () => {
    renderDrawer()
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'cancelled' } })
    expect(screen.queryByText(/Staff will be busy/)).not.toBeInTheDocument()
  })

  it('saves the edited session', () => {
    const props = renderDrawer()
    fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: Management refresher' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(props.onSave).toHaveBeenCalledWith(
      { ...BRIEFING, title: 'Sample: Management refresher' },
      { ...draftFromTraining(BRIEFING), title: 'Sample: Management refresher' },
    )
  })

  it('names the blank fields and does not save', () => {
    const props = renderDrawer()
    fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), { target: { value: ' ' } })
    fireEvent.change(screen.getByRole('textbox', { name: 'Trainer' }), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Check Title, Trainer.')
    expect(props.onSave).not.toHaveBeenCalled()
  })

  it('has no Delete for a new session', () => {
    renderDrawer({ heading: 'New training', initial: newTrainingDraft('2027-06-01'), base: { id: 'new-id' }, onDelete: undefined })
    expect(screen.getByRole('dialog', { name: 'New training' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
  })

  it('shows a conflict over the form, with the draft it brings (Phase 8)', () => {
    const props = renderDrawer()
    const draft = { ...draftFromTraining(BRIEFING), trainer: 'Sample: Other trainer' }
    props.rerender({ conflict: { message: 'Not saved: someone else changed Sample: Management briefing while it was open.', draft } })
    expect(screen.getAllByRole('alert')[0]).toHaveTextContent('Not saved: someone else changed Sample: Management briefing')
    expect(screen.getByRole('textbox', { name: 'Trainer' })).toHaveValue('Sample: Other trainer')
  })
})
