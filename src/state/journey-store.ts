import { createStore, type StoreApi } from 'zustand/vanilla'
import { useStore } from 'zustand'
import { PLANET_404 } from '../lib/planet-404.ts'
import { areaOf, type Area } from './area.ts'
import {
  readCamera,
  readHints,
  writeCamera,
  writeHint,
  writeLast,
  type CameraView,
} from './journey-storage.ts'

// The journey through the universe (data-model.md › Journey). A vanilla store, read outside React
// renders by the scenes and inside them by the HUD; its actions are its only writers (research R5).

export type { Area, CameraView }
export type Scene = 'observatory' | 'system'
export type Phase =
  | 'hero'
  | 'warping'
  | 'printing'
  | 'flying'
  | 'approaching'
  | 'landing'
  | 'landed'
  | 'takingOff'
  | 'returning'
  | 'parked'
  /** The black hole has the ship: S2 plays, and it starts again beside Earth (D-117). */
  | 'trapped'
  /** Between the hill and tonight's sky: S5, either way (feature 009, D-140). */
  | 'turning'
  /** In the sky. The scene is still the Observatory (D-143). */
  | 'sky'
/** `out` launches and `back` returns to the hero; `far` leads to the black hole and `home` back. */
export type Warp = { direction: 'out' | 'back' | 'far' | 'home'; crossfade: boolean }
/** The warp the visitor can take from here by hand. */
export type Offer = 'far' | 'home'

/** The autopilot's way back from Planet 404: the usual spot beside Earth, where nothing lands. */
export const HOME = 'home'

export interface JourneyState {
  scene: Scene
  phase: Phase
  /** Where the ship is (D-119). */
  area: Area
  /**
   * Past the solar system's edge, beside Planet 404 (feature 011): there through the heliopause, or
   * lost, by a wrong address. Null everywhere else.
   */
  outside: 'through' | 'lost' | null
  warp: Warp | null
  camera: CameraView
  autopilot: { open: boolean; target: string | null }
  inRange: string | null
  last: string | null
  hinted: boolean
  launchedFromHero: boolean
  /** The flight, or its open card, resumes from here when it was parked (Terminal, a page). */
  parkedFrom: 'flying' | 'approaching' | 'landed' | null
  /** After a Continue flight reveal, the autopilot takes over to this destination. */
  continueTo: string | null
  /** The destination being landed on, or whose card is open; none in free flight. */
  at: string | null
  /** The last place asked for while something was still moving (FR-031). */
  wanted: string | null
  /** This visit began by an address, not on the hero (D-091). */
  printedIn: boolean
  /** The newest mission stops pulsing after the visit's first landing. */
  hasLanded: boolean
  /** Near an edge of its area: the warp the prompt offers. */
  offer: Offer | null
  /** Too close to the black hole: it pulls, and only the autopilot gets the ship out (D-117). */
  falling: boolean
  /** How often the black hole has let the ship go: the HUD shows its note each time. */
  freed: number
  /** Where focus goes after take-off: the menu's button when the landing began there. */
  returnFocus: 'flight' | 'autopilot'
  /** Which way S5 plays. */
  turn: 'in' | 'out' | null
  /** Where the return ends, and what an address prints in on the hill: the hero or the sky. */
  homeTo: 'hero' | 'sky'

  launch: (options?: { crossfade?: boolean }) => void
  /** Always a crossfade, never the warp (FR-032). */
  continueFlight: (last: string) => void
  /** The warp between the areas: toward the autopilot's target, or the one on offer (D-119). */
  depart: (options?: { crossfade?: boolean }) => void
  setOffer: (offer: Offer | null) => void
  swapped: () => void
  revealed: () => void
  returnToHero: (options?: { crossfade?: boolean; to?: 'hero' | 'sky' }) => void
  /** On the way home to the sky, its files failed or the address left: it ends on the hill (K14, K15). */
  hillOnly: () => void
  /** Arriving at `/` while the flight was parked: the scenes swap while hidden, with no warp. */
  returnHidden: () => void
  park: () => void
  /** Back where it was; `closing` starts an open card's take-off in the same step. */
  unpark: (options?: { closing?: boolean }) => void
  enterRange: (id: string) => void
  leaveRange: () => void
  /** The autopilot is there: it lands by itself (D-089). */
  arrive: (id: string) => void
  fly: (id: string, from?: 'flight' | 'autopilot') => void
  land: (id: string) => void
  /** The card opens. */
  touchDown: () => void
  /** Closes the card, or calls a landing off; then flies to `next`, if any. */
  takeOff: (next?: string) => void
  /** Take-off has settled. */
  airborne: () => void
  want: (id: string | null) => void
  /** Arriving at a wrong address: beside Planet 404, in free flight; `first` as for `printIn`. */
  printLost: (first?: boolean) => void
  /** From there, home: the autopilot flies to the usual spot beside Earth. */
  flyHome: () => void
  /** The ship is past the edge, on its way to Planet 404. */
  passed: () => void
  /** And back within it. */
  inside: () => void
  /** The black hole starts to pull the ship. */
  fall: () => void
  /** It has it: S2 closes. */
  caught: () => void
  /** Behind the closed picture the ship is beside Earth again. */
  sent: () => void
  /** S2 has opened: the visitor has the ship. */
  released: () => void
  /**
   * Arriving by address: at a destination, or in free flight (a paused flight goes on as it was).
   * `first`: nothing of the universe has shown before in this visit.
   */
  printIn: (id: string | null, first?: boolean) => void
  printed: () => void
  /** S5 toward the sky, whose files are there; also from the middle of the way back. */
  turnIn: () => void
  /** S5 back to the hill, from where it is. */
  turnBack: () => void
  /** S5 has arrived. */
  turned: () => void
  /** Arriving by address in the sky; `first` as for `printIn`. */
  printSky: (first?: boolean) => void
  /** Another page has opened: the hill is back while nobody sees it. */
  leaveSky: () => void
  takeControl: () => void
  setCamera: (view: CameraView) => void
  nextCamera: () => void
  toggleAutopilot: (open?: boolean) => void
  reset: () => void
}

export type JourneyStore = StoreApi<JourneyState>

const ORDER: readonly CameraView[] = ['top', 'chase', 'high']

/** How each view is named on the Camera button, in its note and its announcement (D-073). */
export const CAMERA_NAMES: Record<CameraView, string> = {
  top: 'top-down',
  chase: 'chase',
  high: 'high chase',
}
/** The visitor has the ship. */
export const inFlight = (phase: Phase) => phase === 'flying' || phase === 'approaching'
/** From the swoop to the end of take-off: the autopilot and the camera wait (D-097). */
export const atPlace = (phase: Phase) =>
  phase === 'landing' || phase === 'landed' || phase === 'takingOff'
/** The warp between the two areas plays: the visitor is on the way, not leaving space. */
export const onTrip = <S extends Pick<JourneyState, 'phase' | 'warp'>>(
  state: S,
): state is S & { warp: Warp & { direction: Offer } } =>
  state.phase === 'warping' && (state.warp?.direction === 'far' || state.warp?.direction === 'home')
/** The sky has the screen, or is on its way there or back. */
export const inSky = ({ phase, homeTo }: Pick<JourneyState, 'phase' | 'homeTo'>) =>
  phase === 'sky' || phase === 'turning' || (phase === 'printing' && homeTo === 'sky')
const closed = { open: false, target: null }
/** What free flight has and nothing else does. */
const calm = { offer: null, falling: false }
/** On the hill, as the visit begins. */
const onHill = { turn: null, homeTo: 'hero' } as const
/** The hill with no flight behind it. */
const noFlight = {
  scene: 'observatory',
  area: 'system',
  outside: null,
  warp: null,
  autopilot: closed,
  inRange: null,
  ...calm,
  parkedFrom: null,
  at: null,
  wanted: null,
  ...onHill,
} as const

export function createJourneyStore(): JourneyStore {
  return createStore<JourneyState>()((set, get) => {
    /**
     * The first free flight on this device shows its help: the autopilot's list and the hint; on a phone
     * the hint alone, for the list would cover the joystick (feature 013, D-173).
     */
    const firstFlight = () => {
      const { hinted } = get()
      if (!hinted) writeHint('flight')
      const open = !hinted && !window.matchMedia('(pointer: coarse)').matches
      return { autopilot: { open, target: null }, hinted: true }
    }
    /** Beside a destination, which is then the last one (also after a landing called off). */
    const beside = (id: string) => ({ inRange: id, ...remembered(id) })
    /** Planet 404 is never the last place: Continue flight would give it away (feature 011). */
    const remembered = (id: string) => {
      if (id === PLANET_404) return {}
      writeLast(id)
      return { last: id }
    }
    const landedAt = (id: string) => ({
      phase: 'landed' as const,
      at: id,
      hasLanded: true,
      ...remembered(id),
    })
    return {
      scene: 'observatory',
      phase: 'hero',
      area: 'system',
      outside: null,
      warp: null,
      camera: readCamera(),
      autopilot: closed,
      inRange: null,
      last: null,
      hinted: readHints().includes('flight'),
      launchedFromHero: false,
      parkedFrom: null,
      continueTo: null,
      at: null,
      wanted: null,
      printedIn: false,
      hasLanded: false,
      ...calm,
      freed: 0,
      returnFocus: 'flight',
      ...onHill,

      launch: (options) => {
        if (get().phase !== 'hero') return
        set({
          phase: 'warping',
          warp: { direction: 'out', crossfade: options?.crossfade ?? false },
          launchedFromHero: true,
        })
      },

      continueFlight: (last) => {
        const { phase } = get()
        if (phase !== 'hero' && phase !== 'sky') return
        set({
          ...onHill,
          phase: 'warping',
          warp: { direction: 'out', crossfade: true },
          launchedFromHero: true,
          // Planet 404 isn't offered again on the hero: that would give it away.
          ...(last !== PLANET_404 && { last }),
          continueTo: last,
        })
      },

      depart: (options) => {
        const { phase, area, offer, autopilot } = get()
        if (!inFlight(phase)) return
        const { target } = autopilot
        const away = target !== null && areaOf(target) !== area
        if (!away && offer === null) return
        set({
          phase: 'warping',
          warp: {
            direction: area === 'system' ? 'far' : 'home',
            crossfade: options?.crossfade ?? false,
          },
          autopilot: { open: false, target: away ? target : null },
          inRange: null,
          ...calm,
        })
      },

      setOffer: (offer) => {
        if (get().offer !== offer) set({ offer })
      },

      swapped: () => {
        const { phase, warp, continueTo } = get()
        if (phase === 'returning') set({ scene: 'observatory', area: 'system', outside: null })
        else if (phase !== 'warping') return
        else if (warp?.direction === 'far') set({ area: 'void', outside: null })
        else if (warp?.direction === 'home') set({ area: 'system' })
        // Continue flight to the black hole leads straight there.
        else set({ scene: 'system', area: continueTo ? areaOf(continueTo) : 'system' })
      },

      revealed: () => {
        const { phase, continueTo, homeTo } = get()
        if (phase === 'returning') {
          set({
            phase: homeTo,
            warp: null,
            scene: 'observatory',
            area: 'system',
            outside: null,
            ...onHill,
          })
          return
        }
        if (phase !== 'warping') return
        if (onTrip(get())) {
          // The autopilot goes on to its target, if any.
          set({ phase: 'flying', warp: null })
          return
        }
        if (continueTo) {
          set({
            phase: 'flying',
            warp: null,
            scene: 'system',
            autopilot: { open: false, target: continueTo },
            continueTo: null,
            returnFocus: 'flight',
          })
          return
        }
        set({ phase: 'flying', warp: null, scene: 'system', ...firstFlight() })
      },

      returnToHero: (options) => {
        if (!inFlight(get().phase)) return
        set({
          phase: 'returning',
          warp: { direction: 'back', crossfade: options?.crossfade ?? false },
          autopilot: closed,
          inRange: null,
          wanted: null,
          homeTo: options?.to ?? 'hero',
          ...calm,
        })
      },

      hillOnly: () => {
        if (get().phase === 'returning') set({ homeTo: 'hero' })
      },

      returnHidden: () => {
        if (get().phase !== 'parked') return
        set({
          phase: 'hero',
          scene: 'observatory',
          area: 'system',
          outside: null,
          warp: null,
          autopilot: closed,
          inRange: null,
          parkedFrom: null,
          at: null,
          wanted: null,
          ...calm,
        })
      },

      park: () => {
        const { phase, at } = get()
        if (inFlight(phase) || phase === 'landed')
          set({ phase: 'parked', parkedFrom: phase as 'flying' | 'approaching' | 'landed' })
        // On its way in or out: it comes back in free flight, beside the destination.
        else if (atPlace(phase) && at)
          set({ phase: 'parked', parkedFrom: 'approaching', at: null, wanted: null, ...beside(at) })
      },

      unpark: (options) => {
        const { phase, parkedFrom } = get()
        if (phase !== 'parked') return
        const closes = options?.closing && parkedFrom === 'landed'
        set({ phase: closes ? 'takingOff' : (parkedFrom ?? 'flying'), parkedFrom: null })
      },

      enterRange: (id) => {
        const { phase, outside } = get()
        // Lost beside it, the planet isn't found by flying up to it (FR-021).
        if (!inFlight(phase) || (outside === 'lost' && id === PLANET_404)) return
        set({ phase: 'approaching', offer: null, ...beside(id) })
      },

      leaveRange: () => {
        if (get().phase !== 'approaching') return
        set({ phase: 'flying', inRange: null })
      },

      arrive: (id) => {
        if (!inFlight(get().phase)) return
        // The first flight, for who came by a wrong address.
        if (id === HOME) set({ phase: 'flying', ...firstFlight() })
        else set({ phase: 'landing', at: id, inRange: null, autopilot: closed, ...calm })
      },

      fly: (id, from = 'flight') => {
        const { phase } = get()
        // Between two places: the ship goes there afterwards (feature 006, V6).
        if (phase === 'trapped' || onTrip(get()))
          set({ autopilot: { open: false, target: id }, returnFocus: from })
        if (!inFlight(phase)) return
        // data-model.md › Journey: fly(id) → flying; the range is counted again on arrival.
        set({
          phase: 'flying',
          inRange: null,
          ...calm,
          autopilot: { open: false, target: id },
          returnFocus: from,
          // Asked for by name, who is lost beside it has found it.
          ...(id === PLANET_404 && get().outside ? { outside: 'through' as const } : {}),
        })
      },

      land: (id) => {
        if (!inFlight(get().phase)) return
        set({
          phase: 'landing',
          at: id,
          inRange: null,
          autopilot: closed,
          returnFocus: 'flight',
          ...calm,
        })
      },

      touchDown: () => {
        const { phase, at } = get()
        if (phase === 'landing' && at) set({ ...landedAt(at), wanted: null })
      },

      takeOff: (next) => {
        const { phase } = get()
        if (phase !== 'landing' && phase !== 'landed') return
        set({ phase: 'takingOff', wanted: next ?? null })
      },

      airborne: () => {
        const { phase, at, wanted } = get()
        if (phase !== 'takingOff') return
        if (wanted)
          set({
            phase: 'flying',
            at: null,
            inRange: null,
            autopilot: { open: false, target: wanted },
            returnFocus: 'flight',
          })
        else if (at) set({ phase: 'approaching', at: null, ...beside(at), ...firstFlight() })
      },

      want: (id) => set({ wanted: id }),

      printLost: (first = false) => {
        const { phase, printedIn } = get()
        if (phase !== 'hero' && phase !== 'parked') return
        set({
          ...noFlight,
          phase: 'printing',
          scene: 'system',
          outside: 'lost',
          printedIn: printedIn || first,
          returnFocus: 'flight',
        })
      },

      flyHome: () => {
        if (get().outside === 'lost') get().fly(HOME)
      },

      passed: () => {
        const { phase, area, outside } = get()
        if (inFlight(phase) && area === 'system' && outside === null) set({ outside: 'through' })
      },

      inside: () => {
        if (get().outside !== null) set({ outside: null })
      },

      fall: () => {
        const { phase, area, falling, autopilot } = get()
        if (!inFlight(phase) || area !== 'void' || falling || autopilot.target !== null) return
        set({ phase: 'flying', inRange: null, offer: null, falling: true })
      },

      caught: () => {
        if (!get().falling || !inFlight(get().phase)) return
        set({ phase: 'trapped', autopilot: closed, ...calm })
      },

      sent: () => {
        if (get().phase === 'trapped') set({ area: 'system' })
      },

      released: () => {
        const { phase, freed } = get()
        if (phase !== 'trapped') return
        set({ phase: 'flying', area: 'system', freed: freed + 1, returnFocus: 'flight' })
      },

      printIn: (id, first = false) => {
        const { phase, parkedFrom, inRange, autopilot, printedIn, area, outside, falling } = get()
        if (phase !== 'hero' && phase !== 'parked') return
        // Free flight again after a pause: its land prompt and its autopilot are still there.
        const resumes = id === null && parkedFrom !== null && parkedFrom !== 'landed'
        set({
          phase: 'printing',
          scene: 'system',
          area: id ? areaOf(id) : resumes ? area : 'system',
          // Also after a pause with the planet's card open: the ship is still there.
          outside: id === null ? outside : null,
          falling: resumes && falling,
          warp: null,
          at: id,
          wanted: null,
          inRange: resumes ? inRange : null,
          autopilot: resumes ? autopilot : closed,
          parkedFrom: resumes ? parkedFrom : null,
          printedIn: printedIn || first,
          returnFocus: 'flight',
        })
      },

      printed: () => {
        const { phase, at, parkedFrom, homeTo } = get()
        if (phase !== 'printing') return
        if (homeTo === 'sky') set({ phase: 'sky', ...onHill })
        else if (at) set(landedAt(at))
        else if (parkedFrom) set({ phase: parkedFrom, parkedFrom: null })
        // Lost, there is a way home to choose first: the help comes with the flight after it.
        else set({ phase: 'flying', ...(get().outside === 'lost' ? {} : firstFlight()) })
      },

      turnIn: () => {
        const { phase } = get()
        if (phase === 'hero' || phase === 'turning') set({ phase: 'turning', turn: 'in' })
      },

      turnBack: () => {
        const { phase } = get()
        if (phase === 'sky' || phase === 'turning') set({ phase: 'turning', turn: 'out' })
      },

      turned: () => {
        const { phase, turn } = get()
        if (phase === 'turning') set({ phase: turn === 'in' ? 'sky' : 'hero', turn: null })
      },

      printSky: (first = false) => {
        const { phase, printedIn } = get()
        if (phase !== 'hero' && phase !== 'parked') return
        set({
          ...noFlight,
          phase: 'printing',
          homeTo: 'sky',
          printedIn: printedIn || first,
        })
      },

      leaveSky: () => {
        if (inSky(get())) set({ phase: 'hero', ...onHill })
      },

      takeControl: () => {
        const { autopilot } = get()
        if (autopilot.target !== null)
          set({ autopilot: { ...autopilot, target: null }, wanted: null })
      },

      setCamera: (view) => {
        if (atPlace(get().phase)) return
        writeCamera(view)
        set({ camera: view })
      },

      nextCamera: () => {
        const next = ORDER[(ORDER.indexOf(get().camera) + 1) % ORDER.length] ?? 'high'
        get().setCamera(next)
      },

      toggleAutopilot: (open) => {
        const { autopilot, phase } = get()
        if (atPlace(phase) || phase === 'trapped') return
        set({ autopilot: { ...autopilot, open: open ?? !autopilot.open } })
      },

      reset: () =>
        set({
          ...noFlight,
          phase: 'hero',
          launchedFromHero: false,
          continueTo: null,
          returnFocus: 'flight',
        }),
    }
  })
}

let shared: JourneyStore | undefined

/** The visit's journey store (client only). */
export function journeyStore(): JourneyStore {
  return (shared ??= createJourneyStore())
}

/** For tests: start the next test with a fresh store. */
export function resetJourneyStore(): void {
  shared = undefined
}

/** React access to the shared store. */
export function useJourney<T>(selector: (state: JourneyState) => T): T {
  return useStore(journeyStore(), selector)
}
