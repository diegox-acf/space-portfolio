import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { LandPrompt } from '../../src/universe/system/hud/land-prompt.tsx'

// contracts/flight-dom.md › Land prompt and Phone controls.
afterEach(() => cleanup())

describe('LandPrompt', () => {
  const dest = { id: '/projects/two', name: '[Project 2]' }
  const props = {
    dest: null,
    offer: null,
    coarse: false,
    onLand: () => {},
    onWarp: () => {},
    onLeft: () => {},
  } as const

  test('laptop: the name with a "Land (E)" button that lands (D-083)', async () => {
    const user = userEvent.setup()
    const onLand = vi.fn()
    const { container } = render(<LandPrompt {...props} dest={dest} onLand={onLand} />)
    const prompt = container.querySelector('.land-prompt')
    expect(prompt).toHaveAttribute('data-dest', '/projects/two')
    expect(prompt).toHaveTextContent('[Project 2] · Land (E)')
    const land = screen.getByRole('button', { name: 'Land (E)' })
    expect(land).toHaveAttribute('aria-keyshortcuts', 'E')
    expect(land).toHaveAccessibleDescription('[Project 2]')
    await user.click(land)
    expect(onLand).toHaveBeenCalledWith('/projects/two')
  })

  test('phone: the name with a Land button that lands', async () => {
    const user = userEvent.setup()
    const onLand = vi.fn()
    render(<LandPrompt {...props} dest={dest} coarse onLand={onLand} />)
    await user.click(screen.getByRole('button', { name: 'Land' }))
    expect(onLand).toHaveBeenCalledWith('/projects/two')
  })

  test('nothing when no destination is in range', () => {
    const { container } = render(<LandPrompt {...props} />)
    expect(container.querySelector('.land-prompt')).toBeNull()
  })

  // Feature 006, trip.md › Prompts.
  test.each([
    ['far', 'The black hole · Warp (E)', 'Warp (E)'],
    ['home', 'The solar system · Warp home (E)', 'Warp home (E)'],
  ] as const)('near an edge: the warp %s', async (offer, text, name) => {
    const user = userEvent.setup()
    const onWarp = vi.fn()
    const { container, rerender } = render(<LandPrompt {...props} offer={offer} onWarp={onWarp} />)
    const prompt = container.querySelector('.land-prompt')
    expect(prompt).toHaveAttribute('data-offer', offer)
    expect(prompt).toHaveTextContent(text)
    await user.click(screen.getByRole('button', { name }))
    expect(onWarp).toHaveBeenCalledOnce()
    rerender(<LandPrompt {...props} coarse offer={offer} onWarp={onWarp} />)
    await user.click(screen.getByRole('button', { name: 'Warp' }))
    expect(onWarp).toHaveBeenCalledTimes(2)
  })

  test('gone while its button has the focus: it says so, once (never lost to the page)', () => {
    const onLeft = vi.fn()
    const { rerender } = render(<LandPrompt {...props} offer="far" onLeft={onLeft} />)
    rerender(<LandPrompt {...props} onLeft={onLeft} />)
    expect(onLeft).not.toHaveBeenCalled()
    rerender(<LandPrompt {...props} offer="far" onLeft={onLeft} />)
    screen.getByRole('button').focus()
    rerender(<LandPrompt {...props} onLeft={onLeft} />)
    expect(onLeft).toHaveBeenCalledOnce()
  })

  test('a destination in range comes first', () => {
    const { container } = render(<LandPrompt {...props} dest={dest} offer="far" />)
    expect(container.querySelector('.land-prompt')).not.toHaveAttribute('data-offer')
    expect(screen.getByRole('button', { name: 'Land (E)' })).toBeVisible()
  })
})
