'use client'

// Feed the void (feature 006, void-dom.md › The field): a short text in, nothing out. What is typed
// is never stored, sent or logged; the place it is used in only says what eats it (FR-011 to FR-015).
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from 'react'
import { motion } from '../../tokens/generated/tokens.ts'
import { firstSigns, graphemes } from '../lib/graphemes.ts'
import { Button } from './button.tsx'

/** Signs, as people read them. */
export const LONGEST = 60
const SAYS = {
  eaten: 'Eaten. 0 bytes kept.',
  busy: 'Still chewing. One moment.',
  full: `${LONGEST} characters at most. The rest was left out.`,
} as const

export interface VoidFeedProps {
  /**
   * Eats a text. Resolves once it is gone, false when something else ended it; null while there is
   * no room for another.
   */
  feed: (text: string) => Promise<boolean> | null
  /** The box around the input, for an effect played in it (the plain page). */
  box?: RefObject<HTMLDivElement | null>
  /** Something was typed. */
  onTyped?: () => void
}

const never = () => () => {}
const coarse = () => window.matchMedia('(pointer: coarse)').matches

export function VoidFeed({ feed, box, onTyped }: VoidFeedProps) {
  // Without JavaScript there is no field, so nothing can ever be submitted (FR-014).
  const ran = useSyncExternalStore(
    never,
    () => true,
    () => false,
  )
  return ran ? <Form feed={feed} box={box} onTyped={onTyped} /> : null
}

function Form({ feed, box, onTyped }: VoidFeedProps) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const button = useRef<HTMLSpanElement>(null)
  /** What the field held before this change. */
  const before = useRef('')
  const mounted = useRef(true)
  /** Numbered, so words said twice are new words to a screen reader. */
  const [says, setSays] = useState<{ text: string; time: number } | null>(null)
  const say = (text: string) => setSays((last) => ({ text, time: (last?.time ?? 0) + 1 }))

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  // It empties itself, so the same words are said again next time.
  useEffect(() => {
    if (!says) return
    const timer = setTimeout(() => setSays(null), motion.void.field.status)
    return () => clearTimeout(timer)
  }, [says])

  /** Keeps the first 60 signs; what is added to a full field is turned down, wherever it was. */
  const cut = (field: HTMLInputElement) => {
    const { value } = field
    const kept = firstSigns(value, LONGEST)
    if (kept !== value) {
      const caret = field.selectionStart ?? value.length
      const start = caret - (value.length - before.current.length)
      const added =
        graphemes(before.current).length >= LONGEST &&
        value.slice(0, start) + value.slice(caret) === before.current
      field.value = added ? before.current : kept
      const at = added ? start : caret
      field.setSelectionRange(at, at)
      // Once, not at every key pressed on a full field.
      if (says?.text !== SAYS.full) say(SAYS.full)
    }
    before.current = field.value
  }

  const onInput = (event: FormEvent<HTMLInputElement>) => {
    onTyped?.()
    // A word still being composed is cut when it is done.
    if (!(event.nativeEvent as InputEvent).isComposing) cut(event.currentTarget)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    // Held down, Enter sends once.
    if (event.key === 'Enter' && event.repeat) event.preventDefault()
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const field = input.current
    if (!field) return
    cut(field)
    const text = field.value.trim()
    if (!text) return
    const eaten = feed(text)
    if (!eaten) {
      say(SAYS.busy)
      return
    }
    field.value = ''
    before.current = ''
    setSays(null)
    // On a phone the focus leaves the field, so its keyboard closes and the effect is seen (K1).
    if (!coarse()) field.focus()
    else button.current?.closest('button')?.focus({ preventScroll: true })
    void eaten.then((all) => {
      if (all && mounted.current) say(SAYS.eaten)
    })
  }

  return (
    <form className="void-feed" noValidate onSubmit={onSubmit}>
      <label className="section-label" htmlFor={`${id}text`}>
        Feed the void
      </label>
      <div className="void-row">
        <div ref={box} className="void-field">
          <input
            ref={input}
            id={`${id}text`}
            className="void-input"
            type="text"
            placeholder="type anything; the void will take it"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="send"
            aria-describedby={`${id}note`}
            onInput={onInput}
            onCompositionEnd={(event) => cut(event.currentTarget)}
            onKeyDown={onKeyDown}
          />
        </div>
        <Button small type="submit">
          <span ref={button}>Feed the void</span>
        </Button>
      </div>
      <p id={`${id}note`} className="void-note">
        nothing is sent anywhere · {LONGEST} characters at most
      </p>
      <p role="status" className="void-status">
        {says ? <span key={says.time}>{says.text}</span> : null}
      </p>
    </form>
  )
}
