import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { realContent } from '../../content/check.ts'

// FR-018: every fact lives in content/; no page holds its own copy.
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return files(path)
    return /\.(ts|tsx)$/.test(name) ? [path] : []
  })
}

/** Code without comments, so a comment that mentions a title is not a copy. */
const code = (path: string) =>
  readFileSync(path, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')

const c = realContent() as unknown as Record<string, unknown>
type Named = { title?: string; tagline?: string; name?: string; company?: string }
const list = (file: string) => (c[file] as Named[]) ?? []
const profile = c['profile.ts'] as {
  fullName: string
  nickname: string
  tagline: { lead: string; phrases: string[] }
}
const facts = [
  profile.fullName,
  profile.nickname,
  profile.tagline.lead,
  ...profile.tagline.phrases,
  ...list('projects.ts').flatMap((p) => [p.title, p.tagline]),
  ...list('experiments.ts').map((e) => e.title),
  ...list('roles.ts').map((r) => r.company),
  ...list('extras.ts').map((e) => e.title),
  ...list('dev-null.ts').map((d) => d.name),
  ...((c['now.ts'] as { items: Named[] }).items ?? []).map((n) => n.title),
].filter((fact): fact is string => typeof fact === 'string' && fact.length > 3)

describe('no copied content (FR-018)', () => {
  for (const path of [...files('app'), ...files('src')]) {
    test(`${path} holds no fact from content/`, () => {
      const source = code(path)
      expect(facts.filter((fact) => source.includes(fact))).toEqual([])
    })
  }
})
