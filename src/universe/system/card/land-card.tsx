'use client'

// The landing card (contracts/landing-dom.md › The card): one dialog for both sizes, a card on
// the right on a laptop and a bottom sheet on a phone. The styles decide which, so a resize keeps the
// scroll place, the picked role and the focus.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { nextProject } from '../../../../content/index.ts'
import { motion } from '../../../../tokens/generated/tokens.ts'
import { destinations } from '../../../lib/destinations.ts'
import { PLANET_404 } from '../../../lib/planet-404.ts'
import { plainClick } from '../../../lib/links.ts'
import { useSoundAvailable } from '../../../state/sound.ts'
import { Button } from '../../../ui/button.tsx'
import { menuStop } from '../../menu/menu.tsx'
import { muteByKey } from '../../sound/mute-button.tsx'
import { capture } from '../hud/controls.tsx'
import { CardContents, TITLE_ID } from './contents.tsx'
import { Share } from './share.tsx'
import { reveal, useKeyboard } from './use-keyboard.ts'

export interface LandCardProps {
  /** The destination's path. */
  id: string
  /** Take-off: the card leaves the way it came. */
  closing: boolean
  coarse: boolean
  /** Where the destination is on screen, in client coordinates: the iris opens out of it. */
  origin: () => { x: number; y: number } | null
  onTakeOff: () => void
  onNext: (id: string) => void
  onPlain: () => void
  /** A link in the content to another page of this site. */
  onLink: (href: string) => void
}

const FOCUSABLE = 'a[href], button:not([disabled]), input, video[controls], [tabindex="0"]'

const stopsOf = (card: Element) =>
  [...card.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((element) => element.tabIndex >= 0)

/** From the menu into the open card: to its first control, or backwards to its last (ME13). */
export function focusCard(back: boolean): void {
  const card = document.querySelector('.land-card')
  if (card)
    stopsOf(card)
      .at(back ? -1 : 0)
      ?.focus()
}

export function LandCard({
  id,
  closing,
  coarse,
  origin,
  onTakeOff,
  onNext,
  onPlain,
  onLink,
}: LandCardProps) {
  const card = useRef<HTMLElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; from: number; by: number } | null>(null)
  const [overflows, setOverflows] = useState(false)
  useKeyboard(card, scroll)
  // Only until it has opened: parking, a resize or a motion switch then have nothing to replay.
  const [opening, setOpening] = useState(true)

  // The circle that opens out of the destination, big enough to cover the card; again before it
  // closes, for the destination may have moved.
  useLayoutEffect(() => {
    const element = card.current
    const from = origin()
    if (!element || !from) return
    const box = element.getBoundingClientRect()
    const x = from.x - box.left
    const y = from.y - box.top
    const reach = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y))
    element.style.setProperty('--iris-x', `${x.toFixed(0)}px`)
    element.style.setProperty('--iris-y', `${y.toFixed(0)}px`)
    element.style.setProperty('--iris-r', `${Math.ceil(reach)}px`)
  }, [closing, origin])

  // Before the next paint: what had the focus is hidden from screen readers now (D-180).
  useLayoutEffect(() => {
    const title = document.getElementById(TITLE_ID)
    title?.focus({ preventScroll: true })
    // On a short sheet the patch above the title would push it out of view (WCAG 2.4.11).
    const paper = scroll.current
    if (!title || !paper) return
    const below = title.getBoundingClientRect().bottom - paper.getBoundingClientRect().bottom
    if (below > 0)
      paper.scrollTop += title.getBoundingClientRect().top - paper.getBoundingClientRect().top
  }, [])

  // In the Tab order only while there is something to scroll; never dropped while it has the focus,
  // which would fall out of the card.
  useEffect(() => {
    const element = scroll.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const measure = () =>
      setOverflows(
        element.scrollHeight > element.clientHeight + 1 || document.activeElement === element,
      )
    const watch = new ResizeObserver(measure)
    watch.observe(element)
    for (const child of element.children) watch.observe(child)
    return () => watch.disconnect()
  }, [])

  /** Tab goes round through the menu beside the card, both ways (D-180). `M` mutes (D-149). */
  const onKeyDown = (event: KeyboardEvent) => {
    if (muteByKey(event)) event.preventDefault()
    if (event.key !== 'Tab' || !card.current) return
    const stops = stopsOf(card.current)
    const first = stops[0]
    const last = stops.at(-1)
    if (!first || !last) return
    const now = document.activeElement
    const before = (stop: HTMLElement) =>
      now !== null && (stop.compareDocumentPosition(now) & Node.DOCUMENT_POSITION_PRECEDING) !== 0
    if (event.shiftKey && (now === first || now === card.current || before(first))) {
      event.preventDefault()
      ;(menuStop(true) ?? last).focus()
    } else if (!event.shiftKey && now === last) {
      event.preventDefault()
      ;(menuStop(false) ?? first).focus()
    }
  }

  const onLinkClick = (event: MouseEvent) => {
    if (event.defaultPrevented || !plainClick(event)) return
    const link = (event.target as Element).closest('a')
    const href = link?.getAttribute('href')
    // A file to keep opens no page.
    if (!href?.startsWith('/') || link?.hasAttribute('download')) return
    event.preventDefault()
    onLink(href)
  }

  const moveSheet = (by: number) =>
    card.current?.style.setProperty('--sheet-drag', `${Math.max(0, by).toFixed(0)}px`)
  const letGo = (event: PointerEvent, cancelled = false) => {
    const held = drag.current
    if (held?.id !== event.pointerId) return
    drag.current = null
    if (!cancelled && held.by >= motion.sheet.dismiss) onTakeOff()
    else moveSheet(0)
  }

  const heard = useSoundAvailable()
  const next = id.startsWith('/projects/') ? nextProject(id.slice('/projects/'.length)) : undefined
  const name = destinations.find((d) => d.id === id)?.name ?? ''
  return (
    <section
      ref={card}
      className="land-card"
      role="dialog"
      aria-labelledby={TITLE_ID}
      aria-keyshortcuts={heard ? 'M' : undefined}
      data-opening={opening && !closing ? '' : undefined}
      data-closing={closing ? '' : undefined}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setOpening(false)
      }}
      // A press on its bare paper keeps the focus in the card.
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <div
        className="land-handle"
        aria-hidden="true"
        onPointerDown={(event) => {
          drag.current = { id: event.pointerId, from: event.clientY, by: 0 }
          capture(event.currentTarget, event.pointerId)
        }}
        onPointerMove={(event) => {
          const held = drag.current
          if (held?.id !== event.pointerId) return
          held.by = event.clientY - held.from
          moveSheet(held.by)
        }}
        onPointerUp={(event) => letGo(event)}
        onPointerCancel={(event) => letGo(event, true)}
      />
      <div
        ref={scroll}
        className="land-scroll"
        role="region"
        aria-labelledby={TITLE_ID}
        tabIndex={overflows ? 0 : undefined}
        onClickCapture={onLinkClick}
        onFocus={() => reveal(scroll.current)}
      >
        <CardContents id={id} />
      </div>
      <footer className="land-actions">
        <Button small variant="primary" aria-keyshortcuts="Escape" onClick={onTakeOff}>
          Take off
          <span className="land-key-hint" aria-hidden="true">
            {' · Esc'}
          </span>
        </Button>
        {next ? (
          <Button small onClick={() => onNext(`/projects/${next.slug}`)}>
            Next mission<span className="sr-only">: {next.title}</span>{' '}
            <span aria-hidden="true">→</span>
          </Button>
        ) : null}
        {/* Planet 404 has no address: nothing to share, and no page (feature 011). */}
        {id === PLANET_404 ? null : (
          <>
            <Share path={id} title={name} coarse={coarse} />
            <a
              className="ink-link land-plain"
              href={id}
              onClick={(event) => {
                if (!plainClick(event)) return
                event.preventDefault()
                onPlain()
              }}
            >
              Plain view
            </a>
          </>
        )}
      </footer>
    </section>
  )
}
