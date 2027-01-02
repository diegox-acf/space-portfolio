'use client'

// The console (contracts/terminal-dom.md), downloaded on its first opening (D-111). A native modal
// dialog as large as the window: the browser keeps everything behind out of reach. The host
// (plain/terminal-host.tsx) opens it, and hears here that it wants to close and that it is off.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type AnimationEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { useStore } from 'zustand'
import {
  experiments,
  extras,
  nowItems,
  profile,
  projects,
  roles,
  stack,
} from '../../content/index.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import { planet404Motion } from '../../tokens/generated/planet-404.ts'
import { terminal } from '../../tokens/generated/terminal.ts'
import { FOUND, FOUND_SAYS } from '../lib/lost-found.ts'
import { nowRead } from '../lib/now-read.ts'
import { PLANET_404 } from '../lib/planet-404.ts'
import { workOut } from '../sky/work-out.ts'
import { find, isFound, useFound } from '../state/found-404.ts'
import { record } from '../state/seen-now.ts'
import { choose, hear, soundAvailable, soundMuted } from '../state/sound.ts'
import { onReducedMotionChange, reducedMotion } from '../plain/motion-preference.ts'
import type { ConsoleProps } from '../plain/terminal-host.tsx'
import { announce } from '../ui/announcer.tsx'
import { ChipRow } from './chip-row.tsx'
import { chips } from './chips.ts'
import { CommandLine } from './command-line.tsx'
import { opening, prompt, run, type Result } from './commands.ts'
import { complete } from './complete.ts'
import { text } from './lines.ts'
import { Output } from './output.tsx'
import { Panel } from './panel.tsx'
import { visitSession } from './session.ts'
import { buildTree, TOP } from './tree.ts'
import { useBoot } from './use-boot.ts'
import { useMedia } from './use-media.ts'
import { PROBE, useScreen } from './use-screen.ts'
import { useShow } from './use-show.ts'
import { useVisibleHeight } from './use-visible-height.ts'
import './terminal.css'

/** Finds this chunk in the build (scripts/check-size.ts). */
export const TERMINAL_MARKER = 'sp:terminal-entry'

const tree = buildTree({ projects, experiments, extras, roles, stack, nowItems })
/** No line of text: the matches are listed already. */
const LISTED = '\n'

const COARSE = '(pointer: coarse)'
/** How long tonight's sky may take before the text says that it can't be worked out, in ms. */
const SKY_WAIT = 15_000
const touch = () => window.matchMedia(COARSE).matches

const inFolder = (path: string) =>
  path === TOP ? 'In the top folder' : `In the folder ${path.slice(1)}`
/** What some commands did, for screen readers: these print nothing. */
function outcome(effect: Result['effect']): string {
  if (effect?.do === 'cd') return inFolder(effect.to)
  if (effect?.do === 'clear') return 'Screen cleared'
  return effect?.do === 'reboot' ? 'Started again' : ''
}

/** Keys that would do something else than finish the boot log. */
const ONLY_FINISH = ['Enter', ' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown']

/** Keys that do nothing alone, and the one whose sound is the switch. */
const QUIET = ['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Escape']
/** A key that clacks (contracts/moments.md › key): what Ctrl+V pastes isn't typed. */
function clacks(event: KeyboardEvent): boolean {
  const { key, repeat, ctrlKey, metaKey, target } = event
  if (repeat || QUIET.includes(key)) return false
  if ((ctrlKey || metaKey) && !event.getModifierState('AltGraph')) return false
  // On a button or a link the press itself is heard.
  return !((key === 'Enter' || key === ' ') && (target as Element).closest('button, a'))
}

export function Console({ phase, here, onExit, onGone, onTravel }: ConsoleProps) {
  const [session] = useState(visitSession)
  const { cwd, blocks, position, lastRead, filled } = useStore(session)
  const found = useFound()
  const phone = !useMedia(terminal.laptop)
  const coarse = useMedia(COARSE)
  const still = useSyncExternalStore(onReducedMotionChange, reducedMotion)
  const [typed, setTyped] = useState(() => session.getState().draft)
  const [commands, setCommands] = useState(0)
  const boot = useBoot(session, { phone, still })
  const { again } = boot
  const { play, stop, turning, ...show } = useShow(still, phase === 'closing')

  const dialog = useRef<HTMLDialogElement>(null)
  const output = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLInputElement>(null)
  const probe = useRef<HTMLSpanElement>(null)
  const pressedBy = useRef('mouse')
  const short = useVisibleHeight(dialog) && phone
  const row = useMemo(
    () => (phone && !short ? chips(tree, cwd, lastRead, found) : null),
    [phone, short, cwd, lastRead, found],
  )
  const { columns, more, room, turn } = useScreen(output, probe, {
    last: blocks.at(-1)?.id,
    filled,
    step: boot.step + show.step,
    phone,
    feeds: show.upTo?.feed !== undefined,
  })

  /** On touch the text gets the focus, so the phone's keyboard stays closed (D-107). */
  const rest = useCallback(() => {
    const target = touch() ? output : line
    target.current?.focus({ preventScroll: true })
  }, [])

  // Also when it is opened again while it powers off.
  useLayoutEffect(() => {
    if (phase !== 'open') return
    if (!dialog.current?.open) dialog.current?.showModal()
    rest()
  }, [phase, rest])

  // The chip that had the focus is gone: with its folder, or for want of space.
  useLayoutEffect(() => {
    if (phase === 'open' && !dialog.current?.contains(document.activeElement)) rest()
  }, [phase, row, rest])

  /** It has come on: switching reduced motion must not play that again. */
  const [entered, setEntered] = useState(false)
  const onAnimation = (event: AnimationEvent) => {
    const { animationName: name, type } = event
    if (type === 'animationstart' && name === 'terminal-power-off') setEntered(false)
    if (type !== 'animationend') return
    if (name === 'terminal-power-on' || (still && name === 'terminal-fade')) setEntered(true)
  }

  // What is on the line is there again on the next opening.
  const draft = useRef(typed)
  useEffect(() => {
    draft.current = typed
  }, [typed])
  useEffect(() => () => session.getState().leave(draft.current), [session])

  // Powering off: the picture goes, then the console sinks.
  useEffect(() => {
    if (phase !== 'closing') return
    const { sinkDelay, powerOff } = terminal.time
    const length = reducedMotion() ? motion.duration.reduced : sinkDelay + powerOff
    const timer = setTimeout(onGone, length)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one timer per power-off
  }, [phase])

  // The host makes these anew on every render; the printed blocks must not be drawn again for it.
  const host = useRef({ here, onExit, onTravel })
  useEffect(() => {
    host.current = { here, onExit, onTravel }
  }, [here, onExit, onTravel])

  /** Where `open` leads: its line can be read for a moment, then the host powers it off and goes. */
  const [trip, setTrip] = useState<string | null>(null)
  // Closed some other way meanwhile: the trip is off.
  if (trip !== null && phase === 'closing') setTrip(null)
  useEffect(() => {
    if (trip === null) return
    const timer = setTimeout(() => host.current.onTravel(trip), terminal.time.beforeTravel)
    return () => clearTimeout(timer)
  }, [trip])
  /** On its way out: nothing runs any more. */
  const leaving = useRef(false)
  useEffect(() => {
    leaving.current = phase === 'closing'
  }, [phase])
  const depart = useCallback((path: string) => {
    leaving.current = true
    setTrip(path)
  }, [])

  /** What screen readers hear without its being printed: they don't see the line or the folder change. */
  const [said, setSaid] = useState('')

  /** False when nothing runs any more. */
  const execute = useCallback(
    (command: string): boolean => {
      if (leaving.current) return false
      const { history, cwd: folder, ran, fill, goTo, read, clear } = session.getState()
      const here = host.current.here()
      const { lines, effect, tonight } = run(command, {
        tree,
        cwd: folder,
        touch: coarse,
        today: new Date(),
        history,
        here,
        found: isFound(),
        sound: !soundAvailable() ? 'none' : soundMuted() ? 'off' : 'on',
      })
      ran(command, lines)
      if (tonight) {
        const { id } = session.getState().blocks.at(-1)!
        const without = () => fill(id, tonight(null))
        // A file that never comes doesn't leave it empty; one that is late still counts.
        const late = setTimeout(without, SKY_WAIT)
        void workOut()
          .then((sky) => fill(id, tonight(sky)), without)
          .finally(() => clearTimeout(late))
      }
      stop()
      setCommands((count) => count + 1)
      setSaid(outcome(effect))
      if (effect?.do === 'cd') goTo(effect.to)
      if (effect?.do === 'read') {
        read(effect.place)
        record(nowRead(effect.place))
        // Reading it counts as finding it, over a plain page too (D-152).
        if (effect.place === PLANET_404 && find()) {
          const says = here.space && here.at !== '/' ? FOUND_SAYS : FOUND
          // It is said only this once: after the text, or a screen reader may drop it for that. Off by
          // then, the page says it.
          const say = () => (dialog.current?.open ? setSaid(says) : announce(says))
          setTimeout(say, planet404Motion.announce * 1000)
        }
      }
      if (effect?.do === 'clear') clear()
      if (effect?.do === 'reboot') again()
      if (effect?.do === 'animate') play(effect.what)
      if (effect?.do === 'mute') choose(effect.muted)
      if (effect?.do === 'open') depart(effect.to)
      if (effect?.do === 'exit') host.current.onExit()
      return true
    },
    [session, coarse, depart, again, play, stop],
  )
  const onName = useCallback(
    (command: string) => {
      execute(command)
      // The pressed name leaves the Tab order.
      rest()
    },
    [execute, rest],
  )
  /** A link in the text: to a place it is `open`, to another page of the site it goes there too. */
  const onLink = useCallback(
    (href: string) => {
      const { pathname } = new URL(href, window.location.href)
      if (tree.places.has(pathname)) execute(`open ${pathname}`)
      else if (!leaving.current) {
        // An empty command: this one can't be typed, so it isn't in the history.
        session.getState().ran('', [opening(href)])
        depart(href)
      }
      rest()
    },
    [execute, session, depart, rest],
  )

  /** The line after a first Tab: a second one on it lists the matches, once. */
  const tabbed = useRef<string | null>(null)
  const onComplete = () => {
    const { line: completed, matches } = complete(typed, { tree, cwd, found })
    if (completed !== typed) {
      tabbed.current = completed
      setTyped(completed)
      setSaid(completed.trim())
    } else if (tabbed.current === null) tabbed.current = typed
    else if (tabbed.current === typed && matches.length > 1) {
      session.getState().list(typed, [text(matches.join('  '), 'dim')])
      tabbed.current = LISTED
    }
  }
  /** Another line: Tab starts over. */
  const setLine = (line: string) => {
    tabbed.current = null
    setSaid('')
    setTyped(line)
  }

  const onKeyDownCapture = (event: KeyboardEvent) => {
    if (clacks(event)) hear('key')
    // Enter held down is still the command that started all this.
    if (event.repeat && event.key === 'Enter') {
      event.preventDefault()
      return
    }
    // The rest of the panic comes into view: turning the page as well would be undone.
    if (show.upTo && event.key.startsWith('Page')) {
      event.preventDefault()
      event.stopPropagation()
    }
    stop()
    if (!boot.booting) return
    boot.finish()
    // Off and the chips do what they say.
    if (!ONLY_FINISH.includes(event.key) || (event.target as Element).closest('button')) return
    event.preventDefault()
    event.stopPropagation()
  }
  const onKeyDown = (event: KeyboardEvent) => {
    // Nothing typed here reaches the page or the flight.
    event.stopPropagation()
    const { key, ctrlKey, altKey, metaKey, target, nativeEvent } = event
    if (nativeEvent.isComposing) return
    if (key === 'Escape') {
      event.preventDefault()
      onExit()
      return
    }
    // A letter typed on the text, or after a press on the housing, belongs on the command line;
    // Space stays with names and scrolling.
    const types = key.length === 1 && key !== ' ' && !ctrlKey && !altKey && !metaKey
    const onText = target === dialog.current || output.current?.contains(target as Node)
    if (types && onText) line.current?.focus()
  }

  /** Off is only its switch. */
  const onClickCapture = ({ target }: MouseEvent) => {
    if ((target as Element).closest('button:not(.terminal-off), a')) hear('key')
  }
  const onEaten = useCallback(() => {
    hear('zip')
    stop()
  }, [stop])
  const onPointerDown = (event: PointerEvent) => {
    pressedBy.current = event.pointerType
    stop()
    if (boot.booting) boot.finish()
  }
  /** A click on empty glass goes to the command line, unless it selected text. */
  const onGlass = (event: MouseEvent) => {
    // A finger or a pen: that would open the keyboard (D-107).
    if (pressedBy.current !== 'mouse') return
    if ((event.target as Element).closest('button, a, input')) return
    if (window.getSelection()?.isCollapsed === false) return
    line.current?.focus({ preventScroll: true })
  }

  return (
    <dialog
      ref={dialog}
      className="terminal"
      aria-label="Terminal"
      aria-describedby="terminal-hint"
      data-phase={phase}
      data-entry={TERMINAL_MARKER}
      data-booting={boot.booting || undefined}
      data-cwd={cwd}
      data-short={short || undefined}
      data-entered={entered || undefined}
      onAnimationStart={onAnimation}
      onAnimationEnd={onAnimation}
      onKeyDownCapture={onKeyDownCapture}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onClickCapture={onClickCapture}
      onKeyUp={(event) => event.stopPropagation()}
      // Android's back gesture, and any other close request.
      onCancel={(event) => {
        event.preventDefault()
        onExit()
      }}
      // A browser may close it anyway: then it is off at once.
      onClose={() => {
        if (dialog.current?.open) return
        onExit()
        onGone()
      }}
    >
      <p id="terminal-hint" className="sr-only">
        Type help for commands. {coarse ? 'Off' : 'Escape'} closes the terminal.
      </p>
      <p role="status" className="sr-only">
        {said}
      </p>
      <div className="terminal-dim" />
      <div className="terminal-console">
        <div className="terminal-bezel">
          <div className="terminal-screen" onClick={onGlass}>
            <div className="terminal-picture">
              <span ref={probe} className="terminal-probe" aria-hidden="true">
                {PROBE}
              </span>
              <Output
                ref={output}
                blocks={blocks}
                upTo={boot.upTo ?? show.upTo}
                turning={turning}
                phone={phone}
                columns={columns}
                room={room}
                onRun={onName}
                onLink={onLink}
                still={still}
                onEaten={onEaten}
              />
              <CommandLine
                ref={line}
                prompt={prompt(cwd, phone)}
                folder={inFolder(cwd)}
                typed={typed}
                more={more && !boot.booting}
                onType={(line) => {
                  // Dictation and some phone keyboards write without a key press.
                  boot.finish()
                  stop()
                  setLine(line)
                }}
                onRun={() => {
                  if (!execute(typed)) return
                  tabbed.current = null
                  setTyped('')
                }}
                onHistory={(way) => setLine(session.getState()[way](typed))}
                onComplete={onComplete}
                onTurn={turn}
              />
            </div>
          </div>
        </div>
        {row && (
          <ChipRow
            chips={row}
            onRun={(command) => {
              boot.finish()
              execute(command)
            }}
          />
        )}
        <Panel position={position} typed={typed} commands={commands} still={still} />
        <div className="terminal-chin">
          <span className="terminal-plate" aria-hidden="true">
            {profile.nickname.toUpperCase()}·1
          </span>
          <span className="terminal-stripes" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="terminal-vents" aria-hidden="true" />
          <button type="button" className="terminal-off" onClick={onExit}>
            OFF{phone ? '' : ' · ESC'}
            <span className="sr-only">, turn off the terminal</span>
          </button>
        </div>
        <div className="terminal-grain" aria-hidden="true" />
      </div>
    </dialog>
  )
}
