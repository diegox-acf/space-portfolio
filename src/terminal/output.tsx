// The text (contracts/terminal-dom.md › Structure): one block per command. What is printed never
// changes, so it is drawn once and announced once; tonight's sky adds its lines later. Only a turning disk
// and what the void eats are redrawn, and those are hidden from screen readers.
import { Fragment, memo, useEffect, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { isExternal, plainClick } from '../lib/links.ts'
import { terminal } from '../../tokens/generated/terminal.ts'
import { prompt } from './commands.ts'
import { feeding, patch, plot } from './drawings.ts'
import { isNarrow } from './fit.ts'
import type { Line, Part } from './lines.ts'
import type { Block } from './session.ts'

/** Before the first measure, and where nothing is laid out. */
const USUAL_COLUMNS = 80
const { plotFrame, voidFrame } = terminal.time

interface Printing {
  phone: boolean
  columns: number
  /** Rows that show at once, up to the highest drawing. */
  room: number
  /** Pressable names are in the Tab order. */
  reachable: boolean
  onRun: (command: string) => void
  /** A link to a page of this site. */
  onLink: (href: string) => void
  /** Reduced motion. */
  still: boolean
  /** The void has eaten all of it. */
  onEaten: () => void
}

function PartView({ part, reachable, onRun, onLink }: { part: Part } & Printing) {
  if (typeof part === 'string') return part
  const tabIndex = reachable ? undefined : -1
  if ('run' in part)
    return (
      <button
        type="button"
        className="terminal-name"
        tabIndex={tabIndex}
        onClick={() => onRun(part.run)}
      >
        {part.text}
      </button>
    )
  const { href } = part
  return (
    <a
      href={href}
      download={part.file}
      className="terminal-name"
      tabIndex={tabIndex}
      onClick={(event) => {
        if (part.file || isExternal(href) || !plainClick(event)) return
        event.preventDefault()
        onLink(href)
      }}
    >
      {part.text}
    </a>
  )
}

/** The black hole. Once its disk stops, it stays as it is. */
function Plot({ columns, turning }: { columns: number; turning: boolean }) {
  const [turned, setTurned] = useState(0)
  useEffect(() => {
    if (!turning) return
    const timer = setInterval(() => setTurned((ms) => ms + plotFrame), plotFrame)
    return () => clearInterval(timer)
  }, [turning])
  return plot(columns, turned / 1000).join('\n')
}

/** A sign of another font, in the place of `cells` characters. */
function Box({ cells, children }: { cells: number; children: string }) {
  const box = useRef<HTMLElement>(null)
  // The page's policy allows no style in the markup.
  useLayoutEffect(() => {
    box.current!.style.width = `${cells}ch`
  }, [cells])
  return (
    <b ref={box} data-box={cells}>
      {children}
    </b>
  )
}

/** What the void eats, until all of it is gone; screen readers have the two lines around it. */
function Feeding({
  text,
  columns,
  room,
  still,
  onDone,
}: {
  text: string
  columns: number
  room: number
  still: boolean
  onDone: () => void
}) {
  const [ms, setMs] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setMs((now) => now + voidFrame), voidFrame)
    return () => clearInterval(timer)
  }, [])
  const rows = feeding(text, { columns, room, still }, ms)
  const over = rows === null
  useEffect(() => {
    if (over) onDone()
  }, [over, onDone])
  return (
    <div className="terminal-drawing" aria-hidden="true">
      <pre className="terminal-feeding">
        {rows?.map((runs, row) => (
          <Fragment key={row}>
            {runs.map(({ text: signs, bright, box }, i) =>
              !bright ? (
                signs
              ) : box ? (
                <Box key={i} cells={box}>
                  {signs}
                </Box>
              ) : (
                <b key={i}>{signs}</b>
              ),
            )}
            {'\n'}
          </Fragment>
        ))}
      </pre>
    </div>
  )
}

function LineView({
  line,
  rows,
  turning,
  ...printing
}: { line: Line; rows?: number; turning: boolean } & Printing) {
  const columns = printing.columns || USUAL_COLUMNS
  if (line.kind === 'gap') return <p className="terminal-gap" aria-hidden="true" />
  if (line.kind === 'drawing')
    return (
      <div className="terminal-drawing">
        {/* Text, not a label: a live region reads what is added to it. */}
        <span className="sr-only">{line.alt}</span>
        <pre aria-hidden="true">
          {line.name === 'plot' ? (
            <Plot columns={columns} turning={turning} />
          ) : (
            patch(columns).slice(0, rows).join('\n')
          )}
        </pre>
      </div>
    )
  if (line.kind === 'row')
    return (
      <p className="terminal-row" data-narrow={isNarrow(columns)}>
        <span className="terminal-row-name">
          <PartView part={line.name} {...printing} />
        </span>{' '}
        <span className="terminal-row-note">{line.note}</span>
      </p>
    )
  return (
    <p
      className="terminal-text"
      data-tone={line.tone}
      data-indent={line.indent}
      data-caps={line.caps}
      data-item={line.mark !== undefined || undefined}
      role={line.heading && 'heading'}
      aria-level={line.heading}
    >
      {line.mark !== undefined && (
        <span className="terminal-mark" aria-hidden={line.mark === '*' || undefined}>
          {line.mark}{' '}
        </span>
      )}
      <span>
        {line.parts.map((part, i) => (
          <PartView key={i} part={part} {...printing} />
        ))}
      </span>
    </p>
  )
}

/** How much of a block is printed so far: its last line, and how much of a drawing. */
export interface Step {
  line: number
  rows?: number
  /** What the void eats under that line. */
  feed?: string
}

interface Placed {
  line: Line
  /** Which one of the block. */
  at: number
}

/** The lines as they are read: items next to each other are one list, and the rest is by itself. */
function inLists(lines: readonly Line[]): (Placed | Placed[][])[] {
  const out: (Placed | Placed[][])[] = []
  lines.forEach((line, at) => {
    const mark = line.kind === 'text' ? line.mark : undefined
    if (mark === undefined) return out.push({ line, at })
    let list = out.at(-1)
    if (!Array.isArray(list)) out.push((list = []))
    // Without a mark of its own it goes on with the item before.
    if (mark === '' && list.length > 0) list.at(-1)!.push({ line, at })
    else list.push([{ line, at }])
  })
  return out
}

const BlockView = memo(function BlockView({
  block,
  upTo,
  turning,
  ...printing
}: { block: Block; upTo?: Step; turning: boolean } & Printing) {
  const lines = upTo ? block.lines.slice(0, upTo.line + 1) : block.lines
  const draw = ({ line, at }: Placed) => (
    <LineView
      key={at}
      line={line}
      rows={upTo && at === upTo.line ? upTo.rows : undefined}
      turning={turning}
      {...printing}
    />
  )
  return (
    <div className="terminal-block" aria-hidden={block.cwd === null || undefined}>
      {block.cwd !== null && (
        <p className="terminal-text">
          <span className="terminal-prompt" aria-hidden="true">
            {prompt(block.cwd, printing.phone)}{' '}
          </span>
          <span>{block.command}</span>
        </p>
      )}
      {inLists(lines).map((part) =>
        Array.isArray(part) ? (
          <div key={part[0]![0]!.at} role="list">
            {part.map((item) => (
              <div key={item[0]!.at} role="listitem">
                {item.map(draw)}
              </div>
            ))}
          </div>
        ) : (
          draw(part)
        ),
      )}
      {upTo?.feed !== undefined && (
        <Feeding
          text={upTo.feed}
          columns={printing.columns || USUAL_COLUMNS}
          room={printing.room || Infinity}
          still={printing.still}
          onDone={printing.onEaten}
        />
      )}
    </div>
  )
})

export function Output({
  ref,
  blocks,
  upTo,
  turning,
  ...printing
}: {
  ref: Ref<HTMLDivElement>
  blocks: readonly Block[]
  /** Of the last block; all of it when undefined. */
  upTo: Step | undefined
  /** The disk in the last block turns. */
  turning: boolean
} & Omit<Printing, 'reachable'>) {
  const last = blocks.length - 1
  return (
    <div
      ref={ref}
      className="terminal-output"
      role="log"
      aria-label="Output"
      aria-live="polite"
      tabIndex={0}
    >
      {blocks.map((block, i) => (
        <BlockView
          key={block.id}
          block={block}
          upTo={i === last ? upTo : undefined}
          turning={i === last && turning}
          reachable={i === last}
          {...printing}
        />
      ))}
    </div>
  )
}
