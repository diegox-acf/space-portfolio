# Vision

## In one sentence

An explorable, retro-poster version of the real solar system where Diego's work lives: start at a calm Observatory while a black hole eats his name, launch from Earth, fly, and land at his projects, each one a space mission to a real body.

## Who it is for

**Owner:** Diego Adrian Charca Flores, nickname **Diegox**. Software developer with 8+ years of experience: Java/Spring and Node/Express on the backend (Go learned, not yet used at work); React, Next.js, TypeScript and Tailwind on the frontend; AWS, Terraform/Terragrunt, Kubernetes and Docker for infrastructure.

**Audience:** fellow developers and the creative community. They come to be impressed and to explore, so the site is **expressive first, scannable second**. People who want the facts fast still get them: the autopilot reaches any destination in two clicks, and plain view shows all content without 3D.

## Inspiration (not a copy)

[bruno-simon.com](https://bruno-simon.com/) showed that a portfolio can be a place you play in. We take that idea, not its look: no car, no copied models, no copied layout. Ours is a space theme in a 70s screen-print poster style, built around developer jokes (`/dev/null`, a 70s terminal, Planet 404) and Diego's own content.

## Goals

1. **A memorable first 10 seconds:** the black hole eating "DIEGO✦" and the name coming back on an asteroid.
2. **Content is never far:** any destination is two interactions away (autopilot or terminal), and every destination has its own URL.
3. **Craft that devs notice:** code-built 3D, print-physics motion, a working 70s console, the real night sky.
4. **Fast and fair on phones:** a simpler mobile experience that keeps almost every feature.
5. **Accessible:** plain view with all content, reduced-motion parity, full keyboard use.

## Non-goals (v1)

- Not a game: no levels, scores, physics puzzles or multiplayer.
- No backend, database or CMS. Content lives in the repo.
- English only. No translations.
- No physics engine and no hand-made Blender models (both in [later.md](later.md)).
- Not a recruiter-optimised CV page. Plain view covers the basics; the universe is the point.

## Success criteria

- The plain HTML (name, tagline, content) paints before any 3D loads; Largest Contentful Paint under 2.0 s on a mid-range phone on 4G.
- The 3D world holds 60 fps on a typical laptop and 30+ fps on a mid-range phone (device tiers adjust detail).
- Every piece of content is reachable without WebGL and without a mouse.
- No console errors; WCAG 2.2 AA for all DOM UI.
- The budgets in [engineering/quality.md](engineering/quality.md) hold for every feature.

## Constraints

- **Time:** a few weeks, solo developer working with Claude.
- **Hosting:** static site on Vercel (AWS later).
- **Process:** docs (here) → Spec Kit specs → implementation, one feature at a time.

## Principles

These feed the Spec Kit constitution.

1. **Content first, spectacle second.** Every destination exists as plain HTML. The universe is a layer on top, never the only way in.
2. **Print physics.** Things slide, stamp, snap and register like ink on paper. Nothing floats or blurs. See [design/motion.md](design/motion.md).
3. **One palette, one source.** Colours, timings and easings come from shared tokens used by CSS, React and the 3D world alike.
4. **Code-first 3D.** Every model is built in code (procedural). No imported model files in v1.
5. **Budgets are features.** Download size, triangles, draw calls and frame rate are acceptance criteria, not afterthoughts.
6. **Motion is optional.** Every animation has a reduced-motion version that keeps the meaning (fades and cuts).
7. **Every metaphor earns its place.** Each object in space maps to real content or a real action. Decoration only supports the poster look.
8. **Privacy by default.** No tracking cookies. Location is only used if the visitor asks; text fed to the void never leaves the browser.
9. **Phones are part of every feature.** The phone version is designed and built with the feature, not after it. It may be simpler, but it keeps all content and almost every feature (D-009).
