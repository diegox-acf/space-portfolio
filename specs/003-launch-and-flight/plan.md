# Implementation Plan: Launch + Flight

**Branch**: `003-launch-and-flight` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md) (approved 2026-12-22, after clarify D-075 to D-079)

**Status**: Approved by Diego, 2026-12-22 (recorded as D-080 to D-082)

## Summary

Add the playable layer:
- the S1 warp from the hero into a solar system built from the content;
- the V2 rocket, flown by keys, mouse or touch, with three camera views;
- an autopilot that reaches every destination in 2–3 s;
- the land prompt with a stand-in until feature 04;
- the way back, and Continue flight.

The System scene is its own chunk, fetched at idle while the hero shows. One stage driver runs whichever scene is mounted, plus the warp. The swap happens behind the warp's wash. Flight, the autopilot, the cameras and the layout are pure functions, stepped per frame and tested first.

**The choices this plan settles**

| Choice | Decision | Details |
|---|---|---|
| Splitting and fetching the System | Its own chunk (marker `sp:system-entry`), `import()`ed at idle once the hero is ready. The build lists it as a second group in `universe/files.json`. About **40 KB**: the whole world is about **290 KB of 4 MB**, and the hero stays about 248 KB of 1 MB | [R1](./research.md) |
| The scene switch | One stage driver for the canvas (feature 02's driver moved up); scenes plug in. One scene at a time, swapped behind the warp's wash; the reveal waits for the new scene's first frame | [R2](./research.md), [R3](./research.md) |
| The address | The journey decides the scene and the address follows: Launch pushes `/system` at the swap point; Back or the Observatory button plays the return; Land and Terminal **park** the flight (hidden, paused). Arriving at `/system` never launches on its own | [R4](./research.md), [flight-routes](./contracts/flight-routes.md) |
| Where state lives | A journey store in `src/state/` for the rare values (phase, camera, autopilot, in range, last); per-frame flight state in plain objects owned by the System scene; DOM attributes only on change | [R5](./research.md) |
| Testable logic | World layout, orbits, flight step, steering, autopilot path, cameras, range and the warp timetable as pure functions, unit-tested first. The stage driver steps them; GSAP supplies the token easings | [R6](./research.md) |
| Destinations from content | A destination's id is its plain page path; orbit slots and sizes from the study; the same start layout every visit | [R7](./research.md) |
| Budgets | Measured in the study: 85 objects and 74k triangles for the whole scene (high tier), 45 draw calls at the sun. Merged to **at most 70 objects**, so even everything in view stays under 100 draw calls | [R8](./research.md) |
| Input and accessibility | Keys act only while the flight area has focus (WCAG 2.1.4); one pointer path for tap and hold; the HUD outside the hidden layer; the plain page inert while flying | [R9](./research.md) |
| Testing | Feature 02's fake clock; trusted touch through the DevTools Protocol; three's devtools hook reads the ship, draw calls and memory from the test side | [R10](./research.md) |
| Page security policy | **No change needed**; checked piece by piece | [R11](./research.md) |
| Tokens | New motion groups for the warp, flight, autopilot, cameras, orbits, touch and ambient loops, plus two durations | [R12](./research.md) |

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict), Node 26

**Primary Dependencies**: as feature 02 (Next.js 16.5, React 19.3.1, three 0.187.0, @react-three/fiber 9.8.2, @react-three/drei 10.7.9, gsap 3.15.1, zustand 5.1.0, maath 0.10.8, detect-gpu 5.0.70). **No new dependencies**

**Storage**: `localStorage` `sp:camera`, `sp:last`, `sp:hints` (new), next to `sp:view` and `sp:motion`

**Testing**: Vitest + Testing Library for the pure logic, the journey store and the HUD's DOM pieces. Playwright (Chromium, laptop and phone) with axe, `page.clock`, trusted touch through a DevTools Protocol session, and three's devtools hook

**Target Platform**: current Chrome, Edge, Firefox and Safari, from 320 px wide; the flight needs what the hero needs (WebGL2)

**Project Type**: static website with a client-only 3D layer

**Performance Goals**:
- 60 fps laptop, 30+ fps mid-range phone, with the tier applied.
- Under 150k triangles (about 74k for the whole scene at the high tier) and 100 draw calls (at most 70 objects in the whole scene).
- Whole world under 4 MB (about 290 KB); hero under 1 MB (about 248 KB); plain first load unchanged (122 KB).
- The warp takes 3 s and a skip reaches its end within 100 ms; autopilot flights take 2–3 s.

**Constraints**: static export; nothing from another domain; the page policy unchanged; no model or texture files; colours, timings and factors only from tokens; world distances in code

**Scale/Scope**: about 25 destinations (sun, ring, station, beacon, 6 planets, 4 asteroids, nebula, 4 probes, black hole), 150/100/50 belt asteroids by tier, one ship, three cameras, one autopilot menu of 9 entries and 3 groups, about 7 HUD controls

## Constitution Check

*Checked before research and again after design. Result: passes, with no exceptions.*

| Principle | How this plan meets it |
|---|---|
| I. Content first | Every destination's id is its plain page; Land opens it (D-076). The plain map page stays in the HTML under the flight. The autopilot is the accessible list of destinations (D-075). Every failure leads to plain view (FR-037) |
| II. Print physics | Built from the flight study and the picked samples (D-048, D-073, D-074): toon ramp, ink hulls, the study's warp. Motion uses the duration and easing tokens |
| III. One palette, one source | 3D and warp colours from the generated constants. Every timing and factor becomes a motion token (R12); world distances are layout, kept in code like the hero's |
| IV. Code-first 3D | Every object built in code, reusing the hero's materials and black hole E. One scene mounted at a time; the old one is freed at the swap; memory checked after ten cycles (SC-006) |
| V. Budgets are features | Measured in the study (R8): 85 objects and 74k triangles merged down to at most 70 objects. The whole-world line in `check:size` (R1). A browser test reads the draw calls in the widest view on both tiers |
| VI. Motion is optional | Every motion has its calm version: crossfades for the warp, the return and Continue flight, cuts for autopilot flights and camera switches, no banking or exhaust, orbits slowed but moving (motion.md) |
| VII. Every metaphor earns its place | Every object maps to a destination from the content; placeholders for features 06 and 07 still lead to their pages |
| VIII. Privacy | Nothing new leaves the browser; the three new keys hold a view name, a path and a hint list |
| IX. Tests are required | Pure logic test-first (R6); the journey store and storage; each story gets Playwright at both sizes with axe; feel and frame rate checked by hand |
| X. Phones | Touch steering, Boost and Land (D-074), quick taps (D-077), the bottom sheet, 44 px controls, the low tier; every check runs at phone size |

**Technical constraints**: static export, pnpm only, English only and the page policy all hold. No new dependency. Three plan decisions need entries, and a few docs change wording (see "Docs to update").

## Project Structure

### Documentation (this feature)

```text
specs/003-launch-and-flight/
├── spec.md              what we build (approved)
├── plan.md              this file
├── research.md          decisions, with measurements
├── data-model.md        destinations, orbits, journey, stored keys, flight state, press, warp, tokens
├── contracts/
│   ├── flight-dom.md    layers, HUD, autopilot, land prompt, phone controls, attributes, focus, announcements
│   ├── flight-routes.md the address and the journey: every rule
│   ├── controls.md      keys, mouse, touch, cameras, edge, autopilot behaviour
│   └── commands.md      the build's System group and the whole-world size line
├── quickstart.md        how to prove it works
└── tasks.md             next step, /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── state/
│   ├── journey-store.ts     NEW: scene, phase, warp, camera, autopilot, in range, last, hints (vanilla zustand)
│   └── journey-storage.ts   NEW: sp:camera, sp:last, sp:hints, safe when storage is blocked
├── universe/                (hero chunk unless marked)
│   ├── universe.tsx         the stage: one Canvas, the stage driver, the scene switch, the warp canvas,
│   │                        the System's import at idle and its HUD outside the hidden layer
│   ├── stage-driver.ts      feature 02's driver, moved up: runs the mounted scene's frame + the warp
│   ├── warp/painter.ts      NEW: S1 on a 2D canvas (wash, streaks, bent light, rocket, flash)
│   ├── observatory/         + the camera tilt during the warp; registers its frame with the stage driver
│   ├── logic/               + world.ts, orbits.ts, flight.ts, steer.ts, autopilot.ts, cameras.ts,
│   │                          range.ts, warp.ts (pure, tested)
│   ├── input/               + keys.ts (focus-scoped), press.ts (tap or hold, mouse and touch)
│   └── system/              NEW, its own chunk (marker sp:system-entry):
│       ├── index.ts         exports SystemScene and SystemHud
│       ├── layout.ts        orbit slots, sizes, the edge (world units)
│       ├── scene.tsx        builds the world, runs flight, autopilot, cameras, range each frame
│       ├── sun.ts, ring.ts, station.ts, beacon.ts, planets.ts, belt.ts, nebula.ts, probes.ts,
│       │   orbit-lines.ts, ship.ts, exhaust.ts, path-line.ts      (from the study; merged by material)
│       └── hud/             HUD bar, flight area, autopilot menu, land prompt, phone controls,
│                            labels, hint, camera note (React DOM)
├── lib/
│   └── destinations.ts      NEW: destination paths from the content (pure; used by world.ts and the hero)
├── plain/
│   ├── universe-gate.tsx    shows the layer on / and /system per the journey; parks on other routes
│   └── home/hero-actions.tsx  Launch starts the warp; Continue flight (destination paths as a prop)
scripts/
├── finalize-export.ts       + the system group in universe/files.json
└── check-size.ts            + the whole-world line, + "no system chunk in the hero"
tokens/motion.json            + warp, flight, autopilot, cameras, orbits, touch, ambient, warpReturn, warpFlash
tests/
├── unit/                    world, orbits, flight, steer, autopilot, cameras, range, warp, journey store,
│                            journey storage, finalize (system group), check-size (whole world), factories' budgets
├── component/               autopilot menu, camera button, land prompt, phone controls, hint, Continue flight
└── e2e/                     launch, autopilot, flight, cameras, flight-routes, continue; failure, security,
                             a11y extended; support/touch.ts (DevTools Protocol), support/three-hook.ts
```

**Structure Decision**: the folders from [architecture.md](../../docs/engineering/architecture.md), as feature 02 set them up. Flight-only code lives under `src/universe/system/`, reached only by the dynamic import, so the hero chunk doesn't grow by it. The journey store sits in `src/state/` because plain code (Launch, Continue flight) writes it. Plain code still reaches `src/universe/` only through dynamic imports (feature 02's lint rule).

## How it works

```text
hero ready ─ idle ─► import('./system') (kept; fetched, not built)
Launch ─► journey: warping(out)
  stage driver: Observatory frame + warp painter
    p 0→0.12  wash rises, camera tilts up
    p = 0.12  swap: Observatory unmounts (freed) · System mounts behind the streaks · push /system
    p → 1     streaks, bent light, rocket; hold here until the System has drawn
    reveal    flash fades (450 ms) → flying · autopilot open on the first flight · focus flight area
flying: each frame
  input (keys | press | Boost) or autopilot(t) → flight step → orbits → range → camera → labels → advance()
  rare changes → journey store → HUD, land prompt, announcements, data-* attributes
Back / Observatory ─► returning: reverse warp → Observatory → hero, focus h1
Land / Terminal ─► parked (hidden, paused) · Back to /system ─► flying again
any failure ─► feature 02's path: plain page, notice, "try again"
```

## Build order

`/speckit-tasks` turns this into steps.

1. **Docs and tokens:** record D-080 to D-082 and update the docs (below); add the motion tokens.
2. **Foundation, test-first:**
   - the journey store and its storage;
   - the pure logic: world, orbits, flight, steer, autopilot, cameras, range, warp;
   - feature 02's driver moved up into the stage driver, with the hero's tests still green;
   - the finalize step's System group and `check:size`'s whole-world line, proven with a failing test and then a real build;
   - the end-to-end helpers (DevTools Protocol touch, three's hook).
3. **US1, launch and return:**
   - the System chunk and its import at idle;
   - the world's objects from the study, merged to at most 70;
   - the warp painter and the swap;
   - the gate's routes (launch, return, park);
   - inert, focus and announcements.

   Diego looks at the warp and the system on the preview.
4. **US2, the autopilot:** the menu (roles, keys, sheet), the path line, the flight, clicking and tapping a destination, arrival, the land prompt and Land's stand-in.
5. **US3, flying:** keys, the press path, Boost and Land on phones, banking and exhaust, the soft edge, the three cameras and the camera button, the hint. Diego tries the feel on the preview, on a laptop and a phone.
6. **US4, Continue flight:** `sp:last`, the hero button, the crossfade and the autopilot.
7. **Final reviews:**
   - the code, accessibility and performance reviewers;
   - the budget and memory checks;
   - Diego's real-device checks;
   - the full Playwright run, with Diego's OK;
   - converge.

## Needed from Diego

| When | What |
|---|---|
| Step 3 | Look at the warp and the system on the preview, against the flight study |
| Step 5 | Try the flight's feel on a laptop and a phone (SC-010) |
| Step 7 | Check the frame rate on the mid-range Android phone; OK the full Playwright run |

## Docs to update after approval

Before `/speckit-tasks`, as for features 01 and 02.

| Doc | Change |
|---|---|
| `decisions.md` | **D-080** how flight is built: the System chunk imported at idle and listed in the manifest with a whole-world size line; one stage driver; the swap behind the warp's wash; the journey store in `src/state/`; per-frame flight state outside React; destination ids are their plain paths; flight motion stepped per frame with GSAP's easings. **D-081** flight and the address: the rules in [flight-routes.md](./contracts/flight-routes.md), including parking for the Land and Terminal stand-ins and the Observatory button going back. **D-082** the flight's DOM and tokens: the HUD outside the hidden layer, the plain page inert while flying, keys only with the flight area focused, the tap and hold numbers, the new motion tokens |
| `engineering/architecture.md` | Loading strategy step 3: the System chunk imported at idle, listed in the manifest. Modes and state: the journey store and the `parked` phase. URL ⇄ world sync: the feature 03 rules. The overview: the HUD outside the hidden layer; the stage driver |
| `engineering/stack.md` | The GSAP row: timelines and `quickTo` for the hero and the DOM, and its easings for the warp and the autopilot, which the stage driver steps |
| `design/world-3d.md` | System camera: "autopilot paths stepped by the frame driver" instead of "GSAP paths". Budgets: the study's measured numbers and the 70-object target for the System |
| `design/motion.md` | S1: the study's drawing (wash, streaks, bent light, rocket, flash) with the tilt as the wash rises; point to the new tokens; the reduced-motion orbit factor |
| `engineering/quality.md` | Testing: trusted touch through the DevTools Protocol, three's devtools hook for the ship, draw calls and memory; `check:size`'s whole-world line |
| `features/03-launch-and-flight.md` | The Observatory button goes back; Terminal parks the flight at the plain map until feature 05; the warp as in the study |
| `specs/003-launch-and-flight/spec.md` | FR-003: "released when the warp ends" becomes "released by the time the warp ends". The plan frees the Observatory earlier, at the swap point behind the wash, so the System can build during the warp; there is still only one scene at a time |
| `.claude/skills/r3f-scene/SKILL.md` | The stage driver pattern (scenes register their frames), flight stepped per frame with token easings, the devtools-hook test pattern (after the docs, since the docs win) |

## Risks

| Risk | What we do |
|---|---|
| Turbopack writes the System's chunk list differently from the universe's, and the finalize step can't find it | The build fails with one line, never silently. A unit test pins the format with fixtures, and step 2 proves it on a real build before anything depends on it |
| Moving the driver up breaks the hero | The hero, loading, depth and failure specs run after the move, before any System code. The move is its own task and commit |
| The swap can't wait for the System's first frame because R3F renders it asynchronously | The System scene calls back after its first `advance()` (as the hero does with `onFirstFrame`). The warp holds until then (FR-003) |
| Touch steering and page gestures fight on some phones | `touch-action: none` on the flight area, and Pointer Events with capture. Diego checks on real phones (step 5) |
| The draw calls creep past 70 as objects are ported | A unit test counts the factories per tier and fails over 70. The browser test reads the widest view |
| Inert makes the plain page unreachable if a bug leaves it on | Inert is set and removed only by the journey store's subscription. Every path out of the flight (return, park, failure, plain view) has a test that checks it is gone |
| The content lists make the System chunk heavy once real content arrives | `check:size` prints the System's share; past 20 KB of content, the lists move into their own module (R7) |
| SwiftShader is slow in CI | The fake clock makes flight tests independent of the real frame rate; the frame rate is checked by hand |

## Complexity Tracking

No exceptions to the constitution.
