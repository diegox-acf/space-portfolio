'use client'

// The strip on the hill (feature 009, contracts/screen.md › The screen; feature 013, S1): which sky this
// is, "use my location" and the compass. The arrows and the switches are in the menu (entries.tsx).
import { useEffect, useRef } from 'react'
import type { Tonight } from '../../sky/tonight.ts'
import { byDay, titleOf } from '../../sky/words.ts'
import { LocationButton } from '../../plain/sky/location-button.tsx'
import { stack } from '../../../content/stack.ts'
import { drawCompass } from './compass.ts'
import { STRIP } from './lens.ts'
import { sight } from './look.ts'
import { skillFigures } from './skills.ts'
import { useSky } from './store.ts'

/** The hill has gone this far under the strip's edge, in px, before the strip gets a line of its own. */
const SUNK = 12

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
      <p className="sky-caption">
        {titleOf(tonight.place)} {day && <small>{day}</small>}
      </p>
      <LocationButton place={tonight.place} round />
      <canvas ref={compass} className="sky-compass" aria-hidden="true" width={0} height={0} />
      <span id="sky-facing" hidden>
        {facing}
      </span>
      {lines === 'skills' && <SkillList />}
    </section>
  )
}
