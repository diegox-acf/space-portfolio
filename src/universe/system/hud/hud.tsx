'use client'

// The flight HUD (contracts/flight-dom.md): outside the hidden layer, rendered only while the System
// shows. The flight area takes focus, keys and presses; the bar holds the Observatory button, the
// Autopilot, Terminal and plain view; the autopilot menu, the land prompt and the first flight's
// hint sit over the scene; phones get the round Boost button. State attributes come from the
// journey store, never per frame.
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
import { reducedMotion } from '../../../plain/motion-preference.ts'
import { CAMERA_NAMES, journeyStore, useJourney } from '../../../state/journey-store.ts'
import { announce } from '../../../ui/announcer.tsx'
import { MissionPatch } from '../../../ui/mission-patch.tsx'
import { createKeys } from '../../input/keys.ts'
import { attachPress } from '../../input/press.ts'
import { buildScenery } from '../../logic/world.ts'
import { flightRuntime, visit } from '../runtime.ts'
import { AutopilotMenu } from './autopilot.tsx'
import { BoostButton, CameraButton, FlightHint } from './controls.tsx'
import { LandPrompt } from './land-prompt.tsx'

export interface HudActions {
  onObservatory: () => void
  onTerminal: () => void
  onPlain: () => void
  /**
   * Opens a destination's plain page and parks the flight: Land's stand-in until US2 (D-076), and
   * /dev/null's until feature 06 (D-090).
   */
  onLand: (id: string) => void
}

const COARSE = '(pointer: coarse)'

function subscribeCoarse(listener: () => void) {
  const media = window.matchMedia(COARSE)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}
const isCoarse = () => window.matchMedia(COARSE).matches

export const HELP = {
  fine: 'W A S D or the arrow keys fly, Shift boosts, F opens the autopilot, E lands, C changes the camera.',
  coarse: 'Hold a finger on the sky to steer.',
} as const

const NAMES = new Map(destinations.map((d) => [d.id, d.name]))
/** What a press on a place the ship can't go to says (FR-009, FR-026). */
const NOTES = new Map(
  buildScenery({ projects }).map((s) => [s.id === 'black-hole' ? '/dev/null' : s.id, s.note]),
)

export function SystemHud({ onObservatory, onTerminal, onPlain, onLand }: HudActions) {
  const phase = useJourney((state) => state.phase)
  const camera = useJourney((state) => state.camera)
  const autopilot = useJourney((state) => state.autopilot)
  const inRange = useJourney((state) => state.inRange)
  const coarse = useSyncExternalStore(subscribeCoarse, isCoarse, () => false)
  const area = useRef<HTMLDivElement>(null)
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
  const [focusRequest, setFocusRequest] = useState(0)
  // The first flight's hint: the store marks the flight as hinted at the reveal, after this mounts.
  const [hint, setHint] = useState(() => !journeyStore().getState().hinted)
  const hideHint = useCallback(() => setHint(false), [])

  // After the warp's reveal, and after unparking, focus moves to the flight area.
  useEffect(() => {
    const before = previous.current
    previous.current = phase
    // Unparking restores the phase it parked from: Land always parks from `approaching`.
    const arrived =
      (before === 'warping' && phase === 'flying') ||
      (before === 'parked' && (phase === 'flying' || phase === 'approaching'))
    if (arrived) area.current?.focus({ preventScroll: true })
  }, [phase])

  // Parked (Land, Terminal, Back): every held control lets go, so the ship never flies by itself
  // when it comes back.
  useEffect(() => {
    if (phase !== 'parked') return
    if (keys.current.release()) keys.current.read(flightRuntime().controls.keys)
    const controls = flightRuntime().controls
    controls.steer = null
    controls.boost = false
  }, [phase])

  // The hint fades after `hud.hint`, or at the first flight input.
  const flying = phase === 'flying' || phase === 'approaching'
  useEffect(() => {
    if (!hint || !flying) return
    const timer = setTimeout(hideHint, motion.hud.hint)
    return () => clearTimeout(timer)
  }, [hint, flying, hideHint])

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

  // Presses on the sky: a tap on a destination flies there, on a place with no mission it shows a
  // note; a hold takes the controls.
  useEffect(() => {
    const element = area.current
    if (!element) return
    return attachPress(element, {
      pick: (x, y) => flightRuntime().pick(x, y),
      fly: (id) => {
        const about = NOTES.get(id)
        if (about) {
          showNote(about, motion.hud.note)
          announce(about)
          return false
        }
        journeyStore().getState().fly(id)
        return true
      },
      hold: () => {
        hideHint()
        journeyStore().getState().takeControl()
      },
      steer: (point) => {
        flightRuntime().controls.steer = point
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
    visit.landed = true
    releaseKeys()
    onLand(id)
  }

  const openMenu = (open: boolean) => {
    journeyStore().getState().toggleAutopilot(open)
    if (open) setFocusRequest((n) => n + 1)
  }

  const choose = (id: string) => {
    // Too far to fly to until feature 06: its plain page, and Back returns to the flight (FR-026).
    if (NOTES.has(id)) {
      openMenu(false)
      releaseKeys()
      onLand(id)
    } else journeyStore().getState().fly(id)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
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
    } else if (result.command === 'camera') changeCamera()
    else if (result.command === 'land') {
      const target = journeyStore().getState().inRange
      if (target) land(target)
    }
  }

  const onKeyUp = (event: KeyboardEvent<HTMLDivElement>) => {
    if (keys.current.up(event.code)) writeInput()
  }

  const rangeName = inRange ? (NAMES.get(inRange) ?? inRange) : null

  return createPortal(
    <div
      className="flight-hud"
      // Parked (Land, Terminal, another page): the plain page shows and takes the presses.
      hidden={phase === 'parked'}
      data-journey={phase}
      data-camera={camera}
      data-autopilot={autopilot.open ? 'open' : 'closed'}
      data-target={autopilot.target ?? undefined}
      data-in-range={inRange ?? undefined}
      data-pointer={coarse ? 'coarse' : 'fine'}
    >
      <div
        ref={area}
        id="flight-area"
        className="flight-area"
        tabIndex={0}
        role="group"
        aria-label="Flight"
        aria-describedby="flight-help"
        onPointerDown={() => area.current?.focus({ preventScroll: true })}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onBlur={releaseKeys}
      />
      <p id="flight-help" className="sr-only">
        {coarse ? HELP.coarse : HELP.fine}
      </p>
      {/* The bar and, under it, the first flight's hint: the hint follows however the bar wraps. */}
      <div className="flight-top">
        <div className="flight-bar">
          <button type="button" className="flight-home" onClick={onObservatory}>
            <MissionPatch size="small" />
            {/* The visible name is part of the button's name (WCAG 2.5.3): "Diegox Observatory" on a
                laptop, "Observatory" on a phone, where only the patch shows. */}
            <span className="flight-home-name">{profile.nickname}</span>
            <span className="sr-only">Observatory</span>
          </button>
          <button
            type="button"
            className="flight-tool flight-autopilot"
            aria-expanded={autopilot.open}
            aria-controls="autopilot"
            aria-keyshortcuts="F"
            onClick={() => openMenu(!autopilot.open)}
          >
            Autopilot
          </button>
          <div className="flight-tools">
            <CameraButton view={camera} onNext={changeCamera} />
            <button type="button" className="flight-tool" onClick={onTerminal}>
              <span aria-hidden="true">&gt;_</span> Terminal
            </button>
            <button type="button" className="flight-tool flight-plain" onClick={onPlain}>
              plain view
            </button>
          </div>
        </div>
        {hint && <FlightHint coarse={coarse} />}
      </div>
      <AutopilotMenu
        open={autopilot.open}
        entries={destinations}
        coarse={coarse}
        focusRequest={focusRequest}
        onChoose={choose}
        onClose={() => openMenu(false)}
      />
      <LandPrompt
        dest={inRange && rangeName ? { id: inRange, name: rangeName } : null}
        coarse={coarse}
        onLand={land}
      />
      {note && (
        <p className="camera-note" aria-hidden="true">
          {note}
        </p>
      )}
      {/* Unmounted while parked or on a fine pointer, which lets go of a held Boost. */}
      {coarse && phase !== 'parked' && <BoostButton onChange={boost} />}
    </div>,
    document.body,
  )
}
