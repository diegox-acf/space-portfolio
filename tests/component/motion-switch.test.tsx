import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { MOTION_KEY } from '../../src/plain/boot-script.ts'
import { MotionSwitch } from '../../src/plain/motion-switch.tsx'

// FR-017, D-054: one checkbox with role="switch", "Always reduce motion".
afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  document.documentElement.removeAttribute('data-motion')
})

describe('MotionSwitch', () => {
  test('is one labelled switch, off by default (follow my system)', () => {
    render(<MotionSwitch />)
    const control = screen.getByRole('switch', { name: 'Always reduce motion' })
    expect(control).not.toBeChecked()
    expect(screen.getAllByRole('switch')).toHaveLength(1)
  })

  test('starts on when "always reduce" was saved (the boot script applied it)', () => {
    localStorage.setItem(MOTION_KEY, 'reduce')
    document.documentElement.dataset.motion = 'reduce'
    render(<MotionSwitch />)
    expect(screen.getByRole('switch', { name: 'Always reduce motion' })).toBeChecked()
  })

  test('the keyboard turns it on: data-motion is set at once and the choice is saved', async () => {
    const user = userEvent.setup()
    render(<MotionSwitch />)
    const control = screen.getByRole('switch', { name: 'Always reduce motion' })
    await user.tab()
    expect(control).toHaveFocus()
    await user.keyboard(' ')
    expect(control).toBeChecked()
    expect(document.documentElement.dataset.motion).toBe('reduce')
    expect(localStorage.getItem(MOTION_KEY)).toBe('reduce')
  })

  test('turning it off follows the system again', async () => {
    const user = userEvent.setup()
    localStorage.setItem(MOTION_KEY, 'reduce')
    document.documentElement.dataset.motion = 'reduce'
    render(<MotionSwitch />)
    await user.click(screen.getByRole('switch', { name: 'Always reduce motion' }))
    expect(document.documentElement.hasAttribute('data-motion')).toBe(false)
    expect(localStorage.getItem(MOTION_KEY)).toBeNull()
  })

  test('two switches on a page stay in step', async () => {
    const user = userEvent.setup()
    render(
      <>
        <MotionSwitch />
        <MotionSwitch />
      </>,
    )
    const [first, second] = screen.getAllByRole('switch')
    await user.click(first!)
    expect(second).toBeChecked()
  })

  test('with storage blocked it still works on this page', async () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    const user = userEvent.setup()
    render(<MotionSwitch />)
    const control = screen.getByRole('switch', { name: 'Always reduce motion' })
    await user.click(control)
    expect(control).toBeChecked()
    expect(document.documentElement.dataset.motion).toBe('reduce')
  })

  describe("the page's HTML is there before its code", () => {
    /** The written page, with nobody listening yet. */
    const written = () => {
      const container = document.body.appendChild(document.createElement('div'))
      container.innerHTML = renderToString(<MotionSwitch />)
      return container
    }
    const control = () => screen.getByRole('switch', { name: 'Always reduce motion' })

    test('a click made by then is applied and saved', () => {
      const container = written()
      control().click()
      expect(document.documentElement.hasAttribute('data-motion')).toBe(false)
      render(<MotionSwitch />, { container, hydrate: true })
      expect(control()).toBeChecked()
      expect(document.documentElement.dataset.motion).toBe('reduce')
      expect(localStorage.getItem(MOTION_KEY)).toBe('reduce')
    })

    test('without a click the saved choice stays, and nothing is saved', () => {
      localStorage.setItem(MOTION_KEY, 'reduce')
      document.documentElement.dataset.motion = 'reduce'
      const save = vi.spyOn(Storage.prototype, 'setItem')
      const container = written()
      render(<MotionSwitch />, { container, hydrate: true })
      expect(control()).toBeChecked()
      expect(document.documentElement.dataset.motion).toBe('reduce')
      expect(save).not.toHaveBeenCalled()
    })
  })
})
