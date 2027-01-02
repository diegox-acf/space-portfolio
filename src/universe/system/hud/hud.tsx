'use client'

// The flight HUD (contracts/flight-dom.md): outside the hidden layer, rendered only while the System
// shows. The flight area takes focus, keys and presses; the bar holds the Observatory button, the
// Autopilot, Terminal and plain view; the autopilot menu, the land prompt and the first flight's
// hint sit over the scene; phones get the round Boost button. While landed the card has the keyboard
// (landing-dom.md). State attributes come from the journey store, never per frame.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { profile, projects } from '../../../../content/index.ts'
import { motion } from '../../../../tokens/generated/tokens.ts'
import { destinations } from '../../../lib/destinations.ts'
import { HAS_MOUSE } from '../../../plain/cursor-preference.ts'
import { reducedMotion } from '../../../plain/motion-preference.ts'
import { useTerminalButton } from '../../../plain/terminal-button.tsx'
import {
  atPlace,
  CAMERA_NAMES,
  inFlight,
  journeyStore,
  useJourney,
} from '../../../state/journey-store.ts'
import { SKY } from '../../../state/start-decision.ts'
import { hear } from '../../../state/sound.ts'
import { terminalStore, useTerminal } from '../../../state/terminal-store.ts'
import { announce } from '../../../ui/announcer.tsx'
import { CornerPatch } from '../../../ui/patch-404.tsx'
import { useFound } from '../../../state/found-404.ts'
import { PLANET_404, PLANET_NAME } from '../../../lib/planet-404.ts'
import { createKeys } from '../../input/keys.ts'
import { attachPress } from '../../input/press.ts'
import { buildScenery } from '../../logic/world.ts'
import { hovers } from '../../pointer-facts.ts'
import { MuteButton, muteByKey } from '../../sound/mute-button.tsx'
import { TITLE_ID } from '../card/contents.tsx'
import { LandCard } from '../card/land-card.tsx'
import { flightRuntime, showPointing } from '../runtime.ts'
import { AutopilotMenu, type MenuEntry } from './autopilot.tsx'
import { BoostButton, CameraButton, FlightHint } from './controls.tsx'
import { FREED, TrapWarning, TrapWords } from './void-notices.tsx'
import { LandPrompt } from './land-prompt.tsx'
import { NewsNote } from './news-note.tsx'
import { quietFlight } from './quiet-flight.ts'
import { Reticle } from './reticle.tsx'
import { Leaving } from './leaving.tsx'
import { LostBox } from './lost-box.tsx'
import '../planet-404.css'
import { Settings } from './settings.tsx'

export interface HudActions {
  onObservatory: () => void
  /** Home, and into tonight's sky (feature 009, K11). */
  onSky: () => void
  onPlain: () => void
  /** Opens another page of the site and parks the flight: a link in a card. */
  onPage: (href: string) => void
}

const COARSE = '(pointer: coarse)'

const follows = (query: string) => (listener: () => void) => {
  const media = window.matchMedia(query)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}
const subscribeCoarse = follows(COARSE)
const isCoarse = () => window.matchMedia(COARSE).matches
const subscribeMouse = follows(HAS_MOUSE)
const hasMouse = () => window.matchMedia(HAS_MOUSE).matches

/** Esc is the terminal's, wherever the browser left the focus. */
const underTerminal = () => terminalStore().getState().paused

export const HELP = {
  fine: 'W A S D or the arrow keys fly, Shift boosts, F opens the autopilot, E lands, C changes the camera, M mutes the sound.',
  coarse: 'Hold a finger on the sky to steer.',
} as const

const NAMES = new Map(destinations.map((d) => [d.id, d.name])).set(PLANET_404, PLANET_NAME)
/** What a press on a place the ship can't go to says (FR-009). */
const NOTES = new Map<string, string>(buildScenery({ projects }).map((s) => [s.id, s.note]))

const MENU: readonly MenuEntry[] = [
  ...destinations,
  { id: SKY, name: 'Tonight’s sky', group: 'Sky' },
]
/** Once it is found (FR-011); before that nothing in the page names it. */
const MENU_404: readonly MenuEntry[] = [
  ...MENU,
  { id: PLANET_404, name: PLANET_NAME, group: 'Off the map' },
]

export function SystemHud({ onObservatory, onSky, onPlain, onPage }: HudActions) {
  const phase = useJourney((state) => state.phase)
  const camera = useJourney((state) => state.camera)
  const autopilot = useJourney((state) => state.autopilot)
  const inRange = useJourney((state) => state.inRange)
  const space = useJourney((state) => state.area)
  const outside = useJourney((state) => state.outside)
  const lost = outside === 'lost'
  const offer = useJourney((state) => state.offer)
  const falling = useJourney((state) => state.falling)
  const at = useJourney((state) => state.at)
  const fromAddress = useJourney((state) => state.printedIn)
  const found = useFound()
  const coarse = useSyncExternalStore(subscribeCoarse, isCoarse, () => false)
  const mouse = useSyncExternalStore(subscribeMouse, hasMouse, () => false)
  const paused = useTerminal((state) => state.paused)
  const terminalButton = useTerminalButton()
  const area = useRef<HTMLDivElement>(null)
  const autopilotButton = useRef<HTMLButtonElement>(null)
  const previous = useRef(phase)
  const keys = useRef(createKeys())
  const [note, setNote] = useState<string | null>(null)
  const noteTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(noteTimer.current), [])
  const showNote = useCallback((text: string, ms: number) => {
    setNote(text)
    clearTimeout(noteTimer.current)
    noteTimer.current = setTimeout(() => setNote(null), ms)
  }, [])
  // Back from the black hole (S2): what happened, for a moment.
  const freed = useJourney((state) => state.freed)
  const told = useRef(freed)
  useEffect(() => {
    if (freed === told.current) return
    told.current = freed
    showNote(FREED, motion.trap.note)
  }, [freed, showNote])
  const [focusRequest, setFocusRequest] = useState(0)
  /** This press sent the ship somewhere: its click makes the stamp (feature 010). */
  const flew = useRef(false)
  // The first flight's hint: the store marks the flight as hinted at the reveal, after this mounts.
  const [hint, setHint] = useState(() => !journeyStore().getState().hinted)
  const hideHint = useCallback(() => setHint(false), [])

  // The open card: from touch-down until take-off has settled, and kept (hidden) while parked, so it
  // comes back as it was.
  const [card, setCard] = useState<string | null>(null)
  const shown = phase === 'landed' || phase === 'parked' ? at : phase === 'takingOff' ? card : null
  if (shown !== card) setCard(shown)
  const busy = atPlace(phase)

  // Settings (feature 008): one panel at a time; a trip, a landing, a take-off, another page and a
  // chosen destination close it, the autopilot letting go doesn't.
  const settingsButton = useRef<HTMLButtonElement>(null)
  const [settings, setSettings] = useState(false)
  const closeSettings = useCallback(() => setSettings(false), [])
  const place = inFlight(phase) ? 'flight' : phase
  const [was, setWas] = useState({ place, target: autopilot.target })
  if (was.place !== place || was.target !== autopilot.target) {
    setWas({ place, target: autopilot.target })
    if (was.place !== place || autopilot.target) setSettings(false)
  }
  if (settings && (paused || !mouse || autopilot.open)) setSettings(false)
  // Landing is flying: the first flight's hint has done its work.
  if (hint && phase === 'landing') setHint(false)

  // When the message for a returning visitor may speak (feature 007, D-128).
  const speaking = hint || lost || note !== null
  const terminal = useTerminal((state) => state.phase)
  const failed = useTerminal((state) => state.failed)
  const quiet = quietFlight({
    ...{ phase, autopilot, inRange, offer, falling },
    ...{ speaking, settings, terminal, paused, failed },
  })

  // After the warp's reveal or the print-in, after unparking and after take-off, focus moves to the flight area, or
  // to the Autopilot button when the landing began in the menu.
  useEffect(() => {
    const before = previous.current
    previous.current = phase
    if (before === 'parked' && phase === 'landed') {
      document.getElementById(TITLE_ID)?.focus({ preventScroll: true })
      return
    }
    if (!inFlight(phase)) return
    const fromMenu = before === 'takingOff' && journeyStore().getState().returnFocus === 'autopilot'
    if (fromMenu) autopilotButton.current?.focus({ preventScroll: true })
    else if (
      before === 'warping' ||
      before === 'printing' ||
      before === 'parked' ||
      before === 'takingOff' ||
      before === 'trapped'
    )
      area.current?.focus({ preventScroll: true })
  }, [phase])

  // Parked (a page, Back), landing, or under the terminal: every held control lets go, so the ship never flies by itself
  // when it comes back.
  const held = inFlight(phase) && !paused
  useEffect(() => {
    if (held) return
    if (keys.current.release()) keys.current.read(flightRuntime().controls.keys)
    const runtime = flightRuntime()
    runtime.controls.steer = null
    runtime.controls.boost = false
    // Nor does anything stay pointed at; the mouse counts again from its next move.
    runtime.pointer = null
    runtime.held = null
    showPointing(null)
  }, [held])

  // The terminal opened: the autopilot's menu closes.
  useEffect(() => {
    if (paused && journeyStore().getState().autopilot.open)
      journeyStore().getState().toggleAutopilot(false)
  }, [paused])

  // Esc takes off from anywhere, or calls a landing off.
  useEffect(() => {
    if (phase !== 'landing' && phase !== 'landed') return
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || underTerminal()) return
      // Esc puts away what an input method suggests; it isn't for the card. Nor is a key still held
      // after it closed Settings.
      if (event.isComposing || event.repeat) return
      event.preventDefault()
      journeyStore().getState().takeOff()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])

  // The hint fades after `hud.hint` (the terminal stops the clock), or at the first flight input.
  const flying = inFlight(phase)
  useEffect(() => {
    if (!hint || !flying || paused || lost) return
    const timer = setTimeout(hideHint, motion.hud.hint)
    return () => clearTimeout(timer)
  }, [hint, flying, paused, lost, hideHint])

  // Esc puts the printed label away, wherever the focus is (WCAG 1.4.13); an open menu closes first.
  useEffect(() => {
    if (!flying) return
    const onKey = (event: globalThis.KeyboardEvent) => {
      const runtime = flightRuntime()
      if (event.key !== 'Escape' || event.defaultPrevented || underTerminal()) return
      if (!runtime.label) return
      event.preventDefault()
      runtime.dismissed = runtime.label.id
      runtime.held = null
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [flying])

  // Focus returns to the flight area when the menu closes (a choice, Esc, the close button).
  const wasOpen = useRef(autopilot.open)
  useEffect(() => {
    const before = wasOpen.current
    wasOpen.current = autopilot.open
    if (!before || autopilot.open) return
    const active = document.activeElement
    if (
      !active ||
      active === document.body ||
      active.closest('#autopilot') ||
      active.classList.contains('flight-autopilot')
    )
      area.current?.focus({ preventScroll: true })
  }, [autopilot.open])

  // The same when Settings closes; an open card keeps the focus it has.
  const hadSettings = useRef(settings)
  useEffect(() => {
    const before = hadSettings.current
    hadSettings.current = settings
    if (!before || settings) return
    const active = document.activeElement
    if (!active || active === document.body || active === settingsButton.current)
      area.current?.focus({ preventScroll: true })
  }, [settings])

  // Presses on the sky: a click on a destination flies there; a finger's first tap shows its label and
  // the second flies (FR-015). A place with no mission shows a note. A hold takes the controls.
  useEffect(() => {
    const element = area.current
    if (!element) return
    return attachPress(element, {
      pick: (x, y, finger) => flightRuntime().pick(x, y, finger),
      settle: () => {
        flightRuntime().held = null
      },
      tap: (id, finger) => {
        const runtime = flightRuntime()
        const again = runtime.held === id
        runtime.held = null
        runtime.dismissed = null
        if (!id || !inFlight(journeyStore().getState().phase)) return false
        const about = NOTES.get(id)
        if (about) {
          showNote(about, motion.hud.note)
          announce(about)
          return false
        }
        if (finger && !again) {
          // Another finger is steering, and steering clears it.
          if (!runtime.controls.steer) runtime.held = id
          return false
        }
        journeyStore().getState().fly(id)
        flew.current = true
        return true
      },
      hold: () => {
        if (!inFlight(journeyStore().getState().phase)) return
        hideHint()
        journeyStore().getState().takeControl()
      },
      steer: (point) => {
        const free = inFlight(journeyStore().getState().phase)
        flightRuntime().controls.steer = free ? point : null
      },
    })
  }, [hideHint, showNote])

  const writeInput = () => keys.current.read(flightRuntime().controls.keys)

  const releaseKeys = () => {
    if (keys.current.release()) writeInput()
  }

  // The next view (D-073): a glide, or a cut under reduced motion; a short note names it.
  const changeCamera = () => {
    const journey = journeyStore().getState()
    journey.nextCamera()
    if (reducedMotion()) flightRuntime().snaps++
    showNote(`Camera: ${CAMERA_NAMES[journeyStore().getState().camera]}`, motion.hud.cameraNote)
  }

  const boost = (on: boolean) => {
    flightRuntime().controls.boost = on
    if (on) {
      hideHint()
      journeyStore().getState().takeControl()
    }
  }

  const land = (id: string) => {
    releaseKeys()
    // The Land button goes with the landing: the focus waits on the sky for the card (WCAG 2.4.3).
    area.current?.focus({ preventScroll: true })
    journeyStore().getState().land(id)
  }

  /** The warp on offer near an edge (feature 006, V4). */
  const warp = () => {
    releaseKeys()
    area.current?.focus({ preventScroll: true })
    journeyStore().getState().depart({ crossfade: reducedMotion() })
  }

  const openMenu = (open: boolean) => {
    journeyStore().getState().toggleAutopilot(open)
    if (open) setFocusRequest((n) => n + 1)
  }

  const openSettings = (open: boolean) => {
    if (open && autopilot.open) openMenu(false)
    setSettings(open)
  }

  const choose = (id: string) => {
    if (id !== SKY) return journeyStore().getState().fly(id, 'autopilot')
    openMenu(false)
    onSky()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (muteByKey(event)) return event.preventDefault()
    // During a landing the other keys do nothing here; Esc is heard above.
    if (busy) {
      if (event.key !== 'Escape' && keys.current.down(event).handled) event.preventDefault()
      keys.current.release()
      return
    }
    // Esc on the flight area closes an open autopilot (D-083).
    if (event.key === 'Escape' && journeyStore().getState().autopilot.open) {
      event.preventDefault()
      openMenu(false)
      return
    }
    const result = keys.current.down(event)
    if (event.metaKey) writeInput()
    if (!result.handled) return
    event.preventDefault()
    if (result.held) {
      hideHint()
      writeInput()
      // Shift alone (as in Shift+Tab) doesn't take the controls; Boost works with thrust.
      if (result.held !== 'boost') journeyStore().getState().takeControl()
      return
    }
    // F opens the autopilot, or moves focus into it when it is already open (D-083).
    if (result.command === 'autopilot') {
      if (journeyStore().getState().autopilot.open) setFocusRequest((n) => n + 1)
      else openMenu(true)
    } else if (result.command === 'terminal') terminalStore().getState().toggle()
    else if (result.command === 'camera') changeCamera()
    else if (result.command === 'land') {
      const now = journeyStore().getState()
      if (now.inRange) land(now.inRange)
      else if (now.offer) warp()
    }
  }

  const onKeyUp = (event: KeyboardEvent<HTMLDivElement>) => {
    if (keys.current.up(event.code)) writeInput()
  }

  const rangeName = inRange ? (NAMES.get(inRange) ?? inRange) : null

  // The card has the keyboard: the bar and the sky leave the Tab order.
  const stop = phase === 'landed' ? -1 : undefined
  const origin = useCallback(() => flightRuntime().spot, [])
  const takeOff = useCallback(() => journeyStore().getState().takeOff(), [])

  return createPortal(
    <div
      className="flight-hud"
      // Parked (the map, another page): the plain page shows and takes the presses.
      hidden={phase === 'parked'}
      data-journey={phase}
      data-area={space}
      data-outside={outside ?? undefined}
      data-falling={falling ? '' : undefined}
      data-camera={camera}
      data-autopilot={autopilot.open ? 'open' : 'closed'}
      data-settings={settings ? '' : undefined}
      data-target={autopilot.target ?? undefined}
      data-in-range={inRange ?? undefined}
      data-at={at ?? undefined}
      data-pointer={coarse ? 'coarse' : 'fine'}
    >
      <div
        ref={area}
        id="flight-area"
        className="flight-area"
        tabIndex={stop ?? 0}
        role="group"
        aria-label="Flight"
        aria-describedby="flight-help"
        onPointerDown={(event) => {
          flew.current = false
          // A press beside an open card leaves the focus in it.
          if (phase === 'landed') event.preventDefault()
          else area.current?.focus({ preventScroll: true })
        }}
        onMouseDown={(event) => {
          if (phase === 'landed') event.preventDefault()
        }}
        onClick={() => {
          if (flew.current) hear('press')
        }}
        onPointerMove={(event) => {
          if (hovers(event)) flightRuntime().pointer = { x: event.clientX, y: event.clientY }
          else if (event.pointerType === 'pen') flightRuntime().pointer = null
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') flightRuntime().pointer = null
        }}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onBlur={releaseKeys}
      />
      <p id="flight-help" className="sr-only">
        {coarse ? HELP.coarse : HELP.fine}
      </p>
      {/* Before the bar: the first thing after the sky in the Tab order. */}
      <LostBox
        open={lost && flying && autopilot.target === null && !autopilot.open && !settings}
        onPlain={onPlain}
        onLeft={() => area.current?.focus({ preventScroll: true })}
      />
      <Reticle />
      {/* The bar and, under it, the first flight's hint: the hint follows however the bar wraps. */}
      <div className="flight-top">
        <div className="flight-bar">
          <button type="button" className="flight-home" tabIndex={stop} onClick={onObservatory}>
            <CornerPatch />
            {fromAddress ? (
              // The visit began at an address: the hero is still ahead. A phone shows "Start".
              <span className="flight-home-start">
                Start<span className="flight-home-rest"> from the beginning</span>
              </span>
            ) : (
              <>
                {/* The visible name is part of the button's name (WCAG 2.5.3): "Diegox Observatory" on a
                laptop, "Observatory" on a phone, where only the patch shows. */}
                <span className="flight-home-name">{profile.nickname}</span>
                <span className="sr-only">Observatory</span>
              </>
            )}
          </button>
          <button
            ref={autopilotButton}
            type="button"
            className="flight-tool flight-autopilot"
            disabled={busy}
            aria-expanded={autopilot.open}
            aria-controls="autopilot"
            aria-keyshortcuts="F"
            onClick={() => openMenu(!autopilot.open)}
          >
            Autopilot
          </button>
          <div className="flight-tools">
            <CameraButton view={camera} disabled={busy} onNext={changeCamera} />
            <button
              type="button"
              className="flight-tool"
              tabIndex={stop}
              // A press beside an open card leaves the focus in it.
              onMouseDown={(event) => {
                if (phase === 'landed') event.preventDefault()
              }}
              {...terminalButton}
            >
              <span aria-hidden="true">&gt;_</span>
              <span className="flight-word"> Terminal</span>
            </button>
            <button
              type="button"
              className="flight-tool flight-plain"
              tabIndex={stop}
              onClick={onPlain}
            >
              plain view
            </button>
            <MuteButton shortcut tabIndex={stop} />
            {mouse && (
              <button
                ref={settingsButton}
                type="button"
                className="flight-tool"
                disabled={busy && phase !== 'landed'}
                tabIndex={stop}
                aria-label="Settings"
                aria-expanded={settings}
                aria-controls={settings ? 'flight-settings' : undefined}
                onMouseDown={(event) => {
                  if (phase === 'landed') event.preventDefault()
                }}
                onClick={() => openSettings(!settings)}
              >
                ···
              </button>
            )}
          </div>
        </div>
        {falling ? <TrapWarning /> : hint && !busy && !lost && <FlightHint coarse={coarse} />}
        <NewsNote quiet={quiet} />
      </div>
      <AutopilotMenu
        open={autopilot.open}
        entries={found ? MENU_404 : MENU}
        coarse={coarse}
        focusRequest={focusRequest}
        onChoose={choose}
        onClose={() => openMenu(false)}
      />
      {settings && <Settings besideCard={phase === 'landed'} onClose={closeSettings} />}
      <LandPrompt
        dest={!busy && inRange && rangeName ? { id: inRange, name: rangeName } : null}
        offer={!busy && !inRange ? offer : null}
        coarse={coarse}
        onLand={land}
        onWarp={warp}
        onLeft={() => area.current?.focus({ preventScroll: true })}
      />
      <TrapWords />
      <Leaving />
      {note && (
        <p className="camera-note" aria-hidden="true">
          {note}
        </p>
      )}
      {/* Unmounted outside free flight or on a fine pointer, which lets go of a held Boost. */}
      {coarse && flying && <BoostButton onChange={boost} />}
      {card && (
        <LandCard
          key={card}
          id={card}
          closing={phase === 'takingOff'}
          coarse={coarse}
          origin={origin}
          onTakeOff={takeOff}
          onNext={(id) => journeyStore().getState().takeOff(id)}
          onPlain={onPlain}
          onLink={onPage}
        />
      )}
    </div>,
    document.body,
  )
}
