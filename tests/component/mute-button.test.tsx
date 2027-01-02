import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  choose,
  listen,
  onSound,
  resetSound,
  soundGone,
  soundMuted,
  soundStarts,
  type Report,
} from '../../src/state/sound.ts'
import { Announcer } from '../../src/ui/announcer.tsx'
import { HeroCorner } from '../../src/universe/overlay/hero-corner.tsx'
import { MuteButton, muteByKey } from '../../src/universe/sound/mute-button.tsx'
import * as gate from '../../src/universe/sound/gate.ts'

// contracts/controls.md › The mute button, › `M` (FR-003, FR-004, FR-006).
beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('AudioContext', class {})
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  resetSound()
  // The first press has come, unless a test says otherwise.
  soundStarts()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
const button = () => screen.getByRole('button', { name: 'Mute' })

describe('the mute button', () => {
  test('keeps its name and says its state; a press mutes, the next one brings the sound back', async () => {
    render(<MuteButton />)
    expect(button()).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(button())
    expect(soundMuted()).toBe(true)
    expect(button()).toHaveAttribute('aria-pressed', 'true')
    await userEvent.keyboard('{Enter}')
    expect(soundMuted()).toBe(false)
    expect(button()).toHaveAttribute('aria-pressed', 'false')
  })

  test('its picture follows, and is not read out', () => {
    render(<MuteButton />)
    const waves = () => button().querySelector('svg')!.innerHTML
    expect(button().querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    const on = waves()
    act(() => choose(true))
    expect(waves()).not.toBe(on)
  })

  test('before the first press nothing can be heard: it waits, looks it, and a press starts the sound (D-165)', async () => {
    resetSound()
    const started = vi.fn()
    onSound(started)
    render(<MuteButton />)
    const picture = () => button().querySelector('path')!.getAttribute('d')
    const waiting = picture()
    expect(button()).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(button())
    // Chosen here, by this press: the gate may open the output.
    expect(started).toHaveBeenCalledWith(true)
    expect(soundMuted()).toBe(false)
    act(soundStarts)
    expect(button()).toHaveAttribute('aria-pressed', 'false')
    const playing = picture()
    act(() => choose(true))
    expect(new Set([waiting, playing, picture()]).size).toBe(3)
  })

  test('the gate knows it by its mark, so it makes no stamp', () => {
    render(<MuteButton />)
    expect(button().closest('[data-mutes]')).not.toBeNull()
  })

  test('a visitor who muted the site finds it muted', () => {
    localStorage.setItem('sp:muted', 'yes')
    render(<MuteButton />)
    expect(button()).toHaveAttribute('aria-pressed', 'true')
  })

  test('isn’t there without sound in the browser', () => {
    vi.stubGlobal('AudioContext', undefined)
    render(<MuteButton />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  test('over a picture with keys, a mouse press leaves the focus where it was', () => {
    const { rerender } = render(<MuteButton shortcut />)
    expect(fireEvent.mouseDown(button())).toBe(false)
    expect(button()).toHaveAttribute('aria-keyshortcuts', 'M')
    rerender(<MuteButton />)
    expect(fireEvent.mouseDown(button())).toBe(true)
    expect(button()).not.toHaveAttribute('aria-keyshortcuts')
  })

  test('when it goes away with the focus, the focus goes to the picture, or to Launch', () => {
    const { unmount } = render(
      <>
        <div className="hero-actions">
          <button>Launch</button>
        </div>
        <MuteButton />
      </>,
    )
    button().focus()
    act(soundGone)
    expect(screen.queryByRole('button', { name: 'Mute' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Launch' })).toHaveFocus()
    unmount()
    resetSound()
    render(
      <>
        <div id="flight-area" tabIndex={0} />
        <MuteButton shortcut />
      </>,
    )
    button().focus()
    act(soundGone)
    expect(document.getElementById('flight-area')).toHaveFocus()
  })

  test('when it goes away without the focus, nothing moves', () => {
    render(
      <>
        <input aria-label="Text" />
        <div className="hero-actions">
          <button>Launch</button>
        </div>
        <MuteButton />
      </>,
    )
    screen.getByLabelText('Text').focus()
    act(soundGone)
    expect(screen.getByLabelText('Text')).toHaveFocus()
  })
})

test('the hero’s corner tells the gate whether it can be seen (D-149)', () => {
  const seen = vi.spyOn(gate, 'buttonSeen')
  let tell: (entries: { isIntersecting: boolean }[]) => void = () => {}
  const disconnect = vi.fn()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: typeof tell) {
        tell = callback
      }
      observe() {}
      disconnect = disconnect
    },
  )
  const { unmount } = render(<HeroCorner />)
  tell([{ isIntersecting: false }, { isIntersecting: true }])
  expect(seen).toHaveBeenLastCalledWith(true)
  tell([{ isIntersecting: false }])
  expect(seen).toHaveBeenLastCalledWith(false)
  tell([{ isIntersecting: true }])
  unmount()
  expect(seen).toHaveBeenLastCalledWith(false)
  expect(disconnect).toHaveBeenCalled()
})

test('in the sky the hero’s place stays without its buttons, so the way back has no gap in the sound', () => {
  const { container, rerender } = render(<HeroCorner />)
  const place = container.firstElementChild
  rerender(<HeroCorner hidden />)
  expect(screen.queryByRole('button')).toBeNull()
  expect(container.firstElementChild).toBe(place)
})

describe('M', () => {
  const press = (init: KeyboardEventInit = {}) =>
    muteByKey(new KeyboardEvent('keydown', { key: 'm', ...init }))

  test('mutes and unmutes, and says so', async () => {
    render(<Announcer />)
    expect(press()).toBe(true)
    expect(soundMuted()).toBe(true)
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Sound off'))
    expect(press({ key: 'M' })).toBe(true)
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Sound on'))
  })

  test.each([
    { ctrlKey: true },
    { altKey: true },
    { metaKey: true },
    { repeat: true },
    { isComposing: true },
    { key: 'n' },
  ])('leaves %j to the browser', (init) => {
    expect(press(init)).toBe(false)
    expect(soundMuted()).toBe(false)
  })

  test('before the first press it starts the sound', () => {
    resetSound()
    expect(press()).toBe(true)
    expect(soundMuted()).toBe(false)
  })

  test('does nothing where there is no sound', () => {
    vi.stubGlobal('AudioContext', undefined)
    expect(press()).toBe(false)
  })
})

test('the landing page says that it is here, once; the turn to the sky isn’t an arrival', () => {
  const heard: Report[] = []
  listen((what) => heard.push(what))
  const { rerender, unmount } = render(<HeroCorner />)
  rerender(<HeroCorner hidden />)
  rerender(<HeroCorner />)
  expect(heard).toEqual(['arrived'])
  unmount()
  render(<HeroCorner />)
  expect(heard).toEqual(['arrived', 'arrived'])
})
