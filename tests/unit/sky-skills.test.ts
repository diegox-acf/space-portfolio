import { describe, expect, test } from 'vitest'
import { stackItemSchema, type StackItem } from '../../content/schema.ts'
import { stack } from '../../content/stack.ts'
import { STACK_CATEGORIES } from '../../src/lib/labels.ts'
import { LAYOUT, type LayoutName } from '../../src/universe/observatory/places.ts'
import { createLens, STRIP } from '../../src/universe/sky/lens.ts'
import { touches, type Box } from '../../src/universe/sky/paint.ts'
import {
  createSkills,
  placeSkills,
  skillFigures,
  STAR_SIZE,
} from '../../src/universe/sky/skills.ts'

// US4: FR-020 to FR-023, SC-011; data-model.md › Skill figure.
const TOP = 62
const made = (category: StackItem['category'], count: number): StackItem[] =>
  Array.from({ length: count }, (_, i) => ({
    // As long as real ones, and none of them is one.
    name: `${['Tailwinds', 'Kubernets', 'Gopher', 'Postgres'][i % 4]!}${i + 10}`,
    category,
    tier: (['core', 'regular', 'occasional'] as const)[i % 3]!,
  }))

/** What gets printed; letters as wide as the widest system font has them. */
function print(items: readonly StackItem[], stage: Stage, turn = 0, up = 0, inTheWay: Box[] = []) {
  const lens = createLens()
  lens.size(stage)
  lens.aim(180 + turn, up)
  let size = 0
  const words: { text: string; box: Box }[] = []
  const stars: { x: number; y: number }[] = []
  const g = {
    set font(value: string) {
      size = Number(/(\d+)px/.exec(value)![1])
    },
    letterSpacing: '0px',
    measureText: (text: string) => ({
      width: text.length * (size * 0.68 + parseFloat(g.letterSpacing)),
    }),
    beginPath() {},
    moveTo() {},
    lineTo() {},
    bezierCurveTo() {},
    closePath() {},
    stroke() {},
    fill() {},
    strokeText() {},
    fillText(text: string, x: number, y: number) {
      const half = g.measureText(text).width / 2
      words.push({ text, box: [x - half, y - size, x + half, y + 4] })
    },
  }
  const figures = skillFigures(items)
  const places = placeSkills(figures, 180, stage.layout)
  const taken = [...inTheWay]
  const canvas = g as unknown as CanvasRenderingContext2D
  const skills = createSkills(items)
  skills.place(180, stage.layout)
  skills.look(lens, stage.width)
  skills.lines(canvas)
  skills.stars(canvas, taken)
  // Clear of the hill, as the constellations' names are (index.ts).
  const bottom = Math.min(lens.horizon(), stage.height - STRIP[stage.layout]) - 26
  skills.names(canvas, { top: TOP, bottom }, taken)
  for (const { box } of words) {
    expect(box[1]).toBeGreaterThanOrEqual(TOP)
    expect(box[3]).toBeLessThanOrEqual(bottom)
  }
  places.forEach((dirs) => {
    const at = { x: 0, y: 0 }
    for (let i = 0; i < dirs.length; i += 3)
      if (lens.project(dirs[i]!, dirs[i + 1]!, dirs[i + 2]!, at)) stars.push({ ...at })
  })
  return { words, stars }
}
interface Stage {
  width: number
  height: number
  layout: LayoutName
}
const LAPTOPS: Stage[] = [
  { width: 1280, height: 800, layout: 'laptop' },
  { width: 1920, height: 1080, layout: 'laptop' },
  { width: 1024, height: 768, layout: 'laptop' },
  { width: 768, height: 1024, layout: 'laptop' },
]
/** An old, short phone. */
const SHORT: Stage = { width: 360, height: 640, layout: 'phone' }
const PHONES: Stage[] = [
  { width: 412, height: 839, layout: 'phone' },
  { width: 390, height: 844, layout: 'phone' },
  { width: 360, height: 780, layout: 'phone' },
  SHORT,
]
const clash = (words: { text: string; box: Box }[]) =>
  words.flatMap((a, i) =>
    words.slice(i + 1).flatMap((b) => (touches(a.box, b.box) ? [`${a.text} × ${b.text}`] : [])),
  )

describe('the figures come from the content alone', () => {
  const figures = skillFigures(stack)

  test('every item once, in its category and tier (SC-011)', () => {
    const all = figures.flatMap(({ category, items }) =>
      items.map(({ name, tier }) => ({ name, category, tier })),
    )
    const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name)
    expect(all.sort(byName)).toEqual([...stack].sort(byName))
    for (const { items, shape } of figures) expect(shape.spots).toHaveLength(items.length)
  })

  // Without its label a new category would have a place and still not show.
  test('every category the content may use has its label', () => {
    const known = STACK_CATEGORIES.map(([category]) => category)
    expect([...known].sort()).toEqual([...stackItemSchema.shape.category.options].sort())
  })

  test('one item is a single star, and a category without items has no figure (FR-021)', () => {
    expect(skillFigures(made('tool', 1))).toMatchObject([
      { label: 'Tools', shape: { spots: [[0, 0]] } },
    ])
    expect(skillFigures([])).toEqual([])
  })

  test('the tiers differ in size', () => {
    expect(STAR_SIZE.core).toBeGreaterThan(STAR_SIZE.regular)
    expect(STAR_SIZE.regular).toBeGreaterThan(STAR_SIZE.occasional)
  })

  test.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 17])('%i items have a place each', (count) => {
    const [figure] = skillFigures(made('infra', count))
    const { spots } = figure!.shape
    expect(spots).toHaveLength(count)
    for (const [i, a] of spots.entries())
      for (const b of spots.slice(i + 1))
        expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(5)
  })
})

describe('every label can be read (FR-023)', () => {
  const lists: [string, StackItem[]][] = [
    ['the real content', stack],
    ...([4, 6, 8, 12] as const).map((count): [string, StackItem[]] => [
      `${count} in one category`,
      [...stack.filter(({ category }) => category !== 'infra'), ...made('infra', count)],
    ]),
  ]
  for (const stage of [...LAPTOPS, ...PHONES])
    test.each(lists)(`${stage.width} × ${stage.height}, %s`, (_, items) => {
      const read = new Set<string>()
      for (const up of [0, 20, 40])
        for (let turn = 0; turn < 360; turn += 10) {
          const { words } = print(items, stage, turn, up)
          expect(clash(words), `turned ${turn}, up ${up}`).toEqual([])
          for (const { text, box } of words)
            if (box[0] >= 0 && box[2] <= stage.width) read.add(text)
        }
      for (const { name } of items) expect(read).toContain(name)
    })

  test('the real content on the smallest phone, 320 px', () => {
    const smallest: Stage = { width: 320, height: 568, layout: 'phone' }
    const read = new Set<string>()
    for (const up of [0, 20])
      for (let turn = 0; turn < 360; turn += 10) {
        const { words } = print(stack, smallest, turn, up)
        expect(clash(words)).toEqual([])
        for (const { text, box } of words) if (box[0] >= 0 && box[2] <= 320) read.add(text)
      }
    for (const { name } of stack) expect(read).toContain(name)
  })

  const inView = (stage: Stage, titled = true) => {
    // With the observatory where it stands: its place, and up to the end of the telescope.
    const { observatory, ridge, dome } = LAYOUT[stage.layout]
    const [x, y, r] = [observatory * stage.width, ridge * stage.height, dome * stage.width * 0.62]
    const { words } = print(stack, stage, 0, 0, [[x - r, y - r * 1.9, x + r, y + 40]])
    const whole = new Set(
      words.filter(({ box }) => box[0] >= 0 && box[2] <= stage.width).map(({ text }) => text),
    )
    return skillFigures(stack)
      .filter(
        ({ label, items }) =>
          (!titled || whole.has(label.toUpperCase())) && items.every(({ name }) => whole.has(name)),
      )
      .map(({ label }) => label)
  }
  test.each(LAPTOPS)('three groups at first on a laptop, $width px', (stage) => {
    expect(inView(stage)).toEqual(['Languages', 'Frontend', 'Infrastructure'])
  })
  const two = ['Languages', 'Infrastructure']
  test.each(PHONES.filter((stage) => stage !== SHORT))('two on a phone, $width px', (stage) => {
    expect(inView(stage)).toEqual(two)
  })
  test('on a short phone every name of the two, and the upper title once they look up', () => {
    expect(inView(SHORT, false)).toEqual(two)
    expect(print(stack, SHORT, 0, 20).words.map(({ text }) => text)).toContain('LANGUAGES')
  })
})

test('a name makes way for the Moon and for another name, and else waits', () => {
  const stage = LAPTOPS[0]!
  const one = made('infra', 1)
  const { words, stars } = print(one, stage)
  const [{ x, y }] = stars as [{ x: number; y: number }]
  const name = (list: typeof words) => list.find(({ text }) => text === one[0]!.name)
  expect(name(words)!.box[1]).toBeGreaterThan(y)
  const moon: Box = [x - 25, y + 15, x + 25, y + 60]
  expect(name(print(one, stage, 0, 0, [moon]).words)!.box[3]).toBeLessThan(y)
  const all: Box = [x - 300, y - 300, x + 300, y + 300]
  expect(print(one, stage, 0, 0, [all]).words).toEqual([])
})
