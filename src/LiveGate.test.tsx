import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { LiveGate } from './LiveGate'
import { fakeBackend } from './test/fakeBackend'

const WHO_KEY = 'hrc-dublin-2027.who'

describe('LiveGate', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/')
    window.localStorage.clear()
  })

  it('asks for the team password, says when it is wrong, then asks who is here and opens the calendar', async () => {
    const { backend } = fakeBackend()
    backend.hasSession.mockResolvedValueOnce(false)
    backend.signIn.mockResolvedValueOnce({ ok: false, message: 'That password is not right.' })
    render(<LiveGate backend={backend} />)
    const password = await screen.findByLabelText('Team password')
    fireEvent.change(password, { target: { value: 'guess' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('That password is not right.')
    fireEvent.change(password, { target: { value: 'right' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(backend.signIn).toHaveBeenLastCalledWith('right')
    expect(await screen.findByRole('heading', { name: "Who's here?" })).toBeInTheDocument()
    fireEvent.click(within(await screen.findByRole('list', { name: 'Names' })).getByRole('button', { name: 'Sam' }))
    expect(await screen.findByTestId('year-poster')).toBeInTheDocument()
    expect(screen.getByText('Sam')).toBeInTheDocument()
    expect(window.localStorage.getItem(WHO_KEY)).toBe('Sam')
  })

  it('opens straight away for a logged-in session with a remembered name', async () => {
    window.localStorage.setItem(WHO_KEY, 'Alex')
    const { backend } = fakeBackend()
    render(<LiveGate backend={backend} />)
    expect(await screen.findByTestId('year-poster')).toBeInTheDocument()
    expect(screen.getByText('Alex')).toBeInTheDocument()
    expect(screen.getByText('All changes saved')).toBeInTheDocument()
  })

  it('stops when the login is not on the team list', async () => {
    const { backend } = fakeBackend()
    backend.isTeam.mockResolvedValueOnce(false)
    render(<LiveGate backend={backend} />)
    expect(await screen.findByRole('heading', { name: 'Not on the team list' })).toBeInTheDocument()
    expect(backend.fetchAll).not.toHaveBeenCalled()
  })

  it('offers Try again when the rows cannot be read', async () => {
    window.localStorage.setItem(WHO_KEY, 'Alex')
    const { backend } = fakeBackend()
    backend.fetchAll.mockRejectedValueOnce(new Error('Failed to fetch'))
    render(<LiveGate backend={backend} />)
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't read the calendar: Failed to fetch")
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByTestId('year-poster')).toBeInTheDocument()
  })

  it('changes the name from the app bar without closing the calendar', async () => {
    window.localStorage.setItem(WHO_KEY, 'Alex')
    const { backend } = fakeBackend()
    render(<LiveGate backend={backend} />)
    fireEvent.click(await screen.findByRole('button', { name: "Who's here?" }))
    const dialog = screen.getByRole('dialog', { name: "Who's here?" })
    fireEvent.click(within(await within(dialog).findByRole('list', { name: 'Names' })).getByRole('button', { name: 'Sam' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText('Sam')).toBeInTheDocument()
    expect(window.localStorage.getItem(WHO_KEY)).toBe('Sam')
    expect(backend.fetchAll).toHaveBeenCalledOnce()
  })

  it('stays logged out when a name added before the log-out comes back after it (R6)', async () => {
    window.localStorage.setItem(WHO_KEY, 'Alex')
    const { backend, signOutElsewhere } = fakeBackend()
    let added: (name: string) => void = () => undefined
    backend.addStaffName.mockReturnValueOnce(new Promise((resolve) => (added = resolve)))
    render(<LiveGate backend={backend} />)
    fireEvent.click(await screen.findByRole('button', { name: "Who's here?" }))
    const dialog = screen.getByRole('dialog', { name: "Who's here?" })
    fireEvent.change(within(dialog).getByLabelText('Not on the list? Add your name'), { target: { value: 'Robin' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add my name' }))
    signOutElsewhere()
    expect(await screen.findByLabelText('Team password')).toBeInTheDocument()
    added('Robin')
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(screen.getByLabelText('Team password')).toBeInTheDocument()
    expect(screen.queryByTestId('year-poster')).not.toBeInTheDocument()
    expect(window.localStorage.getItem(WHO_KEY)).toBeNull()
  })

  it("doesn't open the calendar from a read that finishes after a log-out (R6)", async () => {
    window.localStorage.setItem(WHO_KEY, 'Alex')
    const { backend, rows, signOutElsewhere } = fakeBackend()
    let read: (value: typeof rows) => void = () => undefined
    backend.fetchAll.mockReturnValueOnce(new Promise((resolve) => (read = resolve)))
    render(<LiveGate backend={backend} />)
    await waitFor(() => expect(backend.fetchAll).toHaveBeenCalledOnce())
    signOutElsewhere()
    expect(await screen.findByLabelText('Team password')).toBeInTheDocument()
    read(rows)
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(screen.getByLabelText('Team password')).toBeInTheDocument()
  })

  it('shows Not on the team list when the open calendar finds its login taken off the list (R6)', async () => {
    window.localStorage.setItem(WHO_KEY, 'Alex')
    const { backend } = fakeBackend()
    render(<LiveGate backend={backend} />)
    await screen.findByTestId('year-poster')
    window.history.replaceState(null, '', '/?view=month&month=6')
    backend.write.mockResolvedValueOnce({ ok: false, conflict: true, message: 'Someone else saved this first.' })
    backend.fetchAll.mockResolvedValueOnce({ events: [], trainings: [], versions: new Map(), errors: [] })
    backend.isTeam.mockResolvedValueOnce(false)
    fireEvent.click(screen.getAllByRole('button', { name: /^Sample: Arena concert/ })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByRole('heading', { name: 'Not on the team list' })).toBeInTheDocument()
  })

  it('goes back to the password, forgetting the name, on Log out or when the session ends elsewhere', async () => {
    window.localStorage.setItem(WHO_KEY, 'Alex')
    const { backend, signOutElsewhere } = fakeBackend()
    render(<LiveGate backend={backend} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Log out' }))
    expect(await screen.findByLabelText('Team password')).toBeInTheDocument()
    expect(backend.signOut).toHaveBeenCalledOnce()
    expect(window.localStorage.getItem(WHO_KEY)).toBeNull()

    window.localStorage.setItem(WHO_KEY, 'Alex')
    fireEvent.change(screen.getByLabelText('Team password'), { target: { value: 'right' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByTestId('year-poster')).toBeInTheDocument()
    signOutElsewhere()
    expect(await screen.findByLabelText('Team password')).toBeInTheDocument()
    expect(window.localStorage.getItem(WHO_KEY)).toBeNull()
  })
})
