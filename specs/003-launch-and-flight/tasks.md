# Tasks: Launch + Flight

**Input**: design documents in `specs/003-launch-and-flight/` (spec approved 2026-12-22 after clarify D-075 to D-079; plan approved 2026-12-22, recorded as D-080 to D-082)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: required (constitution IX, FR-040). Pure logic is written test-first and must fail before the code exists. Browser tests run one spec at a time with `--workers=1` while building; ask Diego before a full run.

**Format**: `- [ ] T### [P?] [US#?] Description with file path`. `[P]` = different files, no dependency on an unfinished task.

**Rules for every task**: pnpm only (`pnpm exec`, `pnpm dlx`); `docs/` wins over this file; colours, timings and factors only from tokens; no JSX `style` props, no hex values, no raw ms; three.js code follows the `r3f-scene` skill; plain code reaches `src/universe/` only through dynamic `import()`.

---

## Phase 1: Setup

**Purpose**: the new motion tokens.

- [x] T001 Write the failing token tests first in `tests/unit/tokens.test.ts`: the groups `warp`, `flight`, `autopilot`, `cameras`, `orbits`, `touch`, `ambient` and the durations `hud`, `duration.warpReturn`, `duration.warpFlash` exist with the values in data-model.md › Tokens, and reach CSS and TypeScript. Then add them to `tokens/motion.json`, teach `scripts/tokens.ts` any new shape, and run `pnpm tokens` to regenerate `tokens/generated/`

---

## Phase 2: Foundational

**Purpose**: the journey store, the pure flight logic, the stage driver and the build checks that every story uses. **Blocks every story.**

### Tests first ⚠️

- [x] T002 [P] Write failing tests in `tests/unit/journey-storage.test.ts` for data-model.md › Stored on the device: `sp:camera` (only `top` | `chase` | `high`; anything else reads as `high`, D-073), `sp:last` (a destination path; a value that isn't one of the given destination ids is ignored and removed, FR-032), `sp:hints` (a JSON array of strings, otherwise empty); blocked storage works for the visit with no error
- [x] T003 [P] Write failing tests in `tests/unit/journey-store.test.ts` for data-model.md › Journey: every action in the transitions table from its allowed phases (and no change from others), including `Journey.phase` values, `Journey.camera` order `top → chase → high → top`, `Journey.autopilot.target` cleared by `takeControl()` and `arrive()`, `Journey.inRange`/`Journey.last` set by `enterRange()` and `arrive()`, `Journey.hinted` set after the first `revealed()`, and `Journey.launchedFromHero` set by `launch()` and `continueFlight()`. Camera, last and hints persist through the storage module
- [x] T004 [P] Write failing tests in `tests/unit/destinations.test.ts` for `src/lib/destinations.ts` (`destinationPaths()` returns every destination path in menu order; `isDestination()`), and in `tests/unit/world.test.ts` for data-model.md › Destination (research R7): `Destination.id` is the plain path and every id exists in `src/lib/site-map.ts`; `Destination.group` order matches FR-021; projects take `Destination.orbit` slots newest-closest with `Destination.size` from scope (S/M/L); `Destination.angle0` is the same on every call; `Destination.moons` follows the content; fewer projects, experiments or extras leave no empty slot and no extra destination; Planet 404 is never a destination; the newest project's `Destination.label` is `planet · newest`
- [x] T005 [P] Write failing tests in `tests/unit/orbits.test.ts` for data-model.md › Orbits: the innermost period is `orbits.innerPeriod`; periods grow outward; the place at time `t` is the same for the same `t`; the reduced-motion factor slows but never stops the orbits; the sun, nebula and black hole don't move
- [x] T006 [P] Write failing tests in `tests/unit/flight.test.ts` for data-model.md › Flight state (research R6): thrust reaches `flight.max`, boost reaches `flight.boostMax`, brake then a slow reverse down to `flight.reverse`; turning banks toward `turn × flight.bank` (0 under reduced motion); two half steps ≈ one full step (frame-rate independence); past radius 60 the ship slows and turns back toward the sun and never passes 70; the ship never ends inside the sun or a planet (body radius + 0.9); `Flight state.y` doesn't exist (planar, D-079); a step given a huge `dt` moves no further than one `flight.maxStep` at full speed
- [x] T007 [P] Write failing tests in `tests/unit/steer.test.ts` for data-model.md › Press and `Flight state.input`: a plane point gives turn toward it and less thrust when close; a press under `touch.tapMs` that moves under `touch.moveP` is a tap, anything else a hold; a mouse hold steers only after `touch.tapMs`, a finger from touch-down; a destination's hit radius is never under `touch.hitPx`
- [x] T008 [P] Write failing tests in `tests/unit/autopilot.test.ts` for data-model.md › Flight state `auto` (research R6): duration is length ÷ `autopilot.speed`, clamped to `autopilot.min`–`autopilot.max`; the arrival distance is `size × arriveScale + arrivePad`; the control point routes around the sun (never closer than `autopilot.sunClear`) when the straight line would cross it; the place at `t` follows an end point that moves with the target; `t = 1` ends at the arrival distance from where the target is now, facing it
- [x] T009 [P] Write failing tests in `tests/unit/cameras.test.ts` for data-model.md › Flight state `camera` and `contracts/controls.md` › Camera views: top-down keeps north up and rises with speed; chase and high chase sit behind the ship's heading and pull back with speed; the field of view widens by `cameras.fovWiden` at full speed and stays at `cameras.fov` under reduced motion; damping converges frame-rate independently
- [x] T010 [P] Write failing tests in `tests/unit/range.test.ts`: the nearest destination within its arrival distance is in range; the last autopilot target wins after arrival; out of every range gives none; entering and leaving report once each
- [x] T011 [P] Write failing tests in `tests/unit/warp.test.ts` for data-model.md › Warp: tilt and wash up to `warp.swap`; the swap point; the flash from `warp.flash`; the hold at `p = 1` until the new scene is ready; a skip before the swap swaps at once; the reverse run over `duration.warpReturn`; the reduced-motion crossfade over `duration.reduced`; the out run plus its reveal totals `duration.warp` (SC-001)
- [x] T012 [P] Write failing tests in `tests/unit/finalize-export.test.ts` (extend) for `contracts/commands.md` › `pnpm build`: with fixture chunks holding `sp:system-entry`, the manifest gets a `system` group with paths and raw bytes, leaves out hero and first-paint chunks, and the build fails with the exact one-line message when the marker isn't found
- [x] T013 [P] Write failing tests in `tests/unit/check-size.test.ts` (extend) for `contracts/commands.md` › `pnpm check:size`: the "Whole world" line, failing over 4 MB, failing when a System chunk is in the hero's list, and failing when a System chunk is in any page's first-load scripts

### Implementation

- [x] T014 [P] Implement `src/state/journey-storage.ts` (data-model.md › Stored on the device: `sp:camera`, `sp:last`, `sp:hints`) until T002 passes, following `src/state/view-choice.ts`'s blocked-storage pattern
- [x] T015 Implement `src/state/journey-store.ts` (vanilla zustand, like `src/state/mode-store.ts`; data-model.md › Journey: `Journey.phase`, `Journey.warp`, `Journey.camera`, `Journey.autopilot`, `Journey.inRange`, `Journey.last`, `Journey.hinted`, `Journey.launchedFromHero`) until T003 passes; actions are its only writers (research R5)
- [x] T016 [P] Implement `src/lib/destinations.ts` (pure, no three.js; the paths from the sorted lists in `content/index.ts`), `src/universe/system/layout.ts` (orbit slots, sizes, the edge, from research R7) and `src/universe/logic/world.ts` (`buildWorld()`, ids from `src/lib/destinations.ts`; data-model.md › Destination: `Destination.id`, `Destination.kind`, `Destination.group`, `Destination.label`, `Destination.orbit`, `Destination.size`, `Destination.angle0`, `Destination.colour`, `Destination.moons`, `Destination.parts`) until T004 passes
- [x] T017 [P] Implement `src/universe/logic/orbits.ts` (data-model.md › Orbits) until T005 passes
- [x] T018 [P] Implement `src/universe/logic/flight.ts` (`stepFlight()`, mutating a flight state in place, no allocations; data-model.md › Flight state: `Flight state.x`, `Flight state.z`, `Flight state.heading`, `Flight state.speed`, `Flight state.bank`; one step capped at `flight.maxStep`) until T006 passes; numbers from the `flight` tokens, bodies and edge from `layout.ts`
- [x] T019 [P] Implement `src/universe/logic/steer.ts` (data-model.md › Press, `Flight state.input`) until T007 passes
- [x] T020 [P] Implement `src/universe/logic/autopilot.ts` (data-model.md › Flight state: `Flight state.auto`) until T008 passes; the easing comes in as a function (the caller passes `gsap.parseEase(motion.easing.travel.gsap)`), so the module stays pure
- [x] T021 [P] Implement `src/universe/logic/cameras.ts` (data-model.md › Flight state: `Flight state.camera`) until T009 passes
- [x] T022 [P] Implement `src/universe/logic/range.ts` until T010 passes
- [x] T023 [P] Implement `src/universe/logic/warp.ts` (data-model.md › Warp) until T011 passes
- [x] T024 Move the frame driver up into the stage (research R2): rename `src/universe/driver.ts` to `src/universe/stage-driver.ts`, let `src/universe/universe.tsx` own one driver for the canvas, and give scenes a small context to register their frame callback and read `invalidate()`. `src/universe/observatory/scene.tsx` registers its frame instead of creating a driver. Keep every pause rule and the `try/catch` (D-062). Update `tests/unit/driver.test.ts` (rename to `stage-driver.test.ts`), then run `pnpm test`, and the hero, loading, depth and failure browser specs one at a time with `--workers=1`: they must stay green with no other change. Commit this move on its own
- [x] T025 Implement the System group in `scripts/finalize-export.ts` until T012 passes, and the whole-world line and the System-in-first-load check in `scripts/check-size.ts` until T013 passes (`contracts/commands.md`)
- [x] T026 [P] Create the browser test helpers: `tests/e2e/support/three-hook.ts` (an init script installing `__THREE_DEVTOOLS__` that keeps the renderer and the scene; helpers to read an object's transform by name, `renderer.info.render` and `renderer.info.memory`, as `tests/e2e/failure.spec.ts` does today) and `tests/e2e/support/touch.ts` (a DevTools Protocol session sending `Input.dispatchTouchEvent` start, move, end for one or two fingers, research R10). Add both as fixtures of the universe `test` in `tests/e2e/support/universe.ts`, plus helpers to launch and to skip the warp with the paused clock

**Checkpoint**: `pnpm test` green; the hero unchanged after the driver move.

---

## Phase 3: User Story 1 - Launch into the solar system and always get back (P1) 🎯 MVP

**Goal**: Launch plays the warp into a system built from the content; Back or the Observatory button brings the hero back; one scene at a time; Land and Terminal park the flight.

**Independent test**: on the hero press Launch, watch or skip the warp, see every destination placed from the content, then return with the Observatory button and with Back (quickstart 1–5, 16, 18, 20).

### Tests first ⚠️

- [x] T027 [P] [US1] Write failing browser tests in `tests/e2e/launch.spec.ts`, laptop and phone: Launch plays the warp (streaks, address `/system` behind the cover, reveal near the sun, focus on the flight area, the autopilot open on the first flight); click, Space, Esc and a tap skip it within 100 ms of fake time (SC-001); the streaks hold when the System's files are delayed (FR-003); reduced motion crossfades in 250 ms; one label per destination with `data-dest`, projects ordered by orbit and sized by scope; a launch while the warp runs does nothing more
- [x] T028 [P] [US1] Write failing browser tests in `tests/e2e/flight-routes.spec.ts` for `contracts/flight-routes.md` rules 1, 3 (both branches), 4 (Back), 5, 7, 8 and 9, "Back during a warp", and the Observatory button during an autopilot flight (the flight ends, then the return plays), laptop and phone: the hero comes back with the sections below and focus on its `h1`; Back after the Observatory button's return doesn't relaunch; a first load of `/system` is the plain map; the plain page is `inert` only while flying
- [x] T029 [P] [US1] Extend `tests/e2e/failure.spec.ts`: a lost context and a forced crash during flight, and aborting the manifest's `system` files before a launch, lead to the plain page for the current address with the notice and "try again"; `sp:view` unchanged; no canvas left (FR-037). Add the memory check: ten launches and returns, `renderer.info.memory` geometries and textures equal the value after the first return (SC-006)
- [x] T030 [P] [US1] Write a failing unit test `tests/unit/system-budget.test.ts`: the System's factories at each tier build at most 70 objects in all and under 150k triangles (research R8; high about 74k, medium 66k, low 58k)

### Implementation

- [x] T031 [US1] Create the System chunk entry `src/universe/system/index.ts` (marker string `sp:system-entry`; exports `SystemScene` and `SystemHud`; nothing touches WebGL, `window` or `document` at module scope). In `src/universe/universe.tsx`, `import()` it once the hero is `ready` and the browser is idle, keep the promise, retry silently on a failed idle fetch, and send a failure at Launch to the mode store's failure path (research R1)
- [x] T032 [P] [US1] Port the world's objects from `docs/explorations/space-flight-study.html` into `src/universe/system/` (data-model.md › Destination: `Destination.kind`, `Destination.colour`, `Destination.moons`, `Destination.parts`): `sun.ts`, `ring.ts`, `station.ts`, `beacon.ts`, `planets.ts`, `belt.ts` (instanced, count per tier), `nebula.ts`, `probes.ts`, `orbit-lines.ts`, reusing the hero's toon ramp, ink hulls and black hole E from `src/universe/materials/` and `src/universe/shaders/`. Merge to at most 70 objects (research R8: named asteroids as belt instances, moons into their planet, one nebula mesh, instanced dust) until T030 passes. Colours from the generated palette constants. *Built:* the beacon rides the station's holder in `station.ts` (as in the study); `/dev/null` is the study's placeholder black hole until feature 06; shared builders in `build.ts`, assembly and placement in `assemble.ts`
- [x] T033 [P] [US1] Port the V2 rocket into `src/universe/system/ship.ts` (object named `ship`, body and flame parts merged, two windows so one faces up while banking) and the exhaust into `src/universe/system/exhaust.ts`
- [x] T034 [US1] Build `src/universe/system/scene.tsx`: builds the world from `buildWorld()` (data-model.md › Destination: `Destination.orbit`, `Destination.size`, `Destination.angle0`; data-model.md › Orbits), places the ship near the sun, runs orbits each frame from the stage driver, places the labels layer (`style.translate`, written only when moved by half a pixel or more, `contracts/flight-dom.md` › Layers), reports its first drawn frame, and frees every geometry and material on unmount. Under reduced motion: no spin, tumble, blink or pulse; orbits at `orbits.reduced`
- [x] T035 [US1] Implement the warp painter `src/universe/warp/painter.ts` (research R3, data-model.md › Warp): the wash, streaks, bent light, rocket and flash on the `universe-warp` canvas, drawn as the flight study draws them, no more than 3 flashes a second; the Observatory camera tilt by `warp.tilt` during the out run. Drive it from the stage driver with `src/universe/logic/warp.ts`
- [x] T036 [US1] Wire the swap in `src/universe/universe.tsx`: at the swap point unmount the current scene and mount the other inside the one `<Canvas>`; hold before the reveal until the new scene's first frame; skip by click, tap, Space or Esc; reverse run for the return; the reduced-motion crossfade; journey store actions `launch()`, `swapped()`, `revealed()`, `returnToHero()` (data-model.md › Journey)
- [x] T037 [US1] Implement the routes in `src/plain/universe-gate.tsx` and the universe component for `contracts/flight-routes.md`: push `/system` (`scroll: false`) at the swap point; the address becoming `/` while the System shows plays the return; park and unpark on other routes (rules 5–8, 10); `/system` with the Observatory scene stays the plain map; the layer fixed and full screen during warps and flight (`data-scene` on the layer); data-model.md › Journey: `Journey.launchedFromHero` decides back or push for the Observatory button
- [x] T038 [US1] Make Launch start the warp in `src/plain/home/hero-actions.tsx` (replacing feature 02's scroll to Projects, D-057), through the journey store, only when the universe is `ready`
- [x] T039 [US1] Build the HUD shell in `src/universe/system/hud/`: rendered outside the hidden layer only while the System shows; the flight area (`tabindex="0"`, `role="group"`, name and description, focus after the reveal); the HUD bar with the Observatory button (mission patch, "Diegox" on a laptop), Terminal (parks, rule 6) and plain view (`switchToPlain()`); state attributes `data-journey`, `data-camera`, `data-autopilot`, `data-in-range`, `data-pointer` written from the store subscription (`contracts/flight-dom.md`). The Autopilot and Camera buttons come in US2 and US3
- [x] T040 [US1] Make the plain page `inert` while flying and the skip link target the flight area, set and removed only from the journey store's subscription (`contracts/flight-dom.md` › Layers); announce the reveal and the return through `announce()`; focus the hero's `h1` after the return
- [x] T041 [US1] Extend `tests/e2e/security.spec.ts`: a launch, a flight, a return and a forced failure log no policy violation (research R11). Extend `tests/e2e/a11y.spec.ts` with axe on the HUD during flight at both sizes
- [x] T042 [US1] Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, then `pnpm build` and `pnpm check:size` (hero under 1 MB, whole world under 4 MB, no System chunk in the hero), then launch, flight-routes, failure, security and a11y specs one at a time with `--workers=1`, and hero and loading again
- [x] T043 [US1] Review: start `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only; tell them pnpm only and `docs/` is the source of truth); fix what they find in the main session
- [x] T044 [US1] Gate: push with Diego's OK and ask Diego to look at the warp and the system on the Vercel preview, against `docs/explorations/space-flight-study.html`. Changes he asks for go docs → spec → plan → tasks first

**Checkpoint**: launch and return work by mouse, keyboard and touch; the System fills the screen at `/system`.

---

## Phase 4: User Story 2 - Reach any destination with the autopilot (P1)

**Goal**: a grouped autopilot menu, clicking or tapping a destination, a dotted path, 2–3 s flights to moving planets, arrival with the land prompt, Land's stand-in.

**Independent test**: from flight, reach each destination with the autopilot by mouse, keyboard only and touch; click or tap one in view; land on it (quickstart 6–8, 13).

### Tests first ⚠️

- [x] T045 [P] [US2] Write failing component tests in `tests/component/autopilot-menu.test.tsx` for `contracts/flight-dom.md` › Autopilot: the menu and submenu roles and names, FR-021's order, roving focus with ↑/↓/→/←/Enter/Esc/Home/End, choosing calls `fly(id)` and closes, focus back to the flight area; the phone sheet's close button is at least 44 px
- [x] T046 [P] [US2] Write failing component tests in `tests/component/land-prompt.test.tsx`: shows the in-range destination's name with "E to land" on a laptop and a Land button on a phone; hidden when nothing is in range
- [x] T047 [P] [US2] Write failing browser tests in `tests/e2e/autopilot.spec.ts`, laptop and phone: every destination reached through the menu in at most two choices once open (FR-024) by mouse and by keyboard only; each flight 2–3 s on the dotted path; the arrival announced and the land prompt naming it; a click (laptop) and a quick tap (phone) on a destination in view start the autopilot (D-077); a flight key or holding the sky during a flight hands control back; a second destination picked during a flight turns toward it from where the ship is; E or Land opens the destination's plain page with S3, `sp:view` unchanged, and Back returns to the flight where it was (D-076); reduced motion cuts in 250 ms, and turning it on during a flight finishes the flight as a cut and stops the banking

### Implementation

- [x] T048 [US2] Build the autopilot menu in `src/universe/system/hud/autopilot.tsx` (laptop panel and phone sheet) and its HUD button (`aria-expanded`, `aria-keyshortcuts="F"`), open on the first flight with the hint (data-model.md › Journey: `Journey.hinted`, `Journey.autopilot`), until T045 passes
- [x] T049 [US2] Run autopilot flights in `src/universe/system/scene.tsx` (data-model.md › Flight state: `Flight state.auto`; data-model.md › Journey: `Journey.autopilot`): on `Journey.autopilot.target`, start an autopilot flight from `src/universe/logic/autopilot.ts`, recompute its end each frame from the moving target, step it with the travel easing, and call `arrive()` at `t = 1`; any steering, flight key or Boost calls `takeControl()`; reduced motion uses the fade-through cut. Add the dotted path line `src/universe/system/path-line.ts`
- [x] T050 [US2] Implement the press path `src/universe/input/press.ts` (Pointer Events with capture, data-model.md › Press): taps hit-test destinations through their projected radius (at least `touch.hitPx`) and call `fly(id)`; presses starting on the HUD, Boost or Land are ignored; `touch-action: none` on the flight area at `/system`. Holds are wired to steering in US3
- [x] T051 [US2] Each frame, run `src/universe/logic/range.ts` and call `enterRange()` / `leaveRange()` only on change; build the land prompt `src/universe/system/hud/land-prompt.tsx` until T046 passes; E (flight area focused) and the Land button park and run `swapTo(path)` (flight-routes rule 5); announce flights, arrivals and entering range once per entry (`contracts/flight-dom.md` › Announcements); make the newest planet pulse until the visitor's first Land in this visit, not stored (feature 03 doc)
- [x] T052 [US2] Extend `tests/e2e/a11y.spec.ts` with axe on the open autopilot at both sizes; run autopilot, flight-routes and a11y specs one at a time with `--workers=1`
- [x] T053 [US2] Review: `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only); fix in the main session

**Checkpoint**: every destination is reachable without flying by hand.

---

## Phase 5: User Story 3 - Fly the ship yourself and choose the view (P1)

**Goal**: keyboard and mouse flight, touch steering with Boost and Land on phones, banking and exhaust, the soft edge, three switchable cameras remembered on the device, the first-flight hint.

**Independent test**: fly with W A S D and Shift, steer by holding the mouse; on a phone hold the sky and Boost with a second finger; switch cameras with C and the button; reload and get the same view (quickstart 9–12).

### Tests first ⚠️

- [x] T054 [P] [US3] Write failing component tests in `tests/component/flight-controls.test.tsx`: the camera button's name always says the current view (`Journey.camera`) and its next press moves to the next; Boost (`aria-pressed`) and Land are at least 44 px (64 px intended) and only shown on coarse pointers; the hint shows once (`sp:hints`) with the laptop or phone text from `contracts/flight-dom.md`
- [x] T055 [P] [US3] Write failing browser tests in `tests/e2e/flight.spec.ts`, laptop and phone: held W moves the ship forward (read through the three hook), A and D turn it, Shift boosts; keys do nothing when the flight area doesn't have focus; holding the mouse steers toward the point; on the phone a held finger (DevTools touch) steers toward it and a second finger on Boost speeds up; flying straight out past the edge turns the ship back; the ship never ends inside a planet; hiding the page, stepping the clock 10 s and showing it again moves the ship less than one full-speed step (FR-036); resizing from laptop to phone width, and rotating the phone, keep the ship's place, and the nearest label is within 2 px of its projected point after the next frame
- [x] T056 [P] [US3] Write failing browser tests in `tests/e2e/cameras.spec.ts`, laptop and phone: C and the button switch top-down → chase → high chase, each announced; a first visit (cleared storage) starts in high chase; after a reload and a new launch the last view is used (SC-007); reduced motion cuts. Add the budget check: top-down at full boost, `renderer.info.render` under 100 draw calls and 150k triangles at laptop (medium tier) and phone (low tier) (SC-004)

### Implementation

- [x] T057 [US3] Implement focus-scoped flight keys in `src/universe/input/keys.ts` (`contracts/controls.md` › Keyboard): only while the flight area has focus, held keys released when focus leaves, no page scroll on arrows or Space, F toggles the autopilot, C changes the camera, E lands
- [x] T058 [US3] Run manual flight in `src/universe/system/scene.tsx`: merge keys, the press path's holds and Boost into `Flight state.input` each frame, step `stepFlight()`, bank the ship and drive the exhaust (none under reduced motion); wire holds in `src/universe/input/press.ts` to `Flight state.input.steer` (a finger from touch-down, a mouse after `touch.tapMs`)
- [x] T059 [US3] Run the cameras in `src/universe/system/scene.tsx` from `src/universe/logic/cameras.ts`: the view from `Journey.camera` (first visit `high`, then `sp:camera`), damped follow, field of view widening with speed, a glide on switch (a cut under reduced motion); one owner per camera property (r3f-scene)
- [x] T060 [US3] Add the camera button and the camera note to the HUD bar, Boost and Land as round buttons for coarse pointers (each taking its own pointer, so two fingers work), and the first-flight hint, in `src/universe/system/hud/`, until T054 passes; announce camera switches
- [x] T061 [US3] Extend `tests/e2e/a11y.spec.ts` with axe on the phone controls, and a 200 % zoom check (1280 px window at device scale 2): the HUD, the open autopilot and the land prompt stay inside the screen and usable; run flight, cameras and a11y specs one at a time with `--workers=1`
- [x] T062 [US3] Review: `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only); fix in the main session
- [x] T063 [US3] Gate: push with Diego's OK; Diego tries the flight's feel on a laptop and a phone on the preview (SC-010). Tuning he asks for changes the `flight`, `cameras` or `touch` tokens first, recorded as a decision if it changes a picked value

**Checkpoint**: the system can be flown by hand on both sizes, in all three views.

---

## Phase 6: User Story 4 - Continue where you left off (P2)

**Goal**: the hero offers Continue flight to the last destination reached; it crossfades into the system and flies there.

**Independent test**: reach a destination, return to the hero (or reload `/`), press Continue flight (quickstart 14).

### Tests first ⚠️

- [x] T064 [P] [US4] Write failing component tests in `tests/component/continue-flight.test.tsx`: `src/plain/home/hero-actions.tsx` shows Continue flight only when `sp:last` is one of the destination paths it receives as a prop, after Launch in tab order; a stale value hides it and removes the key (data-model.md › Stored on the device, `sp:last`)
- [x] T065 [P] [US4] Write failing browser tests in `tests/e2e/continue.spec.ts`, laptop and phone: Continue flight appears after a destination was reached, crossfades into the system, and the autopilot flies to it; with nothing remembered, or a stale value, it doesn't show

### Implementation

- [x] T066 [US4] Pass the destination paths from the server-rendered hero to `src/plain/home/hero-actions.tsx` as a prop (from `src/lib/destinations.ts` at build time; no import from `src/universe/`, no content code in the first load); add Continue flight calling `continueFlight()` until T064 passes
- [x] T067 [US4] Make `continueFlight()` run the crossfade instead of the warp in `src/universe/universe.tsx`, then set the autopilot target to `Journey.last` after the reveal; run continue and launch specs one at a time with `--workers=1`; `pnpm check:size` (plain first load unchanged)
- [x] T068 [US4] Review: `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only); fix in the main session

---

## Phase 7: Polish & cross-cutting

- [x] T069 [P] Final reviews in parallel: `ecc:code-reviewer`, `ecc:a11y-architect` (HUD, autopilot, phone controls, focus, inert) and `ecc:performance-optimizer` (draw calls, allocations per frame, the System chunk's size, memory over cycles). Report only; tell them pnpm only and `docs/` is the source of truth. Fix what they find in the main session
- [x] T070 Then `ecc:e2e-runner` to review the flight specs for flakiness (report only); fix in the main session
- [x] T071 Run every quickstart scenario that isn't covered by an automated test; update `specs/003-launch-and-flight/quickstart.md` if a step changed
- [ ] T072 Diego's real-device checks (quickstart › By hand): the look against the flight study, the feel, 60 fps on the laptop and 30+ fps on the mid-range Android phone with the dev stats overlay, a screen reader pass
- [x] T073 With Diego's OK, the full Playwright run (`pnpm test:e2e`); fix any failure, record the results in the pull request description
  - 2026-12-23, laptop and phone, default workers, 11.3 min: 660 passed, 56 skipped, 22 failed under load (broken trace files, timeouts, the 1 s fallback timing, the hero's name loop and tagline timing, two route tests stepping the warp); all 22 passed when rerun on one worker (2.8 min). No code fix needed.
- [x] T074 Run `/speckit-converge`; implement any tasks it appends
- [ ] T075 Diego approves feature 03; then the commit, push and pull request into `main` when he asks

---

## Dependencies and execution order

### Phases

- **Setup (1)**: T001.
- **Foundational (2)**: needs T001. **Blocks every story.** T002–T013 (tests) together; then T014–T023 and T026 together (T015 after T014); T024 on its own (it touches the hero); T025 after T012 and T013.
- **US1 (3)**: needs Phase 2. The MVP.
- **US2 (4)**: needs US1 (the System scene, the HUD shell, the routes).
- **US3 (5)**: needs US1. It can run beside US2 when they touch different files, but both change `src/universe/system/scene.tsx` and `src/universe/input/press.ts`: finish T049 and T050 before T058.
- **US4 (6)**: needs US2's autopilot (T049).
- **Polish (7)**: needs every story.

### Inside each story

Tests first, and they must fail. Then the parts, then a test run, and the reviews last.

### Gates

| Gate | Blocks |
|---|---|
| T024, the driver move with the hero specs green | Every System task that registers with the stage driver |
| T044, Diego looks at the warp and the system | US2 and later, if he asks for changes |
| T063, Diego tries the feel | Polish, if he asks for tuning |
| T072, real-device checks | T075 |
| T075, Diego approves | The commit of the feature's end and the pull request |

## Parallel examples

```text
Foundational tests: T002–T013 together
Foundational code:  T014, T016–T023, T026 together; then T015; T024 alone; T025
US1 tests:          T027, T028, T029, T030 together
US1 parts:          T032, T033 together (after T031)
US2 tests:          T045, T046, T047 together
US3 tests:          T054, T055, T056 together
US4 tests:          T064, T065 together
```

Builder agents: at most two, only for [P] tasks in different folders (for example T016 in `src/universe/logic/` beside T014 in `src/state/`, or T032 and T033 in `src/universe/system/` split by file). Only one agent runs tests at a time.

## Implementation strategy

1. **MVP = Phases 1–3.** After T044, Launch warps into the real system and every way back works; Land and Terminal park the flight.
2. **Then US2**, so every destination is reachable without skill.
3. **Then US3**, the flying itself. Stop at T063 for Diego's feel check.
4. **Then US4** (P2), then the polish.
5. Each phase ends with its tests passing and its reviews done, so the work can stop safely after any of them.

## Effort level

From `docs/engineering/sdd-workflow.md`:

| Tasks | Effort |
|---|---|
| Most tasks | `high` |
| **T024** (moving the frame driver into the stage without breaking the hero) | `xhigh`, for that task only |
| **T025** (finding the System's chunks in Turbopack's output) | `xhigh`, for that task only |
| **T036, T037** (the swap under cover with the hold, and the address rules with parking: the flight's state machine) | `xhigh`, for those tasks only |
| **T049, T058, T059** (autopilot to moving targets, manual flight, the cameras: flight and camera) | `xhigh`, for those tasks only |

## Phase 8: Convergence

- [x] T076 Add a unit test that the farthest destination is within 10 s of boosted flight from the sun, on the real flight model, in tests/unit/world.test.ts per SC-003 (missing)
