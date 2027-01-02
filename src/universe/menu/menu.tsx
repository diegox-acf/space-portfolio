'use client'

// The one menu of the landing page, the flight and the sky (feature 013, contracts/menu.md; D-171): a
// round button in the bar, and what it opens: a sheet from the bottom on a phone, a panel under the
// button on a laptop. Each screen hands in its own entries (entries.tsx).
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import { inFlight, journeyStore, useJourney } from '../../state/journey-store.ts'
import { pointerStore } from '../../state/pointer-store.ts'
import { useTerminal } from '../../state/terminal-store.ts'
import { MenuIcon } from './icon.tsx'
import './menu.css'

const PANEL = 'menu'
const focus = (element: HTMLElement | null | undefined) => element?.focus({ preventScroll: true })
/** There is one at a time, in the bar of the screen that shows. */
const menuButton = () => document.querySelector<HTMLElement>('.menu-button')

/** What Tab stops at in the open menu, its close button left out. */
const entriesOf = (panel: Element | null) => [
  ...(panel?.querySelectorAll<HTMLElement>(
    '.menu-entries :is(button, a[href], input):not(:disabled)',
  ) ?? []),
]
/** Where the focus comes in from a card: the menu's last entry, or its button (ME13). */
export const menuStop = (back: boolean): HTMLElement | null =>
  (back && entriesOf(document.getElementById(PANEL)).at(-1)) ||
  document.querySelector<HTMLElement>('.menu-button:enabled')

export interface MenuControl {
  open: boolean
  toggle: () => void
  close: () => void
}

/**
 * Open until the visitor closes it, or until something else begins: a trip, a landing, a chosen
 * destination, the autopilot's list, another page or the terminal. The autopilot letting go doesn't.
 */
export function useMenu(): MenuControl {
  // The sky's bar is there from the turn to it on.
  const place = useJourney(({ phase, turn }) =>
    inFlight(phase) ? 'flight' : phase === 'turning' && turn === 'in' ? 'sky' : phase,
  )
  const target = useJourney((state) => state.autopilot.target)
  const list = useJourney((state) => state.autopilot.open)
  const paused = useTerminal((state) => state.paused)
  const [open, setOpen] = useState(false)
  const [was, setWas] = useState({ place, target })
  if (was.place !== place || was.target !== target) {
    setWas({ place, target })
    if (was.place !== place || target) setOpen(false)
  }
  if (open && (list || paused)) setOpen(false)

  const close = useCallback(() => {
    // First, for what comes next may remember who had the focus, as the terminal does (ME10).
    focus(document.getElementById('land-title') ?? menuButton())
    setOpen(false)
  }, [])
  const toggle = () => {
    if (open) return close()
    const { autopilot, toggleAutopilot } = journeyStore().getState()
    if (autopilot.open) toggleAutopilot(false)
    setOpen(true)
  }
  return { open, toggle, close }
}

const Close = createContext(() => {})
/** For an entry that leads somewhere: the menu closes first (ME8). */
export const useCloseMenu = () => useContext(Close)

export interface MenuProps {
  menu: MenuControl
  disabled?: boolean
  /** A card is open: Tab past either end of the menu goes to it (ME13). */
  onLeave?: ((back: boolean) => void) | undefined
  children: ReactNode
}

export function Menu({ menu, disabled, onLeave, children }: MenuProps) {
  const { open, toggle, close } = menu
  // The terminal's files are on their way: the entry that asked for them is gone.
  const busy = useTerminal((state) => state.phase === 'loading')
  const leave = (event: ReactKeyboardEvent, ends: boolean) => {
    if (event.key !== 'Tab' || !onLeave || !ends) return
    event.preventDefault()
    onLeave(event.shiftKey)
  }
  return (
    <>
      <button
        type="button"
        className="round-button menu-button"
        disabled={disabled}
        aria-label="Menu"
        aria-expanded={open}
        aria-controls={open ? PANEL : undefined}
        aria-busy={busy || undefined}
        onClick={toggle}
        onKeyDown={(event) => leave(event, event.shiftKey || !open)}
      >
        <MenuIcon name="menu" />
      </button>
      {open && (
        <Close value={close}>
          {/* Takes the press beside the menu, so it closes the menu and does nothing else (ME9). */}
          <div className="menu-shade" aria-hidden="true" onClick={close} />
          <Panel onClose={close} onKeyDown={leave}>
            {children}
          </Panel>
        </Close>
      )}
    </>
  )
}

function Panel({
  onClose,
  onKeyDown,
  children,
}: {
  onClose: () => void
  onKeyDown: (event: ReactKeyboardEvent, ends: boolean) => void
  children: ReactNode
}) {
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    entriesOf(panel.current)[0]?.focus()
    // It comes and goes under a still mouse.
    const look = () => pointerStore().getState().look()
    look()
    return look
  }, [])

  // Closed by something else with the focus still in it: back to the picture (WCAG 2.4.3).
  useLayoutEffect(() => {
    const element = panel.current!
    return () => {
      if (element.contains(document.activeElement))
        focus(document.querySelector<HTMLElement>('#flight-area, #sky-area') ?? menuButton())
    }
  }, [])

  // Before everybody else who hears Esc: only the next one takes off or leads home (ME9).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return
      event.preventDefault()
      onClose()
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [onClose])

  return (
    <section
      ref={panel}
      id={PANEL}
      className="menu"
      aria-labelledby="menu-title"
      onKeyDown={(event) =>
        onKeyDown(event, !event.shiftKey && event.target === entriesOf(panel.current).at(-1))
      }
    >
      <div className="menu-head">
        <h2 id="menu-title">Menu</h2>
        <button type="button" className="menu-close" aria-label="Close menu" onClick={onClose}>
          <MenuIcon name="close" />
        </button>
      </div>
      <div className="menu-entries">{children}</div>
    </section>
  )
}
