// What plays when (feature 010, contracts/moments.md): it follows the stores that already say what
// happens, and the port for what they don't know (src/state/sound.ts). The sounds are effects.ts.
import { journeyStore, type JourneyState, type JourneyStore } from '../state/journey-store.ts'
import { listen, type Report } from '../state/sound.ts'
import { terminalStore, type TerminalStore } from '../state/terminal-store.ts'
import { voidStore, type VoidStore } from '../state/void-store.ts'
import { reducedMotion } from '../plain/motion-preference.ts'
import { skyMotion } from '../../tokens/generated/sky.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import { warpLength, type How, type Name } from './effects.ts'
import type { Voice } from './engine.ts'

/** What the director needs of the output. */
export interface Instrument {
  /** Seconds, on the output's own clock. */
  now: () => number
  /** False while the browser has stopped it, for a phone call: what is planned then would come all at once. */
  ready: () => boolean
  play: (name: Name, how?: How) => Pick<Voice, 'end' | 'fade'>
  /** The background steps back for so long; 0 brings it back. */
  stepBack: (seconds: number) => void
}

/** Sounds at the same time. The short ones leave room for a movement, a landing and the held ones. */
export const MOST = 24
const SHORT_MOST = MOST - 4
/** data-model.md › Moment.gap, in seconds. */
const GAP: Partial<Record<Name, number>> = { key: 0.045, press: 0.06 }
/** How fast a sound goes that ends early. */
const EARLY = 0.1
/** A movement that ends so shortly before its time isn't early: frames and sound have two clocks. */
const SLACK = 0.15
const FLASH = motion.duration.warpFlash / 1000
const THUMP = (motion.landing.shipGone * motion.duration.land) / 1000

export function createDirector(
  { now, ready, play, stepBack }: Instrument,
  stores: { journey: JourneyStore; terminal: TerminalStore; meals: VoidStore } = {
    journey: journeyStore(),
    terminal: terminalStore(),
    meals: voidStore(),
  },
) {
  const { journey, terminal, meals } = stores
  let on = false
  const hears = () => on && ready()
  const playing = new Set<Pick<Voice, 'end' | 'fade'>>()
  const lastAt = new Map<Name, number>()
  type Timed = { voice: Pick<Voice, 'end' | 'fade'>; until: number } | null
  /** One movement at a time; until `until`, an end is an early one. */
  let movement: Timed = null
  /** The landing whose thump is still to come. */
  let landing: Timed = null
  let rock: Pick<Voice, 'end' | 'fade'> | null = null
  const held = new Map<Name, Pick<Voice, 'end' | 'fade'>>()
  /** data-model.md › Round.state. */
  let round: 'waiting' | 'sounding' | 'done' = 'waiting'

  const start = (name: Name, how?: How) => {
    const voice = play(name, how)
    playing.add(voice)
    return voice
  }

  const short = (name: Name) => {
    const at = now()
    for (const voice of playing) if (voice.end <= at) playing.delete(voice)
    if (playing.size >= SHORT_MOST || at - (lastAt.get(name) ?? -1) < (GAP[name] ?? 0)) return
    lastAt.set(name, at)
    return start(name)
  }

  const cut = () => {
    movement?.voice.fade(EARLY)
    movement = null
  }
  const move = (name: Name, how: How, length: number) => {
    cut()
    movement = { voice: start(name, how), until: now() + (how.calm ? 0 : length - SLACK) }
  }
  /** The movement is over: in its own time, or cut off. */
  const settle = () => {
    if (!movement || now() >= movement.until) return void (movement = null)
    cut()
    stepBack(0)
  }

  const hold = (name: 'trap' | 'hum', wanted: boolean, fade: number) => {
    const voice = held.get(name)
    if (wanted === Boolean(voice)) return
    if (name === 'trap') stepBack(wanted ? Infinity : 0)
    if (wanted) held.set(name, start(name, { calm: reducedMotion() }))
    else {
      voice?.fade(fade)
      held.delete(name)
    }
  }
  /** The two that last as long as something does. */
  const holdOn = () => {
    const { falling, phase } = journey.getState()
    const { paused, phase: screen } = terminal.getState()
    hold('trap', on && falling && !paused, phase === 'trapped' ? 0.6 : 0.3)
    hold('hum', on && screen === 'open', 0.3)
  }

  const onJourney = (state: JourneyState, was: JourneyState) => {
    const { phase, warp, turn } = state
    if (phase === 'hero' && was.phase !== 'hero') round = 'waiting'
    if (!hears()) return
    if (was.phase === 'hero' && phase !== 'hero') {
      rock?.fade(EARLY)
      rock = null
    }
    if (warp !== was.warp) {
      if (!warp) settle()
      else {
        const length = warpLength(warp.direction)
        const calm = warp.crossfade
        move(
          warp.direction === 'out' ? 'launch' : 'trip',
          calm ? { calm } : { length },
          length - FLASH,
        )
        if (!calm) stepBack(length)
      }
    }
    if (phase === 'turning' && (was.phase !== phase || was.turn !== turn)) {
      const back = turn === 'out'
      const length = (back ? skyMotion.turnOut : skyMotion.turnIn) / 1000
      move('turn', { back, calm: reducedMotion() }, length)
    } else if (was.phase === 'turning' && phase !== 'turning') settle()

    if (phase !== was.phase) {
      if (phase === 'landing') {
        const wait = reducedMotion() ? 0 : THUMP
        landing = { voice: start('land', { wait }), until: now() + wait }
      } else if (was.phase === 'landing') {
        // Called off in the air: the ship never touches down.
        if (landing && phase !== 'landed' && now() < landing.until) landing.voice.fade(0)
        landing = null
      }
      // Back from a page the card is simply there.
      if (phase === 'landed' && (was.phase === 'landing' || was.phase === 'printing'))
        short('cardOpen')
      if (phase === 'takingOff' && was.phase === 'landed') short('cardClose')
    }
  }

  const onReport = (what: Report) => {
    // Also from a plain page, which the journey doesn't notice (D-147).
    if (what === 'arrived') return void (round = 'waiting')
    if (what === 'skip') {
      if (movement) stepBack(0)
      return cut()
    }
    // The hero is drawn until the flash of a warp, but it has been left (contracts/moments.md).
    const here = journey.getState().phase === 'hero'
    if (what === 'first' && here && hears() && round === 'waiting') round = 'sounding'
    const counts = here && round === 'sounding'
    // Heard or not, its crack ends the round.
    if (what === 'crack' && counts) round = 'done'
    if (!hears()) return
    if (what === 'press' || what === 'key' || what === 'zip') short(what)
    else if (what === 'asteroid' && counts) rock = short(what) ?? null
    else if (counts) short(what === 'crack' ? what : 'zip')
  }

  /** Without its sound, then: nothing on the site may depend on it (FR-015). */
  const safely =
    <A extends unknown[]>(run: (...args: A) => void) =>
    (...args: A) => {
      try {
        run(...args)
      } catch {
        // Silent.
      }
    }
  const stops = [
    listen(safely(onReport)),
    journey.subscribe(
      safely((state, was) => {
        onJourney(state, was)
        holdOn()
      }),
    ),
    terminal.subscribe(
      safely(({ phase }, was) => {
        if (hears() && phase !== was.phase && (phase === 'open' || phase === 'closing'))
          short('switch')
        holdOn()
      }),
    ),
    meals.subscribe(
      safely(({ named }, was) => void (hears() && named && !was.named && short('collected'))),
    ),
  ]

  return {
    /** Whether anything is heard. What plays fades with it; what is held comes back (data-model.md). */
    audible: (next: boolean, fade: number) => {
      if (next === on) return
      on = next
      if (!on) {
        for (const voice of playing) voice.fade(fade)
        playing.clear()
        held.clear()
        movement = landing = rock = null
        stepBack(0)
      }
      holdOn()
    },
    /** For tests: on the site it listens for the whole visit. */
    end: () => {
      for (const stop of stops) stop()
    },
  }
}
