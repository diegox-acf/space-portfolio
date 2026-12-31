import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Page } from '@playwright/test'
import ts from 'typescript'
import type { How, Name } from '../../../src/audio/effects.ts'
import { expect } from './universe.ts'

// Sound in the browser tests (feature 010, research R6). The loudness of the site's own sounds is
// measured on an empty page, rendered without being played; on the site itself, the audio outputs a
// page creates are counted.

const LAB = 'http://sound.test/'

/** An empty page that can import the site's `.ts` files, as `/src/audio/…`. */
export async function openLab(page: Page): Promise<void> {
  await page.route(`${LAB}**`, async (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/')
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' })
    try {
      const source = await readFile(join(process.cwd(), pathname), 'utf8')
      const { outputText } = ts.transpileModule(source, {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2023,
          verbatimModuleSyntax: true,
        },
      })
      return await route.fulfill({ contentType: 'text/javascript', body: outputText })
    } catch {
      return route.fulfill({ status: 404 })
    }
  })
  await page.goto(LAB)
  // The same chance every time, so a loudness is the same every time.
  await page.evaluate(() => {
    let seed = 1
    Math.random = () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647
  })
}

export interface Loudness {
  /** dBFS: the highest sample, the loudest 50 ms, and all of it. */
  peak: number
  loudest: number
  average: number
  /** The loudest 50 ms, and all of it, through a phone's small speaker. */
  phone: number
  phoneAverage: number
}

export interface Take {
  /** Seconds rendered. */
  seconds: number
  chords?: boolean
  /** What plays, and when; a second after the start unless told otherwise (contracts/moments.md). */
  cues?: { name: Name; at?: number; how?: How }[]
  loudness?: number
  /** Leave out the first seconds, while the chords come in. */
  from?: number
}

/** Renders the site's own sounds offline and measures them. */
export function render(page: Page, take: Take): Promise<Loudness> {
  return page.evaluate(async ({ seconds, chords, cues = [], loudness, from = 0 }: Take) => {
    const RATE = 44_100
    const load = (file: string) => import(/* @vite-ignore */ `/src/audio/${file}.ts`)
    const [{ createEngine, makeNoise }, { effect }, { createChords }] = await Promise.all([
      load('engine'),
      load('effects'),
      load('chords'),
    ])
    const ctx = new OfflineAudioContext(1, RATE * seconds, RATE)
    const engine = createEngine(ctx, makeNoise(), loudness)
    // Offline, a sound can only be planned while the clock stands at its moment.
    const plan: [number, () => void][] = cues.map(({ name, at = 1, how }) => [
      at,
      () => void effect(engine, name, how),
    ])
    let stop = () => {}
    if (chords) {
      const background = createChords(engine)
      background.on(true)
      for (let at = 5; at < seconds; at += 5) plan.push([at, () => background.on(true)])
      stop = () => background.on(false)
    }
    const moments = new Map<number, (() => void)[]>()
    for (const [at, go] of plan) moments.set(at, [...(moments.get(at) ?? []), go])
    for (const [at, all] of moments)
      void ctx.suspend(at).then(() => {
        for (const go of all) go()
        return ctx.resume()
      })
    const sound = await ctx.startRendering()
    stop()

    const small = new OfflineAudioContext(1, sound.length, RATE)
    const source = small.createBufferSource()
    source.buffer = sound
    let last: AudioNode = source
    for (let i = 0; i < 2; i++) {
      const filter = small.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.value = 380
      last.connect(filter)
      last = filter
    }
    last.connect(small.destination)
    source.start()
    const phone = await small.startRendering()

    const dB = (value: number) => 20 * Math.log10(value + 1e-9)
    const measure = (buffer: AudioBuffer) => {
      const samples = buffer.getChannelData(0).subarray(from * RATE)
      const step = RATE / 20
      let peak = 0
      let loudest = 0
      let sum = 0
      for (let i = 0; i < samples.length; i += step) {
        const part = samples.subarray(i, i + step)
        const energy = part.reduce((total, value) => total + value * value, 0)
        for (const value of part) peak = Math.max(peak, Math.abs(value))
        loudest = Math.max(loudest, energy / step)
        sum += energy
      }
      return {
        peak: dB(peak),
        loudest: dB(Math.sqrt(loudest)),
        average: dB(Math.sqrt(sum / samples.length)),
      }
    }
    const plain = measure(sound)
    const small50 = measure(phone)
    return { ...plain, phone: small50.loudest, phoneAverage: small50.average }
  }, take)
}

/** A sound's own frequencies: where one of its parts starts and slides to. `breath` is the calm one. */
const MARKS: Record<string, string> = {
  '190>85': 'press',
  '62>196': 'whoosh',
  '700>1500': 'breath',
  '700>2300': 'turn',
  '2300>700': 'turn back',
  '620>160': 'land',
  '1000>3600': 'cardOpen',
  '3300>850': 'cardClose',
  '270>120': 'switch',
  '200>': 'hum',
  '196>82': 'trap',
  '420>2100': 'asteroid',
  '3100>': 'crack',
  '466>': 'collected',
  // Another part of it, as high as a key.
  '933>': '',
}
const nameOf = (from: number, to: number | null) =>
  to === 480
    ? 'zip'
    : (MARKS[`${from}>${to ?? ''}`] ?? (!to && from > 770 && from < 987 ? 'key' : null))

interface Slide {
  from: number
  to: number | null
  /** ms from the last click or key to the moment it sounds. Without the time the browser itself takes to
   * open the output: 6 to 34 ms on a laptop, much more on a busy test machine. */
  late: number
}
interface Ears {
  outputs: AudioContext[]
  slides: Slide[]
  sources: { node: AudioScheduledSourceNode; out: BaseAudioContext; ends: number }[]
  level: () => number
  /** How often a sound, or all of it, was sent to silence before its time. */
  fades: number
}
type Heard = typeof window & { __ears: Ears }

/** Writes down every output the page creates and what is planned on it. Before `goto`. */
export async function listenIn(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const ears: Ears = {
      outputs: [],
      slides: [],
      sources: [],
      level: () => -Infinity,
      fades: 0,
    }
    Object.assign(window, { __ears: ears })
    let pressed = 0
    for (const type of ['click', 'keydown', 'pointerup'])
      window.addEventListener(type, () => (pressed = performance.now()), true)

    const analysers = new WeakMap<BaseAudioContext, AnalyserNode>()
    const Original = window.AudioContext
    window.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) {
        const before = performance.now()
        super(options)
        pressed += performance.now() - before
        ears.outputs.push(this)
      }
    }
    // Its loudness now, in dBFS, where everything has come together.
    const connect = AudioNode.prototype.connect as (...to: unknown[]) => AudioNode
    AudioNode.prototype.connect = function (this: AudioNode, ...to: unknown[]) {
      if (to[0] === this.context.destination) {
        const analyser = this.context.createAnalyser()
        analyser.fftSize = 8192
        connect.call(this, analyser)
        analysers.set(this.context, analyser)
      }
      return connect.apply(this, to)
    } as typeof AudioNode.prototype.connect
    ears.level = () => {
      const analyser = ears.outputs.length ? analysers.get(ears.outputs.at(-1)!) : undefined
      if (!analyser) return -Infinity
      const samples = new Float32Array(analyser.fftSize)
      analyser.getFloatTimeDomainData(samples)
      const energy = samples.reduce((sum, value) => sum + value * value, 0) / samples.length
      return 10 * Math.log10(energy + 1e-12)
    }

    const last = new WeakMap<AudioParam, Slide>()
    const { setValueAtTime, exponentialRampToValueAtTime } = AudioParam.prototype
    AudioParam.prototype.setValueAtTime = function (value, at) {
      if (value > 40) {
        const out = ears.outputs.at(-1)
        const late = performance.now() - pressed + (at - (out?.currentTime ?? 0)) * 1000
        const slide = { from: value, to: null, late }
        last.set(this, slide)
        ears.slides.push(slide)
      }
      return setValueAtTime.call(this, value, at)
    }
    AudioParam.prototype.exponentialRampToValueAtTime = function (value, at) {
      const slide = last.get(this)
      if (slide) slide.to = value
      return exponentialRampToValueAtTime.call(this, value, at)
    }
    const { setTargetAtTime } = AudioParam.prototype
    AudioParam.prototype.setTargetAtTime = function (value, at, pace) {
      if (value === 0) ears.fades++
      return setTargetAtTime.call(this, value, at, pace)
    }
    const { start, stop } = AudioScheduledSourceNode.prototype
    const begin = (node: AudioScheduledSourceNode) =>
      ears.sources.push({ node, out: node.context, ends: Infinity })
    AudioScheduledSourceNode.prototype.start = function (at) {
      begin(this)
      return start.call(this, at)
    }
    const startBuffer = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...when) {
      begin(this)
      return startBuffer.apply(this, when)
    }
    AudioScheduledSourceNode.prototype.stop = function (at = 0) {
      const source = ears.sources.find(({ node }) => node === this)
      if (source) source.ends = at
      return stop.call(this, at)
    }
  })
}

/** The state of each output the page has created. */
export const outputs = (page: Page) =>
  page.evaluate(() => (window as Heard).__ears.outputs.map(({ state }) => state as string))
export const expectHeard = (page: Page) =>
  expect.poll(() => outputs(page), { timeout: 15_000 }).toEqual(['running'])
export const expectSilent = (page: Page) =>
  expect.poll(() => outputs(page), { timeout: 15_000 }).toEqual(['suspended'])

/** What was played since the last call, in order, with how long after the press it sounds (ms). */
export async function played(page: Page): Promise<{ name: string; late: number }[]> {
  const slides = await page.evaluate(() => (window as Heard).__ears.slides.splice(0))
  return slides.flatMap(({ from, to, late }) => {
    const name = nameOf(from, to)
    return name ? [{ name, late }] : []
  })
}
export const names = async (page: Page) => (await played(page)).map(({ name }) => name)

/** Sounds that still go on; the chords, two tones a hair apart, don't count. */
export const goingOn = (page: Page) =>
  page.evaluate(
    () =>
      (window as Heard).__ears.sources.filter(
        ({ node, out, ends }) =>
          ends > out.currentTime && !(node instanceof OscillatorNode && node.detune.value),
      ).length,
  )

/** How often a sound, or all of it, was sent to silence before its time, since the page opened. */
export const fades = (page: Page) => page.evaluate(() => (window as Heard).__ears.fades)

export const level = (page: Page) => page.evaluate(() => (window as Heard).__ears.level())

/** Paths of the sounds' own file that the page asks for from now on, found by its marker. */
export function recordSoundFile(page: Page): string[] {
  const found: string[] = []
  page.on('response', (response) => {
    if (!response.url().endsWith('.js')) return
    response
      .text()
      .then((text) => {
        if (text.includes('createDynamicsCompressor')) found.push(new URL(response.url()).pathname)
      })
      .catch(() => {})
  })
  return found
}
