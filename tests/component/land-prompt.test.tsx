import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { LandPrompt } from '../../src/universe/system/hud/land-prompt.tsx'

// contracts/flight-dom.md › Land prompt and Phone controls.
afterEach(() => cleanup())

describe('LandPrompt', () => {
  const dest = { id: '/projects/two', name: '[Project 2]' }

  test('laptop: the name with "E to land"', () => {
    const { container } = render(<LandPrompt dest={dest} coarse={false} onLand={() => {}} />)
    const prompt = container.querySelector('.land-prompt')
    expect(prompt).toHaveAttribute('data-dest', '/projects/two')
    expect(prompt).toHaveTextContent('[Project 2] · E to land')
    expect(screen.queryByRole('button', { name: 'Land' })).toBeNull()
  })

  test('phone: the name with a Land button that lands', async () => {
    const user = userEvent.setup()
    const onLand = vi.fn()
    render(<LandPrompt dest={dest} coarse onLand={onLand} />)
    await user.click(screen.getByRole('button', { name: 'Land' }))
    expect(onLand).toHaveBeenCalledWith('/projects/two')
  })

  test('nothing when no destination is in range', () => {
    const { container } = render(<LandPrompt dest={null} coarse={false} onLand={() => {}} />)
    expect(container.querySelector('.land-prompt')).toBeNull()
  })
})
