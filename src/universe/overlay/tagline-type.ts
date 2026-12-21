// The tagline's typewriter (D-070; data-model.md › Typed line; hero-dom.md › Tagline). The frame
// driver advances it, so it pauses with the scene and resumes where it stopped. It builds its
// line in the hero's empty container, again whenever the hero is replaced (another route and
// back), the way the name loop finds the wordmark.
import { profile } from '../../../content/profile.ts'
import { motion } from '../../../tokens/generated/tokens.ts'
import {
  nextPhrase,
  textAt,
  turnLength,
  turnPlan,
  typeWidth,
  type TypeStep,
} from '../logic/tagline-type.ts'

const T = motion.taglineType

export interface TaglineType {
  /** One frame: `delta` in seconds; `active` is false under reduced motion (the first phrase). */
  frame: (delta: number, active: boolean) => void
  /** Back to the first phrase, as after reduced motion is turned off. */
  reset: () => void
  dispose: () => void
}

export function createTaglineType(
  { lead, phrases }: { lead: string; phrases: readonly string[] } = profile.tagline,
): TaglineType {
  const width = typeWidth(phrases)
  let container: HTMLElement | null = null
  let textElement: HTMLElement | null = null
  let cursor: HTMLElement | null = null
  let time = 0
  // The current phrase, when its hold started, and the turn to the next one once the hold ends.
  let turn = 0
  let turnAt = 0
  let plan: TypeStep[] | null = null
  let shown = phrases[0] ?? ''
  let blinkOn = true

  const show = (text: string) => {
    shown = text
    if (textElement && textElement.textContent !== text) textElement.textContent = text
  }
  const blink = (on: boolean | null) => {
    if (!cursor) return
    // null hides it (reduced motion); otherwise on or off for the blink.
    const value = on === null ? 'hidden' : String(on)
    if (cursor.dataset.on !== value) cursor.dataset.on = value
  }

  /**
   * Builds the lead and the typed line in the hero's container, if it is new. React renders that
   * container empty and never updates it, so the line is the typewriter's own. The universe loads
   * after hydration, so React never sees it. While no hero is on the page (other routes) this is
   * one selector lookup per frame, and the driver pauses with the stage hidden.
   */
  const ensure = () => {
    if (container?.isConnected) return
    container = document.querySelector<HTMLElement>('.hero .tagline-type')
    textElement = cursor = null
    if (!container) return
    const leadElement = document.createElement('span')
    leadElement.className = 'tagline-type-lead'
    // On its own line above the typed line, so no "·" (D-067).
    leadElement.textContent = lead
    const line = document.createElement('span')
    line.className = 'tagline-type-line'
    // The line keeps the longest phrase's width; its letters shrink to fit (globals.css).
    line.style.setProperty('--chars', String(width))
    textElement = document.createElement('span')
    textElement.className = 'tagline-type-text'
    cursor = document.createElement('span')
    cursor.className = 'tagline-type-cursor'
    line.append(textElement, cursor)
    container.replaceChildren(leadElement, line)
    textElement.textContent = shown
    cursor.dataset.on = String(blinkOn)
  }

  const still = () => {
    time = turn = turnAt = 0
    plan = null
    show(phrases[0] ?? '')
  }

  return {
    frame: (delta, active) => {
      ensure()
      if (!active) {
        if (time !== 0 || plan !== null || shown !== (phrases[0] ?? '')) still()
        blink(null)
        return
      }
      // The line shows from `ready`, after the loading screen's stamp (D-072): the first hold
      // counts from then. The driver caps `delta`, so a long frame never skips a whole turn.
      if (document.documentElement.dataset.universe === 'ready') time += delta * 1000
      const elapsed = time - turnAt - T.hold
      if (phrases.length > 1 && elapsed >= 0) {
        plan ??= turnPlan(phrases[turn] ?? '', phrases[nextPhrase(turn, phrases.length)] ?? '')
        show(textAt(plan, elapsed))
        if (elapsed >= turnLength(plan)) {
          // The new phrase is whole: its hold starts now.
          turnAt += T.hold + turnLength(plan)
          turn = nextPhrase(turn, phrases.length)
          plan = null
        }
      }
      // The cursor stays lit while the text changes, and blinks while the phrase is whole.
      blinkOn = plan !== null || Math.floor(time / (T.blink / 2)) % 2 === 0
      blink(blinkOn)
    },
    reset: still,
    dispose: () => {
      container?.replaceChildren()
      container = textElement = cursor = null
    },
  }
}
