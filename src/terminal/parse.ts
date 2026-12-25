// Reads one typed line (data-model.md › Command). Pure: what it means is decided in commands.ts.
import { terminal } from '../../tokens/generated/terminal.ts'

export interface Command {
  /** In small letters; empty when nothing was typed. */
  verb: string
  args: string[]
  /** What follows the verb, as typed, without one pair of surrounding quotes. */
  text: string
  /** What follows the last `>` outside quotes. */
  redirect: string | null
}

/** Phones type curly quotes. */
const PAIRS: Record<string, string> = { '"': '"', "'": "'", '“': '”', '‘': '’' }

/** The place of the last `>` outside quotes. A quote opens at the start of a word, if it closes. */
function lastRedirect(text: string): number {
  let found = -1
  for (let i = 0; i < text.length; i++) {
    const close = PAIRS[text[i]!]
    if (close && (i === 0 || /[\s>]/.test(text[i - 1]!))) {
      const end = text.indexOf(close, i + 1)
      if (end > 0) i = end
    } else if (text[i] === '>') found = i
  }
  return found
}

function unquote(text: string): string {
  const close = PAIRS[text[0] ?? '']
  return close && text.length > 1 && text.endsWith(close) ? text.slice(1, -1) : text
}

export function parse(line: string): Command {
  const typed = line.slice(0, terminal.limit.characters).trim()
  const [, verb = '', rest = ''] = /^(\S*)\s*([\s\S]*)$/.exec(typed) ?? []
  const at = lastRedirect(rest)
  const text = unquote((at < 0 ? rest : rest.slice(0, at)).trim())
  return {
    verb: verb.toLowerCase(),
    args: text.split(/\s+/).filter(Boolean),
    text,
    redirect: at < 0 ? null : rest.slice(at + 1).trim(),
  }
}
