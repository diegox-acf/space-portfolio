// Tonight's sky as a screen (feature 009, D-138, D-143): it arrives as its own chunk when somebody heads
// for it. The scene in universe.tsx calls `frame`; everything here is drawn on one 2D canvas that lies
// behind the 3D one, so the hill and the observatory cover it.
import { stack } from '../../../content/stack.ts'
import { palette } from '../../../tokens/generated/tokens.ts'
import type { RunningTier } from '../../state/universe-types.ts'
import { moonAt, planetAt, PLANETS, sunAt, type PlanetName } from '../../sky/bodies.ts'
import { FIGURES } from '../../sky/data/figures.ts'
import { STAR_COUNT, STARS } from '../../sky/data/stars.ts'
import { direction, fromStars, onEquator, unit, type Turn, type Vec } from '../../sky/horizon.ts'
import { exactStore } from '../../sky/exact.ts'
import { placeNow } from '../../sky/place.ts'
import { unpackStars, type StarList } from '../../sky/star-list.ts'
import { tonightAt } from '../../sky/tonight.ts'
import { titleOf } from '../../sky/words.ts'
import type { LayoutName } from '../observatory/places.ts'
import { STRIP, type Point } from './lens.ts'
import { wayIn } from '../observatory/way-in.ts'
import { createGate } from './gate.ts'
import { inTheSky, sight, tellFacing } from './look.ts'
import { frontOf } from './view.ts'
import { angleToward, drawMoon } from './moon.ts'
import { drawNames, figureAt } from './names.ts'
import {
  createField,
  drawLines,
  drawPlanet,
  drawStars,
  drawWord,
  starRadius,
  type Box,
  type Lines,
} from './paint.ts'
import { createSkills } from './skills.ts'
import { skyStore } from './store.ts'

export { SkyHud, type SkyHudProps } from './hud.tsx'

/** Drawn larger than life (D-139), in px on a laptop. */
const RADIUS: Record<PlanetName | 'Moon', number> = {
  Moon: 25,
  Jupiter: 13,
  Saturn: 10,
  Venus: 9,
  Mars: 8,
  Mercury: 6,
}
const ON_PHONE = 0.84
/** The largest first, so a smaller one lies in front with its ink edge. */
const BODIES = (['Moon', ...PLANETS] as const).slice().sort((a, b) => RADIUS[b] - RADIUS[a])
/** The faintest star on a weak device (data-model.md › Star). */
const FAINTEST: Record<RunningTier, number> = { low: 5, medium: 6, high: 6 }
/** The stars move on once a second, the Moon and the planets once a minute, in ms. */
const STARS_EVERY = 1000
const BODIES_EVERY = 60_000
/** Room kept free of names: under the bar, and over the hill. */
const TOP_ROOM = 62
const EDGE_ROOM = 26

interface Loaded {
  list: StarList
  figures: { points: Float64Array; pairs: readonly number[]; gaps: Float32Array }[]
  /** The middle of each figure, three by three, and its name. */
  middles: Float64Array
  names: string[]
}
let loaded: Loaded | null = null

/** Which star of the list a figure's point is: the list is sorted, so a bright one is found early. */
function magAt(list: StarList, toward: Vec): number {
  // A third of a tenth of a degree: both files are rounded.
  const near = Math.cos((0.04 * Math.PI) / 180)
  const { directions: d } = list
  for (let i = 0; i < list.count; i++) {
    const together = d[i * 3]! * toward[0] + d[i * 3 + 1]! * toward[1] + d[i * 3 + 2]! * toward[2]
    if (together > near) return list.mag[i]!
  }
  throw new Error('A constellation has a star that is not in the star file')
}

/** Reads the star file. It throws when the file is damaged, before anything is shown (K14). */
export function prepareSky(): void {
  if (loaded) return
  const list = unpackStars(STARS, STAR_COUNT)
  const figures = FIGURES.map(([, at, pairs]) => {
    const points = new Float64Array((at.length / 2) * 3)
    const gaps = new Float32Array(at.length / 2)
    for (let i = 0; i < gaps.length; i++) {
      const toward = onEquator(at[i * 2]!, at[i * 2 + 1]!)
      points.set(toward, i * 3)
      gaps[i] = starRadius(magAt(list, toward)) + 3
    }
    return { points, pairs, gaps }
  })
  const middles = new Float64Array(figures.length * 3)
  figures.forEach(({ points }, i) => {
    const middle: [number, number, number] = [0, 0, 0]
    points.forEach((value, k) => void (middle[k % 3]! += value))
    middles.set(unit(middle), i * 3)
  })
  loaded = { list, figures, middles, names: FIGURES.map(([name]) => name) }
}

/** Turns many directions at once, into `out`. */
function turnAll(turn: Turn, from: Float64Array, out: Float64Array) {
  for (let i = 0; i < from.length; i += 3) {
    const x = from[i]!
    const y = from[i + 1]!
    const z = from[i + 2]!
    for (let k = 0; k < 3; k++) {
      const row = turn[k as 0 | 1 | 2]
      out[i + k] = row[0] * x + row[1] * y + row[2] * z
    }
  }
}

export interface SkyFrame {
  /** Px from its place, while the turn runs. */
  shift: number
  /** 1 unless reduced motion fades it. */
  fade: number
  /** The turn is over. */
  settled: boolean
  reduced: boolean
  tier: RunningTier
  /** What the observatory covers. */
  observatory: Box
}

/** "Tonight's sky from Madrid", for the announcement. */
export const titleNow = () => {
  const { tonight } = skyStore().getState()
  return tonight && titleOf(tonight.place)
}

export type Sky = ReturnType<typeof createSky>

export function createSky(canvas: HTMLCanvasElement) {
  prepareSky()
  const { list, figures, middles, names: figureNames } = loaded!
  const g = canvas.getContext('2d')
  if (!g) throw new Error('Sky: no 2D canvas')
  const { lens, view } = sight
  const field = createField(list.count, list.mag, list.tint)
  const lines: Lines[] = figures.map(({ points, pairs, gaps }) => ({
    dirs: new Float64Array(points.length),
    pairs,
    gaps,
  }))
  const counts = Object.fromEntries(
    Object.entries(FAINTEST).map(([tier, faintest]) => [
      tier,
      list.mag.findLastIndex((mag) => mag <= faintest) + 1,
    ]),
  ) as Record<RunningTier, number>
  const bodies = new Map<PlanetName | 'Moon', { toward: Vec; up: boolean }>()
  let lit = 0
  let sun: Vec = [1, 0, 0]
  let pole: Vec = [0, 0, 1]
  const size = { width: 0, height: 0, shown: 0, dpr: 1, layout: 'laptop' as LayoutName }
  let [starsAt, bodiesAt] = [-Infinity, -Infinity]
  let applied = ''
  const stands = new Float64Array(middles.length)
  const at: Point = { x: 0, y: 0 }
  const taken: Box[] = []
  const skills = createSkills(stack)
  const gate = createGate()

  const tonight = () => skyStore().getState().tonight!
  const time = () => {
    const { moment } = tonight()
    return moment.why === 'now' ? Date.now() : moment.time
  }
  const moveStars = () => {
    const now = time()
    if (Math.abs(now - starsAt) < STARS_EVERY) return
    starsAt = now
    const turn = fromStars(now, tonight().place)
    turnAll(turn, list.directions, field.dirs)
    figures.forEach(({ points }, i) => turnAll(turn, points, lines[i]!.dirs))
    turnAll(turn, middles, stands)
  }
  const moveBodies = () => {
    const now = time()
    if (Math.abs(now - bodiesAt) < BODIES_EVERY) return
    const first = bodiesAt === -Infinity
    bodiesAt = now
    const { place, moment } = tonight()
    // The words move on with the picture; the choice between now and 22:00 was made on opening.
    if (!first) skyStore().setState({ tonight: tonightAt(place, now, { ...moment, time: now }) })
    const moon = moonAt(now, place)
    lit = moon.lit
    bodies.set('Moon', { toward: moon.toward, up: moon.alt > 0 })
    for (const name of PLANETS) {
      const seen = planetAt(name, now, place)
      bodies.set(name, { toward: seen.toward, up: seen.alt > 0 })
    }
    sun = sunAt(now, place).toward
    pole = direction(0, place.lat)
  }

  /** Works out the place and the time anew. */
  const workOut = () => {
    const place = placeNow()
    skyStore().setState({ tonight: tonightAt(place, Date.now()) })
    starsAt = bodiesAt = -Infinity
    return place
  }
  const face = (lat: number) => {
    view.open(lat, wayIn.calm())
    skills.place(view.front, size.layout)
  }
  /**
   * "use my location": the view stays, unless the other half of the world faces the other way. An answer
   * during the turn doesn't move it; it opens the right way the next time.
   */
  const move = () => {
    const { lat } = workOut()
    if (frontOf(lat) !== view.front && inTheSky()) {
      face(lat)
      tellFacing(false)
    }
    wayIn.wake()
  }
  let unfollow = () => {}

  return {
    lens,
    view,

    /** The place, the time and the view, all anew. */
    open() {
      skyStore().setState({ lines: 'figures' })
      face(workOut().lat)
      unfollow = exactStore.subscribe((now, before) => {
        if (now.spot !== before.spot) move()
      })
    },

    /** `width` and `height` place things; the picture is `shown` px wide (research R7). */
    size(next: { width: number; height: number; shown: number; dpr: number; layout: LayoutName }) {
      Object.assign(size, next)
      const [w, h] = [Math.round(next.shown * next.dpr), Math.round(next.height * next.dpr)]
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
      gate.reset()
      lens.size(next)
      view.within(lens.room())
      skills.place(view.front, next.layout)
      tellFacing(false)
    },

    /**
     * Moves the view on and points the lens; answers how far the hill has sunk, in px. `share`: how much
     * of the turn is done, so the way back also looks down again.
     */
    look(now: number, share: number, reduced: boolean): number {
      // During the turn nothing else moves the view, and the names wait for its end. With reduced
      // motion there is no turn, so none show until the visitor looks around (SC-010).
      if (!inTheSky()) {
        view.still()
        if (!reduced) view.wake()
      }
      if (view.frame(now, reduced)) tellFacing(true)
      lens.aim(view.az(), view.up * share)
      return lens.sunk()
    },

    frame(now: number, { shift, fade, settled, reduced, tier, observatory }: SkyFrame) {
      const { shown, height, dpr, layout } = size
      const place = `${Math.round(shift * 10) / 10}px`
      if (place !== applied) canvas.style.translate = applied = place
      canvas.style.opacity = String(fade)
      moveStars()
      moveBodies()
      const shows = skyStore().getState().lines
      const { mouse } = sight
      const picture = [
        [place, fade, settled, tier, shows, starsAt, bodiesAt],
        [view.az(), lens.horizon(), view.names.toFixed(2), mouse?.x, mouse?.y],
      ].join()
      // Held still there is one frame for each change, and none may be left out.
      if (!gate.due(picture, now) && !reduced) return
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, shown, height)
      const figuresShow = shows === 'figures'
      const skillsShow = shows === 'skills'
      if (figuresShow) drawLines(g, lines, lens, shown)
      drawStars(g, field, counts[tier], lens, shown, height, reduced ? null : now)
      if (skillsShow) {
        skills.look(lens, shown)
        skills.lines(g)
      }

      const small = layout === 'phone' ? ON_PHONE : 1
      const room: Box = [
        4,
        TOP_ROOM,
        shown - 4,
        Math.min(lens.horizon(), height - STRIP[layout]) - EDGE_ROOM,
      ]
      taken.length = 0
      taken.push(observatory)
      const names: { name: string; x: number; y: number; r: number }[] = []
      for (const name of BODIES) {
        const body = bodies.get(name)
        if (!body?.up || !lens.project(...body.toward, at)) continue
        const r = RADIUS[name] * small
        const { x, y } = at
        if (x < -60 || x > shown + 60 || y < -60) continue
        if (name === 'Moon')
          drawMoon(g, at, {
            radius: r,
            lit,
            sunward: angleToward(lens, body.toward, at, sun),
            poleward: angleToward(lens, body.toward, at, pole),
          })
        else drawPlanet(g, at, r, name)
        const wide = name === 'Saturn' ? r * 2 : r
        taken.push([x - wide, y - r, x + wide, y + r])
        names.push({ name, x, y, r })
      }
      if (skillsShow) skills.stars(g, taken)
      // Under it, else over it; one without room is left out until the view turns.
      for (const { name, x, y, r } of names) {
        const print = (dy: number) =>
          drawWord(g, name, x, y + dy, { colour: palette.sun }, room, taken)
        if (!print(r + 17)) print(-r - 8)
      }
      if (skillsShow) skills.names(g, { top: TOP_ROOM, bottom: room[3] }, taken)
      if (figuresShow && settled)
        drawNames(
          g,
          {
            names: figureNames,
            stands,
            amount: view.names,
            over: mouse ? figureAt(mouse, stands, lens) : -1,
          },
          lens,
          room,
          taken,
        )
      sight.drawn?.()
    },

    /** Nothing of the sky shows: its memory goes back. */
    close() {
      unfollow()
      canvas.width = canvas.height = 0
      size.width = 0
    },
  }
}
