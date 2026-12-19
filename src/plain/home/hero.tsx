import { profile } from '../../../content/index.ts'
import { Spark } from '../../ui/spark.tsx'
import { LoadingScreen } from './loading-screen.tsx'

/**
 * Hero block without the universe buttons: full name (h1), DIEGO✦, tagline (D-050). In universe
 * mode it is the stage: the first screen, with the loading screen around the name (hero-dom.md).
 */
export function Hero() {
  const word = profile.nickname.replace(/x$/i, '').toUpperCase()
  return (
    <section className="hero" aria-labelledby="hero-name">
      <h1 id="hero-name" className="hero-name" tabIndex={-1}>
        {profile.fullName}
      </h1>
      <p className="wordmark" aria-hidden="true">
        {word}
        <Spark />
      </p>
      <p className="tagline">{profile.tagline}</p>
      <LoadingScreen />
    </section>
  )
}
