import { LOST } from '../lib/lost-found.ts'
import { InkLink } from './ink-link.tsx'
import { FlatPlanet } from './planet-404.tsx'

/**
 * The page of every wrong address (feature 011, contracts/not-found.md; N1, D-151): a poster with the
 * words on one side and Planet 404 large and cut off by the page. `data-lost` tells the gate that the
 * universe may print in here.
 */
export function LostPage() {
  return (
    <main id="main" tabIndex={-1} className="page lost" data-lost="">
      <div className="lost-words">
        <h1 className="page-title">{LOST.title}</h1>
        <p className="page-lead">{LOST.text}</p>
        <ul className="link-row">
          <li>
            <InkLink href="/">Back to the home page</InkLink>
          </li>
          <li>
            <InkLink href="/system">The map of every page</InkLink>
          </li>
        </ul>
      </div>
      <FlatPlanet className="lost-planet" />
    </main>
  )
}
