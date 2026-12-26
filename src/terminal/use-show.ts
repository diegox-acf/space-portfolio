// What still moves after a command (contracts/shell.md): the disk of `plot`, and the panic, which
// comes line by line. It stops at a key, a tap, a new command, a hidden tab or closing.
import { useCallback, useEffect, useState } from 'react'
import { terminal } from '../../tokens/generated/terminal.ts'
import { PANIC, type Show } from './commands.ts'
import type { Step } from './output.tsx'

const { plot, panicStep, panicEnd } = terminal.time
const LAST = PANIC.length - 1

/** `still`: nothing may move, for reduced motion or because it powers off. */
export function useShow(still: boolean) {
  /** A new object each time: a second `plot` has its own six seconds. */
  const [show, setShow] = useState<{ what: Show } | null>(null)
  /** The last line of the panic that is printed. */
  const [at, setAt] = useState(LAST)
  // It ends for good: it doesn't go on when motion is allowed again.
  if (show && still) setShow(null)

  const play = useCallback((what: Show) => {
    setShow({ what })
    setAt(0)
  }, [])
  const stop = useCallback(() => setShow(null), [])

  useEffect(() => {
    if (show?.what !== 'plot') return
    const timer = setTimeout(stop, plot)
    return () => clearTimeout(timer)
  }, [show, stop])
  useEffect(() => {
    if (show?.what !== 'panic') return
    const next = at + 1
    const timer = setTimeout(
      () => (next < LAST ? setAt(next) : stop()),
      next < LAST ? panicStep : panicEnd,
    )
    return () => clearTimeout(timer)
  }, [show, at, stop])
  useEffect(() => {
    if (!show) return
    const onHidden = () => document.hidden && stop()
    document.addEventListener('visibilitychange', onHidden)
    return () => document.removeEventListener('visibilitychange', onHidden)
  }, [show, stop])

  const upTo: Step | undefined = show?.what === 'panic' && !still ? { line: at } : undefined
  return {
    play,
    stop,
    turning: show?.what === 'plot' && !still,
    /** What is printed of the last block; all of it when undefined. */
    upTo,
    step: upTo?.line ?? LAST,
  }
}
