import { Hero } from '../src/plain/home/hero.tsx'
import { HomeSections } from '../src/plain/home/sections.tsx'

export default function HomePage() {
  return (
    <main id="main" tabIndex={-1} className="page">
      <Hero />
      <HomeSections />
    </main>
  )
}
