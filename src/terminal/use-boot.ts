// The boot log, line by line (contracts/shell.md › Boot log): on the first opening of a visit.
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { terminal } from '../../tokens/generated/terminal.ts'
import { bootLog } from './commands.ts'
import { patch } from './drawings.ts'
import type { Step } from './output.tsx'
import type { SessionStore } from './session.ts'

const { powerOn, powerOnDelay, bootLine, drawingLine } = terminal.time
/** The tallest the drawing gets. */
const ROWS = patch(terminal.limit.characters).length

export function useBoot(
  session: SessionStore,
  { phone, still }: { phone: boolean; still: boolean },
) {
  // One log for the whole opening, also if the layout changes meanwhile.
  const [lines] = useState(() => bootLog(phone))
  const [playing, setPlaying] = useState(() => !session.getState().booted)
  const [at, setAt] = useState(-1)
  // Reduced motion, from the start or switched on meanwhile, ends it for good.
  if (playing && still) setPlaying(false)
  const steps = useMemo(
    () =>
      lines.flatMap((line, i): Step[] =>
        line.kind === 'drawing'
          ? Array.from({ length: ROWS }, (_, row) => ({ line: i, rows: row + 1 }))
          : [{ line: i }],
      ),
    [lines],
  )

  useLayoutEffect(() => {
    if (!session.getState().booted) session.getState().boot(lines)
  }, [session, lines])

  useEffect(() => {
    if (!playing) return
    const next = at + 1
    // The picture comes on first.
    const wait = at < 0 ? powerOnDelay + powerOn : steps[next]?.rows ? drawingLine : bootLine
    const timer = setTimeout(() => (steps[next] ? setAt(next) : setPlaying(false)), wait)
    return () => clearTimeout(timer)
  }, [playing, at, steps])

  const booting = playing && !still
  return {
    booting,
    /** What is printed so far; all of it when undefined. */
    upTo: booting ? (steps[at] ?? { line: -1 }) : undefined,
    step: booting ? at : steps.length,
    finish: () => setPlaying(false),
  }
}
