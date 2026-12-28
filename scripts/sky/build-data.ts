// pnpm sky:data: writes the sky's data (feature 009, research R1 and R3; contracts/files.md). Run by
// hand, never by the build; the results are committed. It sends a general program name and nothing
// about us. Pass a folder to keep the answers there and use them again: `pnpm sky:data <folder>`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** The Bright Star Catalogue's numbers (HR) and the Bayer letters, as Wikidata's catalogues. */
const HR = 'wd:Q499138'
const BAYER = 'wd:Q105616'
/** The two brightness bands we use, as Wikidata items: how bright a star looks, and its blue light. */
const BANDS = { V: 'Q4892529', B: 'Q6746395', G: 'Q66659648' } as const
export const FAINTEST = 6

// Stars Wikidata holds no usable brightness for, by HR number: the V value, by hand.
const BY_HAND: Record<number, number> = {
  3485: 1.96, // δ Velorum
  4844: 3.05, // β Muscae
  3665: 3.88, // θ Hydrae
  4058: 3.8, // γ Leonis, the fainter of the pair
  937: 4.05, // ι Persei
  707: 4.52, // ι Cassiopeiae
  840: 4.23, // 16 Persei
  5683: 4.27, // μ Lupi
  5704: 4.51, // γ Circini
  5733: 4.31, // μ Boötis
  5849: 3.84, // γ Coronae Borealis
  6093: 4.82, // σ Serpentis
  6116: 4.95, // η Ursae Minoris
  6554: 4.88, // ν¹ Draconis
  6555: 4.87, // ν² Draconis
}
// Pairs the eye sees as one star: their light together. Of some, only one half has an entry.
const TOGETHER: Record<number, number> = {
  5477: 3.78, // ζ Boötis
  5478: 3.78,
  595: 3.82, // α Piscium
  8558: 3.65, // ζ Aquarii
  8559: 3.65,
  5788: 3.8, // δ Serpentis
}
/** Tycho's supernova of 1572 has a number in the catalogue, but nothing to see. */
const GONE = 92
// Stars of our figures whose letter Wikidata files under another entry of the same star.
const FIGURE_STAR: Record<string, readonly number[]> = {
  'UMa.ζ': [5054],
  'Cep.β': [8238],
  'Dra.η': [6132],
  'Dra.ν': [6555],
  'Ori.ζ': [1948],
  'Gem.η': [2216],
  'Gem.δ': [2777],
  'Boo.ζ': [5477, 5478],
  'Cyg.β': [7417],
  'Aql.β': [7602],
  'Del.γ': [7948],
  'And.γ': [603],
  'Ari.γ': [546],
  'Psc.α': [595],
  'Cnc.ι': [3475],
  'Aqr.ζ': [8558, 8559],
  'Cap.β': [7776],
  'Sco.β': [5984],
  'Sco.α': [6134],
  'Ser.δ': [5788],
  'Cen.μ': [5193],
  'Lup.η': [5948],
  'Car.υ': [3890],
  'Eri.θ': [897],
}

type Row = Record<string, string>

/** Wikidata's answers: plain CSV, with quotes only around fields that need them. */
export function readCsv(text: string): Row[] {
  const rows: string[][] = [[]]
  for (const [, quoted, plain, end] of text
    .replaceAll('\r', '')
    .matchAll(/(?:"((?:[^"]|"")*)"|([^",\n]*))(,|\n|$)/g)) {
    if (quoted === undefined && plain === '' && end === '' && rows.at(-1)!.length === 0) break
    rows.at(-1)!.push(quoted?.replaceAll('""', '"') ?? plain ?? '')
    if (end === '\n') rows.push([])
  }
  const [head = [], ...body] = rows.filter((row) => row.length > 0)
  return body.map((row) => Object.fromEntries(head.map((name, i) => [name, row[i] ?? ''])))
}

const id = (url: string) => url.slice(url.lastIndexOf('/') + 1)

export interface Star {
  /** Degrees, J2000. */
  ra: number
  dec: number
  mag: number
  /** 0 is cream, 1 is sun-yellow: how warm its light is. */
  tint: number
  hr: number
  key: string
}

/** Degrees between two places in the sky. */
export function apart(a: { ra: number; dec: number }, b: { ra: number; dec: number }) {
  const r = Math.PI / 180
  const x =
    Math.sin(((a.dec - b.dec) / 2) * r) ** 2 +
    Math.cos(a.dec * r) * Math.cos(b.dec * r) * Math.sin(((a.ra - b.ra) / 2) * r) ** 2
  return (2 * Math.asin(Math.min(1, Math.sqrt(x)))) / r
}

export function readStars(numbers: Row[], brightness: Row[]): Star[] {
  const light = new Map<string, Partial<Record<keyof typeof BANDS, number>>>()
  for (const { s, m, f } of brightness) {
    const band = (Object.keys(BANDS) as (keyof typeof BANDS)[]).find((b) => BANDS[b] === id(f!))
    if (!band) continue
    const of = light.get(id(s!)) ?? {}
    of[band] = Math.min(of[band] ?? Infinity, Number(m))
    light.set(id(s!), of)
  }
  const best = new Map<number, Star>()
  for (const { s, code, ra, dec } of numbers) {
    const hr = Number(/\d+/.exec(code!)?.[0])
    if (!hr || hr === GONE) continue
    const { V, B, G } = light.get(id(s!)) ?? {}
    const mag =
      TOGETHER[hr] ??
      V ??
      BY_HAND[hr] ??
      (G === undefined ? undefined : G + 0.1) ??
      (B === undefined ? undefined : B - 0.6)
    if (mag === undefined || mag > FAINTEST) continue
    const warmth = B === undefined || V === undefined ? 0.6 : B - V
    const tint = Math.min(1, Math.max(0, (warmth - 0.45) / 0.9))
    const star = { ra: ((Number(ra) % 360) + 360) % 360, dec: Number(dec), mag, tint, hr }
    if (!(mag >= (best.get(hr)?.mag ?? Infinity))) best.set(hr, { ...star, key: id(s!) })
  }
  // Two entries within an arc minute are one star listed twice: the brighter one stays.
  const kept: Star[] = []
  const cells = new Map<string, Star[]>()
  const cell = (x: number, y: number) => cells.get(`${x},${y}`) ?? []
  for (const star of [...best.values()].sort((a, b) => a.mag - b.mag || a.hr - b.hr)) {
    const [x, y] = [Math.floor(star.ra * 2), Math.floor(star.dec * 2)]
    const near = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => cell(x + i, y + j)))
    if (near.some((other) => apart(star, other) < 0.017)) continue
    kept.push(star)
    cells.set(`${x},${y}`, [...cell(x, y), star])
  }
  return kept
}

export interface FigureData {
  name: string
  /** ra, dec, ra, dec… in degrees. */
  points: number[]
  /** Pairs of point numbers. */
  lines: number[]
}

/** Our lines (`figures.txt`): `UMa|Ursa Major|α β γ; δ α`, a letter alone being the figure's own. */
export function readFigures(source: string, letters: Row[], stars: Star[]): FigureData[] {
  const byKey = new Map(stars.map((star) => [star.key, star]))
  const byHr = new Map(stars.map((star) => [star.hr, star]))
  const lettered = new Map<string, { star: Star; part: string }[]>()
  for (const { s, code } of letters) {
    const [, letter, part, constellation] =
      /^(\S+?)([¹²³⁴⁵⁶⁷⁸⁹]|\d)?\s+(\w{3})$/.exec(code!.trim()) ?? []
    const star = byKey.get(id(s!))
    if (!letter || !star) continue
    const at = `${constellation}.${letter}`
    const number = part ? String('¹²³⁴⁵⁶⁷⁸⁹'.indexOf(part) + 1 || part) : ''
    lettered.set(at, [...(lettered.get(at) ?? []), { star, part: number }])
  }
  const find = (own: string, word: string): Star => {
    const [constellation, letter] = word.includes('.') ? word.split('.') : [own, word]
    const [, greek, part] = /^(\D+)(\d?)$/.exec(letter!)!
    const at = `${constellation}.${greek}`
    const found = lettered.get(at) ?? []
    const exact = part ? found.filter((x) => x.part === part) : []
    const star =
      (exact.length > 0 ? exact : found).map((x) => x.star).sort((a, b) => a.mag - b.mag)[0] ??
      FIGURE_STAR[at]?.map((hr) => byHr.get(hr)).find((x) => x !== undefined)
    if (!star) throw new Error(`figures.txt: no star for ${at}`)
    return star
  }
  return source
    .trim()
    .split('\n')
    .map((line) => {
      const [own = '', name = '', chains = ''] = line.split('|').map((part) => part.trim())
      const used: Star[] = []
      const lines: number[] = []
      for (const chain of chains.split(';')) {
        const walk = chain
          .trim()
          .split(/\s+/)
          .map((word) => find(own, word))
        for (const star of walk) if (!used.includes(star)) used.push(star)
        walk.slice(1).forEach((star, i) => {
          if (star !== walk[i]) lines.push(used.indexOf(walk[i]!), used.indexOf(star))
        })
      }
      const points = used.flatMap(({ ra, dec }) => [Number(ra.toFixed(2)), Number(dec.toFixed(2))])
      return { name, points, lines, mag: Math.min(...used.map((star) => star.mag)) }
    })
    .sort((a, b) => a.mag - b.mag)
    .map(({ name, points, lines }) => ({ name, points, lines }))
}

/** `Europe/Madrid 40.4 -3.7` for every zone with a city, old spellings included. */
export function readZones(zoneTab: string, backward: string): string[] {
  const degrees = (text: string, digits: number) => {
    const value =
      Number(text.slice(1, 1 + digits)) + Number(text.slice(1 + digits, 3 + digits)) / 60
    return text.startsWith('-') ? -value : value
  }
  const at = new Map<string, readonly [number, number]>()
  for (const line of zoneTab.split('\n')) {
    if (!line || line.startsWith('#')) continue
    const [, place = '', zone = ''] = line.trim().split('\t')
    const [, lat = '', lon = ''] = /^([+-]\d+)([+-]\d+)$/.exec(place) ?? []
    at.set(zone, [degrees(lat, 2), degrees(lon, 3)])
  }
  const links = new Map(
    backward
      .split('\n')
      .filter((line) => line.startsWith('Link'))
      .map((line) => line.split(/\s+/))
      .map(([, to = '', from = '']) => [from, to] as const),
  )
  const find = (zone: string): readonly [number, number] | undefined =>
    at.get(zone) ?? (links.has(zone) ? find(links.get(zone)!) : undefined)
  const areas =
    /^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//
  return [...new Set([...at.keys(), ...links.keys()])]
    .filter((zone) => areas.test(zone))
    .sort()
    .flatMap((zone) => {
      const place = find(zone)
      return place ? [`${zone} ${place.map((x) => Number(x.toFixed(1))).join(' ')}`] : []
    })
}

/** Column by column: neighbours in a column are alike, which packs smaller. */
export function packStars(stars: readonly Star[]): string {
  const n = stars.length
  const bytes = Buffer.alloc(n * 6)
  stars.forEach(({ ra, dec, mag, tint }, i) => {
    bytes.writeUInt16LE(Math.round((ra / 360) * 65536) % 65536, i * 2)
    bytes.writeInt16LE(Math.round((dec / 90) * 32767), (n + i) * 2)
    bytes[n * 4 + i] = Math.round((mag + 1.5) * 32)
    bytes[n * 5 + i] = Math.round(tint * 255)
  })
  return bytes.toString('base64')
}

const OUT = fileURLToPath(new URL('../../src/sky/data/', import.meta.url))
const FIGURES = fileURLToPath(new URL('./figures.txt', import.meta.url))

const byNumber = (what: string) => `SELECT ${what} WHERE { ?s p:P528 ?h . ?h pq:P972 ${HR} . `
const QUESTIONS = {
  'numbers.csv': `SELECT ?s ?code ?ra ?dec WHERE { ?s p:P528 ?c . ?c ps:P528 ?code ; pq:P972 ${HR} . ?s wdt:P6257 ?ra ; wdt:P6258 ?dec . }`,
  'brightness.csv': `${byNumber('?s ?m ?f')}?s p:P1215 ?x . ?x ps:P1215 ?m ; pq:P1227 ?f . }`,
  'letters.csv': `${byNumber('?s ?code')}?s p:P528 ?c . ?c ps:P528 ?code ; pq:P972 ${BAYER} . }`,
}
const TIME_ZONES = 'https://data.iana.org/time-zones/tzdb'

async function answer(url: string, body?: URLSearchParams): Promise<string> {
  const response = await fetch(url, {
    headers: { accept: 'text/csv, text/plain', 'user-agent': 'star-chart-builder/1.0' },
    ...(body ? { method: 'POST', body } : {}),
  })
  if (!response.ok) throw new Error(`${response.status} from ${new URL(url).host}`)
  return response.text()
}

async function main(folder?: string) {
  if (folder) mkdirSync(folder, { recursive: true })
  const get = async (name: string, ask: () => Promise<string>) => {
    const file = folder && join(folder, name)
    if (file && existsSync(file)) return readFileSync(file, 'utf8')
    const text = await ask()
    if (file) writeFileSync(file, text)
    return text
  }
  const wikidata = (name: keyof typeof QUESTIONS) =>
    get(name, () =>
      answer('https://query.wikidata.org/sparql', new URLSearchParams({ query: QUESTIONS[name] })),
    )
  const [numbers, brightness, letters, zoneTab, backward, version] = await Promise.all([
    wikidata('numbers.csv'),
    wikidata('brightness.csv'),
    wikidata('letters.csv'),
    ...['zone.tab', 'backward', 'version'].map((name) =>
      get(name, () => answer(`${TIME_ZONES}/${name}`)),
    ),
  ])
  const stars = readStars(readCsv(numbers!), readCsv(brightness!))
  const figures = readFigures(readFileSync(FIGURES, 'utf8'), readCsv(letters!), stars)
  const zones = readZones(zoneTab!, backward!)

  const today = new Date().toISOString().slice(0, 10)
  const head = (source: string) =>
    `// Generated by pnpm sky:data on ${today}. Do not edit by hand.\n// Source: ${source}.\n`
  mkdirSync(OUT, { recursive: true })
  writeFileSync(
    `${OUT}stars.ts`,
    `${head('Wikidata, public domain (CC0)')}
/** How scripts/check-size.ts finds this file in the build. */
export const STARS_MARKER = 'sp:sky-stars'
/** Brightest first. */
export const STAR_COUNT = ${stars.length}
/** Right ascension (u16), declination (i16), brightness (u8), tint (u8): one column after another. */
export const STARS =
  '${packStars(stars)}'
`,
  )
  writeFileSync(
    `${OUT}figures.ts`,
    `${head('star positions from Wikidata, public domain (CC0); the lines are ours, scripts/sky/figures.txt')}
/** Name, points (ra, dec in degrees), lines (pairs of points). The brightest figure first. */
export const FIGURES: readonly (readonly [string, readonly number[], readonly number[]])[] = [
${figures.map(({ name, points, lines }) => `  [${JSON.stringify(name)}, [${points}], [${lines}]],`).join('\n')}
]
`,
  )
  writeFileSync(
    `${OUT}zones.ts`,
    `${head(`the IANA time zone database, version ${version!.trim()}, public domain`)}
/** Zone, latitude, longitude; one line each. */
export const ZONES = \`${zones.join('\n')}\`
`,
  )
  console.log(`Sky: ${stars.length} stars, ${figures.length} figures, ${zones.length} zones`)
}

if (import.meta.main) await main(process.argv[2])
