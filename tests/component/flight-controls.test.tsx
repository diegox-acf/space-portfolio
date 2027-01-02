import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { BoostButton, FlightHint } from '../../src/universe/system/hud/controls.tsx'

// contracts/flight-dom.md › Phone controls (Boost), Hint; D-074.
afterEach(() => cleanup())

describe('BoostButton', () => {
  test('pressed while held, with its own pointer', () => {
    const onChange = vi.fn()
    render(<BoostButton live onChange={onChange} />)
    const boost = screen.getByRole('button', { name: 'Boost' })
    expect(boost).toHaveAttribute('aria-pressed', 'false')
    expect(boost.className).toContain('boost')
    fireEvent.pointerDown(boost, { pointerId: 2 })
    expect(boost).toHaveAttribute('aria-pressed', 'true')
    expect(onChange).toHaveBeenLastCalledWith(true)
    fireEvent.pointerUp(boost, { pointerId: 2 })
    expect(boost).toHaveAttribute('aria-pressed', 'false')
    expect(onChange).toHaveBeenLastCalledWith(false)
  })

  test('held from the keyboard with Space', () => {
    const onChange = vi.fn()
    render(<BoostButton live onChange={onChange} />)
    const boost = screen.getByRole('button', { name: 'Boost' })
    fireEvent.keyDown(boost, { key: ' ' })
    expect(onChange).toHaveBeenLastCalledWith(true)
    fireEvent.keyUp(boost, { key: ' ' })
    expect(onChange).toHaveBeenLastCalledWith(false)
  })
})

describe('FlightHint', () => {
  test('the laptop and the phone text', () => {
    const { rerender, container } = render(<FlightHint coarse={false} />)
    expect(container).toHaveTextContent(
      'W A S D fly · Shift boost · F autopilot · E land · C camera',
    )
    rerender(<FlightHint coarse />)
    expect(container).toHaveTextContent('Steer with the joystick, or tap Autopilot')
    expect(container.querySelector('.flight-hint')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('BoostButton with two sources', () => {
  test('a finger keeps it on when focus moves away (a second finger steering)', () => {
    const onChange = vi.fn()
    render(<BoostButton live onChange={onChange} />)
    const boost = screen.getByRole('button', { name: 'Boost' })
    fireEvent.pointerDown(boost, { pointerId: 3 })
    fireEvent.blur(boost)
    expect(boost).toHaveAttribute('aria-pressed', 'true')
    fireEvent.pointerUp(boost, { pointerId: 3 })
    expect(boost).toHaveAttribute('aria-pressed', 'false')
  })

  test('switched off it lets go, and what still holds it has to press again (FL13)', () => {
    const onChange = vi.fn()
    const { rerender } = render(<BoostButton live onChange={onChange} />)
    const boost = screen.getByRole('button', { name: 'Boost' })
    fireEvent.pointerDown(boost, { pointerId: 5 })
    rerender(<BoostButton live={false} onChange={onChange} />)
    expect(onChange).toHaveBeenLastCalledWith(false)
    expect(boost).toHaveAttribute('aria-pressed', 'false')
    fireEvent.pointerDown(boost, { pointerId: 6 })
    rerender(<BoostButton live onChange={onChange} />)
    fireEvent.keyDown(boost, { key: ' ', repeat: true })
    fireEvent.pointerUp(boost, { pointerId: 5 })
    expect(onChange).toHaveBeenCalledTimes(2)
    fireEvent.pointerDown(boost, { pointerId: 5 })
    expect(onChange).toHaveBeenLastCalledWith(true)
  })

  test('unmounting while held lets go', () => {
    const onChange = vi.fn()
    const { unmount } = render(<BoostButton live onChange={onChange} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Boost' }), { pointerId: 4 })
    unmount()
    expect(onChange).toHaveBeenLastCalledWith(false)
  })
})
