# Tasks: Real Solar System, Landing + Cards

**Input**: design documents in `specs/004-landing-and-cards/` (spec approved 2026-12-23 after clarify D-089 to D-093; plan approved 2026-12-23, recorded as D-094 to D-096; amended after the analysis, D-097)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: required (constitution IX, FR-042, FR-043). Pure logic is written test-first and must fail before the code exists. Browser tests run one spec at a time with `--workers=1` while building; ask Diego before a full run.

**Format**: `- [ ] T### [P?] [US#?] Description with file path`. `[P]` = different files, no dependency on an unfinished task.

**Rules for every task**: pnpm only (`pnpm exec`, `pnpm dlx`); `docs/` wins over this file; colours, timings and factors only from tokens; no JSX `style` props, no hex values, no raw ms; three.js code follows the `r3f-scene` skill; plain code reaches `src/universe/` only through dynamic `import()`; every browser test sets the date before the page loads.

**Two notes on the order**: T045 runs first in US2, before that phase's tests. `world.ts` and `range.ts` are rewritten at the start of US1, not in the foundation as the plan says, so the site stays working and every commit stays green until the new system replaces the old one.

---

## Phase 1: Setup

**Purpose**: the new tokens, and a fixed date in every browser test.

- [x] T001 Write the failing token tests first in `tests/unit/tokens.test.ts` for data-model.md › Tokens: the durations `land`, `takeOff`, `printIn`, `transmission`, the groups `landing`, `framing`, `pointing`, `clocks`, `print`, `sheet`, `arrival`, and `hud.note`, with their values, reaching CSS and TypeScript. Then add them to `tokens/motion.json`, teach `scripts/tokens.ts` any new shape, and run `pnpm tokens`. Keep `orbits.innerPeriod` and `orbits.innerRadius` until T032 removes their last user
- [x] T002 Give every universe browser test a fixed date: add `TEST_DATE` (2026-12-23T12:00:00Z) to `tests/e2e/support/universe.ts` and use it in `installClock()` there, in `tests/e2e/support/flight.ts`, and in every spec that installs the clock itself (`depth`, `flight-routes`, `hero`, `launch`, `loading`). They use time 0 today. The specs that run on the real clock (`a11y`, `cameras`, `continue`, `failure`, `security`, `switching`) get the date from the shared `test` fixture, so none reads the real date. Add a way for a test to choose another date (quickstart 1 to 3). Run the hero and launch specs one at a time: still green

---

## Phase 2: Foundational

**Purpose**: the real system as pure numbers, the content changes, the land map and the paint grids. Nothing visible in the universe changes yet. **Blocks every story.**

### Tests first ⚠️

- [x] T003 [P] Write failing tests in `tests/unit/ephemeris.test.ts` with the table in research R2 as the fixture: every planet's longitude on the five dates within 2° (and the eight planets within 0.5°, so a wrong element is caught); the Moon's angle from the sun within 12°; the distance from the sun stays between perihelion and aphelion; a date in 1970 or 2100 still gives finite numbers
- [x] T004 [P] Write failing tests in `tests/unit/clocks.test.ts` for data-model.md › Clocks (Mercury one orbit in `clocks.mercury` seconds, the station one in `clocks.station`; no growth while paused; reduced motion multiplies both rates; the Moon's phase and the time of day stay right after the planet clock has run half a year) and in `tests/unit/scale.test.ts` for data-model.md › Body (the distance and size rules, the real order of the planets, the Moon's 30% reduction, everything inside the 100-unit edge)
- [x] T005 [P] Write failing tests in `tests/unit/missions.test.ts` for data-model.md › Mission: bodies in order from the newest project; craft from scope, with an orbiter and probe from Jupiter outward for L; two projects with the same date keep the site's order; one, six and eight projects; the kicker texts of contracts/world.md and FR-023, with "newest" only on the first
- [x] T006 [P] Extend the content tests: `tests/unit/content-schema.test.ts` (`instruments` takes 0 to 2, a leftover `moons` fails), `tests/unit/content-check.test.ts` (rule V13's exact line from contracts/commands.md at nine projects, none at eight) and `tests/component/cards.test.tsx` (the project card's kicker names body and craft, "Instruments" replaces "Sub-features", "Next project →" stays; the Stack page groups by category inside each level of use, with no empty group). They must fail
- [x] T007 [P] Write failing tests in `tests/unit/earth-land.test.ts`: the decoded map is 144×72; land covers 27–31 % of the surface; known places are right (Sahara, Greenland, Australia, Siberia across the date line, Antarctica; the open Pacific, the mid-Atlantic, the North Pole). Test `scripts/earth-land.ts` with a small made-up TopoJSON fixture in `tests/fixtures/`: a square of land comes out as a square, and a share of land outside 27–31 % is refused
- [x] T008 [P] Write failing tests in `tests/unit/paint.test.ts`: a paint grid holds only palette colours, is at most 144×72 cells, is never smoothed when magnified, repeats around the sphere, and is freed with the shared materials; and in `tests/unit/destinations.test.ts`: `landablePaths()` is `destinationPaths()` without `/dev/null`

### Implementation

- [x] T009 [P] Implement `src/universe/logic/ephemeris.ts` (pure; elements in, longitude and distance out; Kepler's equation by Newton steps; the Moon's angle from the sun; research R2) until T003 passes
- [x] T010 [P] Implement `src/universe/logic/clocks.ts` (data-model.md › Clocks: `Clocks.start`, `Clocks.flown`, `Clocks.planetDate`, `Clocks.localDate`) and `src/universe/logic/scale.ts` (the distance rule and `Body.size`, data-model.md › Body) until T004 passes
- [x] T011 [P] Implement `src/lib/missions.ts` (pure, no 3D: data-model.md › Mission: `Mission.project`, `Mission.body`, `Mission.craft`, `Mission.newest`, `Mission.kicker`) and `src/universe/logic/missions.ts` (where each craft sits or orbits around its body) until T005 passes
- [x] T012 Rename `moons` to `instruments` in `content/schema.ts`, `content/projects.ts`, `src/ui/cards/project.tsx` and, for now, `src/universe/logic/world.ts` and its tests (data-model.md › Content changes, rule V5); add rule V13 to `content/check.ts`; update "V1–V12" to "V1–V13" in `CLAUDE.md` and in the comments of `content/check.ts` and `content/schema.ts`. T006's schema and check tests pass
- [x] T013 Tell the real system's story on the plain pages (FR-028): the project kicker from `src/lib/missions.ts` and the "Instruments" heading in `src/ui/cards/project.tsx`, "Passing through" in `app/now/page.tsx`, the categories inside each level of use in `app/stack/page.tsx` and `src/ui/cards/stack-group.tsx` (D-097), and the "Solar system" section with the six bends, the made-up comet and the Natural Earth credit in `content/colophon.ts` (FR-002, FR-005). T006's card tests pass; update the page tests that read the old words
- [x] T014 [P] Write `scripts/earth-land.ts` (contracts/commands.md) until T007's script test passes. Download Natural Earth's 1:110m land outline into the scratchpad, not the repo, run the script, and commit `src/universe/system/earth-land.ts` with its source and version named, until T007 passes
- [x] T015 [P] Implement `src/universe/system/paint.ts` (paint grids for the toon material, research R1; look up `DataTexture` with context7) and extend `src/universe/materials/toon.ts` to track and free them, until T008's paint tests pass
- [x] T016 [P] Add `landablePaths()` to `src/lib/destinations.ts` until T008's destination tests pass

**Checkpoint**: `pnpm test`, `pnpm check:content` and `pnpm build` green; the plain pages tell the new story; the old system still flies.

---

## Phase 3: User Story 1 - Fly the real solar system (P1) 🎯 MVP

**Goal**: Launch arrives in the real solar system, where it is today. Everything feature 03 built keeps working; Land still opens the plain pages.

**Independent test**: with the date set, launch, compare the bodies with published positions, fly to every destination by autopilot, press Land, and return (quickstart 1–5, 24).

### Tests first ⚠️

- [x] T017 [P] [US1] Rewrite `tests/unit/world.test.ts` for data-model.md › Destination and contracts/world.md: every destination at its place; group order unchanged; one satellite per category with tools; reaches near Earth; `/dev/null` not landable; fewer projects leave scenery, more never crash; the farthest destination within 10 s of boosted flight from the start (SC-002). Rewrite `tests/unit/range.test.ts`: inside the satellites' orbits is Contact, just outside is Stack, beside the station Experience, beside the Moon its mission; the closest relative to its reach wins; nothing in range at the start (FR-010, FR-017). Write `tests/unit/start.test.ts`: for every day of 20 years from 2026-12-23 nothing is in range at the start, the ship is beside Earth and faces the sun, and the usual spot is used whenever it is clear (research R14)
- [x] T018 [P] [US1] Rewrite `tests/unit/system-budget.test.ts` for contracts/world.md › Checks: at most 80 objects and under 140,000 triangles in the whole scene on every tier; names `ship`, `body:<id>`, `at:<path>` and `comet-tail` exist; everything built is freed
- [x] T019 [P] [US1] Write failing browser tests in `tests/e2e/real-system.spec.ts`, laptop and phone: positions on three dates (quickstart 1); the start beside Earth facing the sun with no land prompt, also on 2027-02-20 and 2031-05-08 when Mars is close, and the dashed ring at the newest mission (2); Earth's lit side at 00:00 and 12:00 UTC (3); the comet's tail away from the sun; notes for a body with no mission and for the black hole, and /dev/null's stand-in with Back to the flight (5); draw calls and triangles at the start, at Earth and at the satellites on each tier (24)
- [x] T020 [P] [US1] Update the flight specs that name old places or distances: `tests/unit/autopilot.test.ts`, `tests/unit/flight.test.ts` (the edge at 100), and `tests/e2e/autopilot`, `flight`, `cameras`, `launch`, `continue`, `flight-routes`, `failure` and `a11y`. Behaviour they check stays as in feature 03

### Implementation

- [x] T021 [US1] Create `src/universe/system/bodies.ts` (data-model.md › Body: `Body.id`, `Body.elements`, `Body.radius`, `Body.tilt`, `Body.dayHours`, `Body.moons`, `Body.rings`, `Body.paint`; values from the study) and rewrite `src/universe/system/layout.ts` (edge 100, belts, near-Earth orbits, the black hole's direction)
- [x] T022 [US1] Rewrite `src/universe/logic/world.ts` (data-model.md › Destination: `Destination.id`, `Destination.kind`, `Destination.name`, `Destination.label`, `Destination.group`, `Destination.host`, `Destination.radius`, `Destination.reach`, `Destination.landable`, `Destination.framing`; data-model.md › Scenery: `Scenery.id`, `Scenery.name`, `Scenery.note`) and `src/universe/logic/range.ts`, and write `src/universe/logic/start.ts` (data-model.md › Start: `Start.spot`), until T017 passes
- [x] T023 [P] [US1] Port the planets, Pluto and the other moons into `src/universe/system/planets.ts` with paint grids: real tilts, rings, bands, spots and caps; the moons instanced (research R1). Start the big bodies at 56×36
- [x] T024 [P] [US1] Port Earth into `src/universe/system/earth.ts`: continents from the land map, polar ice, deserts, the tilt, spin from the time of day, city lights only on the night side, instanced clouds on the local clock (FR-005). No Observatory, no dish
- [x] T025 [P] [US1] Port the Moon into `src/universe/system/moon.ts` (one face toward Earth, today's phase, its drawn orbit), and the station with one module per role and the instanced satellites into `src/universe/system/station.ts` and `src/universe/system/satellites.ts` (three planes at 55°, FR-006)
- [x] T026 [P] [US1] Port the mission craft into `src/universe/system/craft.ts`: flyby on its bent path, orbiter, lander, entry probe; one instanced mesh per model, placed by `src/universe/logic/missions.ts` (FR-007)
- [x] T027 [P] [US1] Replace `src/universe/system/belt.ts` with `src/universe/system/belts.ts` (main belt with the named asteroids, Kuiper belt, counts per tier) and move the probes in `src/universe/system/probes.ts` past the Kuiper belt
- [x] T028 [P] [US1] Create the comet placeholder `src/universe/system/comet.ts` (data-model.md › Comet: `Comet.orbit`; two tails away from the sun, FR-008), and move the black hole in `src/universe/system/black-hole.ts` to its far place
- [x] T029 [US1] Rewrite `src/universe/system/orbit-lines.ts`: each real ellipse through the distance rule in one merged line object, plus one line that can be lit on its own (used by US4)
- [x] T030 [US1] Assemble the real system in `src/universe/system/assemble.ts` and `src/universe/system/scene.tsx`: read the date once at mount, run the clocks from the frame steps, place everything each frame, start at `Start.spot` (`src/universe/system/runtime.ts`), keep the ship out of bodies, bend the autopilot around the sun, keep all three cameras, keep pace after an arrival. Delete `ring.ts`, `beacon.ts`, `nebula.ts` and `src/universe/logic/orbits.ts` with its test. T018 passes
- [x] T031 [US1] Hide the names of the station, the satellites and the Moon while Earth is small on screen, in `src/universe/system/labels.ts` (`pointing.namesFrom`, FR-014), so names never pile up at Earth
- [x] T032 [US1] Remove `orbits.innerPeriod` and `orbits.innerRadius` from `tokens/motion.json` and `tests/unit/tokens.test.ts`, run `pnpm tokens`, and check nothing uses them
- [x] T033 [US1] Add the scenery notes (click or tap, announced, `hud.note`; FR-009) and the dashed ring around the newest mission (still under reduced motion; FR-010) in `src/universe/system/hud/`. The ring stops after the first Land of the visit
- [x] T034 [US1] /dev/null's stand-in (contracts/routes.md rule 15, FR-026): choosing it in the autopilot parks the flight and opens its page with `swapTo()`, without writing `sp:view`; the ship can't target it. Read `sp:last` against `landablePaths()` in `src/state/journey-storage.ts` and `src/plain/home/hero-actions.tsx`, so an old `/dev/null` value is dropped (research R13)
- [x] T035 [US1] Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm check:size`, then real-system, autopilot, flight, cameras, launch, flight-routes, continue, failure and a11y one at a time with `--workers=1`. Compare screenshots with `docs/explorations/space-real-system-study.html` at the start, at Earth and from the top view
- [x] T036 [US1] Review: `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only; pnpm only; `docs/` is the source of truth; no Playwright); fix in the main session
- [x] T037 [US1] **Gate (SC-012):** push with Diego's OK and ask Diego to fly the real system on the preview, on a laptop and a phone. Landing isn't started before Diego approves. Changes go docs → spec → plan → tasks first

**Checkpoint**: the real system flies, and could be merged alone.

---

## Phase 4: User Story 2 - Land and read (P1)

**Goal**: every way of choosing a place ends in a landing with its card; read, share, go on or take off.

**Independent test**: land on each kind of destination by E, Land, autopilot, click and tap; read its card, use its controls, take off (quickstart 6–12, 22, 26).

### Tests first ⚠️

- [x] T038 [P] [US2] Write failing tests in `tests/unit/landing.test.ts` for data-model.md › Framing and research R6: the swoop ends at F1 with the destination left of centre, or above the sheet on a phone; small bodies framed closer; Earth from its sunlit side, turned aside when the Moon is in front; the Moon's mission from beside the lander; the card's moment; the camera follows a moving body; take-off ends at the flight camera; what counts as in the way, with the sun, Earth and the black hole never hidden; reduced motion is a cut and a still camera
- [x] T039 [P] [US2] Extend `tests/unit/journey-store.test.ts` for data-model.md › Journey: every new action from its allowed phases and no change from the others; a second `land()` does nothing; `takeOff()` during a landing; `arrive()` leads to `landing`; `printIn()` from the hero on another address, also after the hero has shown, and never on `/`; `printed()` counts as a landing; the first flight's help after the first take-off of such a visit; a parked card comes back open; `wanted` keeps only the last value; `/dev/null` can't be landed on
- [x] T040 [P] [US2] Write failing tests in `tests/unit/address.test.ts`: `settle()` as a table for contracts/routes.md rules 3–7 and 12, including steering away and calling off a landing on the way to the next mission
- [x] T041 [P] [US2] Write failing component tests: `tests/component/land-card.test.tsx` (contracts/landing-dom.md › The card and › Focus: dialog name, focus on the heading, Tab goes around inside, footer order, Esc and Take off, no empty parts when content is missing, placeholder links as text), `tests/component/role-tabs.test.tsx` (arrow keys, Home, End, names, one tab in the Tab order) and `tests/component/share.test.tsx` (share sheet on touch, copy, the selected field when copying is refused, the texts announced)
- [x] T042 [P] [US2] Write failing browser tests in `tests/e2e/landing.spec.ts`, laptop and phone: landing by E, Land, autopilot, click and tap; the card within 3 s (SC-004); one landing on a double press; called off with Esc; take-off by button, Esc and swipe; the ship beside the destination with its prompt; focus and announcements; steering an autopilot flight lands nothing; the HUD while landed (Observatory, Terminal and plain view work, Autopilot and Camera are disabled, no Boost, prompt or hint); every destination in at most three actions from free flight (SC-003); steering away on the way to the next mission; reduced motion, also switched on with a card open
- [x] T043 [P] [US2] Write failing browser tests in `tests/e2e/cards.spec.ts`: for every landable destination the card holds all of its plain page's content, as FR-023 defines it (SC-004); role tabs; Next mission all the way around; Share; the email link; resize between laptop and phone keeping scroll place, role and focus; 320 px wide and 200 % zoom with Take off reachable
- [x] T044 [US2] After T045: extend `tests/e2e/flight-routes.spec.ts` for contracts/routes.md rules 2–7 and 13–18, and `tests/e2e/autopilot.spec.ts` and `tests/e2e/continue.spec.ts` for flights that now land by themselves (D-089). Extend `tests/unit/check-size.test.ts` for the two new failures in contracts/commands.md

### Implementation

- [x] T045 [US2] **First task of this phase, before T038–T044.** Move the address handling out of `src/universe/universe.tsx` into `src/universe/address.ts` with **no change in behaviour**: the route refs, the pathname and popstate effects, the push at the swap point, parking. Run `pnpm test`, then flight-routes, launch, continue and failure one at a time, on feature 03's specs unchanged: green before and after. Commit this move on its own
- [x] T046 [US2] Add the phases and actions to `src/state/journey-store.ts` (data-model.md › Journey: `Journey.phase`, `Journey.at`, `Journey.wanted`, `Journey.hasLanded`, `Journey.returnFocus`) until T039 passes
- [x] T047 [P] [US2] Implement `src/universe/logic/landing.ts` (data-model.md › Framing: `Framing.shift`, `Framing.distance`, `Framing.rise`, `Framing.side`; research R6; numbers from the `landing` and `framing` tokens) until T038 passes
- [x] T048 [P] [US2] Implement `src/universe/logic/address.ts` (data-model.md › Address note: `Address note.openedFromFlight`, `Address note.moving`) until T040 passes
- [x] T049 [US2] Fly landings in `src/universe/system/scene.tsx`: step the timetable, hand the camera over and back, hide the ship and what is in the way, follow the body, slow down on the low tier only by tier rules, cut under reduced motion and when it is switched on mid-swoop. An autopilot arrival starts the landing
- [x] T050 [US2] Let the address follow in `src/universe/address.ts`: prefetch the page when the swoop starts, push it when the card opens, back or replace after take-off, one change at a time (contracts/routes.md rules 2–7); parking and returning from an open card (rules 13–18)
- [x] T051 [P] [US2] Make the plain cards reusable in `src/ui/cards/`: a heading-level setting that reaches every `CardPart` and `StackGroup` (levels in contracts/landing-dom.md), `role.tsx` split into a role panel and its list. The plain pages' HTML doesn't change (`tests/component/cards.test.tsx` and `tests/e2e/pages.spec.ts` stay green)
- [x] T052 [US2] Build the dialog `src/universe/system/card/land-card.tsx` and its styles in `app/globals.css` (contracts/landing-dom.md: layers, structure, focus loop, sizes, forced colours, short screens): C1 iris out of the destination on a laptop, C2 print-run sheet with its handle and swipe on a phone, both reversed on take-off, 250 ms fades under reduced motion; one component for both sizes, so a resize keeps scroll, role and focus
- [x] T053 [US2] Fill the cards in `src/universe/system/card/` (data-model.md › Card: `Card.destination`): sun, Earth, station, satellites, mission, asteroid, probe, comet (FR-023), from `content/index.ts` and the plain components; Next mission → (FR-025); plain view through `switchToPlain()`
- [x] T054 [P] [US2] Build the role tabs in `src/universe/system/card/role-tabs.tsx` (data-model.md › Card: `Card.role`; contracts/landing-dom.md › Role tabs) until its tests pass
- [x] T055 [P] [US2] Build Share in `src/universe/system/card/share.tsx` (data-model.md › Card: `Card.shared`) and the email "transmission" in `src/universe/system/card/transmission.tsx` (data-model.md › Card: `Card.transmission`) until their tests pass. The mail app opens straight away; the animation never delays it
- [x] T056 [US2] Connect the HUD in `src/universe/system/hud/`: E and Land start a landing; Observatory, Terminal and plain view close the card first (contracts/routes.md rules 13, 14, 17); Autopilot and Camera disabled, and Boost, the prompt and the hint hidden, from the swoop to the end of take-off (D-097); the HUD bar out of the Tab order while landed; focus after take-off; the announcements table; `data-at` and the new `data-journey` values. The Land stand-in of feature 03 goes
- [x] T057 [US2] Add the two failures to `scripts/check-size.ts` (contracts/commands.md) until T044's tests pass; check a real build: whole world near 310 KB, hero and first loads unchanged
- [x] T058 [US2] Extend `tests/e2e/a11y.spec.ts` with axe on one card of each kind at both sizes, at 200 % zoom and in forced colours (SC-010), and `tests/e2e/security.spec.ts` with a landing, Share and take-off
- [x] T059 [US2] Run the checks as in T035, then landing, cards, flight-routes, autopilot, continue, launch, failure, a11y, security and pages one at a time with `--workers=1`
- [x] T060 [US2] Review: `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only); fix in the main session

**Checkpoint**: every destination can be read without leaving the flight, and the address is right on the way in and out.

---

## Phase 5: User Story 3 - Every place has an address (P1)

**Goal**: shared links print in at the right place, and Back and Forward move between places.

**Independent test**: open each destination's address with and without 3D and with plain view remembered; walk back and forward through three destinations (quickstart 13–19, 23, 25).

### Tests first ⚠️

- [x] T061 [P] [US3] Extend `tests/unit/start-decision.test.ts` (`arrive` on landable paths and `/system` under the home page's conditions; `/dev/null`, `/colophon` and others `offer`), `tests/unit/mode-store.test.ts` (data-model.md › Arrival: `view` stays `plain` until the print-in; giving up; a failure) and `tests/unit/boot-script.test.ts` (`data-touched` on the first scroll, press or key, and nothing else on the page changes)
- [x] T062 [P] [US3] Write failing tests in `tests/unit/print-in.test.ts`: the dots' size over time from the `print` tokens, no dot at 0, everything covered at 1, growing outward; and in `tests/unit/loader.test.ts`: an arrival loads the hero's and the System's files and counts both
- [x] T063 [P] [US3] Extend `tests/component/enter-universe.test.tsx` (shown on destination pages also in universe view; counts up; a second press stops it; other pages open the hero) and `tests/component/universe-gate.test.tsx` (an arrival mounts the layer invisible with its real size; the page stays readable and not inert until the print-in). Update `tests/e2e/switching.spec.ts`: "Enter the universe" on `/about` now arrives at the sun, and on `/colophon` opens the hero
- [x] T064 [P] [US3] First keep the plain-page specs plain, or the 3D starts on them once T067 lands: a helper in `tests/e2e/support/plain.ts` that remembers plain view before the page loads, used for every page but `/` in `pages`, `seo`, `navigation`, `motion` and the page loops of `a11y` and `security`; they stay green. Then write failing browser tests in `tests/e2e/arrive.spec.ts`, laptop and phone, for contracts/routes.md rules 20–27 and "the page wins": quickstart 15–18, including that no loading screen, hero or warp ever shows, that no 3D file is asked for when it may not start (FR-035), the 8-second limit with held-back files, "Enter the universe" on a project opened from the hero's sections, and a paused flight resumed from the map page
- [x] T065 [P] [US3] Extend `tests/e2e/flight-routes.spec.ts` for rules 8–12, 28 and 29: Back and Forward across three destinations with address and title (SC-006), quick presses, steering during a flight started by Back, `/` from a card, and a project opened from the home page's sections with Back to the same spot
- [x] T066 [P] [US3] Extend `tests/e2e/failure.spec.ts`: a lost context while landed and while a shared link loads leads to that address's page with the notice, and "try again" returns there (FR-040); ten landings and take-offs leave geometries and textures as after the first (SC-009)

### Implementation

- [x] T067 [US3] Teach the start: `src/state/start-decision.ts`, `src/state/mode-store.ts` (data-model.md › Arrival: `Arrival.arrival`) and `src/plain/boot-script.ts` (`Arrival.data-touched`) until T061 passes
- [x] T068 [US3] Load for an arrival in `src/plain/universe-gate.tsx` and `src/universe/loader.ts`: the landable paths handed in from `app/layout.tsx`, both file groups, the layer mounted fixed, full size and invisible (`app/globals.css`), until T062's loader test and T063's gate tests pass
- [x] T069 [US3] Let `src/universe/universe.tsx` start with the System as its first scene, without ever building the Observatory, and swap to the System first when the hero has already shown (D-092). Add `printIn()` and `printed()` to `src/state/journey-store.ts` (data-model.md › Journey: `Journey.printedIn`). "Start from the beginning" then plays the normal return to the hero
- [x] T070 [US3] Draw S4 in `src/universe/print-in.ts` on the warp's canvas (research R9): the 3D frame copied through growing dots, over the page, from the stage driver right after `advance()`; a 250 ms fade under reduced motion; page inert, focus and announcement as in contracts/landing-dom.md once it ends
- [x] T071 [US3] Make the page win in `src/plain/universe-gate.tsx` and `src/state/mode-store.ts` (contracts/routes.md): on `data-touched`, a restored scroll position or `Arrival.deadline` (data-model.md › Arrival) before S4, stop the downloads, free the scene and offer "Enter the universe". Presses during S4 change nothing
- [x] T072 [US3] "Enter the universe" in `src/plain/enter-universe.tsx` and `src/plain/switch-view.ts` (contracts/routes.md rules 25–27): offered whenever the device can and the flight isn't showing, loads in place with a count and a way to stop, prints in at once when already loaded; "try again" in `src/ui/failure-notice.tsx` stays on the address
- [x] T073 [US3] Back and Forward in `src/universe/address.ts` (contracts/routes.md rules 8–12): the journey follows the last address asked for, by take-off, a short flight and a landing; a steered flight settles the address. Links from plain pages stay plain (rules 28, 29)
- [x] T074 [US3] Name the Observatory button "Start from the beginning" for visits that began by an address, in `src/universe/system/hud/hud.tsx` and `app/globals.css` (contracts/landing-dom.md › Focus): the full text on a laptop, the patch and "Start" on a phone, at 320 px wide too
- [x] T075 [US3] Run the checks as in T035, then arrive, flight-routes, failure, switching, loading, hero, pages, seo, navigation, motion, security and a11y one at a time with `--workers=1`. Compare Lighthouse on a project page with `main` (LCP under 2.0 s, no layout shift) — done 2026-12-24 (Lighthouse on the preview, median of 3: LCP 0.9 s, layout shift 0; `main` 0.9 s and 0.003)
- [x] T076 [US3] Review: `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only); fix in the main session
- [x] T077 [US3] Gate: push with Diego's OK and ask Diego to try landing, the cards and a shared link on the preview, on a laptop and a phone, against the two studies. Check there that S4 is smooth on the Android phone (plan › Risks)

**Checkpoint**: any address can be shared, and Back is always safe.

---

## Phase 6: User Story 4 - Know what it is before going there (P2)

**Goal**: the reticle, the label and the lit orbit on a laptop; the first tap on a phone.

**Independent test**: point at each kind of destination and at two in line; on a phone tap once, elsewhere, and twice (quickstart 20, 21).

### Tests first ⚠️

- [x] T078 [P] [US4] Write failing tests in `tests/unit/pointing.test.ts`, `tests/unit/label-place.test.ts` and `tests/unit/reticle.test.ts` for data-model.md › Pointing: the nearest for its size wins; small things in front of a planet stay reachable; Earth's disc is Contact and the ring around it Stack; the label above, else below, always inside the screen at 320 px; the reticle's size, and its stretch only near the black hole
- [x] T079 [P] [US4] Write failing browser tests in `tests/e2e/pointing.spec.ts`: on a laptop the reticle, the label with name and kind, growth and lit orbit for each kind of destination, gone while landed; on a phone the first tap, a tap elsewhere, steering, and the second tap that lands (FR-015); reduced motion without snap or growth

### Implementation

- [x] T080 [P] [US4] Implement `src/universe/logic/pointing.ts`, `src/universe/logic/label-place.ts` and `src/universe/logic/reticle.ts` (data-model.md › Pointing: `Pointing.spots`, `Pointing.target`, `Pointing.reticle`, `Pointing.label`) until T078 passes; use the target rule for clicks and taps too; a visible name still counts as its place, through `labels.ts`'s hit test
- [x] T081 [US4] Feed them each frame from `src/universe/system/scene.tsx`: project the destinations without allocating, grow the target by `pointing.grow`, light its orbit line (T029); write `data-hover` only on change
- [x] T082 [US4] Draw the reticle, the label and its leader line in `src/universe/system/hud/reticle.tsx` and `app/globals.css` (contracts/landing-dom.md › Reticle and label), moved by transforms only
- [x] T083 [US4] Two taps on a phone in `src/universe/input/press.ts` and `src/universe/system/hud/hud.tsx` (data-model.md › Pointing: `Pointing.held`): label with "Tap again to go", then fly there and land; cleared by a tap elsewhere, steering or a landing. Holding still steers. This replaces D-077's single tap; update the tests that used it
- [x] T084 [US4] Extend `tests/e2e/a11y.spec.ts` (reticle and labels hidden from assistive technology, label contrast). Run the checks as in T035, then pointing, landing, autopilot, flight and a11y one at a time with `--workers=1`
- [x] T085 [US4] Review: `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only); fix in the main session

**Checkpoint**: nobody travels blind.

---

## Phase 7: Polish & cross-cutting

- [x] T086 [P] Final reviews in parallel: `ecc:code-reviewer`, `ecc:a11y-architect` (cards, focus, arrival by address, phone sheet) and `ecc:performance-optimizer` (draw calls, allocations per frame, the System chunk, memory over landings). Report only; pnpm only; `docs/` is the source of truth; no Playwright. Fix in the main session
- [x] T087 Then `ecc:e2e-runner` to review the new specs for flakiness (report only); fix in the main session
- [x] T088 Run every quickstart scenario that no automated test covers; update `specs/004-landing-and-cards/quickstart.md` if a step changed
- [ ] T089 Diego's real-device checks (quickstart › By hand): the look against the studies, 60 fps on the laptop and 30+ fps on the Android phone at the start, at Earth and during S4, a shared link within 2.5 s, a screen reader pass
- [x] T090 With Diego's OK, the full Playwright run (`pnpm test:e2e`); fix any failure, record the results in the pull request description. **Done 2026-12-25**, one worker at low priority, CI limits: 819 passed, 70 skipped, 0 failed, 1 passed on its retry (T093), 32 minutes
- [x] T091 Run `/speckit-converge`; implement any tasks it appends
- [ ] T092 Diego approves feature 04; update the status lines in `CLAUDE.md` and `docs/README.md`; then the commit, push and pull request into `main` when Diego asks

---

## Dependencies and execution order

### Phases

- **Setup (1)**: T001, T002.
- **Foundational (2)**: needs T001. **Blocks every story.** Tests T003–T008 together; then T009–T011, T014–T016 together; T012 then T013 (both change the project card; T013 needs T011).
- **US1 (3)**: needs Phase 2. The MVP, and shippable alone.
- **US2 (4)**: needs US1 **and Diego's approval at T037**. T045 comes first, before that phase's tests and any other change to the address.
- **US3 (5)**: needs US2 (landing, cards, `address.ts`).
- **US4 (6)**: needs US2's landing. It doesn't need US3, but both change `hud.tsx`, so finish T074 first.
- **Polish (7)**: needs every story.

### Inside US1

T021 → T022 → T023–T028 together → T029 → T030 → T031–T034 → T035.

### Gates

| Gate | Blocks |
|---|---|
| T037, Diego flies the real system | US2 and everything after it |
| T045, the address move with feature 03's route tests green | T038–T044, T050, T073 |
| T077, Diego tries landing and a shared link | Polish, if Diego asks for changes |
| T089, real-device checks | T092 |
| T092, Diego approves | The pull request |

## Requirement coverage

| Requirements | Tasks |
|---|---|
| FR-001, FR-006 to FR-008 the real system and what lives where | T005, T011, T017, T019, T021–T028 |
| FR-002, FR-005 scale, Earth, colophon | T004, T007, T010, T013, T014, T024 |
| FR-003, FR-004 today's positions, two clocks | T003, T004, T009, T010, T019, T024, T025, T030 |
| FR-009, FR-010 scenery notes, the start, the ring | T017, T019, T022, T030, T033 |
| FR-011 what feature 03 built keeps working | T020, T030, T035 |
| FR-012, FR-013, FR-016 pointing | T078–T082 |
| FR-014 names near Earth | T031 |
| FR-015 click, first and second tap | T042, T049, T079, T083 |
| FR-017 range | T017, T022, T030, T049 |
| FR-018 to FR-021 landing and take-off | T038, T042, T044, T047, T049, T052, T056 |
| FR-022 to FR-025 the cards | T041, T043, T051–T055 |
| FR-026 /dev/null | T008, T016, T019, T034 |
| FR-027, FR-028 instruments, plain pages | T006, T012, T013 |
| FR-029, FR-030 address on landing and take-off | T040, T044, T048, T050 |
| FR-031 Back and Forward | T065, T073 |
| FR-032 to FR-035 shared links, "Enter the universe" | T061–T065, T067–T074 |
| FR-036 reduced motion | T038, T042, T049, T052, T070, T079 |
| FR-037, FR-038 focus, accessibility | T041–T043, T052, T054, T056, T058, T070, T084 |
| FR-039 to FR-041 budgets, cleanup, failure, privacy | T018, T019, T034, T046, T057, T058, T066, T089 |
| FR-042, FR-043 tests | Every "Tests first" block; T002 for the date |
| SC-001, SC-002, SC-007 | T003, T017, T018, T019, T089 |
| SC-003, SC-004, SC-006 | T042, T043, T065 |
| SC-005, SC-008, SC-009 | T057, T064, T066, T089 |
| SC-010, SC-011, SC-012 | T037, T042, T058, T064, T077, T079, T089 |

## Parallel examples

```text
Foundational tests: T003–T008 together
Foundational code:  T009, T010, T011, T014, T015, T016 together; T012, then T013
US1 tests:          T017–T020 together
US1 objects:        T023–T028 together (one file each)
US2 tests:          T038–T043 together, after T045
US2 parts:          T047, T048, T051 together; T054, T055 together after T052
US3 tests:          T061–T066 together
US4 tests:          T078, T079 together
```

Builder agents: at most two, only for [P] tasks in different folders. Only one agent runs tests at a time.

## Implementation strategy

1. **MVP = Phases 1–3.** The real system flies, Land opens plain pages. Stop at T037 for Diego.
2. **Then US2**, so places can be read in flight.
3. **Then US3**, so they can be shared. Stop at T077 for Diego.
4. **Then US4** (P2), then the polish.
5. Each phase ends with its tests passing and its reviews done, so the work can stop safely after any of them.

## Effort level

From `docs/engineering/sdd-workflow.md`:

| Tasks | Effort |
|---|---|
| Most tasks | `high` |
| **T015, T024** (paint grids in the toon material, and Earth) | `xhigh`, for those tasks only |
| **T030** (the new world under the flight, the cameras and the autopilot) | `xhigh`, for that task only |
| **T047, T049** (the landing camera: sides, what is in the way, moving bodies) | `xhigh`, for those tasks only |
| **T050, T073** (the address rules on the way in and out, and Back and Forward) | `xhigh`, for those tasks only |
| **T068–T071** (the invisible mount, S4, and the page winning) | `xhigh`, for those tasks only |

## Phase 8: Convergence

- [x] T093 Drop the check that "Enter the universe" doesn't exist from tests/e2e/navigation.spec.ts: the button has existed since feature 02, so the test passed only by timing, per FR-034 (contradicts)
- [x] T094 Say in specs/004-landing-and-cards/contracts/routes.md what rules 15 and 25 do since the final reviews: a flight to the next mission ends before `/dev/null` opens, and the view choice is written when S4 starts, per FR-026 and FR-034 (contradicts)
