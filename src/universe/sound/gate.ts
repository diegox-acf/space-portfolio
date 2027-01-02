// Whether anything is heard (feature 010, data-model.md › Gate). It fetches the sounds when the browser
// is idle, opens the audio output inside the first press (D-165), and fades it wherever its button isn't
// in sight. The output and the file last for the visit, whatever the universe does.
import { whenIdle } from '../../plain/after-first-paint.ts'
import { journeyStore } from '../../state/journey-store.ts'
import { modeStore } from '../../state/mode-store.ts'
import {
  hear,
  onSound,
  soundAvailable,
  soundGone,
  soundMuted,
  soundStarts,
} from '../../state/sound.ts'

export type Sounds = Pick<typeof import('../../audio/index.ts'), 'startSound'>

/** Something that can be pressed: it makes a stamp. */
const PRESSABLE = 'a[href], button, label, input, summary'
/** Where the visitor flies and looks around, by holding, dragging and keys. */
const PICTURE = '#flight-area, #sky-area'
/** Keys that only move the focus or belong to the browser, and the one that mutes. */
const NOT_A_PRESS = /^(Tab|Escape|Shift|Control|Alt|Meta|m)$/i
/** Seconds: muting is quick; otherwise a link's stamp is still heard. */
const MUTE = 0.03
const LEAVE = 0.3
/** ms: the file is fetched by then, idle or not. */
const LATEST = 2000
/** A phone lies close by: 3 dB less (FR-013). */
const PHONE = 0.708

let output: AudioContext | null = null
let sounds: Sounds | null = null
let playing: ReturnType<Sounds['startSound']> | null = null
let waiting = false
let asked = false
/** When it was unmuted before the file was there: a file that is quick brings the stamp with it. */
let stamp = -Infinity
const QUICK = 1000
let shown = false
let seen = false
let fetchSounds: () => Promise<Sounds>

const onScreen = () => {
  const { view, universe } = modeStore().getState()
  return shown && view === 'universe' && universe === 'ready'
}

const audible = () => {
  const { phase } = journeyStore().getState()
  return (
    !soundMuted() &&
    !document.hidden &&
    onScreen() &&
    phase !== 'parked' &&
    (phase !== 'hero' || seen)
  )
}

/** No sound for this visit, then: nothing else may notice (FR-015). */
const fail = () => {
  output?.close().catch(() => {})
  output = playing = null
  soundGone()
}

const load = () => {
  waiting = false
  if (asked || !shown || soundMuted() || !soundAvailable()) return
  asked = true
  fetchSounds().then((file) => {
    sounds = file
    join()
  }, fail)
}

const update = (fade = LEAVE) => {
  if (!asked && !waiting && onScreen() && !soundMuted() && soundAvailable()) {
    waiting = true
    whenIdle(load, LATEST)
  }
  try {
    playing?.audible(audible(), fade)
  } catch {
    fail()
  }
}

/** The output meets the file, whichever comes last. */
const join = () => {
  if (output && sounds && !playing) {
    try {
      const phone = window.matchMedia('(pointer: coarse)').matches
      playing = sounds.startSound(output, phone ? PHONE : 1)
    } catch {
      fail()
    }
  }
  update()
  if (!playing) return
  if (performance.now() - stamp < QUICK) hear('press')
  stamp = -Infinity
}

/** Only ever inside a press of the visitor's (D-148, D-165): browsers refuse it anywhere else. */
const open = () => {
  load()
  // An iPhone may not have taken the press before for one: it is asked again.
  if (!playing) output?.resume().catch(() => {})
  if (!output && soundAvailable()) {
    try {
      // An iPhone then mixes it with the visitor's music, and obeys silent mode.
      const { audioSession } = navigator as { audioSession?: { type: string } }
      if (audioSession) audioSession.type = 'ambient'
      const opened = (output = new AudioContext())
      // The browser may refuse this press and allow a later one.
      const begun = () => opened.state === 'running' && soundStarts()
      opened.onstatechange = begun
      opened.resume().then(begun, () => {})
    } catch {
      fail()
    }
  }
  join()
}

/** Before the button's own work: what it starts is then heard from its first moment. */
const onClick = (event: MouseEvent) => {
  if (soundMuted() || !(event.target instanceof Element)) return
  const pressed = event.target.closest(PRESSABLE)
  // The mute button and its switch speak for themselves.
  if (pressed?.closest('[data-mutes]')) return
  open()
  if (pressed && !pressed.closest('.terminal')) hear('press')
}

/** What no click may follow: a finger that held the picture, a mouse button still down, a key (D-165). */
const onPicture = (event: Event) => {
  const { type, target } = event
  if (soundMuted() || !(target instanceof Element && target.closest(PICTURE))) return
  // A finger that has only gone down may still scroll or zoom: to a browser that is no press yet.
  if (type === 'pointerdown' && (event as PointerEvent).pointerType !== 'mouse') return
  if (type === 'keydown') {
    const { key, altKey, ctrlKey, metaKey } = event as KeyboardEvent
    if (altKey || ctrlKey || metaKey || NOT_A_PRESS.test(key)) return
  }
  open()
}
const HANDS = ['pointerdown', 'pointerup', 'touchend', 'keydown']

const onChoice = (here?: boolean) => {
  if (here && !soundMuted()) {
    stamp = performance.now()
    open()
  } else update(MUTE)
}

/** The hero's mute button came into view, or left it (D-149). */
export const buttonSeen = (now: boolean) => {
  seen = now
  update()
}

/** Runs with the universe; the cleanup fades the sound. */
export function startGate(from: () => Promise<Sounds> = () => import('../../audio/index.ts')) {
  fetchSounds = from
  shown = true
  const visible = () => update()
  document.addEventListener('click', onClick, true)
  for (const type of HANDS) document.addEventListener(type, onPicture, true)
  document.addEventListener('visibilitychange', visible)
  const stops = [
    onSound(onChoice),
    modeStore().subscribe(visible),
    journeyStore().subscribe(visible),
  ]
  update()
  return () => {
    shown = seen = false
    document.removeEventListener('click', onClick, true)
    for (const type of HANDS) document.removeEventListener(type, onPicture, true)
    document.removeEventListener('visibilitychange', visible)
    for (const stop of stops) stop()
    update()
  }
}

/** For tests: a new visit. */
export function resetGate(): void {
  output = sounds = playing = null
  waiting = asked = shown = seen = false
  stamp = -Infinity
}
