'use client'

// The strip on the hill (feature 009, contracts/screen.md › The screen): which sky this is, the arrows
// with the compass, and the switches for the constellations and Diego's skills.
import { useEffect, useRef } from 'react'
import type { Tonight } from '../../sky/tonight.ts'
import { byDay, titleOf } from '../../sky/words.ts'
import { LocationButton } from '../../plain/sky/location-button.tsx'
import { stack } from '../../../content/stack.ts'
import { drawCompass } from './compass.ts'
import { STRIP } from './lens.ts'
import { showLines, sight, stepView } from './look.ts'
import { skillFigures } from './skills.ts'
import { useSky, type Lines } from './store.ts'

/** The hill has gone this far under the strip's edge, in px, before the strip gets a line of its own. */
const SUNK = 12

const ARROWS = {
  left: { across: -1, up: 0, turn: 180 },
  right: { across: 1, up: 0, turn: 0 },
  up: { across: 0, up: 1, turn: 270 },
  down: { across: 0, up: -1, turn: 90 },
} as const

function Arrow({ way }: { way: keyof typeof ARROWS }) {
  const { across, up, turn } = ARROWS[way]
  return (
    <button type="button" aria-label={`Look ${way}`} onClick={() => stepView(across, up)}>
      <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
        <path d="M2 1l9 5-9 5z" fill="currentColor" transform={`rotate(${turn} 6 6)`} />
      </svg>
    </button>
  )
}

/** Turning one on turns the other off; both may be off (FR-022). */
function Switch({ shows, children }: { shows: Exclude<Lines, 'none'>; children: string }) {
  const lines = useSky((state) => state.lines)
  return (
    <label className="sky-switch">
      <input
        type="checkbox"
        className="sr-only"
        aria-describedby="sky-either"
        checked={lines === shows}
        onChange={(event) => showLines(event.currentTarget.checked ? shows : 'none')}
      />
      {children}
    </label>
  )
}

/** What the picture says, for a screen reader. */
function SkillList() {
  return (
    // The role again: Safari drops it from a list without bullets, and its name with it.
    <ul role="list" className="sr-only" aria-label="Skills in the sky">
      {skillFigures(stack).map(({ category, label, items }) => (
        <li key={category}>
          {label}: {items.map(({ name, tier }) => `${name} (${tier})`).join(', ')}
        </li>
      ))}
    </ul>
  )
}

export function SkyStrip({ tonight }: { tonight: Tonight }) {
  const lines = useSky((state) => state.lines)
  const facing = useSky((state) => state.facing)
  const strip = useRef<HTMLElement>(null)
  const compass = useRef<HTMLCanvasElement>(null)

  // Both follow the picture, frame by frame, without React.
  useEffect(() => {
    const canvas = compass.current!
    const size = { width: 0, height: 0, dpr: 1 }
    let shown = NaN
    const measure = () => {
      size.width = canvas.clientWidth
      size.height = canvas.clientHeight
      size.dpr = Math.max(1, window.devicePixelRatio)
      canvas.width = Math.round(size.width * size.dpr)
      canvas.height = Math.round(size.height * size.dpr)
      shown = NaN
      draw()
    }
    const draw = () => {
      const { lens, view } = sight
      const { height, layout } = lens.stage()
      const raised = lens.horizon() > height - STRIP[layout] + SUNK
      if (strip.current && raised !== strip.current.hasAttribute('data-raised'))
        strip.current.toggleAttribute('data-raised', raised)
      const az = view.az()
      if (az === shown || size.width === 0) return
      shown = az
      const g = canvas.getContext('2d')
      if (g) drawCompass(g, size, az)
    }
    const watch = new ResizeObserver(measure)
    watch.observe(canvas)
    sight.drawn = draw
    return () => {
      watch.disconnect()
      sight.drawn = null
    }
  }, [])

  const day = byDay(tonight.moment)
  return (
    <section ref={strip} className="sky-strip" aria-label="Sky controls">
      <div className="sky-from">
        <p className="sky-caption">
          {titleOf(tonight.place)} {day && <small>{day}</small>}
        </p>
        <LocationButton place={tonight.place} />
      </div>
      <div className="sky-look" role="group" aria-label="Look around" aria-describedby="sky-facing">
        <Arrow way="left" />
        <canvas ref={compass} aria-hidden="true" width={0} height={0} />
        <Arrow way="right" />
        <Arrow way="up" />
        <Arrow way="down" />
      </div>
      <span id="sky-facing" hidden>
        {facing}
      </span>
      <div className="sky-lines">
        <Switch shows="figures">Constellations</Switch>
        <Switch shows="skills">Skills</Switch>
        <span id="sky-either" hidden>
          Only one of the two shows at a time.
        </span>
      </div>
      {lines === 'skills' && <SkillList />}
    </section>
  )
}
