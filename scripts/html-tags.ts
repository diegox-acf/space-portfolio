// A small reader for the start tags of an exported page, shared by the build steps that need them
// (finalize-export.ts for the page policy, check-size.ts for the script budget). It is not a full
// HTML parser: it handles what matters there. Tag names are matched in any case, quoted attribute
// values may hold `>`, and comments are skipped.

export type StartTag = {
  /** Lower-case attribute names and their values ('' for a bare attribute). */
  attributes: Map<string, string>
  /** Where the tag starts and where it ends (just after `>`) in the page. */
  start: number
  end: number
}

export type ScriptElement = StartTag & { body: string }

const ATTRIBUTE = /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g

/** The page with every comment blanked out, so offsets still match the original. */
const withoutComments = (html: string) =>
  html.replace(/<!--[\s\S]*?-->/g, (c) => ' '.repeat(c.length))

function readAttributes(source: string): Map<string, string> {
  const attributes = new Map<string, string>()
  for (const match of source.matchAll(ATTRIBUTE)) {
    const name = (match[1] ?? '').toLowerCase()
    if (!attributes.has(name)) attributes.set(name, match[2] ?? match[3] ?? match[4] ?? '')
  }
  return attributes
}

const openTag = (name: string) =>
  new RegExp(`<${name}(?=[\\s/>])((?:[^>"']|"[^"]*"|'[^']*')*)>`, 'gi')

/**
 * Reads the page once: finds every script element and blanks out comments and script bodies,
 * so text inside them (a `<link` in a string, say) is never taken for a tag.
 */
function read(html: string): { scan: string; scripts: ScriptElement[] } {
  let scan = withoutComments(html)
  const scripts: ScriptElement[] = []
  const open = openTag('script')
  const close = /<\/script\s*>/gi
  for (let match = open.exec(scan); match; match = open.exec(scan)) {
    const end = match.index + match[0].length
    close.lastIndex = end
    const closing = close.exec(scan)
    if (!closing) throw new Error(`a script at offset ${match.index} is never closed`)
    scripts.push({
      attributes: readAttributes(match[1] ?? ''),
      start: match.index,
      end,
      body: html.slice(end, closing.index),
    })
    scan = scan.slice(0, end) + ' '.repeat(closing.index - end) + scan.slice(closing.index)
    open.lastIndex = closing.index + closing[0].length
  }
  return { scan, scripts }
}

/** Every start tag with this name, in page order, outside comments and scripts. */
export function startTags(html: string, name: string): StartTag[] {
  return [...read(html).scan.matchAll(openTag(name))].map((match) => ({
    attributes: readAttributes(match[1] ?? ''),
    start: match.index,
    end: match.index + match[0].length,
  }))
}

/** Every script element with its text, in page order. Throws on a script that is never closed. */
export function scriptElements(html: string): ScriptElement[] {
  return read(html).scripts
}
