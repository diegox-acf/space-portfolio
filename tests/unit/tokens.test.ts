import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import {
  CSS_OUT,
  TERMINAL_CSS_OUT,
  PLANET_404_TS_OUT,
  SKY_TS_OUT,
  TERMINAL_TS_OUT,
  TS_OUT,
  blend,
  buildCss,
  buildTerminalCss,
  buildSkyTs,
  buildPlanet404Ts,
  buildTerminalTs,
  buildTs,
  contrastRatio,
  readTokens,
} from '../../scripts/tokens.ts'

const tokens = readTokens()

describe('token generator', () => {
  const css = buildCss(tokens)
  const ts = buildTs(tokens)

  test('the Tailwind theme starts by removing every default value (research R4)', () => {
    const theme = css.slice(css.indexOf('@theme'))
    expect(theme).toMatch(/^@theme static \{\s*--\*: initial;/)
  })

  test('every P1 colour becomes a kebab-case theme variable (orangeInk → --color-orange-ink)', () => {
    for (const [name, hex] of Object.entries(tokens.palette.colors)) {
      const kebab = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
      expect(css).toContain(`--color-${kebab}: ${hex};`)
    }
  })

  test('there are exactly 15 P1 colours (D-051)', () => {
    expect(Object.keys(tokens.palette.colors)).toHaveLength(15)
  })

  test('spacing, text sizes, corners, durations and easings become variables', () => {
    expect(css).toContain('--spacing-4: 16px;')
    expect(css).toContain('--text-body: 16px;')
    expect(css).toContain('--radius-card: 14px;')
    expect(css).toContain('--breakpoint-laptop: 760px;')
    // The landing card: a sheet under this width, a card on the right from it up (landing-dom.md).
    expect(css).toContain('--breakpoint-card: 640px;')
    expect(css).toContain('--container-card: 390px;')
    expect(css).toContain('--duration-hover: 160ms;')
    expect(css).toContain('--ease-arrive: cubic-bezier(0.2, 1.25, 0.35, 1);')
  })

  test('the calm variant follows the device setting or data-motion (research R6)', () => {
    const variant = css.slice(css.indexOf('@custom-variant calm'))
    expect(variant).toContain('@media (prefers-reduced-motion: reduce)')
    expect(variant).toContain('[data-motion="reduce"]')
    // An ancestor selector, so rules on ::before and ::after stay valid (US2 review).
    expect(variant).toContain(':where([data-motion="reduce"]) & {')
  })

  test('TypeScript constants hold the same values', () => {
    expect(ts).toContain("sky: '#141c38'")
    expect(ts).toContain('hover: 160')
    expect(ts).toContain('export const palette')
    expect(ts).toContain('export const motion')
    expect(ts).toContain('export const layout')
  })
})

describe('feature 02 motion tokens (data-model.md › New tokens, D-062)', () => {
  const motion = tokens.motion

  test('heroLoop holds the 12 s timetable from the feature doc and the study', () => {
    expect(motion.heroLoop).toEqual({
      total: 12000,
      readable: 5000,
      pullStep: 350,
      pullDuration: 1750,
      pullEnd: 8500,
      goneEnd: 9500,
      rockStart: 9950,
      rockRun: 600,
      landDelay: 40,
      landStep: 80,
      impactRing: 800,
      trailFade: 180,
      wholeBy: 10800,
    })
  })

  test('the name is whole for at least a third of the loop (FR-010)', () => {
    const { total, readable, wholeBy } = motion.heroLoop
    expect(readable + (total - wholeBy)).toBeGreaterThanOrEqual(total / 3)
  })

  test('the pull ends before the gone phase, and the rock lands before wholeBy', () => {
    const l = motion.heroLoop
    expect(l.readable + 5 * l.pullStep + l.pullDuration).toBeLessThanOrEqual(l.pullEnd)
    expect(l.rockStart).toBeGreaterThanOrEqual(l.goneEnd)
    expect(l.rockStart + l.rockRun + l.landDelay + 2 * l.landStep).toBeLessThanOrEqual(l.wholeBy)
  })

  test('parallax holds the X1 factors, limits, tilt mapping, idle drift and drag limit (motion.md)', () => {
    expect(motion.parallax).toEqual({
      factor: { sky: 0, farStars: 0.08, nearStars: 0.22, blackHole: 0.4, name: 0.6, hill: 1 },
      maxX: 28,
      maxY: 16,
      tiltDivisor: 25,
      betaOffset: 40,
      drift: { amount: 0.3, periodX: 14000, periodY: 9000 },
      dragYaw: 0.06,
    })
  })

  test('plainOffer is 8 s and pull caps at 1.6× with a zone per layout', () => {
    expect(motion.plainOffer).toBe(8000)
    expect(motion.pull).toEqual({ maxScale: 1.6, zone: { laptop: 0.3, phone: 0.5 } })
  })

  test('taglineType holds the typewriter timings (D-070)', () => {
    expect(motion.taglineType).toEqual({
      hold: 3000,
      erase: 28,
      pause: 180,
      type: 42,
      jitter: 30,
      blink: 1000,
    })
    expect(motion).not.toHaveProperty('taglineFlap')
  })

  test("the flight groups hold the flight study's values (feature 003, D-082)", () => {
    expect(motion.duration.warpReturn).toBe(1400)
    expect(motion.duration.warpFlash).toBe(450)
    expect(motion.warp).toEqual({
      swap: 0.12,
      flash: 0.85,
      flashOpacity: 0.9,
      wash: 0.9,
      tilt: 0.35,
    })
    expect(motion.flight).toEqual({
      accel: 15,
      brake: 20,
      max: 13,
      boostMax: 24,
      boostAccel: 1.6,
      turn: 2.5,
      drag: 0.55,
      reverse: -3,
      bank: 0.5,
      edgeSlow: 2.2,
      edgeTurn: 1.6,
      maxStep: 0.1,
    })
    expect(motion.autopilot).toEqual({
      speed: 22,
      min: 2,
      max: 3,
      farSpeed: 60,
      arriveScale: 1.5,
      arrivePad: 1.6,
      sunClear: 9,
      bow: 0.12,
      rangeScale: 1.2,
      rangePad: 3.2,
      cruise: 18,
    })
    expect(motion.steer).toEqual({ gain: 2.2, aim: 1.4, near: 3, wide: 0.3, back: -0.4 })
    expect(motion.cameras).toEqual({
      top: { height: 30, rise: 14, back: 0.36 },
      chase: { distance: 7.5, pull: 5, up: 0.42, ahead: 5 },
      high: { distance: 14, pull: 7, up: 1.2, ahead: 3 },
      follow: 4.5,
      look: 7,
      yaw: 3.2,
      fov: 50,
      fovWiden: 9,
    })
    expect(motion.orbits).toEqual({ reduced: 0.15 })
    expect(motion.touch).toEqual({ tapMs: 180, moveP: 8, hitPx: 22 })
    expect(motion.hud).toEqual({ hint: 8000, cameraNote: 1600, note: 2600 })
    expect(Object.keys(motion.ambient).sort()).toEqual(
      ['probeBob', 'pulse', 'rockSpin', 'stationSpin'].sort(),
    )
  })

  test('the comet and its message (feature 007, D-125, D-128, D-129)', () => {
    expect(motion.comet).toEqual({
      tumble: 32000,
      stretch: { every: 13000, amount: 0.05 },
      bulge: { every: 11000, amount: 0.26 },
      aside: 300,
    })
    // At least six seconds to read it (FR-023), before anything may end it.
    expect(motion.news).toEqual({ wait: 2000, stay: 8000, enough: 6000 })
  })

  test("the ship cursor holds the study's values (feature 008, D-131, D-136)", () => {
    expect(motion.cursor).toEqual({
      rest: -125,
      speed: 0.3,
      turn: 0.2,
      flyFrom: 90,
      keep: 160,
      flame: { full: 540, max: 1.6, ease: 0.25 },
      trail: { dots: 12, every: 12, behind: 32, from: 240, gone: 480 },
      press: { to: 0.7, back: 0.22 },
      stamp: { count: 4, gone: 450 },
      ring: { turn: 5680, fade: 150 },
      pull: { long: 1.1, thin: 0.4, reach: 0.3 },
      again: { every: 100, stop: 700 },
    })
    // The trail fades within half a second (FR-003).
    expect(motion.cursor.trail.gone).toBeLessThanOrEqual(500)
  })

  test('the rocket that leads through the launch (feature 008, D-132, D-135)', () => {
    expect(motion.lead).toEqual({
      leave: { until: 0.46, straight: 130 },
      size: { at: 0.55, peak: 2.7 },
      rise: { from: 0.5, height: 0.1 },
      angle: { from: 0.02, way: 0.2, upFrom: 0.28, up: 0.5, ahead: 0.012, most: 600 },
      turn: 0.75,
      flame: 0.08,
      puffs: { until: 0.75, every: 26, gone: 520, behind: 34 },
      stars: { x: 0.5, y: 0.2 },
      under: 0.3,
      late: 300,
    })
  })

  test("tonight's sky holds the study's values (feature 009, D-139, D-140)", () => {
    expect(motion.sky).toEqual({
      turnIn: 1300,
      turnOut: 1040,
      breath: 1600,
      breathSize: 0.07,
      step: 480,
      glide: { decay: 220, max: 0.12, from: 0.02, stop: 0.003, last: 60 },
      twinkle: { amount: 0.14, downTo: 4.2, every: 700, beat: 1130 },
      lens: { laptop: 120, phone: 50 },
      top: 82,
      locationWait: 15000,
    })
  })

  test('the joystick, the thumb’s buttons, the menu and the way out of the pull (feature 013)', () => {
    expect(motion.knob).toEqual({ reach: 42, dead: 0.14 })
    expect(motion.trap.out).toEqual({ accel: 60, top: 24, floor: 0.3, turn: 9, past: 2 })
    const { stick, thumb, width } = tokens.layout
    expect(stick).toEqual({ ring: 124, knob: 56, side: 18 })
    expect(thumb).toEqual({ size: 76, side: 16, bottom: 18, gap: 12 })
    expect(width.menu).toBe(300)
    const css = buildCss(tokens)
    for (const line of ['--stick-ring: 124px;', '--thumb-size: 76px;', '--container-menu: 300px;'])
      expect(css).toContain(line)
  })

  test('the /dev/null groups hold the study’s values (feature 006, D-116, D-121)', () => {
    expect(motion.duration).toMatchObject({ trip: 2000, depart: 900, meal: 4000 })
    const { close, hold, open, calm, note } = motion.trap
    expect(motion.trap).toMatchObject({ brake: 14, drag: 2.4, pull: 2.5, grow: 26, power: 2.5 })
    // The visitor has the ship again within 3 s (SC-007), and under reduced motion no fade is longer
    // than 250 ms.
    expect(close + hold + open).toBeLessThan(3000)
    expect(calm).toBeLessThanOrEqual(250)
    expect(note).toBe(5000)
    const { words, noodle, field } = motion.void
    expect(words).toEqual({ every: 1500, drift: 4600, fall: 1300, step: 90, fadeIn: 1200 })
    expect(noodle).toMatchObject({ hold: 500, travel: 2600, calm: 1100 })
    // On the plain page too a text is gone within 4 s (SC-005).
    const { open: opens, letter, steps, close: closes } = field
    expect(opens + steps + letter + closes).toBeLessThan(motion.duration.meal!)
  })

  test("the landing groups hold the landing studies' values (feature 004, data-model.md › Tokens)", () => {
    expect(motion.duration).toMatchObject({
      land: 2200,
      takeOff: 1300,
      printIn: 1000,
      transmission: 1600,
    })
    expect(motion.landing).toEqual({
      cardAt: 0.72,
      shipGone: 0.45,
      lead: 0.35,
      turn: 0.7,
      drift: 0.05,
    })
    expect(motion.framing).toEqual({
      shift: 0.42,
      distance: 4.4,
      min: 5.5,
      minMoon: 2.6,
      rise: 0.5,
      moonTurn: 1.1,
      phoneDistance: 1.25,
      phoneRaise: 0.46,
      // The black hole's own (feature 006, void-dom.md).
      hole: {
        distance: 39.5,
        phoneDistance: 85,
        rise: 0.154,
        shift: 0.33,
        raise: -0.06,
        phoneRaise: 0.59,
      },
      // The comet's own (feature 007, D-127).
      ahead: { turn: 0.95, rise: 0.42, sway: 0.15 },
    })
    expect(motion.pointing).toEqual({
      grow: 1.06,
      minReach: 14,
      pad: 8,
      innerPad: 4,
      reticleMin: 34,
      reticlePad: 22,
      gap: 26,
      inset: 8,
      stretchWithin: 170,
      stretch: 1.1,
      namesFrom: 40,
    })
    expect(motion.clocks).toEqual({ mercury: 120, station: 40 })
    expect(motion.print).toEqual({ cells: 34 })
    expect(motion.sheet).toEqual({ dismiss: 80, height: 0.7 })
    expect(motion.arrival).toEqual({ deadline: 8000 })
  })

  test('they reach CSS and TypeScript', () => {
    const css = buildCss(tokens)
    const ts = buildTs(tokens)
    expect(css).toContain('--duration-plain-offer: 8000ms;')
    expect(css).toContain('--parallax-max-x: 28px;')
    expect(css).toContain('--parallax-max-y: 16px;')
    expect(ts).toContain('heroLoop: {')
    expect(ts).toContain('plainOffer: 8000')
    expect(ts).toContain('maxScale: 1.6')
    expect(ts).toContain('farStars: 0.08')
    // In its own file: every page downloads this one (feature 009, SC-006).
    expect(ts).not.toContain('turnIn')
    expect(buildSkyTs(tokens)).toContain('turnIn: 1300')
    expect(ts).toContain('taglineType: {')
    expect(css).toContain('--duration-warp-return: 1400ms;')
    expect(css).toContain('--duration-warp-flash: 450ms;')
    expect(css).toContain('--duration-land: 2200ms;')
    expect(css).toContain('--duration-take-off: 1300ms;')
    expect(css).toContain('--duration-print-in: 1000ms;')
    expect(css).toContain('--duration-transmission: 1600ms;')
    for (const group of [
      'landing',
      'framing',
      'comet',
      'news',
      'cursor',
      'lead',
      'pointing',
      'clocks',
      'print',
      'sheet',
      'arrival',
      'warp',
      'flight',
      'steer',
      'autopilot',
      'cameras',
      'orbits',
      'touch',
      'ambient',
      'hud',
    ])
      expect(ts).toContain(`${group}: {`)
  })
})

describe("the terminal's own tokens (feature 005, D-109)", () => {
  const { terminal } = tokens
  const css = buildTerminalCss(tokens)
  const ts = buildTerminalTs(tokens)

  test('hold the picked console: S2, P2, T1, with the lighter dim amber', () => {
    expect(terminal.colors).toMatchObject({
      glass: '#170e03',
      amber: '#ffb347',
      bright: '#ffe2a8',
      dim: '#e0a54e',
      lampOff: '#7d3a10',
      bezel: '#dccca6',
    })
    expect(terminal.size).toMatchObject({
      console: 800,
      screen: 430,
      text: 21,
      line: 23,
      phoneText: 20,
      phoneLine: 22,
      row: 24,
      left: 28,
      bottom: 22,
      short: 260,
    })
    expect(terminal.time).toEqual({
      powerOn: 750,
      powerOnDelay: 300,
      powerOff: 400,
      sinkDelay: 300,
      switch: 180,
      bootLine: 230,
      drawingLine: 45,
      plot: 6000,
      plotFrame: 90,
      panicStep: 420,
      panicEnd: 900,
      void: 3400,
      voidFrame: 66,
      voidFold: 45,
      voidCalm: 1000,
      voidRead: 500,
      voidLead: 55,
      voidLeads: 1500,
      voidFall: 1350,
      voidAfter: 1600,
      beforeTravel: 400,
    })
    expect(terminal.limit).toEqual({
      characters: 200,
      blocks: 200,
      commands: 200,
      plotMin: 24,
      plotMax: 62,
    })
  })

  test('every colour, size, time and limit reaches its own files', () => {
    for (const [name, value] of Object.entries(terminal.colors)) {
      expect(css).toContain(`--terminal-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}:`)
      expect(css).toContain(value)
      expect(ts).toContain(`${name}: '${value}'`)
    }
    expect(css).toContain('--terminal-size-console: 800px;')
    expect(css).toContain('--terminal-size-phone-text: 20px;')
    expect(css).toContain('--terminal-time-power-on: 750ms;')
    for (const group of [terminal.size, terminal.time, terminal.limit])
      for (const [name, value] of Object.entries(group)) expect(ts).toContain(`${name}: ${value}`)
  })

  test('the variables exist only inside the terminal, and in no other generated file', () => {
    expect(css).toContain('.terminal {')
    expect(css).not.toContain(':root')
    for (const other of [buildCss(tokens), buildTs(tokens)]) {
      expect(other).not.toContain('terminal')
      for (const value of Object.values(terminal.colors)) expect(other).not.toContain(value)
    }
  })

  test('the laptop layout needs 760 px of width and 600 px of height', () => {
    expect(css).toContain('@custom-variant terminal-laptop {')
    expect(css).toContain('@media (min-width: 760px) and (min-height: 600px) {')
    expect(ts).toContain("laptop: '(min-width: 760px) and (min-height: 600px)'")
  })

  test('blend lays a see-through colour over another', () => {
    expect(blend('#00000080', '#ffffff')).toBe('#7f7f7f')
    expect(blend('#00000000', '#ffb347')).toBe('#ffb347')
  })

  const colours = { ...tokens.palette.colors, ...terminal.colors }
  for (const pair of terminal.pairs) {
    test(`${pair.fg} on ${pair.bg} (${pair.use}) reaches ${pair.min}:1`, () => {
      const [fg, bg] = [colours[pair.fg], colours[pair.bg]]
      expect(fg, `unknown colour ${pair.fg}`).toBeDefined()
      expect(bg, `unknown colour ${pair.bg}`).toBeDefined()
      expect(contrastRatio(fg!, bg!)).toBeGreaterThanOrEqual(pair.min)
      // The hardest spot: a scan line crosses the letter, and the glass beside it is clear.
      if (pair.bg === 'glass')
        expect(contrastRatio(blend(terminal.colors.scan!, fg!), bg!)).toBeGreaterThanOrEqual(
          pair.min,
        )
    })
  }

  test('the three ambers and the housing are all checked', () => {
    expect(terminal.pairs.map((p) => `${p.fg}/${p.bg}`)).toEqual(
      expect.arrayContaining(['amber/glass', 'bright/glass', 'dim/glass', 'ink/bezel']),
    )
  })
})

describe('generated files', () => {
  test('are up to date with tokens/*.json (run pnpm tokens)', () => {
    expect(readFileSync(CSS_OUT, 'utf8')).toBe(buildCss(tokens))
    expect(readFileSync(TS_OUT, 'utf8')).toBe(buildTs(tokens))
    expect(readFileSync(TERMINAL_CSS_OUT, 'utf8')).toBe(buildTerminalCss(tokens))
    expect(readFileSync(TERMINAL_TS_OUT, 'utf8')).toBe(buildTerminalTs(tokens))
    expect(readFileSync(SKY_TS_OUT, 'utf8')).toBe(buildSkyTs(tokens))
    expect(readFileSync(PLANET_404_TS_OUT, 'utf8')).toBe(buildPlanet404Ts(tokens))
  })
})

describe('contrast (FR-015)', () => {
  test('contrastRatio matches known values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#f3e6c8', '#141c38')).toBeCloseTo(13.54, 2)
  })

  for (const pair of tokens.palette.pairs) {
    test(`${pair.fg} on ${pair.bg} (${pair.use}) reaches ${pair.min}:1`, () => {
      const fg = tokens.palette.colors[pair.fg]
      const bg = tokens.palette.colors[pair.bg]
      expect(fg, `unknown colour ${pair.fg}`).toBeDefined()
      expect(bg, `unknown colour ${pair.bg}`).toBeDefined()
      expect(contrastRatio(fg!, bg!)).toBeGreaterThanOrEqual(pair.min)
    })
  }
})

function cssFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return cssFiles(path)
    return path.endsWith('.css') ? [path] : []
  })
}

describe('our CSS has no raw values (FR-010)', () => {
  for (const file of [...cssFiles('app'), ...cssFiles('src')]) {
    test(file, () => {
      const source = readFileSync(file, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/var\([^()]*\)/g, 'var()')
      expect(source.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([])
      expect(source.match(/\b\d+(\.\d+)?(px|ms)\b/g) ?? []).toEqual([])
    })
  }
})

describe('Planet 404 (feature 011, data-model.md › Tokens)', () => {
  const { beats } = tokens.motion.planet404

  test('its numbers stay out of what every page downloads', () => {
    expect(buildTs(tokens)).not.toContain('lampFrom')
    expect(buildPlanet404Ts(tokens)).toContain('lampFrom: 70')
  })

  test('the lamp says 4 · 0 · 4 in about eleven seconds', () => {
    const dark = beats.filter(([, lit]) => lit === 0).map(([seconds]) => seconds)
    expect(dark).toEqual([0.36, 0.36, 0.36, 0.36, 1.7, 0.36, 0.36, 0.36, 0.36])
    expect(beats.reduce((sum, [seconds = 0]) => sum + seconds, 0)).toBeCloseTo(11.31)
  })

  test('it never flashes more than three times in any second (FR-002)', () => {
    // When it lights up again, over two rounds: the last one runs into the next.
    const lights: number[] = []
    let at = 0
    let before = 1
    for (const [seconds = 0, lit] of [...beats, ...beats]) {
      if (lit === 1 && before === 0) lights.push(at)
      before = lit ?? 1
      at += seconds
    }
    for (const from of lights)
      expect(lights.filter((t) => t >= from && t < from + 1).length).toBeLessThanOrEqual(3)
  })
})
