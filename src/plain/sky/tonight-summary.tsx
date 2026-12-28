'use client'

// What is up tonight, on the plain page (feature 009, contracts/tonight.md). The HTML says what the page
// works out; after the first paint the answer for the visitor's city takes its place. The calculation is
// its own file, so it isn't in the page's first load.
import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { exactStore } from '../../sky/exact.ts'
import { afterFirstPaint } from '../after-first-paint.ts'
import { byDay, titleOf } from '../../sky/words.ts'
import type { Tonight } from '../../sky/tonight.ts'
import { LocationButton } from './location-button.tsx'
import { TonightText } from './tonight-text.tsx'

export type WorkOut = () => Promise<Tonight>

const workOut: WorkOut = async () => {
  // The whole module: taken apart here, the build would drop the marker the size check looks for.
  const sky = await import('../../sky/index.ts')
  return sky.tonightAt(sky.placeNow(), Date.now())
}

/** The visitor's own clock; the sky by day is the place's 22:00, and says so. */
const clock = (time: number) =>
  new Date(time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

export function TonightSummary({ load = workOut }: { load?: WorkOut }) {
  const [tonight, setTonight] = useState<Tonight | 'failed' | null>(null)
  /** Another place is worked out anew. */
  const spot = useStore(exactStore, (state) => state.spot)
  useEffect(() => {
    let left = false
    const stop = afterFirstPaint(() => {
      load().then(
        (found) => !left && setTonight(found),
        () => !left && setTonight('failed'),
      )
    })
    return () => {
      left = true
      stop()
    }
  }, [load, spot])

  if (tonight === 'failed')
    return (
      <div className="sky-summary">
        <p>Tonight’s sky can’t be worked out right now.</p>
      </div>
    )
  if (!tonight)
    return (
      <div className="sky-summary">
        <p>
          This page works out tonight’s sky for your city: the Moon, the planets and the
          constellations. <noscript>It needs scripting for that.</noscript>
        </p>
      </div>
    )
  const day = byDay(tonight.moment)
  return (
    <div className="sky-summary">
      <p>
        {titleOf(tonight.place)}.{' '}
        {day ? `${day}.` : `This is the sky at ${clock(tonight.moment.time)}.`}
      </p>
      <LocationButton place={tonight.place} />
      <TonightText tonight={tonight} />
    </div>
  )
}
