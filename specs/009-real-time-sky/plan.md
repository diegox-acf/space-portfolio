# Implementation Plan: Real-time sky

**Branch**: `009-real-time-sky` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

**Status**: Approved by Diego on 2026-12-28; analysis fixes with D-145

## Summary

A sign at the observatory leads to `/sky`: the visitor's real night sky, drawn from our own star file and our own formulas, with the landing page's hill still beside them. The same calculation writes the plain page and the terminal's `date`.

| Question | Choice | Why |
|---|---|---|
| Where the star positions come from ([R1](./research.md)) | Wikidata, public domain, compiled by a script we run by hand (**D-141**) | Clear terms; 23.6 KB of the 60 KB allowed |
| Where the Moon and planets are ([R2](./research.md)) | Our own formulas; the library astronomy-engine only checks them in the tests (**D-142**, changes D-019) | 1.7 KB instead of 37.8 KB, and never more than 0.17° off, where the spec allows 1° |
| Where the sky lives ([R4](./research.md)) | A second area of the Observatory, not a third scene (**D-143**) | The hill really is the same one, and only one scene is mounted |
| What draws it ([R5](./research.md)) | A 2D canvas behind the 3D hill, with the picked study's code (**D-143**) | It is what Diego picked; 60 frames per second with a processor six times slower |
| What it downloads ([R10](./research.md)) | Three files, on demand, about 46 KB of 120 KB | The landing page stays as fast as it is |
| Addresses ([R8](./research.md)) | Feature 04's rules; the turn plays while the landing page is the address (**D-144**) | The name has to be there to slide out |

## Technical Context

**Language/Version**: TypeScript 6.0.x (strict), React 19.3.x, Next.js static export

**Primary Dependencies**: none new in the browser. three.js and React Three Fiber (the hill), zustand, the 2D canvas and the browser's own location request. **New for tests only:** astronomy-engine 2.1.19 (MIT)

**Storage**: none. The place, the location and the view live in memory for the visit

**Testing**: Vitest (formulas, lens, words, addresses, skills), Testing Library (sign, strip, page, terminal), Playwright at laptop and phone size with a set clock, time zone and position, axe

**Target Platform**: current Chrome, Edge, Firefox and Safari, laptop and phone

**Project Type**: static website with a client-only 3D layer

**Performance Goals**: 60 fps on the laptop and 30 fps on a phone, during the turn and while looking around

**Constraints**: star file < 60 KB, all of the sky < 120 KB, hero files +< 5 KB, a plain page's first load +< 0.5 KB, terminal < 60 KB (Brotli); positions within 1°; no permission question before the button; no place in any request, storage or address

**Scale/Scope**: 6 stories, 36 requirements, 13 success criteria; 4,936 stars, 55 figures, 489 time zone names, 17 stack items

Nothing is left to clarify.

## Constitution Check

| Principle | Before the design | After the design |
|---|---|---|
| I. Content first | `/sky` needs a page | Pass: the page says what is up, lists the stack without scripting, and shows when anything fails. The sky's area works by keyboard |
| II. Print physics | Look and motion picked in two studies | Pass: V2 N2 P2 L3 K2 R1 U1, D2 H1 T2 F1. No glow, no blur |
| III. One palette, one source | New durations | Pass: new token group `sky`; colours from the palette; skills from `content/` only |
| IV. Code-first 3D, one scene | A new screen could mean a second mounted scene | Pass: one scene with two areas. No model or picture files. The sky's canvas is given back on the hill |
| V. Budgets | New data and code | Pass: about 52 of 120 KB, checked by the build |
| VI. Motion is optional | A turn, a breath, twinkling | Pass: a 250 ms fade, light only, a still sky |
| VII. Metaphors | The telescope did nothing so far | Pass: it leads to a real sky; the skill figures are the real stack |
| VIII. Privacy | Location | Pass: asked only on the button, kept in a variable. Star data self-hosted |
| IX. Tests | – | Pass: formulas, lens and addresses test-first; browser specs for each story |
| X. Phones | A narrower view | Pass: same features, rows of 44 px controls, tested at phone size |

No exceptions are needed.

## Project Structure

### Documentation (this feature)

```text
specs/009-real-time-sky/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/   screen.md · routes.md · tonight.md · files.md
├── checklists/  requirements.md
└── tasks.md     (next step)
```

### Source code

```text
app/sky/page.tsx                    the plain page
scripts/sky/                        build-data.ts (pnpm sky:data), figures.txt
src/sky/                            pure, no 3D: shared by the page, the terminal and the sky
├── index.ts                        what "Tonight" exports, with its marker for the size check
├── ephemeris.ts                    moved here from src/universe/logic/, + the tilt of the orbits; the solar system uses it too
├── bodies.ts                       sun, Moon, planets: direction for a place and a moment
├── horizon.ts                      from star positions to directions above the horizon
├── place.ts, moment.ts             where and when
├── exact.ts, ask-location.ts       the visitor's own place for this visit, and the question for it
├── tonight.ts, words.ts            what is up, and how it is said
├── work-out.ts                     loads all this when the page or the terminal needs it
├── city.ts                         time zone name → city, for the sign (small, no table)
└── data/                           stars.ts · figures.ts · zones.ts (generated)
src/plain/sky/                      tonight-text.tsx, tonight-summary.tsx, location-button.tsx
src/plain/stack-list.tsx            the stack by category, for its own page and this one
src/universe/observatory/
├── sign.tsx, way-in.ts             the sign, its line, the observatory's area
├── places.ts                       where things stand, without three.js: the sky's files read it
├── scene.ts, hill.ts               slide, sink, light, breath
src/universe/sky/                   loaded on demand
├── index.ts                        marker
├── lens.ts, view.ts, look.ts       projection; direction; drag, keys, buttons
├── paint.ts, moon.ts, names.ts     the drawing
├── gate.ts                         when a resting sky is drawn again: about 30 times a second
├── skills.ts                       the skill figures
└── hud.tsx, strip.tsx, compass.ts, sky.css    bar, strip, announcements
src/universe/turn.ts                the turn's clock (hero's files)
tokens/generated/sky.ts             the sky's motion tokens, a file of their own: no plain page loads them
src/universe/sky-files.ts           loads the sky: waits, cancels, fails (hero's files)
```

**Touched:** `universe.tsx` (the sky's frame, the turn, S4 with two canvases), `address.ts`, `print-in.ts`, `terminal-port.ts`, `pointer-facts.ts`, the autopilot menu, `journey-store.ts`, `start-decision.ts`, `universe-gate.tsx`, `loader.ts` (no solar system files for `/sky`), `enter-universe.tsx`, the hero (an empty place for the sign), the terminal (`date`, `cat sky`, tree, help), the map page, the site map, the colophon, `check-size.ts`, `tokens/motion.json`.

**Structure Decision:** `src/sky/` holds everything that can be tested without a screen and must not import from `src/universe/`. The planets' formulas are shared with the solar system, so they exist once.

## How it works

1. **The sign** stands at the observatory once the 3D is ready. Its city comes from the time zone's name alone. Pointing at it loads the sky's files.
2. **The place** is looked up in the zone table. **The moment** is now, or 22:00 if the sun is up there.
3. **Each frame** one turn matrix (place, moment, view) and the lens put every star on the 2D canvas. The hill in front of it is the landing page's own.
4. **The turn** slides the landing page's things out and the sky in. When it ends, `/sky` becomes the address and the bar and the strip appear.
5. **Tonight** is worked out once and read by the page, the terminal and the screen readers' text.
6. **Anything that fails** ends at the page `/sky`, which needs none of the drawing.

## Build order

| Step | What | Stop |
|---|---|---|
| 1. Foundation | `pnpm sky:data`, the three data files, formulas, lens, place, moment, words: all test-first. Pictures of today's landing page to compare with | – |
| 2. US1 | Sign, breath, turn, the sky with its caption, back; reduced motion; failures | – |
| 3. US2 | The page, arriving by link, plain view, map | **Diego tries both on the preview, on a laptop and a real phone.** This is also the frame rate check of R5 |
| 4. US3 | Looking around, compass, names, switch | – |
| 5. US4 | Skills | **Diego looks at the skills and at looking around** |
| 6. US5, US6 | Exact location; terminal and autopilot | – |
| 7. Finish | Sizes, memory, reviews, docs, the full run on GitHub, Diego's comparison with the real sky | Approval of the feature |

US1 and US2 go out together: an address without its page would break principle I. Until step 4 the sky can be seen but not turned.

## Needed from Diego

- **Approval of this plan** with D-141 to D-144. D-142 changes an earlier decision (D-019).
- **A phone for a few minutes** after step 3.
- **A look at the real sky,** or at a planetarium program, at the end (SC-013).

## Docs to update

With the approval: `docs/decisions.md` (D-141 to D-144), `docs/engineering/stack.md` (astronomy-engine for tests only; star data and the time zone table decided), `docs/design/world-3d.md` (the sky as an area; what draws the stars and the skills), `docs/engineering/architecture.md` (phases, `src/sky/`, where the star data is), `docs/features/09-real-time-sky.md` (the source of the Moon and planets).

At the end: `docs/engineering/quality.md` (measured sizes), `docs/design/motion.md` (final times), `docs/README.md`, `docs/roadmap.md`, `CLAUDE.md` (status, `pnpm sky:data`, the size limits), and the colophon's text in `content/`.

## Risks

| Risk | What we do |
|---|---|
| A real phone draws the 2D sky more slowly than the test here | Checked at the stop after step 3, before anything builds on it. Then R5's two ways out |
| The hill moves a little when the turn starts or ends | R7; a test compares its pixels before, during and after |
| The turn touches the name loop, the hero's layers and the address at once | Built before anything else of the screen; the existing hero, launch and address specs run after it |
| Skill labels overlap when the content changes | A test with the real and a longer list; a new category without a place doesn't compile |
| Wikidata changes or can't be reached | Nothing depends on it after the file is made; the file is in the repo |
| A browser reports a time zone we don't know | Greenwich, and the caption says so |
