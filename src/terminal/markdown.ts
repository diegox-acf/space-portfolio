// Reads the Markdown our content rules allow: paragraphs, line breaks, bold, italic, code, links and
// lists (research R6). Anything else prints as its text, and HTML is only ever text. A test compares
// it with the pages' own library on every Markdown field in content/.
import { safeHref } from '../lib/links.ts'
import { GAP, text, type Line, type Part } from './lines.ts'

const ITEM = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/
const ENTITIES = new Map([
  ['amp', '&'],
  ['lt', '<'],
  ['gt', '>'],
  ['quot', '"'],
  ['apos', "'"],
  ['nbsp', '\u00a0'],
])
const ENTITY = /^&(?:#(\d{1,7})|([a-z]+));/
const PUNCTUATION = /[!-/:-@[-`{-~]/
const WORD = /[\p{L}\p{N}]/u

/** The character an entity at the start of `source` stands for, and its length. */
function entityAt(source: string) {
  const [whole, number, name] = ENTITY.exec(source) ?? []
  if (!whole) return null
  const letter = number
    ? String.fromCodePoint(Math.min(Number(number), 0x10ffff))
    : ENTITIES.get(name!)
  return letter ? { letter, length: whole.length } : null
}

/** An address as the page reads it: escapes and entities stand for their characters. */
const addressOf = (written: string) =>
  written
    .replace(/\\([!-/:-@[-`{-~])/g, '$1')
    .replace(/&(?:#\d{1,7}|[a-z]+);/g, (entity) => entityAt(entity)?.letter ?? entity)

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
    address: addressOf(match[1] ?? match[2] ?? ''),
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
          const label = plain(inline(link.label)).replace(/\n/g, ' ')
          const href = safeHref(link.address)
          parts.push(href ? { href, text: label } : label)
        }
        i = link.end
        continue
      }
    }
    const auto = /^<([a-z][a-z0-9+.-]{1,31}:[^\s<>]*)>/i.exec(rest)
    if (auto) {
      const href = safeHref(auto[1])
      parts.push(href ? { href, text: auto[1]! } : auto[1]!)
      i += auto[0].length
      continue
    }
    const entity = entityAt(rest)
    if (entity) {
      parts.push(entity.letter)
      i += entity.length
      continue
    }
    const run = /^(\*{1,3}|_{1,3})(?![*_\s])/.exec(rest)?.[1]
    if (run && (char === '*' || !WORD.test(source[i - 1] ?? ' '))) {
      const from = i
      const ends = [run, run.slice(1), run.slice(2)]
        .filter(Boolean)
        .map((mark) => ({ mark, end: closing(source, mark, from + mark.length) }))
      // `***a** b*` opens with one star around two: then the shorter run that closes last is outside.
      const inner = ends[0]!.end > 0 ? ends[0]! : ends.sort((a, b) => b.end - a.end)[0]!
      if (inner.end > 0) {
        parts.push(...inline(source.slice(i + inner.mark.length, inner.end)))
        i = inner.end + inner.mark.length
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
function paragraphs({ lines, mark, indent }: Open): Line[] {
  const joined = lines
    .map((line, at) => {
      if (at === lines.length - 1) return line.trim()
      const end = / {2,}$|\\$/.exec(line)
      return end ? `${line.slice(0, end.index).trim()}\n` : `${line.trim()} `
    })
    .join('')
  // Split after reading: bold may go on over a break.
  const rows: Part[][] = [[]]
  for (const part of inline(joined)) {
    if (typeof part !== 'string') rows.at(-1)!.push(part)
    else
      part.split('\n').forEach((piece, at) => {
        if (at > 0) rows.push([])
        if (piece) rows.at(-1)!.push(piece)
      })
  }
  return rows.map((row, at) =>
    text(row, 'normal', { indent, ...(mark === undefined ? {} : { mark: at === 0 ? mark : '' }) }),
  )
}

export function readMarkdown(source: string): Line[] {
  const out: Line[] = []
  let open: Open | null = null
  let gap = false
  let fence: string | null = null
  /** The last number of the list, and of the list inside it. */
  let numbers: [number | null, number | null] = [null, null]
  const flush = () => {
    if (!open) return
    if (gap && out.length > 0) out.push(GAP)
    gap = false
    out.push(...paragraphs(open))
    open = null
  }
  for (const raw of source.replace(/\r\n?/g, '\n').split('\n')) {
    // After backticks no other backtick, or it is code inside a paragraph.
    const fenced = /^\s{0,3}(?:(`{3,})[^`]*|(~{3,}).*)$/.exec(raw)
    if (fence) {
      if (/^\s{0,3}(?:`{3,}|~{3,})\s*$/.test(raw) && raw.trim().startsWith(fence)) fence = null
      else out.push(text(raw))
      continue
    }
    if (fenced) {
      flush()
      if (out.length > 0) out.push(GAP)
      fence = (fenced[1] ?? fenced[2])!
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
    const number = item && /\d/.test(item[2]!) ? parseInt(item[2]!, 10) : null
    const before = open as Open | null
    // Inside a paragraph only a list from 1 starts: "in\n2019. It grew" goes on.
    const goesOn = before && before.mark === undefined && number !== null && number !== 1
    if (item && !goesOn) {
      const last = out.at(-1)
      const wasList = before?.mark !== undefined
      const inList = !before && last?.kind === 'text' && last.mark !== undefined && !gap
      flush()
      if (!wasList && !inList) {
        numbers = [null, null]
        if (out.length > 0) gap = true
      }
      const level = item[1]!.length >= 2 ? 1 : 0
      numbers[level] =
        number === null ? null : numbers[level] === null ? number : numbers[level] + 1
      if (level === 0) numbers[1] = null
      open = {
        lines: [item[3]!],
        mark: number === null ? '*' : `${numbers[level]}.`,
        indent: level,
      }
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
