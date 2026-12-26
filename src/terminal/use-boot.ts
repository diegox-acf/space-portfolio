// The boot log, line by line (contracts/shell.md › Boot log): on the first opening of a visit, and
// again with `reboot`.
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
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
  // The same log until the next one, also if the layout changes meanwhile.
  const [lines, setLines] = useState(() => bootLog(phone))
  const [playing, setPlaying] = useState(() => !session.getState().booted)
  const [at, setAt] = useState(-1)
  /** Before its first line: the picture comes on first, unless it is on already. */
  const [lead, setLead] = useState(powerOnDelay + powerOn)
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
    const wait = at < 0 ? lead : steps[next]?.rows ? drawingLine : bootLine
    const timer = setTimeout(() => (steps[next] ? setAt(next) : setPlaying(false)), wait)
    return () => clearTimeout(timer)
  }, [playing, at, steps, lead])

  const again = useCallback(() => {
    const log = bootLog(phone)
    session.getState().clear()
    session.getState().boot(log)
    setLines(log)
    setLead(bootLine)
    setAt(-1)
    setPlaying(true)
  }, [session, phone])

  const booting = playing && !still
  return {
    booting,
    /** What is printed so far; all of it when undefined. */
    upTo: booting ? (steps[at] ?? { line: -1 }) : undefined,
    step: booting ? at : steps.length,
    finish: () => setPlaying(false),
    again,
  }
}
