import {
  experiments,
  extras,
  profile,
  projects,
  taglineLine,
  taglineSpoken,
} from '../../../content/index.ts'
import { destinationPaths } from '../../lib/destinations.ts'
import { Spark } from '../../ui/spark.tsx'
import { HeroActions } from './hero-actions.tsx'
import { LoadingScreen } from './loading-screen.tsx'

/**
 * The hero block: full name (h1), DIEGO✦, tagline (D-050). In universe mode it is the stage: the
 * first screen, with the loading screen around the name and then the actions (hero-dom.md). The
 * wordmark's letters are separate so the name loop can hide each one while its drawn copy moves;
 * screen readers hear "Diegox" throughout.
 */
export function Hero() {
  const letters = [...profile.nickname.replace(/x$/i, '').toUpperCase()]
  return (
    <>
      <section className="hero" data-phase="whole" aria-labelledby="hero-name">
        <h1 id="hero-name" className="hero-name" tabIndex={-1}>
          {profile.fullName}
        </h1>
        <p className="wordmark" role="img" aria-label={profile.nickname}>
          <span className="wordmark-word">
            {letters.map((letter, i) => (
              <span key={i} className="glyph" data-glyph aria-hidden="true">
                {letter}
              </span>
            ))}
            {/* Marks the baseline, so drawn letters line up with the HTML ones. */}
            <span className="wordmark-baseline" data-baseline aria-hidden="true" />
          </span>
          <span className="glyph glyph-spark" data-glyph aria-hidden="true">
            <Spark />
          </span>
        </p>
        {/* The tagline (D-065, hero-dom.md › Tagline): the still line here, in plain view and until
          the universe is ready; then the universe types the line (D-070) and screen readers get the
          spoken line instead. */}
        <p className="tagline">
          <span className="tagline-still">{taglineLine()}</span>
          <span className="tagline-spoken sr-only">{taglineSpoken()}</span>
          <span className="tagline-type" aria-hidden="true" />
        </p>
        {/* The destination paths, from the content at build time, for Continue flight (FR-032). */}
        <HeroActions paths={destinationPaths({ projects, experiments, extras })} />
        {/* Empty here: the universe puts the way in to tonight's sky in it (feature 009). */}
        <div className="sky-sign-slot" />
        <LoadingScreen />
      </section>
      {/* Empty too: the universe's speaker and menu, in the corner of the first screen (feature 013). */}
      <div className="corner-slot" />
    </>
  )
}
