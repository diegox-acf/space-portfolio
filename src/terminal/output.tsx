// The text (contracts/terminal-dom.md › Structure): one block per command. A block never changes
// once it is printed, so it is drawn once and announced once.
import { memo, type Ref } from 'react'
import { isExternal, plainClick } from '../lib/links.ts'
import { prompt } from './commands.ts'
import { patch } from './drawings.ts'
import { isNarrow } from './fit.ts'
import type { Line, Part } from './lines.ts'
import type { Block } from './session.ts'

/** Before the first measure, and where nothing is laid out. */
const USUAL_COLUMNS = 80

interface Printing {
  phone: boolean
  columns: number
  /** Pressable names are in the Tab order. */
  reachable: boolean
  onRun: (command: string) => void
  /** A link to a page of this site. */
  onLink: (href: string) => void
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
      className="terminal-name"
      tabIndex={tabIndex}
      onClick={(event) => {
        if (isExternal(href) || !plainClick(event)) return
        event.preventDefault()
        onLink(href)
      }}
    >
      {part.text}
    </a>
  )
}

function LineView({ line, rows, ...printing }: { line: Line; rows?: number } & Printing) {
  if (line.kind === 'gap') return <p className="terminal-gap" aria-hidden="true" />
  if (line.kind === 'drawing')
    return (
      <div role="img" aria-label={line.alt} className="terminal-drawing">
        <pre aria-hidden="true">
          {patch(printing.columns || USUAL_COLUMNS)
            .slice(0, rows)
            .join('\n')}
        </pre>
      </div>
    )
  if (line.kind === 'row')
    return (
      <p className="terminal-row" data-narrow={isNarrow(printing.columns || USUAL_COLUMNS)}>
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

/** How much of the boot log is printed: its last line, and how much of a drawing. */
export interface Step {
  line: number
  rows?: number
}

const BlockView = memo(function BlockView({
  block,
  upTo,
  ...printing
}: { block: Block; upTo?: Step } & Printing) {
  const lines = upTo ? block.lines.slice(0, upTo.line + 1) : block.lines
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
      {lines.map((line, i) => (
        <LineView
          key={i}
          line={line}
          rows={upTo && i === upTo.line ? upTo.rows : undefined}
          {...printing}
        />
      ))}
    </div>
  )
})

export function Output({
  ref,
  blocks,
  upTo,
  ...printing
}: {
  ref: Ref<HTMLDivElement>
  blocks: readonly Block[]
  upTo: Step | undefined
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
          reachable={i === last}
          {...printing}
        />
      ))}
    </div>
  )
}
