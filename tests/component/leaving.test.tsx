import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { journeyStore } from '../../src/state/journey-store.ts'
import { announce } from '../../src/ui/announcer.tsx'
import { Leaving } from '../../src/universe/system/hud/leaving.tsx'
import { showLeaving } from '../../src/universe/system/runtime.ts'

// The way through the heliopause (feature 011, FR-004; contracts/way-through.md › What shows).
vi.mock('../../src/ui/announcer.tsx', () => ({ announce: vi.fn() }))

const show = (dots: number | null) => act(() => showLeaving({ words: true, dots, stretch: 0 }))
const outside = (now: 'through' | 'lost' | null) =>
  act(() => journeyStore().setState({ outside: now }))

beforeEach(() => {
  journeyStore().setState({ outside: null })
  vi.mocked(announce).mockClear()
})
afterEach(() => cleanup())

describe('Leaving', () => {
  test('nothing until the ship is on its way', () => {
    const { container } = render(<Leaving />)
    expect(container).toBeEmptyDOMElement()
  })

  test('the words and nine dots, the middle one a ring, filling up; hidden from assistive technology', () => {
    const { container } = render(<Leaving />)
    show(5)
    const words = container.querySelector('.leaving')!
    expect(words).toHaveTextContent('leaving the heliopause…')
    expect(words).toHaveAttribute('aria-hidden', 'true')
    const dots = [...words.querySelectorAll('i')]
    expect(dots).toHaveLength(9)
    expect(dots.map((d) => d.hasAttribute('data-zero')).indexOf(true)).toBe(4)
    expect(dots.map((d) => d.hasAttribute('data-full'))).toEqual(
      Array.from({ length: 9 }, (_, i) => i < 5),
    )
  })

  test('off the course: both gone, and nothing was announced', () => {
    const { container } = render(<Leaving />)
    show(3)
    act(() => showLeaving(null))
    expect(container).toBeEmptyDOMElement()
    expect(announce).not.toHaveBeenCalled()
  })

  test('through: the words without the dots, announced once each time', () => {
    const { container } = render(<Leaving />)
    show(8)
    outside('through')
    show(null)
    expect(container.querySelector('.leaving')).toHaveTextContent('leaving the heliopause…')
    expect(container.querySelectorAll('i')).toHaveLength(0)
    expect(announce).toHaveBeenCalledExactlyOnceWith('Leaving the heliopause')
    outside(null)
    outside('through')
    expect(announce).toHaveBeenCalledTimes(2)
  })

  test('lost beside the planet, nothing is left, also when the ship may land after all', () => {
    render(<Leaving />)
    outside('lost')
    outside('through')
    expect(announce).not.toHaveBeenCalled()
  })
})
