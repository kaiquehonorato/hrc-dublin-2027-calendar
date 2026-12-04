import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { fakeBackend } from '../test/fakeBackend'
import { WhoPicker } from './WhoPicker'

describe('WhoPicker', () => {
  it('lists the names it could read and says how many it skipped (R6, CLAUDE.md rule 7)', async () => {
    const { backend } = fakeBackend()
    backend.staffNames.mockResolvedValueOnce({ names: ['Alex'], skipped: 2 })
    render(<WhoPicker backend={backend} onPick={() => undefined} />)
    const list = await screen.findByRole('list', { name: 'Names' })
    expect(within(list).getAllByRole('button').map((button) => button.textContent)).toEqual(['Alex'])
    expect(screen.getByRole('alert')).toHaveTextContent("2 names couldn't be read and are not listed.")
  })
})
