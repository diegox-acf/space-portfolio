// Diego's tools as constellations (feature 009, FR-020 to FR-023; research R14): one figure per category
// all round the visitor, from the content alone. The shapes and places are the picked study's. They
// stand still while the real stars pass behind them, and they are ✦, for real stars are round.
import type { StackItem } from '../../../content/schema.ts'
import { palette } from '../../../tokens/generated/tokens.ts'
import { STACK_CATEGORIES } from '../../lib/labels.ts'
import { direction } from '../../sky/horizon.ts'
import type { LayoutName } from '../observatory/places.ts'
import type { Lens, Point } from './lens.ts'
import { printWord, touches, wordBox, type Box, type WordStyle } from './paint.ts'

type Category = StackItem['category']
/** Degrees from the figure's middle, right and up. */
type Spot = readonly [number, number]
interface Shape {
  spots: readonly Spot[]
  /** The last star joins the first. */
  loop?: true
  /** Stars with their name above them. */
  above?: readonly number[]
}

/**
 * The middle of each figure: degrees to the right of where the sky opens, and degrees up. A new category
 * doesn't compile until it has a place. The first groups are in view on opening (FR-023).
 */
const WHERE: Record<Category, Record<LayoutName, Spot>> = {
  language: { laptop: [-40, 37], phone: [0, 54] },
  infra: { laptop: [0, 40], phone: [0, 28] },
  frontend: { laptop: [40, 36], phone: [100, 50] },
  backend: { laptop: [110, 40], phone: [100, 26] },
  data: { laptop: [180, 38], phone: [-100, 50] },
  tool: { laptop: [-110, 38], phone: [-100, 26] },
}
const SPREAD: Record<LayoutName, number> = { laptop: 1.15, phone: 1.05 }

const THREE: readonly Shape[] = [
  {
    spots: [
      [-9, 1],
      [1, -4],
      [10, 2],
    ],
  },
  {
    spots: [
      [-9, -3],
      [0, 4],
      [9, -3],
    ],
  },
  {
    spots: [
      [-8, 3],
      [0, -3],
      [10, -1],
    ],
  },
]
const SHAPES: Readonly<Record<number, Shape>> = {
  1: { spots: [[0, 0]] },
  2: {
    spots: [
      [-6, -2],
      [6, 2],
    ],
  },
  4: {
    spots: [
      [-10, 3],
      [-3, -4],
      [4, 4],
      [11, -2],
    ],
  },
  5: {
    spots: [
      [-10, 5],
      [-3, -1],
      [9, 3],
      [6, -8],
      [-8, -7],
    ],
    loop: true,
    above: [0, 2],
  },
}

/** Six and more: to and fro, two stars a row; a fifth row would be too tall, so then the rows grow. */
const ROWS = 4
const ACROSS = 16
const DOWN = 6
/** Every row starts a little elsewhere, or it would look like a table. */
const ASIDE = [-2.5, 3.5, -3.5, 2.5]
const LEAN = [0, 1.2, -0.6, 0.8]
function zigzag(count: number): Shape {
  const each = Math.max(2, Math.ceil(count / ROWS))
  const rows = Math.ceil(count / each)
  const spots = Array.from({ length: count }, (_, i): Spot => {
    const row = Math.floor(i / each)
    const along = row % 2 ? each - 1 - (i % each) : i % each
    return [
      (along - (each - 1) / 2) * ACROSS + ASIDE[row]!,
      ((rows - 1) / 2 - row) * DOWN + LEAN[(row + along) % LEAN.length]!,
    ]
  })
  return { spots }
}

/** By the number of items; three of them take turns, by the order of the categories. */
const shapeFor = (count: number, turn: number): Shape =>
  count === 3 ? THREE[turn % THREE.length]! : (SHAPES[count] ?? zigzag(count))

export interface SkillFigure {
  category: Category
  /** "Languages" */
  label: string
  items: readonly { name: string; tier: StackItem['tier'] }[]
  shape: Shape
}

/** One figure per category that has items, in the site's order of categories. */
export function skillFigures(stack: readonly StackItem[]): SkillFigure[] {
  return STACK_CATEGORIES.flatMap(([category, label], turn) => {
    const items = stack.filter((item) => item.category === category)
    return items.length ? [{ category, label, items, shape: shapeFor(items.length, turn) }] : []
  })
}

/** Where every star of every figure stands, three by three; `front` is where the sky opens. */
export function placeSkills(
  figures: readonly SkillFigure[],
  front: number,
  layout: LayoutName,
): Float64Array[] {
  return figures.map(({ category, shape }) => {
    const [az, alt] = WHERE[category][layout]
    const out = new Float64Array(shape.spots.length * 3)
    shape.spots.forEach(([right, up], i) => {
      const high = alt + up * SPREAD[layout]
      const across = (right * SPREAD[layout]) / Math.cos((high * Math.PI) / 180)
      out.set(direction(front + az + across, high), i * 3)
    })
    return out
  })
}

/** From the middle to a point of the ✦, in px. */
export const STAR_SIZE: Record<StackItem['tier'], number> = { core: 15, regular: 11, occasional: 8 }
/** The lines stop this far from a star's middle. */
const GAP = 16
type Sized = WordStyle & { size: number }
const NAME: Record<LayoutName, Sized> = {
  laptop: { colour: palette.cream, size: 14, gap: 0.2 },
  phone: { colour: palette.cream, size: 13, gap: 0.2 },
}
const TITLE: Record<LayoutName, Sized> = {
  laptop: { colour: palette.orange, size: 12, gap: 1.8 },
  phone: { colour: palette.orange, size: 11, gap: 1.8 },
}
const BELOW = 27
const ABOVE = -19
/** Beside its star. */
const LEVEL = 5
const TITLE_UP = 26
/** Over a name that is above its star. */
const TITLE_HIGHER = 42

/** Figures this far out of the picture are left out: more than half a long name, in px. */
const EDGE = 120

/** The site's ✦ (src/ui/spark.tsx), `size` px from its middle to a point. */
function tracedStar(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const waist = 0.12 * size
  const shoulder = 0.21 * size
  g.moveTo(x, y - size)
  g.bezierCurveTo(x + waist, y - shoulder, x + shoulder, y - waist, x + size, y)
  g.bezierCurveTo(x + shoulder, y + waist, x + waist, y + shoulder, x, y + size)
  g.bezierCurveTo(x - waist, y + shoulder, x - shoulder, y + waist, x - size, y)
  g.bezierCurveTo(x - shoulder, y - waist, x - waist, y - shoulder, x, y - size)
  g.closePath()
}

/** A place for a word; `beside`: to the right (1) or left (-1) of its star. */
interface Side extends Point {
  beside?: 1 | -1
}

export type Skills = ReturnType<typeof createSkills>

/**
 * The figures, ready to draw. The picture is made in steps, so the Moon and the planets come between:
 * `look` first, then `lines` behind them, `stars` over them and `names` last. A word is
 * measured once for each layout.
 */
export function createSkills(stack: readonly StackItem[]) {
  const figures = skillFigures(stack).map((figure) => ({
    ...figure,
    title: figure.label.toUpperCase(),
    at: figure.shape.spots.map((): Point => ({ x: 0, y: 0 })),
    seen: false,
  }))
  let layout: LayoutName = 'laptop'
  let places: Float64Array[] = []
  /** Half of each word's width in this layout. */
  const halves = new Map<string, number>()

  const print = (
    g: CanvasRenderingContext2D,
    text: string,
    style: Sized,
    /** The best place first. */
    sides: readonly Side[],
    { top, bottom }: { top: number; bottom: number },
    taken: Box[],
  ) => {
    let half = halves.get(text)
    if (half === undefined) {
      const [left, , right] = wordBox(g, text, 0, 0, style)
      halves.set(text, (half = (right - left) / 2))
    }
    for (const { x: from, y, beside = 0 } of sides) {
      const x = from + beside * (half + GAP)
      const box: Box = [x - half, y - style.size, x + half, y + 5]
      if (box[1] < top || box[3] > bottom || taken.some((other) => touches(box, other))) continue
      taken.push(box)
      return printWord(g, text, x, y, style)
    }
  }

  return {
    /** Spreads them round the visitor; `front` is where the sky opens. */
    place(front: number, next: LayoutName) {
      if (next !== layout) halves.clear()
      layout = next
      places = placeSkills(figures, front, layout)
    },

    /** Finds what is in the picture. */
    look(lens: Lens, width: number) {
      figures.forEach((figure, f) => {
        const dirs = places[f]!
        let [least, most] = [Infinity, -Infinity]
        figure.seen = figure.at.every((at, i) => {
          if (!lens.project(dirs[i * 3]!, dirs[i * 3 + 1]!, dirs[i * 3 + 2]!, at)) return false
          least = Math.min(least, at.x)
          most = Math.max(most, at.x)
          return true
        })
        if (most < -EDGE || least > width + EDGE) figure.seen = false
      })
    },

    lines(g: CanvasRenderingContext2D) {
      g.beginPath()
      for (const { seen, at, shape } of figures) {
        if (!seen) continue
        const joins = at.length - (shape.loop ? 0 : 1)
        for (let i = 0; i < joins; i++) {
          const a = at[i]!
          const b = at[(i + 1) % at.length]!
          const dx = b.x - a.x
          const dy = b.y - a.y
          const d = Math.hypot(dx, dy)
          if (d <= GAP * 2) continue
          g.moveTo(a.x + (dx / d) * GAP, a.y + (dy / d) * GAP)
          g.lineTo(b.x - (dx / d) * GAP, b.y - (dy / d) * GAP)
        }
      }
      g.lineWidth = 2.4
      g.strokeStyle = palette.orange
      g.stroke()
    },

    stars(g: CanvasRenderingContext2D, taken: Box[]) {
      g.lineJoin = 'round'
      g.lineWidth = 4
      g.strokeStyle = palette.ink
      g.fillStyle = palette.sun
      for (const { seen, at, items } of figures) {
        if (!seen) continue
        at.forEach(({ x, y }, i) => {
          const size = STAR_SIZE[items[i]!.tier]
          g.beginPath()
          tracedStar(g, x, y, size)
          g.stroke()
          g.fill()
          // Its points are thin: a name may come near them, not over the middle.
          const solid = size * 0.6
          taken.push([x - solid, y - solid, x + solid, y + solid])
        })
      }
    },

    /**
     * A name goes to another side of its star when something of `taken` is in its way, and waits for
     * another view when no side is free. All stay between `top`, under the bar, and `bottom`, over the
     * hill.
     */
    names(g: CanvasRenderingContext2D, room: { top: number; bottom: number }, taken: Box[]) {
      for (const { seen, at, items, shape, title } of figures) {
        if (!seen) continue
        at.forEach(({ x, y }, i) => {
          const over = { x, y: y + ABOVE }
          const under = { x, y: y + BELOW }
          const [first, second] = shape.above?.includes(i) ? [over, under] : [under, over]
          const level = y + LEVEL
          const sides: Side[] = [
            first!,
            second!,
            { x, y: level, beside: 1 },
            { x, y: level, beside: -1 },
          ]
          print(g, items[i]!.name, NAME[layout], sides, room, taken)
        })
        let [x, high] = [0, Infinity]
        for (const star of at) {
          x += star.x / at.length
          high = Math.min(high, star.y)
        }
        high -= shape.above ? TITLE_HIGHER : TITLE_UP
        // Never below: there it would look like the title of the next figure.
        const sides = [
          { x, y: high },
          { x, y: high - TITLE_UP },
        ]
        print(g, title, TITLE[layout], sides, room, taken)
      }
    },
  }
}
