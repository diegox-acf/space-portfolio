// Where the text is on the screen (research R7): how many columns fit, whether there is more below,
// and the place being read, which a resize, another layout or a new font must not lose.
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { columnsIn, hasMore, screenStart, turnPage } from './fit.ts'

/** Characters in the hidden line that measures the font. */
export const PROBE = '0'.repeat(20)

interface View {
  /** 0 until the font is measured. */
  columns: number
  /** There is text below. */
  more: boolean
}

/** A line of a block, also inside a list. */
const LINE = 'p, .terminal-drawing'

/** The first line that shows, and how far it is scrolled past. */
function firstLine(output: HTMLElement) {
  const shows = (element: HTMLElement) =>
    element.offsetTop + element.offsetHeight > output.scrollTop + 1
  const block = ([...output.children] as HTMLElement[]).find(shows)
  const line = [...(block?.querySelectorAll<HTMLElement>(LINE) ?? [])].find(shows) ?? block
  return line ? { line, past: output.scrollTop - line.offsetTop } : null
}

/** Keeps the scroll place of `output`. `probe` holds PROBE in the same font. */
function createReader(output: HTMLElement, probe: HTMLElement, onView: (view: View) => void) {
  /** Null: the end shows, and stays in view. */
  let reading: ReturnType<typeof firstLine> = null
  let columns = 0
  const sizes = () => ({
    at: output.scrollTop,
    view: output.clientHeight,
    total: output.scrollHeight,
  })
  const look = () => {
    const more = hasMore(sizes())
    reading = more ? firstLine(output) : null
    onView({ columns, more })
  }
  /** Back to the place being read, after something changed around it. */
  const restore = () => {
    output.scrollTop = reading?.line.isConnected
      ? reading.line.offsetTop + Math.min(reading.past, reading.line.offsetHeight - 1)
      : output.scrollHeight
    look()
  }
  const measure = () => {
    // Not the drawn box: the power-on squeezes the picture to nothing while this is first measured.
    columns = columnsIn(output.clientWidth, probe.offsetWidth / PROBE.length)
    restore()
  }
  return {
    look,
    restore,
    measure,
    /** A new result: from its first line when it is longer than the screen, else the end. */
    showLast: () => {
      const block = output.lastElementChild as HTMLElement | null
      const { view, total } = sizes()
      const place = block ? { top: block.offsetTop, height: block.offsetHeight } : null
      output.scrollTop = place ? screenStart({ ...place, view, total }) : 0
      look()
    },
    turn: (way: 1 | -1) => {
      output.scrollTop = turnPage({ ...sizes(), line: probe.offsetHeight }, way)
      look()
    },
  }
}

export function useScreen(
  output: RefObject<HTMLElement | null>,
  probe: RefObject<HTMLElement | null>,
  /** The last block; how much of the boot log is printed; which layout. */
  { last, step, phone }: { last: number | undefined; step: number; phone: boolean },
) {
  const [view, setView] = useState<View>({ columns: 0, more: false })
  const reader = useRef<ReturnType<typeof createReader>>(null)

  useLayoutEffect(() => {
    const element = output.current
    const letters = probe.current
    if (!element || !letters) return
    const now = createReader(element, letters, (next) =>
      setView((old) => (old.columns === next.columns && old.more === next.more ? old : next)),
    )
    reader.current = now
    now.measure()
    element.addEventListener('scroll', now.look, { passive: true })
    // The window, the layout, or the font when it arrives.
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(now.measure)
    watch?.observe(element)
    watch?.observe(letters)
    return () => {
      element.removeEventListener('scroll', now.look)
      watch?.disconnect()
      reader.current = null
    }
  }, [output, probe])

  useLayoutEffect(() => reader.current?.restore(), [view.columns, phone])
  useLayoutEffect(() => reader.current?.showLast(), [last, step])

  return { ...view, turn: (way: 1 | -1) => reader.current?.turn(way) }
}
