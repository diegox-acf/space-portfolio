// pnpm tokens: turns tokens/*.json into the CSS and TypeScript every part of the site reads.
// One source for colours, sizes and timings (constitution III, FR-010).
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export interface ColourPair {
  fg: string
  bg: string
  use: string
  min: number
}

export interface Tokens {
  palette: { colors: Record<string, string>; pairs: ColourPair[] }
  motion: {
    duration: Record<string, number>
    easing: Record<string, { css: number[] | string | null; gsap: string | null }>
    /** The hero's 12 s name loop, in ms (feature 02, D-062). */
    heroLoop: {
      total: number
      readable: number
      pullStep: number
      pullDuration: number
      pullEnd: number
      goneEnd: number
      rockStart: number
      rockRun: number
      landDelay: number
      landStep: number
      impactRing: number
      trailFade: number
      wholeBy: number
    }
    /** Parallax X1: depth factors, limits in px and the tilt mapping (motion.md). */
    parallax: {
      factor: Record<string, number>
      maxX: number
      maxY: number
      tiltDivisor: number
      betaOffset: number
      /** Phones without tilt: a slow loop of `amount` (of the −1…1 input), periods in ms. */
      drift: { amount: number; periodX: number; periodY: number }
      /** The drag's yaw limit each way, in radians (FR-015). */
      dragYaw: number
    }
    /** When "continue in plain view" appears on a slow load, in ms (FR-006). */
    plainOffer: number
    /** The pull speed-up near the black hole (FR-012). */
    pull: { maxScale: number; zone: Record<string, number> }
    /** The tagline's typewriter (D-070): times in ms. */
    taglineType: {
      hold: number
      erase: number
      pause: number
      type: number
      jitter: number
      blink: number
    }
    /** The S1 warp (D-082): fractions of its progress, the wash's opacity, the tilt in radians. */
    warp: { swap: number; flash: number; flashOpacity: number; wash: number; tilt: number }
    /** Ship flight (D-079, D-082): units/s, units/s², radians/s; `maxStep` in seconds. */
    flight: {
      accel: number
      brake: number
      max: number
      boostMax: number
      boostAccel: number
      turn: number
      drag: number
      reverse: number
      bank: number
      edgeSlow: number
      edgeTurn: number
      maxStep: number
    }
    /** Autopilot flights: units/s, seconds, arrival distance = size × arriveScale + arrivePad. */
    autopilot: {
      speed: number
      min: number
      max: number
      arriveScale: number
      arrivePad: number
      sunClear: number
      /** A path that misses the sun bows out by its length × bow. */
      bow: number
      /** In range of a destination: closer than size + size × rangeScale + rangePad to its centre. */
      rangeScale: number
      rangePad: number
      /** Top speed along the path, for the camera and the exhaust. */
      cruise: number
    }
    /** Steering toward a point (D-074): turn gain, the aim cone in radians, the near distance, thrusts. */
    steer: { gain: number; aim: number; near: number; wide: number; back: number }
    /** The three flight cameras (D-073): world units, damping rates per second, degrees. */
    cameras: {
      top: { height: number; rise: number; back: number }
      chase: { distance: number; pull: number; up: number; ahead: number }
      high: { distance: number; pull: number; up: number; ahead: number }
      follow: number
      look: number
      yaw: number
      fov: number
      fovWiden: number
    }
    /** Orbits: how much slower both clocks run under reduced motion (D-085). */
    orbits: { reduced: number }
    /** Tap or hold (D-077): ms, px, and the smallest tap radius in px. */
    touch: { tapMs: number; moveP: number; hitPx: number }
    /** Ambient loops in the system: radians/s, or ms for `pulse`. */
    ambient: Record<string, number>
    /** The comet (D-125, D-129): ms per loop, shares of its size, ms to step aside for it. */
    comet: {
      tumble: number
      stretch: { every: number; amount: number }
      bulge: { every: number; amount: number }
      aside: number
    }
    /** The message about a shipped item (D-128): ms of quiet before it, ms it stays. */
    news: { wait: number; stay: number }
    /** HUD timings in ms. */
    hud: { hint: number; cameraNote: number; note: number }
    /** The System's two clocks (D-085): seconds for one Mercury year, and for one station orbit. */
    clocks: { mercury: number; station: number }
    /** The landing's timetable: fractions of `duration.land`; radians and radians/s. */
    landing: { cardAt: number; shipGone: number; lead: number; turn: number; drift: number }
    /** The F1 framing (D-087): fractions of half the view, × the frame radius, units, radians. */
    framing: {
      shift: number
      distance: number
      min: number
      minMoon: number
      rise: number
      moonTurn: number
      phoneDistance: number
      phoneRaise: number
      /** The black hole's own frame: distances in units; `raise` in half screen heights. */
      hole: {
        distance: number
        phoneDistance: number
        rise: number
        shift: number
        raise: number
        phoneRaise: number
      }
      /** The comet (D-127): from this far toward its front, this high, swaying this much (radians). */
      ahead: { turn: number; rise: number; sway: number }
    }
    /** Pointing at a place, its reticle and its label: px, but `grow` and `stretch` are factors. */
    pointing: {
      grow: number
      minReach: number
      pad: number
      innerPad: number
      reticleMin: number
      reticlePad: number
      gap: number
      inset: number
      stretchWithin: number
      stretch: number
      namesFrom: number
    }
    /** S4: how many dots fit the screen's short side. */
    print: { cells: number }
    /** The phone's card: px of swipe that take off, and its share of the screen's height. */
    sheet: { dismiss: number; height: number }
    /** Arriving by address: how long the page waits for the scene, in ms (D-096). */
    arrival: { deadline: number }
    /**
     * The void's texts (feature 006, D-116), in ms: the stream's words; the noodle a fed text goes
     * in as (`reach`, `power` and `hurry` shape its speed); and the hole in the plain page's field.
     */
    void: {
      words: { every: number; drift: number; fall: number; step: number; fadeIn: number }
      noodle: {
        hold: number
        travel: number
        reach: number
        power: number
        hurry: number
        fadeIn: number
        calm: number
      }
      field: {
        open: number
        letter: number
        step: number
        steps: number
        close: number
        status: number
      }
    }
    /**
     * The gravity trap (feature 006, D-121): the brake on entry and the drag inside, per second; the
     * pull in units/s; how fast the nose turns to the hole, the wings level and the stretch springs
     * back, per second; the ship's stretch; then S2 and its note, in ms.
     */
    trap: {
      brake: number
      drag: number
      pull: number
      grow: number
      power: number
      side: number
      turn: number
      level: number
      spring: number
      stretchFrom: number
      long: number
      thin: number
      close: number
      hold: number
      open: number
      calm: number
      note: number
      /**
       * Breaking free (feature 013, D-175): units/s², units/s, units, rad/s, and how far past the
       * zone's edge the visitor has the ship again.
       */
      out: { accel: number; top: number; floor: number; turn: number; past: number }
    }
    /** The joystick (feature 013, D-173): px from its middle, and the share of it that does nothing. */
    knob: { reach: number; dead: number }
    /**
     * The ship cursor (feature 008, D-131): degrees, px/s and ms. `speed`, `turn`, `flame.ease` and
     * `press.back` are shares of the way per 1/60 s; `pull` stretches by nearness, 0…1.
     */
    cursor: {
      rest: number
      speed: number
      turn: number
      flyFrom: number
      keep: number
      flame: { full: number; max: number; ease: number }
      trail: { dots: number; every: number; behind: number; from: number; gone: number }
      press: { to: number; back: number }
      stamp: { count: number; gone: number }
      /** One whole turn of the docked ring, and its fade. */
      ring: { turn: number; fade: number }
      /** `reach`: beside /dev/null, a share of the window's width (D-136). */
      pull: { long: number; thin: number; reach: number }
      /** Looking again at what is under a still mouse. */
      again: { every: number; stop: number }
    }
    /**
     * The rocket that leads through the launch (D-132, D-135): fractions of the warp's progress, px,
     * ms (`every`, `gone`, `late`), and shares of the screen (`rise.height`, `stars`).
     */
    lead: {
      leave: { until: number; straight: number }
      size: { at: number; peak: number }
      rise: { from: number; height: number }
      angle: {
        from: number
        way: number
        upFrom: number
        up: number
        ahead: number
        most: number
      }
      turn: number
      flame: number
      puffs: { until: number; every: number; gone: number; behind: number }
      stars: { x: number; y: number }
      /** The drawing is gone when this share of the flash has passed. */
      under: number
      late: number
    }
    /**
     * Tonight's sky (feature 009, D-139, D-140): ms, but `breathSize` and `twinkle.amount` are
     * shares, `glide` speeds are degrees per ms, and `lens` (the picture's width) and `top` degrees.
     */
    sky: {
      /** S5, there and back. */
      turnIn: number
      turnOut: number
      /** One breath of the telescope's tube, and how much it grows. */
      breath: number
      breathSize: number
      /** One press of an arrow button or key. */
      step: number
      /** After a drag: it moves on if the last move was at most `last` ms ago and faster than `from`. */
      glide: { decay: number; max: number; from: number; stop: number; last: number }
      /** Stars at least as bright as `downTo`; two slow waves. */
      twinkle: { amount: number; downTo: number; every: number; beat: number }
      lens: { laptop: number; phone: number }
      /** The highest the middle of the view goes. */
      top: number
      locationWait: number
    }
    /**
     * Planet 404 (feature 011, D-153, D-154, D-157): seconds, world units, radians, units/s. The way
     * through starts past `from` from the sun and `aside` of the line to the lamp, aimed within `aim`,
     * and goes on within `keep`; `slow…` is the edge's pull meanwhile, and `through` the top speed
     * during `pass`.
     */
    planet404: {
      /** The lamp's rhythm, 4 · 0 · 4: [seconds, 1 lit or 0 dark]. */
      beats: number[][]
      from: number
      aside: number
      aim: number
      keep: number
      hold: number
      /** How long the count stands still without thrust. */
      grace: number
      pass: number
      announce: number
      dawnFrom: number
      dawnTo: number
      slowFrom: number
      slowTo: number
      slow: number
      through: number
      /** The lamp fades in between these distances from the sun. */
      lampFrom: number
      lampTo: number
      /** Its size on screen, px across. */
      lamp: { laptop: number; phone: number }
      /** Counting for this long, the words show. */
      say: number
    }
  }
  layout: {
    space: Record<string, number>
    text: Record<string, number>
    leading: Record<string, number>
    tracking: Record<string, string>
    fontWeight: Record<string, number>
    font: Record<string, string>
    border: Record<string, number>
    shadow: Record<string, number>
    radius: Record<string, number>
    touch: number
    /** The joystick, and the round buttons at a phone's right thumb (feature 013): px. */
    stick: Record<string, number>
    thumb: Record<string, number>
    focus: Record<string, number>
    underline: Record<string, number>
    currentBar: number
    wordmarkShadow: number
    width: Record<string, number>
    breakpoint: Record<string, number>
    nudge: Record<string, number>
    control: Record<string, number>
  }
  /** The terminal's screen and console only (D-109): px, ms and counts. Nothing else may use them. */
  terminal: {
    colors: Record<string, string>
    pairs: { fg: string; bg: string; use: string; min: number }[]
    size: Record<string, number>
    time: Record<string, number>
    limit: Record<string, number>
    /** The laptop layout needs at least this window, in px. */
    laptop: { width: number; height: number }
  }
}

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

export const CSS_OUT = path('../tokens/generated/tokens.css')
export const TS_OUT = path('../tokens/generated/tokens.ts')
export const TERMINAL_CSS_OUT = path('../tokens/generated/terminal.css')
export const TERMINAL_TS_OUT = path('../tokens/generated/terminal.ts')
export const SKY_TS_OUT = path('../tokens/generated/sky.ts')
export const PLANET_404_TS_OUT = path('../tokens/generated/planet-404.ts')

const HEADER = 'Generated by `pnpm tokens` from tokens/*.json. Do not edit by hand.'

export function readTokens(): Tokens {
  const read = (name: string) => JSON.parse(readFileSync(path(`../tokens/${name}.json`), 'utf8'))
  return {
    palette: read('palette'),
    motion: read('motion'),
    layout: read('layout'),
    terminal: read('terminal'),
  }
}

/** A see-through #rrggbbaa colour laid over a solid #rrggbb one. */
export function blend(over: string, under: string): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16)
  const alpha = channel(over, 7) / 255
  return `#${[1, 3, 5]
    .map((i) => Math.round(channel(over, i) * alpha + channel(under, i) * (1 - alpha)))
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('')}`
}

/** WCAG 2.2 contrast ratio between two #rrggbb colours. */
export function contrastRatio(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }) as [number, number, number]
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
const px = (value: number) => `${value}px`
const bezier = (css: number[] | string) =>
  typeof css === 'string' ? css : `cubic-bezier(${css.join(', ')})`

export function buildCss(tokens: Tokens): string {
  const { palette, motion, layout } = tokens
  const theme: string[] = ['--*: initial;', '']
  const add = (
    prefix: string,
    entries: Record<string, string | number>,
    unit = (v: string | number) => String(v),
  ) => {
    for (const [name, value] of Object.entries(entries))
      theme.push(`--${prefix}-${kebab(name)}: ${unit(value)};`)
    theme.push('')
  }

  add('color', palette.colors)
  add('spacing', layout.space, (v) => px(Number(v)))
  add('text', layout.text, (v) => px(Number(v)))
  add('leading', layout.leading)
  add('tracking', layout.tracking)
  add('font-weight', layout.fontWeight)
  add('font', layout.font)
  add('radius', layout.radius, (v) => px(Number(v)))
  add('container', layout.width, (v) => px(Number(v)))
  add('breakpoint', layout.breakpoint, (v) => px(Number(v)))
  const easings = Object.fromEntries(
    Object.entries(motion.easing).flatMap(([name, e]) =>
      e.css === null ? [] : [[name, bezier(e.css)]],
    ),
  )
  add('ease', easings)
  theme.pop()

  const root: string[] = []
  for (const [name, ms] of Object.entries(motion.duration))
    root.push(`--duration-${kebab(name)}: ${ms}ms;`)
  root.push(`--duration-plain-offer: ${motion.plainOffer}ms;`)
  root.push(`--parallax-max-x: ${px(motion.parallax.maxX)};`)
  root.push(`--parallax-max-y: ${px(motion.parallax.maxY)};`)
  root.push('')
  for (const [name, v] of Object.entries(layout.border)) root.push(`--border-${name}: ${px(v)};`)
  for (const [name, v] of Object.entries(layout.shadow)) root.push(`--offset-${name}: ${px(v)};`)
  for (const [name, v] of Object.entries(layout.focus)) root.push(`--focus-${name}: ${px(v)};`)
  for (const [name, v] of Object.entries(layout.underline))
    root.push(`--underline-${name}: ${px(v)};`)
  for (const [name, v] of Object.entries(layout.nudge)) root.push(`--nudge-${name}: ${px(v)};`)
  for (const [name, v] of Object.entries(layout.control)) root.push(`--control-${name}: ${px(v)};`)
  root.push(`--touch: ${px(layout.touch)};`)
  for (const [name, v] of Object.entries(layout.stick)) root.push(`--stick-${name}: ${px(v)};`)
  for (const [name, v] of Object.entries(layout.thumb)) root.push(`--thumb-${name}: ${px(v)};`)
  root.push(`--current-bar: ${px(layout.currentBar)};`)
  root.push(`--wordmark-shadow: ${px(layout.wordmarkShadow)};`)

  const indent = (lines: string[]) => lines.map((l) => (l ? `  ${l}` : '')).join('\n')
  return [
    `/* ${HEADER} */`,
    '',
    '@theme static {',
    indent(theme),
    '}',
    '',
    ':root {',
    indent(root),
    '}',
    '',
    '/* calm: the device asks for less motion, or the visitor chose "always reduce" (research R6). */',
    '@custom-variant calm {',
    '  @media (prefers-reduced-motion: reduce) {',
    '    @slot;',
    '  }',
    // The ancestor form keeps pseudo-elements valid: `:where(…) .x::before` works, `.x::before:where(…)` is dropped.
    '  :where([data-motion="reduce"]) & {',
    '    @slot;',
    '  }',
    '}',
    '',
  ].join('\n')
}

function literal(value: unknown, depth: number): string {
  const pad = '  '.repeat(depth + 1)
  const end = '  '.repeat(depth)
  if (value === null) return 'null'
  if (typeof value === 'string') return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
  if (typeof value === 'number') return String(value)
  if (Array.isArray(value)) return `[${value.map((v) => literal(v, depth)).join(', ')}]`
  const entries = Object.entries(value as Record<string, unknown>).map(([key, v]) => {
    const name = /^[A-Za-z_$][\w$]*$/.test(key) ? key : `'${key}'`
    return `${pad}${name}: ${literal(v, depth + 1)},`
  })
  return `{\n${entries.join('\n')}\n${end}}`
}

export function buildTs(tokens: Tokens): string {
  const { palette, motion, layout } = tokens
  const easing = Object.fromEntries(
    Object.entries(motion.easing).map(([name, e]) => [
      name,
      { css: e.css === null ? null : bezier(e.css), gsap: e.gsap },
    ]),
  )
  return [
    `// ${HEADER}`,
    '',
    `export const palette = ${literal(palette.colors, 0)} as const`,
    '',
    `export const motion = ${literal(
      {
        duration: motion.duration,
        easing,
        heroLoop: motion.heroLoop,
        parallax: motion.parallax,
        plainOffer: motion.plainOffer,
        pull: motion.pull,
        taglineType: motion.taglineType,
        warp: motion.warp,
        flight: motion.flight,
        steer: motion.steer,
        autopilot: motion.autopilot,
        cameras: motion.cameras,
        orbits: motion.orbits,
        touch: motion.touch,
        ambient: motion.ambient,
        hud: motion.hud,
        clocks: motion.clocks,
        landing: motion.landing,
        framing: motion.framing,
        pointing: motion.pointing,
        print: motion.print,
        sheet: motion.sheet,
        arrival: motion.arrival,
        void: motion.void,
        trap: motion.trap,
        knob: motion.knob,
        comet: motion.comet,
        news: motion.news,
        cursor: motion.cursor,
        lead: motion.lead,
      },
      0,
    )} as const`,
    '',
    `export const layout = ${literal(layout, 0)} as const`,
    '',
    'export type PaletteColour = keyof typeof palette',
    '',
  ].join('\n')
}

const laptopQuery = ({ width, height }: Tokens['terminal']['laptop']) =>
  `(min-width: ${px(width)}) and (min-height: ${px(height)})`

/** The terminal's variables live on `.terminal`, so no page, card or scene can use them (D-109). */
export function buildTerminalCss({ terminal }: Tokens): string {
  const lines = [
    ...Object.entries(terminal.colors).map(([n, v]) => `--terminal-${kebab(n)}: ${v};`),
    ...Object.entries(terminal.size).map(([n, v]) => `--terminal-size-${kebab(n)}: ${px(v)};`),
    ...Object.entries(terminal.time).map(([n, v]) => `--terminal-time-${kebab(n)}: ${v}ms;`),
  ]
  return [
    `/* ${HEADER} */`,
    '',
    '.terminal {',
    ...lines.map((l) => `  ${l}`),
    '}',
    '',
    '@custom-variant terminal-laptop {',
    `  @media ${laptopQuery(terminal.laptop)} {`,
    '    @slot;',
    '  }',
    '}',
    '',
  ].join('\n')
}

export function buildTerminalTs({ terminal }: Tokens): string {
  const { colors, size, time, limit, laptop } = terminal
  return [
    `// ${HEADER}`,
    '',
    `export const terminal = ${literal(
      { colors, size, time, limit, laptop: laptopQuery(laptop) },
      0,
    )} as const`,
    '',
  ].join('\n')
}

/** The sky's motion in a file of its own: every page downloads `motion` (feature 009, SC-006). */
export function buildSkyTs({ motion }: Tokens): string {
  return [
    `// ${HEADER}`,
    '',
    `export const skyMotion = ${literal(motion.sky, 0)} as const`,
    '',
  ].join('\n')
}

/** Planet 404's numbers: only the flight's own files need them (feature 011). */
export function buildPlanet404Ts({ motion }: Tokens): string {
  return [
    `// ${HEADER}`,
    '',
    `export const planet404Motion = ${literal(motion.planet404, 0)} as const`,
    '',
  ].join('\n')
}

if (import.meta.main) {
  const tokens = readTokens()
  writeFileSync(CSS_OUT, buildCss(tokens))
  writeFileSync(TS_OUT, buildTs(tokens))
  writeFileSync(TERMINAL_CSS_OUT, buildTerminalCss(tokens))
  writeFileSync(TERMINAL_TS_OUT, buildTerminalTs(tokens))
  writeFileSync(SKY_TS_OUT, buildSkyTs(tokens))
  writeFileSync(PLANET_404_TS_OUT, buildPlanet404Ts(tokens))
  console.log(
    'Tokens: wrote tokens.css, tokens.ts, terminal.css, terminal.ts, sky.ts and planet-404.ts to tokens/generated/',
  )
}
