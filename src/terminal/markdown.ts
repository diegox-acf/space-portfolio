// Reads the Markdown our content rules allow: paragraphs, line breaks, bold, italic, code, links and
// lists (research R6). Anything else prints as its text, and HTML is only ever text. A test compares
// it with the pages' own library on every Markdown field in content/.
import { safeHref } from '../lib/links.ts'
import { GAP, text, type Line, type Part } from './lines.ts'

const ITEM = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/
const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
}
const PUNCTUATION = /[!-/:-@[-`{-~]/
const WORD = /[\p{L}\p{N}]/u

/** The end of `[text](address "title")` that opens at `from`, or null. */
function linkAt(source: string, from: number) {
  let depth = 0
  let close = -1
  for (let i = from; i < source.length; i++) {
    if (source[i] === '\\') i++
    else if (source[i] === '[') depth++
    else if (source[i] === ']' && --depth === 0) {
      close = i
      break
    }
  }
  if (close < 0) return null
  const rest =
    /^\(\s*(?:<([^<>\n]*)>|([^\s()]*(?:\([^\s()]*\)[^\s()]*)*))(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/
  const match = rest.exec(source.slice(close + 1))
  if (!match) return null
  return {
    label: source.slice(from + 1, close),
    address: match[1] ?? match[2] ?? '',
    end: close + 1 + match[0].length,
  }
}

/** Where the emphasis that `run` opens at `from` closes, or -1. */
function closing(source: string, run: string, from: number): number {
  const mark = run[0]!
  for (let i = from; i < source.length; i++) {
    const char = source[i]!
    if (char === '\\') i++
    else if (char === '`') {
      const end = source.indexOf('`', i + 1)
      if (end > 0) i = end
    } else if (char === mark) {
      let end = i
      while (source[end] === mark) end++
      const fits = end - i === run.length || (run.length < 3 && end - i === 3)
      const after = source[end] ?? ' '
      if (i > from && fits && !/\s/.test(source[i - 1]!) && (mark === '*' || !WORD.test(after)))
        return end - run.length
      i = end - 1
    }
  }
  return -1
}

/** Neighbouring strings joined. */
function tidy(parts: Part[]): Part[] {
  const out: Part[] = []
  for (const part of parts) {
    const last = out.at(-1)
    if (part === '') continue
    if (typeof part === 'string' && typeof last === 'string') out[out.length - 1] = last + part
    else out.push(part)
  }
  return out
}

const plain = (parts: Part[]) =>
  parts.map((part) => (typeof part === 'string' ? part : part.text)).join('')

function inline(source: string): Part[] {
  const parts: Part[] = []
  let i = 0
  while (i < source.length) {
    const char = source[i]!
    const rest = source.slice(i)
    if (char === '\\' && PUNCTUATION.test(source[i + 1] ?? '')) {
      parts.push(source[i + 1]!)
      i += 2
      continue
    }
    const code = /^(`+)([\s\S]*?[^`])\1(?!`)/.exec(rest)
    if (code) {
      const inside = code[2]!
      parts.push(/^ .*\S.* $/.test(inside) ? inside.slice(1, -1) : inside)
      i += code[0].length
      continue
    }
    const image = char === '!' && source[i + 1] === '['
    if (image || char === '[') {
      const link = linkAt(source, image ? i + 1 : i)
      if (link) {
        // The pages leave pictures inside text out.
        if (!image) {
          const label = plain(inline(link.label))
          const href = safeHref(link.address)
          parts.push(href ? { href, text: label } : label)
        }
        i = link.end
        continue
      }
    }
    const auto = /^<(https:\/\/[^\s<>]+)>/.exec(rest)
    if (auto) {
      parts.push({ href: auto[1]!, text: auto[1]! })
      i += auto[0].length
      continue
    }
    const entity = /^&(?:#(\d{1,7})|([a-z]+));/.exec(rest)
    const known = entity?.[1] ? String.fromCodePoint(Math.min(+entity[1], 0x10ffff)) : null
    const letter = known ?? ENTITIES[entity?.[2] ?? '']
    if (entity && letter) {
      parts.push(letter)
      i += entity[0].length
      continue
    }
    const run = /^(\*{1,3}|_{1,3})(?![*_\s])/.exec(rest)?.[1]
    if (run && (char === '*' || !WORD.test(source[i - 1] ?? ' '))) {
      const end = closing(source, run, i + run.length)
      if (end > 0) {
        parts.push(...inline(source.slice(i + run.length, end)))
        i = end + run.length
        continue
      }
    }
    // The rest of a run that opens nothing stays as it is.
    const literal = /^(?:\*+|_+|`+)/.exec(rest)?.[0] ?? char
    parts.push(literal)
    i += literal.length
  }
  return tidy(parts)
}

interface Open {
  lines: string[]
  mark?: string
  indent: 0 | 1 | 2
}

/** Joined at soft breaks, split at hard ones (two spaces or a backslash at the end). */
function paragraphs(open: Open): Line[] {
  const rows: string[] = ['']
  open.lines.forEach((line, at) => {
    const last = at === open.lines.length - 1
    const hard = !last && /( {2,}|\\)$/.test(line)
    rows[rows.length - 1] +=
      (rows.at(-1) ? ' ' : '') + line.replace(/( {2,}|\\)$/, last ? '$1' : '').trim()
    if (hard) rows.push('')
  })
  return rows.map((row, at) =>
    text(inline(row), 'normal', {
      indent: open.indent,
      ...(open.mark && at === 0 ? { mark: open.mark } : {}),
      ...(open.mark && at > 0 ? { mark: '' } : {}),
    }),
  )
}

export function readMarkdown(source: string): Line[] {
  const out: Line[] = []
  let open: Open | null = null
  let gap = false
  let fence: string | null = null
  const flush = () => {
    if (!open) return
    if (gap && out.length > 0) out.push(GAP)
    gap = false
    out.push(...paragraphs(open))
    open = null
  }
  for (const raw of source.replace(/\r\n?/g, '\n').split('\n')) {
    const fenced = /^\s{0,3}(`{3,}|~{3,})/.exec(raw)
    if (fence) {
      if (fenced && fenced[1]!.startsWith(fence)) fence = null
      else out.push(text(raw))
      continue
    }
    if (fenced) {
      flush()
      if (out.length > 0) out.push(GAP)
      fence = fenced[1]!
      gap = true
      continue
    }
    const line = raw.replace(/^\s{0,3}(?:>\s?)+/, '')
    if (!line.trim()) {
      const item = open as Open | null
      flush()
      // Items of one list stay together.
      gap = item?.mark === undefined
      continue
    }
    // A rule, or the line under a heading, has no text.
    if (/^\s{0,3}(?:(?:-\s*){3,}|(?:\*\s*){3,}|(?:_\s*){3,}|=+\s*)$/.test(line)) {
      flush()
      gap = true
      continue
    }
    const item = ITEM.exec(line)
    if (item) {
      const wasList = (open as Open | null)?.mark !== undefined
      const inList =
        out.at(-1)?.kind === 'text' && (out.at(-1) as { mark?: string }).mark !== undefined
      flush()
      if (!wasList && !inList && out.length > 0) gap = true
      const bullet = /\d/.test(item[2]!) ? item[2]!.replace(')', '.') : '*'
      open = { lines: [item[3]!], mark: bullet, indent: item[1]!.length >= 2 ? 1 : 0 }
      continue
    }
    const heading = /^\s{0,3}#{1,6}\s+(.*?)(?:\s+#+)?\s*$/.exec(line)
    if (heading) {
      flush()
      gap = true
      open = { lines: [heading[1]!], indent: 0 }
      flush()
      gap = true
      continue
    }
    if (open) (open as Open).lines.push(line)
    else {
      if (out.length > 0) gap = true
      open = { lines: [line], indent: 0 }
    }
  }
  flush()
  return out
}
