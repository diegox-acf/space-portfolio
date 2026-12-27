# Implementation Plan: The /now comet

**Branch**: `007-now-comet` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

**Input**: the approved spec, Diego's picks (D-123 to D-125) and the plan draft he approved on 2026-12-27. The choices below are recorded as D-126 to D-129.

## Summary

The placeholder comet becomes the hero's asteroid: the same rock, and the same three-band trail pointing away from the sun. Landed, the camera stands ahead of it and keeps the whole comet beside the card or above the sheet. The card says how fresh it is. An item that has shipped leaves a stamp on its project and one message for a returning visitor.

| Question | Choice | Why |
|---|---|---|
| Where do the rock and the trail's proportions live? | One module for the hero and the system (R1) | The two can never drift apart |
| What is the trail in 3D? | Nested cones in one mesh (R2) | The hero's look from the side, clean rings from behind, and it never swings |
| How does the whole comet stay in view? | The distance and the aim are calculated, not searched (R3) | Exact, no loop, the same on every screen |
| What if something stands in front? | It steps out of view, as in feature 04, now for the trail and for small things too (R4) | Mars, Earth and the belt's rocks do pass there |
| Where does the stamp's fact live? | Worked out from the item in `content/index.ts` (R5) | One edit ships an item |
| Where are the seen items kept? | `sp:now`, slugs only (R6) | Nothing to send, forgotten when told |

## Technical Context

**Language/Version**: TypeScript 6.0.x strict, React 19.3, Next.js 16.5 static export

**Primary Dependencies**: three.js, React Three Fiber, zustand; no new dependency

**Storage**: `localStorage`, one new key `sp:now`

**Testing**: Vitest + Testing Library, Playwright + axe; pure logic first

**Target Platform**: static site; laptop and phone browsers with WebGL; plain page everywhere

**Project Type**: single web app

**Performance Goals**: 60 fps laptop, 30+ fps phone

**Constraints**: comet < 2,000 triangles; system < 100 draw calls and < 150k triangles; plain page < 150 KB, hero < 1 MB, terminal < 60 KB; nothing sent

**Scale/Scope**: 1 model, 1 view, 1 stamp, 1 message, 3 stories, 24 requirements

## Constitution Check

| Principle | Before design | After design |
|---|---|---|
| I Content first | Items and stamp are HTML on the plain pages; the message is an extra | Pass |
| II Print physics | The hero's asteroid: flat colours, ink edges, no glow. Shown to Diego on the study page; the one view that changes is in R2 with a picture | Pass |
| III One palette, one source | Colours from tokens; pace, view and message times in `motion.json`; one source for the asteroid | Pass |
| IV Code-first 3D | Built in code, freed with the scene | Pass |
| V Budgets | 3 draw calls instead of 6, about 1,760 triangles, no download | Pass |
| VI Motion is optional | Rock and trail hold still; the message appears without sliding | Pass |
| VII Every metaphor earns its place | The comet is `/now`; no decoration added | Pass |
| VIII Privacy | Slugs of our own content, on the device only; tested by reading requests and storage | Pass |
| IX Tests | Logic test-first; one new browser spec, one extended | Pass |
| X Phones | The view is measured at seven phone sizes, one of them on its side; stamp and message at 320 px | Pass |

No violations, so no complexity to justify.

## Project Structure

```text
specs/007-now-comet/       plan, research, data-model, quickstart, contracts/, tasks

src/universe/materials/asteroid.ts   the rock's shape, the trail's proportions (new, shared)
src/universe/observatory/rock.ts     uses it (changed)
src/universe/overlay/trail.ts        uses it (changed)
src/universe/logic/comet.ts          the trail's direction and length (new)
src/universe/logic/free-area.ts      the part of the screen beside the card or above the sheet (new)
src/universe/logic/landing.ts        the view from ahead; what stands in front (changed)
src/universe/logic/world.ts          the comet's framing: `ahead` (changed)
src/universe/system/comet.ts         the model (rewritten)
src/universe/system/scene.tsx        the screen's size for the view; who steps aside (changed)
src/universe/system/{earth,station,satellites,craft,belts}.ts   can step out of view (changed)
src/universe/system/hud/news-note.tsx   the message (new)
src/universe/system/card/contents.tsx   the first line, what counts as seen (changed)
src/state/seen-now.ts                `sp:now` (new)
src/plain/seen-now.tsx               the plain pages' one call to it (new)
src/ui/cards/parts.tsx, project.tsx  the stamp (changed)
src/terminal/place-text.ts, console.tsx   the stamp's line; what counts as seen (changed)
content/now.ts, content/index.ts     `[Shipped 1]`; which project came from which item (changed)
app/now/page.tsx, app/projects/[slug]/page.tsx   (changed)
tests/unit, tests/component, tests/e2e/now-comet.spec.ts
```

**Structure decision:** as features 03 to 06: pure logic in `logic/`, scene code in `system/`, no second entry point.

## How it works

1. **Each frame** `comet.ts` places the rock and turns the trail away from the sun. `logic/comet.ts` says how long it is. One uniform moves the bands; it stands still under reduced motion.
2. **Landing** uses feature 04's swoop. Only the end pose is new: `landing.ts` takes the trail's end and the free area, and calculates distance and aim.
3. **Reading** `/now` on the card, the page or in the terminal calls `saw()`. Reading the project it became calls `told()`.
4. **Flying freely**, `news-note.tsx` asks `seen-now.ts` whether a seen item has shipped, waits for two quiet seconds, says it once and forgets it.

## Build order

1. **Shared asteroid.** Pictures of the hero before and after must match. Then tokens.
2. **US1:** trail logic, model, view, who steps aside, labels' ink edge. Gate: the comet in a browser at both sizes, draw calls, and Diego on the preview.
3. **US2:** the first line, the comparison of the three texts, the empty list.
4. **US3:** content lookup and placeholder, stamp, `sp:now`, message.
5. Reviews, sizes, docs, the full run on GitHub, converge.

## Needed from Diego

- His OK to push after US1, to try the comet on the preview; the final device check (SC-010, frame rate) and approval; the pull request.

## Docs to update

`decisions.md` (D-126 to D-129, already written), `features/07-now-comet.md`, `design/world-3d.md` (the trail), `design/components.md` (stamp, message, labels' edge), `design/motion.md` (the message), `engineering/architecture.md` (when `sp:now` is written); pointers in feature 004's data model (framing, who steps aside).

## Risks

| Risk | Answer |
|---|---|
| The hero changes by accident | The numbers move, they aren't rewritten; its tests stay as they are; pictures before and after |
| A landing that works today breaks | Only the comet's framing changes; feature 04's landing tests keep running for every other place |
| On tablets held upright the free part is narrow, so the comet is small | It stays whole; at its smallest its rock is about 25 px across at 640 px wide and 50 px at 768 px |
| A short screen (under 480 px high, phone width) has no free part | The sheet covers the scene there by feature 04's rule; the view only has to stay finite |
| The message talks over something else | It waits for two quiet seconds; each case is a unit test |
