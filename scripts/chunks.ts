// Finds the files a dynamic import loads, by a marker string in its entry chunk. The build uses it for
// the universe's file list (feature 002, research R5), the size check for the terminal (feature 005).
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const CHUNKS = '_next/static/chunks'

export interface FileGroup {
  files: { path: string; bytes: number }[]
  /** Total raw bytes: streaming reads count decoded bytes. */
  bytes: number
}

/** Every chunk list in a chunk's code: arrays made only of "static/chunks/…" strings. */
function chunkLists(code: string): string[][] {
  const lists: string[][] = []
  for (const match of code.matchAll(/\[((?:"static\/chunks\/[^"]+"\s*,?\s*)+)\]/g)) {
    lists.push([...(match[1] ?? '').matchAll(/"(static\/chunks\/[^"]+)"/g)].map((m) => m[1] ?? ''))
  }
  return lists
}

/** The export's chunk code, by file name. Throws `notFound` if there is no chunk folder. */
export function readChunks(dir: string, notFound: string): Map<string, string> {
  const root = join(dir, ...CHUNKS.split('/'))
  let names: string[]
  try {
    names = readdirSync(root).filter((name) => name.endsWith('.js'))
  } catch {
    throw new Error(notFound)
  }
  return new Map(names.map((name) => [name, readFileSync(join(root, name), 'utf8')]))
}

/**
 * The chunks an import loads: every chunk list that includes a chunk holding `marker`, minus the
 * chunks in `skip`, with their raw sizes. Throws `notFound` if none can be found.
 */
export function findGroup(
  dir: string,
  code: Map<string, string>,
  marker: string,
  notFound: string,
  skip: Set<string>,
): FileGroup {
  const entryChunks = [...code.keys()].filter((name) => code.get(name)?.includes(marker))
  if (entryChunks.length === 0) throw new Error(notFound)
  const wanted = new Set(entryChunks.map((name) => `static/chunks/${name}`))
  const listed = new Set<string>()
  for (const source of code.values()) {
    for (const list of chunkLists(source)) {
      if (list.some((chunk) => wanted.has(chunk))) list.forEach((chunk) => listed.add(chunk))
    }
  }
  if (![...wanted].every((chunk) => listed.has(chunk))) throw new Error(notFound)
  const files = [...listed]
    .filter((chunk) => !skip.has(`/_next/${chunk}`))
    .map((chunk) => {
      const path = `/_next/${chunk}`
      try {
        return { path, bytes: statSync(join(dir, '_next', ...chunk.split('/'))).size }
      } catch {
        throw new Error(`The chunk ${path} is listed but not in the export`)
      }
    })
  return { files, bytes: files.reduce((sum, file) => sum + file.bytes, 0) }
}
