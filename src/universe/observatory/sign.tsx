'use client'

// The way in to tonight's sky (feature 009, contracts/screen.md › The sign; D-139): a printed sign on a
// line to the telescope, in its empty place in the hero. The observatory is pressable too.
import { useEffect, useRef, type MouseEvent } from 'react'
import { useStore } from 'zustand'
import { cityOf, deviceZone } from '../../sky/city.ts'
import { exactStore, YOUR_LOCATION } from '../../sky/exact.ts'
import { useSkyFiles, skyFiles } from '../sky-files.ts'
import { follow, placeDome, pointAt, wayIn, type WayInPlace } from './way-in.ts'

/** The sign's place beside the telescope (the study's), in px. */
const GAP = { laptop: 46, phone: 62 }
const EDGE = 14

export interface SkySignProps {
  onPress: () => void
}

/** The browser's own: a new tab, a new window, a download. */
const isTheBrowsers = (event: MouseEvent) =>
  event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey

export function SkySign({ onPress }: SkySignProps) {
  const waiting = useSkyFiles((state) => state.waiting)
  const exact = useStore(exactStore, (state) => state.spot !== null)
  const sign = useRef<HTMLAnchorElement>(null)
  const line = useRef<SVGSVGElement>(null)
  const dome = useRef<HTMLSpanElement>(null)
  /** What holds the light on: the mouse, or a visible focus. */
  const by = useRef({ mouse: false, focus: false })
  const light = (next: Partial<{ mouse: boolean; focus: boolean }>) => {
    Object.assign(by.current, next)
    const on = by.current.mouse || by.current.focus
    if (on) skyFiles().want()
    pointAt(on)
    if (on) sign.current?.setAttribute('data-lit', '')
    else sign.current?.removeAttribute('data-lit')
  }

  useEffect(() => {
    let written = ''
    const place = (at: WayInPlace) => {
      const link = sign.current
      const svg = line.current
      if (!link || !svg) return
      placeDome(dome.current, at)
      const { layout, rest, lens } = at
      const { offsetWidth: w, offsetHeight: h } = size
      const laptop = layout === 'laptop'
      const x = Math.round(laptop ? rest.x - w * 0.78 : Math.max(EDGE, rest.x - w - GAP.phone))
      const y = Math.round(laptop ? rest.y - h - GAP.laptop : rest.y - h * 0.62)
      const [tipX, tipY] = [Math.round(lens.x * 2) / 2, Math.round(lens.y * 2) / 2]
      const key = [x, y, w, h, tipX, tipY, at.sign].join(' ')
      if (key === written) return
      written = key
      link.style.translate = `${x}px ${y}px`
      const from = laptop ? [x + w * 0.62, y + h] : [x + w, y + h / 2]
      const to = laptop ? [tipX - 2, tipY - 8] : [tipX - 10, tipY + 2]
      for (const path of svg.querySelectorAll('path'))
        path.setAttribute('d', `M${from.join(' ')}L${to.join(' ')}`)
      const dot = svg.querySelector('circle')
      dot?.setAttribute('cx', String(to[0]))
      dot?.setAttribute('cy', String(to[1]))
      const opacity = String(at.sign)
      link.style.opacity = svg.style.opacity = opacity
      link.style.visibility = svg.style.visibility = at.sign > 0 ? 'visible' : 'hidden'
    }
    // The sign's own size, read once per change instead of every frame.
    const size = { offsetWidth: 0, offsetHeight: 0 }
    // The hero's box is in the middle of a wide window; the scene's places count from the picture.
    const measure = () => {
      const slot = sign.current?.parentElement
      const layer = document.querySelector('.universe-layer')?.getBoundingClientRect()
      if (slot && layer) {
        slot.style.translate = 'none'
        const box = slot.getBoundingClientRect()
        slot.style.translate = `${layer.left - box.left}px ${layer.top - box.top}px`
      }
      size.offsetWidth = sign.current?.offsetWidth ?? 0
      size.offsetHeight = sign.current?.offsetHeight ?? 0
      written = ''
      // Under reduced motion no frame comes by itself.
      wayIn.wake()
    }
    measure()
    const watch = new ResizeObserver(measure)
    if (sign.current) watch.observe(sign.current)
    watch.observe(document.documentElement)
    const stop = follow(place)
    return () => {
      watch.disconnect()
      stop()
      pointAt(false)
      // Another page: the press that waited is forgotten.
      skyFiles().forget()
    }
  }, [])

  return (
    <>
      <a
        ref={sign}
        className="sky-sign"
        href="/sky"
        aria-busy={waiting || undefined}
        onClick={(event) => {
          if (isTheBrowsers(event)) return
          event.preventDefault()
          onPress()
        }}
        onPointerEnter={(event) => event.pointerType !== 'touch' && light({ mouse: true })}
        onPointerLeave={() => light({ mouse: false })}
        onFocus={(event) => light({ focus: event.currentTarget.matches(':focus-visible') })}
        onBlur={() => light({ focus: false })}
      >
        {waiting ? 'Loading the sky' : 'Tonight’s sky'}{' '}
        <span>
          over {exact ? YOUR_LOCATION : cityOf(deviceZone())} <span aria-hidden="true">→</span>
        </span>
      </a>
      <svg ref={line} className="sky-sign-line" aria-hidden="true" focusable="false">
        <path className="sky-sign-edge" />
        <path className="sky-sign-thread" />
        <circle r="4.5" />
      </svg>
      <span
        ref={dome}
        className="sky-dome"
        aria-hidden="true"
        onClick={onPress}
        onPointerEnter={(event) => event.pointerType !== 'touch' && light({ mouse: true })}
        onPointerLeave={() => light({ mouse: false })}
      />
    </>
  )
}
