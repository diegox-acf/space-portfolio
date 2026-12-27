# Implementation Plan: /dev/null

**Branch**: `006-dev-null` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

**Input**: the approved spec, Diego's picks (D-116 to D-118), and his request of 2026-12-26 to finish the feature on the recommended choices while he is away. The choices below are recorded as D-119 to D-121.

## Summary

`/dev/null` becomes the last place the ship can reach. A second area of the same System scene holds the hero's black hole; a two-second launch warp leads there and back. Its card lists the abandoned projects and has one text field; what is typed is drawn over the 3D on the canvas the hero uses for its letters. Flying too close is a one-way fall, ended by S2 and a restart beside Earth. The terminal draws its own small version.

| Question | Choice | Why |
|---|---|---|
| Where is the black hole's area? | In the System scene, with a moving origin (R1) | One scene, one frame driver, the same ship, cameras, HUD and card |
| How does the trip play? | The launch warp's driver with two more directions (R2) | Skip, reduced motion and "nothing happens while warping" are already right |
| What does the address do? | Nothing until the card opens (R3) | The rules of D-095 hold unchanged |
| Who keeps the autopilot out? | Its existing path; it always ends on the ship's side (R4) | No new rule, proven by 100 test flights |
| What draws the words? | The 2D ink canvas (R6) | Already there, sharp text, no fonts in 3D |
| Where does a fed text live? | In memory, at most three (R7) | Nothing to send, store or clean up |

## Technical Context

**Language/Version**: TypeScript 6.0.x strict, React 19.3, Next.js 16.5 static export

**Primary Dependencies**: three.js, React Three Fiber, zustand, GSAP eases; no new dependency

**Storage**: none. `sp:last` can now hold `/dev/null`

**Testing**: Vitest + Testing Library, Playwright + axe; pure logic first

**Target Platform**: static site; laptop and phone browsers with WebGL; plain page everywhere

**Project Type**: single web app

**Performance Goals**: 60 fps laptop, 30+ fps phone, with three texts being eaten

**Constraints**: < 100 draw calls, < 150k triangles, world < 4 MB, plain page < 150 KB, terminal < 60 KB; no request, storage or address with a visitor's text

**Scale/Scope**: 1 place, 1 field, 4 stories, 30 requirements

## Constitution Check

| Principle | Before design | After design |
|---|---|---|
| I Content first | The plain page has all projects and the field; the field is an extra | Pass |
| II Print physics | The hero's model and inks; words with ink edges | Pass |
| III One palette, one source | All colours from tokens; new timings in `motion.json` and `terminal.json` | Pass |
| IV Code-first 3D | One scene mounted; no models, no downloads | Pass |
| V Budgets | Three objects as before; small bodies hidden beside the hole; measured in tests | Pass |
| VI Motion is optional | Every moment has its calm version in the contracts | Pass |
| VII Every metaphor earns its place | `/dev/null` holds what was thrown away | Pass |
| VIII Privacy | No `name`, no `action`, memory only, spell checking off; tested by reading requests and storage | Pass |
| IX Tests | Logic test-first; three new browser specs | Pass |
| X Phones | Field above the keyboard, words above the sheet, trap by touch | Pass |

No violations, so no complexity to justify.

## Project Structure

```text
specs/006-dev-null/        plan, research, data-model, quickstart, contracts/, tasks

src/universe/logic/        area.ts          which area a place is in, offers, the start in the void
                           trap.ts          the pull, the stretch, the fall
                           departure.ts     the turn toward the way out
                           fall-path.ts     the letters' path into the disk (moved from overlay/ink.ts)
                           void-lines.ts    the stream: list, order, timing
                           noodle.ts        a meal: path and speed
                           iris.ts          S2's clock
src/lib/graphemes.ts       a text cut into the signs people read
src/state/void-store.ts    the meals
src/state/journey-store.ts area, trips, falling, trapped (changed)
src/universe/observatory/black-hole.ts, shaders/disk.ts   `bend`; shared by both scenes (changed)
src/universe/system/       black-hole.ts (the real one), assemble.ts (sky group), layout.ts,
                           scene.tsx (areas, trips, trap), void-words.ts (the ink)
src/universe/iris-driver.tsx   S2 on the warp canvas
src/universe/system/hud/   land-prompt.tsx (offers), void-notices.tsx (warning, words of S2)
src/universe/system/card/  contents.tsx (the card), land-card.tsx (keyboard)
src/ui/void-feed.tsx       the field, for the card and the page
src/plain/void-feed-plain.tsx  the page's own effect
src/terminal/              commands.ts, drawings.ts, use-show.ts, output.tsx
tests/unit, tests/component, tests/e2e/void-{trip,feed,trap}.spec.ts
```

**Structure decision:** as features 03 to 05: pure logic in `logic/`, scene code in `system/`, no second entry point.

## How it works

1. **Pick.** `fly('/dev/null')` sets the target. The scene sees a target in the other area, turns the ship for 0.9 s (`departure.ts`) and calls `depart()`.
2. **Warp.** `WarpDriver` runs `far` or `home`. At the swap the store changes `area`; the scene's next frame moves the sky group, puts the ship at that area's start and snaps the camera, under the wash.
3. **Arrive.** After the reveal the ordinary autopilot run and landing follow. The card opens, the address follows.
4. **Beside the hole** `void-words.ts` draws the stream and the meals each frame from the disk's place on screen. The card's field puts texts in `void-store.ts`.
5. **Too close.** Thrust carries the ship past 24 units: `fall()`. The scene steps `trap.ts` instead of the flight. At 4.6: `caught()`, S2 in `iris-driver.tsx`, `sent()` while closed, `released()` at its end.

## Build order

1. Tokens, layout, `area.ts`, store steps, address and port (the list of places grows by one).
2. **US1:** the hole's model with `bend`, sky group, trip, prompts, card. Gate: the trip in a browser, and draw calls.
3. **US2:** the fall path shared, words, meals, field, plain page.
4. **US3:** trap, S2, notices.
5. **US4:** the terminal.
6. Reviews, memory, sizes, the full browser run, converge.

## Needed from Diego

- The device check (SC-012) and the approval of the feature; pushing and the pull request.

## Docs to update

`decisions.md` (D-119 to D-121), `features/06-dev-null.md`, `engineering/architecture.md` (routes table), `design/world-3d.md` (areas), `design/motion.md` (trip timing), `design/components.md` (field states), the colophon's note; pointers in feature 004's routes and feature 005's overlay and shell contracts.

## Risks

| Risk | Answer |
|---|---|
| Something reads world coordinates and breaks when the sky moves | Search for it before moving; a unit test compares screen places in both areas |
| The words cost too much on a phone | At most 3 lines and 3 meals there; the ink is cleared only when it was drawn |
| A phone's keyboard behaves differently than expected | `visualViewport` as the terminal; Diego's check |
| Trap and address disagree after S2 | The trap never touches the address; V5 to V8 are tested |
