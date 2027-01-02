'use client'

// The terminal's place in the site (contracts/overlay.md). Mounted once in the root layout, so it
// works over every page and scene. It hears the shortcut, loads the console on the first press
// (D-111), keeps the one history step that lets Back close it (D-110), locks the page behind, gives
// the focus back, starts the trip that `open` asks for, and says so when the terminal doesn't load.
// The console is in src/terminal/.
import { usePathname, useRouter } from 'next/navigation'
import {
  Component,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react'
import { modeStore } from '../state/mode-store.ts'
import { terminalStore, useTerminal, type Here } from '../state/terminal-store.ts'
import { announce } from '../ui/announcer.tsx'
import { Button, ButtonLink } from '../ui/button.tsx'
import { motion } from '../../tokens/generated/tokens.ts'
import { focusHeading } from './switch-view.ts'

export interface ConsoleProps {
  /** `closing`: power off, then say `onGone`. It can go back to `open` meanwhile. */
  phase: 'open' | 'closing'
  here: () => Here
  onExit: () => void
  onGone: () => void
  /** `open`: power off, and then the trip to this page of the site starts. */
  onTravel: (path: string) => void
}
export type LoadConsole = () => Promise<{ Console: ComponentType<ConsoleProps> }>

const loadConsole: LoadConsole = () => import('../terminal/console.tsx')

const html = () => document.documentElement
const marked = () => (window.history.state as { spTerminal?: boolean } | null)?.spTerminal === true

/** Ctrl + the key left of 1, or the key that types a backtick; AltGr can look like Ctrl + Alt (D-112). */
function isShortcut(event: KeyboardEvent): boolean {
  if (!event.ctrlKey || event.altKey || event.metaKey || event.repeat) return false
  if (event.getModifierState('AltGraph')) return false
  return event.key === '`' || (event.code === 'Backquote' && !event.shiftKey)
}

/** The page behind stays still, a playing clip too. Its scrollbar's space is kept, so nothing shifts (D-112). */
function lockPage(on: boolean) {
  if (!on) return html().removeAttribute('data-terminal')
  const scrollbar = window.innerWidth > html().clientWidth
  html().setAttribute('data-terminal', scrollbar ? 'scrollbar' : '')
  document.querySelectorAll('video').forEach((video) => video.pause())
}

function reachable(element: HTMLElement | null): element is HTMLElement {
  if (!element?.isConnected || element.closest('[hidden], [inert]')) return false
  return element.checkVisibility?.({ visibilityProperty: true }) ?? true
}

/** Back to the element that had the focus; gone or hidden: the card, the flight, or the page. */
function returnFocus(opener: HTMLElement | null) {
  // Nothing had it: a plain page then stays as it was.
  const nothing = !opener || opener === document.body
  const target = [
    nothing ? null : opener,
    document.getElementById('land-title'),
    document.getElementById('flight-area'),
    document.getElementById('sky-area'),
    nothing ? null : document.querySelector<HTMLElement>('main h1'),
  ].find(reachable)
  if (!target) return
  if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.tabIndex = -1
  target.focus({ preventScroll: true })
}

class ConsoleBoundary extends Component<{ children: ReactNode; onCrash: () => void }> {
  override state = { crashed: false }
  static getDerivedStateFromError() {
    return { crashed: true }
  }
  override componentDidCatch() {
    this.props.onCrash()
  }
  override render() {
    return this.state.crashed ? null : this.props.children
  }
}

function Notice({ onClose }: { onClose: () => void }) {
  const dismiss = () => terminalStore().getState().dismiss()
  return (
    <div role="alert" className="failure-notice terminal-notice">
      <p className="failure-text">The terminal didn&rsquo;t load.</p>
      <ButtonLink
        href="/system"
        small
        onClick={(event) => {
          // In flight the address is already /system: the flight parks and the map shows.
          if (terminalStore().getState().port?.showMap()) event.preventDefault()
          dismiss()
        }}
      >
        Open the map
      </ButtonLink>
      <Button
        small
        onClick={() => {
          onClose()
          dismiss()
        }}
      >
        Close
      </Button>
    </div>
  )
}

export function TerminalHost({ load = loadConsole }: { load?: LoadConsole }) {
  const pathname = usePathname()
  const router = useRouter()
  const phase = useTerminal((state) => state.phase)
  const stepped = useTerminal((state) => state.stepped)
  const failed = useTerminal((state) => state.failed)
  const [Console, setConsole] = useState<ComponentType<ConsoleProps> | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  /** The console went by itself: the focus goes back once it is out of the page. */
  const refocus = useRef(false)
  /** Where `open` leads, until that trip starts. */
  const trip = useRef<string | null>(null)
  /** A step back is on its way: one at a time, or the visitor would leave the page. */
  const leaving = useRef(false)
  /** The page it opened: its heading gets the focus when it arrives. */
  const awaited = useRef<string | null>(null)

  useEffect(() => {
    const store = terminalStore()
    let files: Promise<void> | null = null
    let disposed = false
    const leaveStep = () => {
      if (leaving.current) return
      leaving.current = true
      window.history.back()
    }
    const fetchFiles = () => {
      files ??= load().then((module) => {
        if (!disposed) setConsole(() => module.Console)
      })
      files.then(
        () => !disposed && store.getState().filesHere(),
        () => {
          files = null
          if (!disposed) store.getState().loadFailed()
        },
      )
    }

    const unsubscribe = store.subscribe((state, previous) => {
      if (state.paused !== previous.paused) lockPage(state.paused)
      if (state.phase === previous.phase) return
      if (previous.phase === 'closed') {
        // An entry of the menu goes with it: its button has the focus after that (feature 013, ME10).
        const active = document.activeElement as HTMLElement | null
        opener.current = active?.closest('.menu') ? document.querySelector('.menu-button') : active
        // The page wins over a 3D that is still loading behind it (O5).
        const mode = modeStore().getState()
        if (mode.arrival) mode.giveUp()
      }
      if (state.phase === 'loading') fetchFiles()
      if (state.phase === 'open') window.history.pushState({ spTerminal: true }, '')
      // Closed by Back, the step is gone already.
      else if (previous.phase === 'open' && state.stepped) leaveStep()
    })

    const onPopState = () => {
      leaving.current = false
      const { phase, stepped, stepGone, close } = store.getState()
      if (marked()) {
        // Forward, to the step of a terminal that is closed (O10).
        if (!stepped) leaveStep()
      } else if (stepped) {
        stepGone()
        if (phase === 'open') close()
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isShortcut(event)) return
      event.preventDefault()
      event.stopPropagation()
      store.getState().toggle()
    }
    window.addEventListener('popstate', onPopState)
    // Before the console, which keeps its keys to itself.
    window.addEventListener('keydown', onKeyDown, true)
    // Left over by a reload while it was open (O11).
    if (marked() && !store.getState().stepped) leaveStep()

    return () => {
      disposed = true
      unsubscribe()
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [load])

  // A slow download says so; `aria-busy` alone isn't read out.
  useEffect(() => {
    if (phase !== 'loading') return
    const timer = setTimeout(() => announce('Loading the terminal'), motion.duration.open)
    return () => clearTimeout(timer)
  }, [phase])

  // Another page arrived (O12).
  const page = useRef(pathname)
  // Together with the address: a moment later it would undo a press made on the new page already.
  useLayoutEffect(() => {
    if (page.current === pathname) return
    page.current = pathname
    trip.current = null
    terminalStore().getState().left()
  }, [pathname])
  useEffect(() => {
    if (awaited.current === pathname) focusHeading()
    awaited.current = null
  }, [pathname])

  useEffect(() => {
    if (phase !== 'closed') return
    if (refocus.current) returnFocus(opener.current)
    refocus.current = false
    // The trip waits for the history step to go too: it starts from the history as it was (FR-015).
    const to = trip.current
    if (to === null || stepped) return
    trip.current = null
    const { port, tripStarted } = terminalStore().getState()
    const stays = port?.here()?.at === to
    // Planet 404 has no page to go to instead (feature 011).
    if (!port?.go(to) && to.startsWith('/')) {
      const target = new URL(to, window.location.href).pathname
      if (target === pathname) focusHeading()
      else awaited.current = target
      if (to !== pathname) router.push(to)
    }
    tripStarted()
    // The card it is at was invisible until now.
    if (stays) returnFocus(opener.current)
  }, [phase, stepped, pathname, router])

  const leave = (how: 'gone' | 'crashed') => {
    if (how === 'crashed') trip.current = null
    refocus.current = true
    terminalStore().getState()[how]()
  }

  return (
    <>
      {failed && <Notice onClose={() => returnFocus(opener.current)} />}
      {Console && (phase === 'open' || phase === 'closing') ? (
        <ConsoleBoundary onCrash={() => leave('crashed')}>
          <Console
            phase={phase}
            here={() =>
              terminalStore().getState().port?.here() ?? {
                space: false,
                at: window.location.pathname,
              }
            }
            onExit={() => terminalStore().getState().close()}
            onGone={() => leave('gone')}
            onTravel={(path) => {
              const store = terminalStore().getState()
              if (store.phase !== 'open') return
              trip.current = path
              store.close({ travel: true })
            }}
          />
        </ConsoleBoundary>
      ) : null}
    </>
  )
}
