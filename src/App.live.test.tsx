import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { fakeBackend } from './test/fakeBackend'

/** The shared calendar (Phase 6): App with a live session on a fake backend. */
function renderLive() {
  const fake = fakeBackend()
  const onLockedOut = vi.fn()
  render(
    <App
      data={{ events: fake.rows.events, trainings: fake.rows.trainings, errors: [], isSample: false }}
      live={{
        backend: fake.backend,
        who: 'Sam',
        versions: fake.rows.versions,
        onChangeName: () => undefined,
        onLogOut: () => undefined,
        onLockedOut,
      }}
    />,
  )
  const arena = fake.rows.events.find((event) => event.title === 'Sample: Arena concert')
  if (!arena) throw new Error('The sample data has no Arena concert')
  return { ...fake, arena, onLockedOut }
}

const renameArena = () => {
  fireEvent.click(screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })[0]!)
  const dialog = screen.getByRole('dialog', { name: 'Edit event' })
  fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: Arena gig' } })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
}

describe('App on the shared calendar', () => {
  beforeEach(() => window.history.replaceState(null, '', '/?view=month&month=6'))

  it('saves each edit, and its undo, with the name and the version it last saw', async () => {
    const { backend, arena } = renderLive()
    expect(screen.getByText(/Every change is saved for the whole team/)).toBeInTheDocument()
    renameArena()
    expect(backend.write).toHaveBeenLastCalledWith({ entity: 'event', row: { ...arena, title: 'Sample: Arena gig' } }, 1, 'Sam')
    expect(await screen.findByText('All changes saved')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(backend.write).toHaveBeenCalledTimes(2))
    expect(backend.write).toHaveBeenLastCalledWith({ entity: 'event', row: arena }, 2, 'Sam')
  })

  it("shows someone else's change as it happens, and names them", async () => {
    const { backend, change, arena } = renderLive()
    backend.fetchRow.mockResolvedValueOnce({ target: { entity: 'event', row: { ...arena, impact: 'low', updated_by: 'Alex' } }, version: 2 })
    act(() => change('event', arena.id))
    expect(await screen.findByText('Alex changed Sample: Arena concert')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, low impact, TBC' })).toHaveLength(3)
  })

  it('says so and shows their version when someone else saved first', async () => {
    const { backend } = renderLive()
    backend.write.mockResolvedValueOnce({ ok: false, conflict: true, message: 'Someone else saved this first.' })
    renameArena()
    expect(
      await screen.findByText('Not saved: someone else changed Sample: Arena gig first. You now see their version.'),
    ).toBeInTheDocument()
    expect(backend.fetchAll).toHaveBeenCalledOnce()
    expect(screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  })

  it("doesn't save a drawer's old copy over a change someone else made while it was open (R6)", async () => {
    const { backend, change, arena } = renderLive()
    fireEvent.click(screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })[0]!)
    const dialog = screen.getByRole('dialog', { name: 'Edit event' })
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: Arena gig' } })
    backend.fetchRow.mockResolvedValueOnce({ target: { entity: 'event', row: { ...arena, impact: 'low', updated_by: 'Alex' } }, version: 2 })
    act(() => change('event', arena.id))
    expect(await screen.findByText('Alex changed Sample: Arena concert')).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(
      screen.getByText('Not saved: someone else changed Sample: Arena concert while it was open. You now see their version.'),
    ).toBeInTheDocument()
    expect(backend.write).not.toHaveBeenCalled()
    expect(screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, low impact, TBC' })).toHaveLength(3)
  })

  it("doesn't delete from a drawer whose row was changed meanwhile (R6)", async () => {
    const { backend, change, arena } = renderLive()
    fireEvent.click(screen.getAllByRole('button', { name: /^Sample: Arena concert/ })[0]!)
    backend.fetchRow.mockResolvedValueOnce({ target: { entity: 'event', row: { ...arena, impact: 'low', updated_by: 'Alex' } }, version: 2 })
    act(() => change('event', arena.id))
    await screen.findByText('Alex changed Sample: Arena concert')
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(backend.write).not.toHaveBeenCalled()
    expect(screen.getAllByRole('button', { name: /^Sample: Arena concert/ })).toHaveLength(3)
  })

  it("ignores Ctrl+Z while Can't reach the calendar is open (R6)", async () => {
    const { backend } = renderLive()
    backend.write.mockRejectedValueOnce(new Error('Failed to fetch'))
    backend.fetchAll.mockRejectedValueOnce(new Error('Failed to fetch'))
    renameArena()
    await screen.findByRole('alertdialog', { name: "Can't reach the calendar" })
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true })
    expect(backend.write).toHaveBeenCalledOnce()
  })

  it('goes back to the gate when a reload finds the login off the team list (R6)', async () => {
    const { backend, onLockedOut } = renderLive()
    backend.write.mockResolvedValueOnce({ ok: false, conflict: true, message: 'Someone else saved this first.' })
    backend.fetchAll.mockResolvedValueOnce({ events: [], trainings: [], versions: new Map(), errors: [] })
    backend.isTeam.mockResolvedValueOnce(false)
    renameArena()
    await waitFor(() => expect(onLockedOut).toHaveBeenCalledOnce())
  })

  it("blocks editing with Can't reach the calendar when a failed save can't reload, until Try again works", async () => {
    const { backend } = renderLive()
    backend.write.mockRejectedValueOnce(new Error('Failed to fetch'))
    backend.fetchAll.mockRejectedValueOnce(new Error('Failed to fetch'))
    renameArena()
    const dialog = await screen.findByRole('alertdialog', { name: "Can't reach the calendar" })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByText('All changes saved')).toBeInTheDocument()
  })

  it('asks to wait for saves before logging out', async () => {
    const { backend } = renderLive()
    backend.write.mockReturnValueOnce(new Promise(() => undefined))
    renameArena()
    expect(screen.getByText('Saving…')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(screen.getByText('Still saving. Log out once every change is saved.')).toBeInTheDocument()
  })

  it('lists recent changes on the Dashboard', async () => {
    const { backend } = renderLive()
    fireEvent.click(screen.getByRole('button', { name: /^Dashboard$/ }))
    expect(await screen.findByText('No changes yet.')).toBeInTheDocument()
    expect(backend.recentChanges).toHaveBeenCalledWith(30)
  })
})
