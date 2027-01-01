# Implementation Plan: Easter egg: Planet 404

**Branch**: `011-easter-egg` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

**Status**: Approved by Diego on 2026-12-31 (D-153 to D-157)

## Summary

The planet goes to Planet Nine's predicted place, just outside the edge we already have, in the same area as the solar system. A small rule counts three seconds of flying straight at its lamp and then moves the edge behind the ship. The planet has an id that is no address, so no list on the site can give it away. The 404 page becomes an ordinary page, because only then can the flight go on from it.

| Question | Choice | Why |
|---|---|---|
| Where it is ([R1](./research.md)) | 44° ecliptic longitude, 220 units out since D-159 (119 before), 1.5 in radius (**D-153**) | The published orbit's far end, on the site's own scales; opposite enough to the black hole |
| How the edge opens ([R2](./research.md), [R3](./research.md)) | The count starts only inside the edge, pointing at the lamp under power (**D-154**) | Tried in 36 directions against the real flight code. The simpler rule let ships through by chance |
| What the lamp is ([R4](./research.md)) | One point of constant size, from 70 units out (**D-154**) | Seen past the Kuiper belt, not from Earth |
| The stars ([R5](./research.md)) | The launch's streak painter, streaks only | It exists; G2 was drawn after it |
| Its id ([R6](./research.md)) | `.planet-404`, outside the list of destinations (**D-155**) | Hidden by construction instead of by filters |
| The hint ([R12](./research.md)) | A mark on one extra in the content, checked by a new rule V14 (**D-155**) | It survives the real content |
| The 404 page ([R8](./research.md)) | A normal route, saved as `404.html` after the build (**D-156**) | Tried in a browser: from Next.js's own 404 page the next link reloads the site and would end the flight |
| Arriving there ([R9](./research.md)) | Free flight beside the planet, "lost": no landing until the ship has gone home or found its own way (**D-156**) | FR-021 |
| Drawing and files ([R10](./research.md), [R11](./research.md)) | One list of colour patches for the 3D planet, the poster and the patch; the files are made at build time | They can't differ |

## Technical Context

**Language/Version**: TypeScript 6.0.x (strict), React 19.3.x, Next.js 16.5 static export

**Primary Dependencies**: none new. three.js 0.187, zustand, `next/og` (as for the link preview)

**Storage**: `localStorage`, key `sp:found404`

**Testing**: Vitest (way through, store, lists, terminal, budgets), Testing Library (card, box, patch), Playwright at laptop and phone size with axe

**Target Platform**: current Chrome, Edge, Firefox and Safari, laptop and phone

**Project Type**: static website with a client-only 3D layer

**Performance Goals**: 60 fps laptop, 30+ phone beyond the edge; the 404 page's text under 2.0 s on a mid-range phone

**Constraints**: hero files + < 1 KB, a plain page's first load + < 0.5 KB, terminal < 60 KB (Brotli); at most 80 objects and 140k triangles drawn at once; no file from elsewhere

**Scale/Scope**: 3 stories, 25 requirements, 8 success criteria; 1 body, 1 card, 1 page, 2 files, 5 terminal answers

Nothing is left to clarify.

## Constitution Check

| Principle | Before the design | After the design |
|---|---|---|
| I. Content first | The off-CV facts would exist only in 3D | Pass: `cat .planet-404` prints all of them on every page (D-152); the 404 page is complete HTML. The planet is no destination (D-155), so it has no page of its own: without JavaScript the facts aren't shown, as the docs have it |
| II. Print physics | Looks picked: L3 G2 P3 B3 H2 N1 | Pass: built from the study's values. Two changes Diego knows of: the poster sits lower so the flag shows, and its planet matches the 3D one |
| III. One source | One planet in three drawings | Pass: one list of patches; timings in `tokens/motion.json`; card and terminal share content and labels |
| IV. Code-first 3D | – | Pass: a sphere, a flag and paint grids; no files, no text in 3D |
| V. Budgets | 74 of 80 objects are used | Pass: 5 more, and the station and the satellites step aside beyond the edge. The hero's 1 KB is the tight one (Risks) |
| VI. Motion is optional | A blinking light | Pass: 1.4 flashes a second at most; lit with reduced motion; the pass is a fade |
| VII. Metaphors | – | Pass: Planet Nine is the planet that isn't found; the edge is the heliopause, to scale |
| VIII. Privacy | – | Pass: one stored word on the device; nothing is sent |
| IX. Tests | – | Pass: the way through and the lists test-first; browser specs for every story |
| X. Phones | A small light, a finger over it | Pass: 9 px, and a hold steers at it as at any point |

No exceptions are needed.

## Project Structure

### Documentation (this feature)

```text
specs/011-easter-egg/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/   way-through.md · planet.md · not-found.md · terminal.md
├── checklists/  requirements.md
└── tasks.md     (next step)
```

### Source code

```text
src/lib/planet-404.ts                 id and name: on every page, so nothing else is in it
src/lib/planet-404-ground.ts          patches of colour, and their flat projection
src/lib/planet-404-art.ts             the flat drawing and the patch, as SVG markup
src/lib/lost-found.ts                 the card's words
src/ui/planet-404.tsx                 the flat drawing, from the same patches
src/ui/patch-404.tsx                  the "4 0 4" patch
src/ui/lost-page.tsx                  the plain 404 page (N1)
src/state/found-404.ts                found, on this device
src/universe/logic/heliopause.ts      the count, the pull, the edge around the planet
src/universe/system/planet-404.ts     planet, flag, lamp
src/universe/system/card/lost-found.tsx   the card's content
src/universe/system/hud/leaving.tsx   the words and the nine dots
src/universe/system/hud/lost-box.tsx  "404 · lost in space", two buttons
app/lost/page.tsx                     becomes 404.html
app/planet-404-patch.svg/route.ts, app/planet-404-patch.png/route.tsx
```

**Touched**: `app/not-found.tsx`; `scripts/finalize-export.ts`; `content/{schema,check,extras}.ts`; `tokens/motion.json`; `src/state/journey-store.ts`, `src/state/start-decision.ts`; `src/plain/{universe-gate,enter-universe}.tsx`; `src/ui/cards/extra.tsx`; `src/universe/{universe.tsx,address.ts,terminal-port.ts}`, `src/universe/warp/painter.ts`; `src/universe/logic/{address,world,places,autopilot}.ts`; `src/universe/system/{layout,assemble,scene}`, `system/card/{land-card,contents}.tsx`, `system/hud/{hud,autopilot}.tsx`; `src/universe/sky/hud.tsx`; `src/terminal/{commands,tree,complete,chips,place-text}.ts`.

**Structure Decision**: as before. Pure rules in `universe/logic`, 3D in `universe/system`, what plain pages also use in `src/ui` and `src/lib`.

## How it works

1. **Every frame in free flight** the scene hands the ship to `heliopause.ts`. Off course it answers "the usual edge". On course it counts, and holds the ship back. At three seconds it calls `passed()`.
2. **`outside`** in the journey then says where the ship is. The scene centres the edge on the planet, shows the planet, puts the station and the satellites away and lets the prompt offer the landing.
3. **Landing** is the usual one. The address code treats this place as free flight, so nothing changes in the bar of the browser. The opening card marks it found.
4. **Found** is a small store. The two bars pick the patch by it, the autopilot adds its entry, the terminal its answers.
5. **A wrong address** gets `404.html`, a normal page with a mark on it. The gate sees the mark, loads the universe behind the page and prints in beside the planet with `outside: 'lost'`. "Autopilot home" is an autopilot flight to the usual spot, and the address becomes `/system`.

## Build order

| Step | What | Stop for Diego |
|---|---|---|
| 1. Foundation | Patches and drawing, tokens, `found-404`, V14 and the hint, the id in the world, `outside` in the journey | – |
| 2. US1 | Way through, lamp, planet, stretch, landing, card, patch and files, corner, autopilot entry | **On the preview, laptop and phone**: first the search with only the hint (SC-008), then the lamp in all three cameras, the feel of the edge, the planet |
| 3. US2 | The route saved as `404.html`, the poster, arriving lost, the box, the flight home | The poster and the scene on the preview |
| 4. US3 | The terminal | – |
| 5. Finish | Sizes, access, final reviews, docs, converge | Approval, then the pull request |

Scenario 14 of the quickstart (no reload after the flight home) is the first test of step 3.

## Needed from Diego

- Approval of this plan and of D-153 to D-156.
- Later, before launch (feature 12): four to six real off-CV facts. Placeholders work until then.

## Docs to update

After the approval: `decisions.md` (D-153 to D-157), `features/11-easter-egg.md` (place, rule, box), `design/world-3d.md` (2.5k triangles instead of 1k; what isn't drawn beyond the edge), `engineering/architecture.md` (how `404.html` is made; `outside`), `experience/content-model.md` (`signal`, V14). While building: rule 24 in feature 004's `routes.md` and `CLAUDE.md`'s status and content rules (V1–V14).

## Risks

| Risk | Answer |
|---|---|
| The hero's files may grow by 1 KB only, and painter, journey and print-in are in them | Measured after each step. What can move goes into the system's files |
| Too hard or too easy to get through | All numbers are tokens; Diego flies it at the first stop. The wider aim while counting is the one number I haven't tried |
| The lamp isn't noticed, above all from the top-down camera | Drawn at the picture's border there; `lampFrom` is a token. SC-008 is the real test |
| A Next.js update changes how the 404 page behaves | Scenario 14 runs on every pull request; the build stops if `lost.html` is missing |
| Somebody gets through by chance | Possible only by really flying at the lamp for three seconds; then they have found it |
| Planet Nine is found, or ruled out | Then the joke changes, and so does one line in `layout.ts` |
