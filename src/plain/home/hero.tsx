import { profile } from '../../../content/index.ts'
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
      <p className="tagline">{profile.tagline}</p>
      <HeroActions />
      <LoadingScreen />
    </section>
  )
}
