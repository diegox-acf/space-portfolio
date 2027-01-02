// What the terminal prints (data-model.md › Block). Lines keep their meaning, not their wrapping: the
// browser wraps them (research R7).
export type Part =
  | string
  /** A name to press: it runs a command. */
  | { run: string; text: string }
  /** A link whose address has passed `safeHref`; `file`: to keep, not a page to go to. */
  | { href: string; text: string; file?: true }

export type Tone = 'normal' | 'bright' | 'dim'

export interface TextLine {
  kind: 'text'
  parts: Part[]
  tone: Tone
  indent: 0 | 1 | 2
  /** Drawn in capitals; the text itself keeps its own, as on the cards. */
  caps?: boolean
  /** A bullet or a number, hanging at the left. */
  mark?: string
  /** A heading, for screen readers: its level under the terminal's own name. */
  heading?: 2 | 3 | 4
}

export type Line =
  | TextLine
  | { kind: 'row'; name: Part; note: string }
  | { kind: 'gap' }
  | { kind: 'drawing'; name: 'plot' | 'patch'; alt: string }

export const GAP: Line = { kind: 'gap' }

export function text(
  parts: string | Part[],
  tone: Tone = 'normal',
  more: Partial<Pick<TextLine, 'indent' | 'caps' | 'mark' | 'heading'>> = {},
): TextLine {
  return {
    kind: 'text',
    parts: typeof parts === 'string' ? [parts] : parts,
    tone,
    indent: 0,
    ...more,
  }
}

const partText = (part: Part) => (typeof part === 'string' ? part : part.text)

/** A line as plain text: what tests compare. */
export function lineText(line: Line): string {
  if (line.kind === 'text') return line.parts.map(partText).join('')
  if (line.kind === 'row') return `${partText(line.name)}  ${line.note}`
  return line.kind === 'drawing' ? line.alt : ''
}
