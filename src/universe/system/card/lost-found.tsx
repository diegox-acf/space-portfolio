'use client'

// What lies on Planet 404 (feature 011, contracts/planet.md › The card): facts that aren't on the CV,
// a patch to keep, and a command. Reading it counts as finding the planet (FR-011).
import { useEffect } from 'react'
import { offCv } from '../../../../content/off-cv.ts'
import type { OffCvFact } from '../../../../content/schema.ts'
import { planet404Motion } from '../../../../tokens/generated/planet-404.ts'
import { PLANET_NAME } from '../../../lib/planet-404.ts'
import { LOST_FOUND } from '../../../lib/lost-found.ts'
import { find } from '../../../state/found-404.ts'
import { announce } from '../../../ui/announcer.tsx'
import { Card } from '../../../ui/cards/parts.tsx'
import { Patch404 } from '../../../ui/patch-404.tsx'

export const FOUND_SAYS = `${PLANET_NAME} found. Its patch is in the corner now.`
const FILES = ['SVG', 'PNG'] as const

export function LostFound({
  titleId,
  facts = offCv,
}: {
  titleId: string
  facts?: readonly OffCvFact[]
}) {
  useEffect(() => {
    // After the card's title, and even if the card closes at once: it is said only this one time.
    if (find()) setTimeout(() => announce(FOUND_SAYS), planet404Motion.announce * 1000)
  }, [])
  return (
    <Card level={2} titleId={titleId} kicker={PLANET_NAME} title={LOST_FOUND.title}>
      <p>{LOST_FOUND.lead}</p>
      {facts.length === 0 ? (
        <p>{LOST_FOUND.nothing}</p>
      ) : (
        <dl className="lost-facts card-part">
          {facts.map(({ label, text }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="lost-patch card-part">
        <Patch404 size="large" />
        <div>
          <h3 className="section-label">{LOST_FOUND.patch}</h3>
          {FILES.map((kind) => (
            <a
              key={kind}
              className="ink-link"
              href={`/planet-404-patch.${kind.toLowerCase()}`}
              download
              aria-label={`Download the patch as ${kind}`}
            >
              {kind}
            </a>
          ))}
        </div>
      </div>
      <p className="card-part">
        One more thing: type <code className="lost-command">{LOST_FOUND.command}</code> in the
        terminal.
      </p>
    </Card>
  )
}
