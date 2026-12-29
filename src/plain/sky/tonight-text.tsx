// What is up tonight, in words (feature 009, contracts/tonight.md): the page at /sky shows it, and the
// sky's screen gives it to screen readers. Only types and words from src/sky/, so it adds nothing to a
// page's first load.
import type { Tonight } from '../../sky/tonight.ts'
import { moonLight, moonPlace, NO_PLANET, whereIs } from '../../sky/words.ts'

export function TonightText({ tonight }: { tonight: Tonight }) {
  const { moon, planets, figures } = tonight
  return (
    <>
      <h2 className="section-label">The Moon</h2>
      <p>
        {moonLight(moon)}, {moonPlace(moon)}
      </p>
      <h2 className="section-label">Planets</h2>
      {planets.length > 0 ? (
        <ul>
          {planets.map((planet) => (
            <li key={planet.name}>
              {planet.name}: {whereIs(planet)}
            </li>
          ))}
        </ul>
      ) : (
        <p>{NO_PLANET}</p>
      )}
      <h2 className="section-label">Constellations</h2>
      <p>{figures.join(', ')}</p>
    </>
  )
}
