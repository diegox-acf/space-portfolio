'use client'

// The console (contracts/terminal-dom.md), downloaded on its first opening (D-111). A native modal
// dialog as large as the window: the browser keeps everything behind out of reach. The host
// (plain/terminal-host.tsx) opens it, and hears here that it wants to close and that it is off.
import { useEffect, useLayoutEffect, useRef, type FormEvent, type KeyboardEvent } from 'react'
import { motion } from '../../tokens/generated/tokens.ts'
import { terminal } from '../../tokens/generated/terminal.ts'
import { reducedMotion } from '../plain/motion-preference.ts'
import type { ConsoleProps } from '../plain/terminal-host.tsx'
import { parse } from './parse.ts'
import './terminal.css'

/** Finds this chunk in the build (scripts/check-size.ts). */
export const TERMINAL_MARKER = 'sp:terminal-entry'

const touch = () => window.matchMedia('(pointer: coarse)').matches

export function Console({ phase, onExit, onGone }: ConsoleProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const output = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLInputElement>(null)

  useLayoutEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
    // On touch the text gets the focus, so the phone's keyboard stays closed (D-107).
    const first = touch() ? output : line
    first.current?.focus({ preventScroll: true })
  }, [])

  // Powering off: the picture goes, then the console sinks.
  useEffect(() => {
    if (phase !== 'closing') return
    const { sinkDelay, powerOff } = terminal.time
    const length = reducedMotion() ? motion.duration.reduced : sinkDelay + powerOff
    const timer = setTimeout(onGone, length)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one timer per power-off
  }, [phase])

  const onKeyDown = (event: KeyboardEvent) => {
    // Nothing typed here reaches the page or the flight.
    event.stopPropagation()
    if (event.key !== 'Escape' || event.nativeEvent.isComposing) return
    event.preventDefault()
    onExit()
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const typed = line.current
    if (!typed) return
    const { verb } = parse(typed.value)
    typed.value = ''
    if (verb === 'exit') onExit()
  }

  return (
    <dialog
      ref={dialog}
      className="terminal"
      aria-label="Terminal"
      aria-describedby="terminal-hint"
      data-phase={phase}
      data-entry={TERMINAL_MARKER}
      onKeyDown={onKeyDown}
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
        Type help for commands. Escape closes the terminal.
      </p>
      <div className="terminal-dim" />
      <div className="terminal-console">
        <div className="terminal-screen">
          <div
            ref={output}
            className="terminal-output"
            role="log"
            aria-label="Output"
            aria-live="polite"
            tabIndex={0}
          />
          <form className="terminal-line" onSubmit={onSubmit}>
            <input
              ref={line}
              className="terminal-input"
              type="text"
              aria-label="Command"
              maxLength={terminal.limit.characters}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
            />
          </form>
        </div>
        <div className="terminal-chin">
          <button type="button" className="terminal-off" onClick={onExit}>
            OFF<span className="sr-only">, turn off the terminal</span>
          </button>
        </div>
      </div>
    </dialog>
  )
}
