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
  /** Lines that show at once, counted up to the highest drawing. */
  room: number
}
const HIGHEST = 13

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
  let room = 0
  /** The block with what the void eats, while it does. */
  let fed: Element | null = null
  const sizes = () => ({
    at: output.scrollTop,
    view: output.clientHeight,
    total: output.scrollHeight,
  })
  const look = () => {
    const more = hasMore(sizes())
    reading = more ? firstLine(output) : null
    onView({ columns, more, room })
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
    room = Math.min(HIGHEST, Math.floor(output.clientHeight / (probe.offsetHeight || Infinity)))
    restore()
  }
  /** A new result: from its first line when it is longer than the screen, else the end. */
  const showLast = (feeds: boolean) => {
    const block = output.lastElementChild as HTMLElement | null
    const ended = !feeds && fed !== null && fed === block
    fed = feeds ? block : null
    // Someone who has scrolled away meanwhile stays where they are.
    if (ended && reading) return restore()
    // What is eaten is at the end of its block, and never higher than the screen.
    if (feeds) {
      output.scrollTop = output.scrollHeight
      return look()
    }
    const { view, total } = sizes()
    const place = block ? { top: block.offsetTop, height: block.offsetHeight } : null
    output.scrollTop = place ? screenStart({ ...place, view, total }) : 0
    look()
  }
  return {
    look,
    restore,
    measure,
    /** More lines in a block that was printed before. */
    grown: (isLast: boolean, feeds: boolean) => (isLast && !reading ? showLast(feeds) : restore()),
    showLast,
    turn: (way: 1 | -1) => {
      output.scrollTop = turnPage({ ...sizes(), line: probe.offsetHeight }, way)
      look()
    },
  }
}

export function useScreen(
  output: RefObject<HTMLElement | null>,
  probe: RefObject<HTMLElement | null>,
  /** The last block, and the one that got more lines; how much of the boot log is printed; which layout. */
  {
    last,
    filled,
    step,
    phone,
    feeds,
  }: {
    last: number | undefined
    filled: { id: number } | null
    step: number
    phone: boolean
    feeds: boolean
  },
) {
  const [view, setView] = useState<View>({ columns: 0, more: false, room: 0 })
  const reader = useRef<ReturnType<typeof createReader>>(null)

  useLayoutEffect(() => {
    const element = output.current
    const letters = probe.current
    if (!element || !letters) return
    const now = createReader(element, letters, (next) =>
      setView((old) =>
        old.columns === next.columns && old.more === next.more && old.room === next.room
          ? old
          : next,
      ),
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
  const latest = useRef({ last, feeds })
  useLayoutEffect(() => {
    if (filled) reader.current?.grown(filled.id === latest.current.last, latest.current.feeds)
  }, [filled])
  useLayoutEffect(() => {
    latest.current = { last, feeds }
    reader.current?.showLast(feeds)
  }, [last, step, feeds])

  return { ...view, turn: (way: 1 | -1) => reader.current?.turn(way) }
}
