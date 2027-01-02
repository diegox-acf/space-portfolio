'use client'

// Mute (feature 010, contracts/controls.md; D-147): the round speaker button of the landing page, the
// flight and the sky, and the key `M` where the picture or a card has the focus.
import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  choose,
  hear,
  soundAvailable,
  soundMuted,
  soundStarted,
  useMuted,
  useSoundAvailable,
  useSoundStarted,
} from '../../state/sound.ts'
import { announce } from '../../ui/announcer.tsx'
import { buttonSeen } from './gate.ts'

const SPEAKER = 'M4 9.5v5h3.5l4.5 4v-13l-4.5 4z'
const WAVES = 'M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11'
const CROSS = 'M16 9.5l5 5m0-5l-5 5'
/** Three dots: it waits for the first press. */
const DOTS = 'M15.5 12h.01M18.5 12h.01M21.5 12h.01'

/** Nothing is heard: muted, or the first press hasn't come. A press then turns the sound on (D-165). */
const silent = () => soundMuted() || !soundStarted()

/** Where the focus goes when the button is gone: the picture, or the hero's first button. */
const INSTEAD = ['#flight-area', '#sky-area', '.hero-actions :is(a, button)']

/** No sound after all, and the control had the focus: the first of `places` gets it (WCAG 2.4.3). */
export function useFocusMoves(available: boolean, places: readonly string[]) {
  const focused = useRef(false)
  useEffect(() => {
    if (available || !focused.current) return
    focused.current = false
    for (const place of places) {
      const element = document.querySelector<HTMLElement>(place)
      if (element) return element.focus({ preventScroll: true })
    }
  }, [available, places])
  return {
    onFocus: () => void (focused.current = true),
    onBlur: () => void (focused.current = false),
  }
}

export interface MuteButtonProps {
  tabIndex?: number | undefined
  /** Over a picture that has keys: `M` works there, and a mouse press leaves the focus on it. */
  shortcut?: boolean
}

export function MuteButton({ tabIndex, shortcut }: MuteButtonProps) {
  const muted = useMuted()
  const started = useSoundStarted()
  const available = useSoundAvailable()
  const focus = useFocusMoves(available, INSTEAD)
  if (!available) return null
  return (
    <button
      type="button"
      className="mute-button"
      // The gate makes no stamp for it (gate.ts).
      data-mutes=""
      tabIndex={tabIndex}
      aria-label="Mute"
      aria-pressed={muted || !started}
      aria-keyshortcuts={shortcut ? 'M' : undefined}
      onMouseDown={(event) => {
        if (shortcut) event.preventDefault()
      }}
      {...focus}
      onClick={() => choose(!silent())}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={SPEAKER + (muted ? CROSS : started ? WAVES : DOTS)} />
      </svg>
    </button>
  )
}

/**
 * On the landing page the sound follows it: out of view, silent (D-149). While the picture turns to the
 * sky or back, the sky's bar has the button and this is only its empty place: coming after the turn, it
 * would cut the sound for a moment.
 */
export function HeroMute({ hidden = false }: { hidden?: boolean }) {
  const place = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const watch = new IntersectionObserver((entries) => buttonSeen(entries.at(-1)!.isIntersecting))
    watch.observe(place.current!)
    hear('arrived')
    return () => {
      watch.disconnect()
      buttonSeen(false)
    }
  }, [])
  return (
    <span ref={place} className="hero-mute">
      {hidden ? null : <MuteButton />}
    </span>
  )
}

const FIELDS = 'input, textarea, select'

/** `M` mutes and unmutes: true when it did. Not in a field, held down or with another key. */
export function muteByKey(event: KeyboardEvent | ReactKeyboardEvent): boolean {
  const { key, repeat, altKey, ctrlKey, metaKey, target } = event
  if (key.toLowerCase() !== 'm' || repeat || altKey || ctrlKey || metaKey) return false
  if (('nativeEvent' in event ? event.nativeEvent : event).isComposing) return false
  if (!soundAvailable() || (target instanceof Element && target.closest(FIELDS))) return false
  choose(!silent())
  announce(soundMuted() ? 'Sound off' : 'Sound on')
  return true
}
