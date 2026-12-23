import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { BoostButton, CameraButton, FlightHint } from '../../src/universe/system/hud/controls.tsx'

// contracts/flight-dom.md › HUD bar (Camera), Phone controls (Boost), Hint; D-073, D-074.
afterEach(() => cleanup())

describe('CameraButton', () => {
  test('its name says the current view, and a press asks for the next', async () => {
    const user = userEvent.setup()
    const onNext = vi.fn()
    const { rerender } = render(<CameraButton view="high" onNext={onNext} />)
    const button = screen.getByRole('button', { name: 'Camera: high chase. Change view' })
    expect(button).toHaveAttribute('aria-keyshortcuts', 'C')
    await user.click(button)
    expect(onNext).toHaveBeenCalledOnce()
    rerender(<CameraButton view="top" onNext={onNext} />)
    expect(screen.getByRole('button', { name: 'Camera: top-down. Change view' })).toBeVisible()
  })
})

describe('BoostButton', () => {
  test('pressed while held, with its own pointer', () => {
    const onChange = vi.fn()
    render(<BoostButton onChange={onChange} />)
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
    render(<BoostButton onChange={onChange} />)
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
    expect(container).toHaveTextContent('Hold a finger on the sky to steer · Boost · Land')
    expect(container.querySelector('.flight-hint')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('BoostButton with two sources', () => {
  test('a finger keeps it on when focus moves away (a second finger steering)', () => {
    const onChange = vi.fn()
    render(<BoostButton onChange={onChange} />)
    const boost = screen.getByRole('button', { name: 'Boost' })
    fireEvent.pointerDown(boost, { pointerId: 3 })
    fireEvent.blur(boost)
    expect(boost).toHaveAttribute('aria-pressed', 'true')
    fireEvent.pointerUp(boost, { pointerId: 3 })
    expect(boost).toHaveAttribute('aria-pressed', 'false')
  })

  test('unmounting while held lets go', () => {
    const onChange = vi.fn()
    const { unmount } = render(<BoostButton onChange={onChange} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Boost' }), { pointerId: 4 })
    unmount()
    expect(onChange).toHaveBeenLastCalledWith(false)
  })
})
