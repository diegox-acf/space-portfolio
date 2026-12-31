# Tasks: Easter egg: Planet 404

**Input**: design documents in `specs/011-easter-egg/` (spec and plan approved 2026-12-31, D-151 to D-157)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: required (constitution IX). Pure logic is written test-first. Browser specs run with one worker, only the ones a task names, and never beside the unit tests.

**Format**: `- [ ] T### [P?] [US#?] Description with file path`. `[P]` = different files, no dependency on an unfinished task.

**Rules for every task**: pnpm only; `docs/` wins over this file; colours and timings only from tokens; 3D code follows the `r3f-scene` skill; the looks come from `docs/explorations/space-planet-404-study.html` with its values, for L3, G2, P3, B3, H2 and N1 only. The planet never enters `destinationList` (research R6). The terminal and plain pages never import `src/universe/`.

---

## Phase 1: Setup

- [ ] T001 Record today's state from a fresh build, outside the repo: the output of `pnpm check:size` for T026 and T046; pictures of the flight's bar, the sky's bar, a probe's card and `/nope`, laptop and phone, for T027 and T037
- [ ] T002 [P] Add the group `planet404` and `touch.lamp` to `tokens/motion.json` (data-model.md › Tokens: `planet404.beats`, `planet404.hold`, `planet404.grace` and the rest), run `pnpm tokens`, and test in `tests/unit/tokens.test.ts` that the beats read 4 · 0 · 4, take about 11 s and never flash more than three times in any second (FR-002)

## Phase 2: Foundational

**Purpose**: the planet as data, before anything shows it. **Blocks all stories.**

- [ ] T003 [P] Write failing tests in `tests/unit/planet-404.test.ts`, then `src/lib/planet-404.ts`: the id, the names, the patches of colour on the sphere and their flat projection, and the words of the card (contracts/planet.md › The card), shared by card, page and terminal (research R10)
- [ ] T004 [P] Write failing tests in `tests/unit/found-404.test.ts`, then `src/state/found-404.ts` (data-model.md `Found.key`): `isFound`, `find` true only the first time, another tab, blocked storage, any other stored value (FR-012)
- [ ] T005 [P] Write failing tests in `tests/unit/content-schema.test.ts` and `tests/unit/content-check.test.ts`, then data-model.md `Extra.signal` in `content/schema.ts`, rule V14 in `content/check.ts` and the mark on `extra-4` in `content/extras.ts` (data-model.md › Content)
- [ ] T006 The hint (FR-005), tests first in `tests/component/cards.test.tsx` and `tests/component/terminal-text.test.tsx`: its sentence in `src/lib/labels.ts`, shown in the full form of `src/ui/cards/extra.tsx` and printed by `src/terminal/place-text.ts`. Needs T005
- [ ] T007 Write failing tests in `tests/unit/world.test.ts`, `tests/unit/places.test.ts` and `tests/unit/scale.test.ts`, then `planet404` in `src/universe/system/layout.ts` (data-model.md `Planet.longitude`, `Planet.au`, `Planet.radius`, `Planet.edge`), the planet as a place of its own beside the destinations in `src/universe/logic/world.ts` and `src/universe/logic/places.ts`, and the marked extra at the fourth probe. The test "Planet 404 is never a destination" stays; `tests/unit/destinations.test.ts`, `tests/unit/site-map.test.ts` and `tests/unit/seo.test.ts` get the same check for the map and the sitemap (FR-013)
- [ ] T008 Write failing tests in `tests/unit/journey-store.test.ts`, then `outside`, `passed`, `inside` and the landing that isn't remembered in `src/state/journey-store.ts` (data-model.md `Journey.outside`, without `printLost` and `flyHome`, which are T029): every row and rule, `null` after the hero, the sky, the void and a reset, kept while parked

**Checkpoint**: the site is unchanged, except for one sentence on one probe's card.

## Phase 3: User Story 1 - Find the planet nobody has found (P1) 🎯 MVP

**Goal**: the lamp, the way through, the planet, its card and the patch.
**Independent test**: quickstart 1 to 10, 17 and 18.

- [ ] T009 [US1] `stepFlight` takes a centre for its edges in `src/universe/logic/flight.ts`, tests first in `tests/unit/flight.test.ts`; nothing changes without one
- [ ] T010 [US1] Write failing tests in `tests/unit/heliopause.test.ts`, then `src/universe/logic/heliopause.ts` (contracts/way-through.md, W1 to W5 and › The ship): 36 directions with and without boost (SC-001), at 30, 60 and 120 frames a second; drifting; turning away after two seconds; one tap of a key while counting; a second without thrust, and more than one (W3a); data-model.md `Way.held`, `Way.idle`, `Way.since`; the pull; the edge around the planet and the way back in
- [ ] T011 [P] [US1] Write failing tests in `tests/unit/system-budget.test.ts`, then `src/universe/system/planet-404.ts`: sphere with its paint grid, flag with "404" as a paint grid, one ink hull, the lamp with its rhythm, its size, its fade by distance and its dotted ring (research R4, R10). At most 5 objects and 2,500 triangles
- [ ] T012 [US1] Add it to `src/universe/system/assemble.ts` (research R3): inside, only the lamp is drawn; outside, the planet comes and the station, satellites and craft go. At most 80 objects and 140k triangles drawn at once, on both sides and with eight missions, in `tests/unit/system-budget.test.ts`
- [ ] T013 [US1] Wire the way through into `src/universe/system/scene.tsx`: the count in free flight, `passed()` and `inside()` also for autopilot flights, the time standing still with the flight, the prompt and the label only outside, no pointing at the lamp (FR-001). The lamp at the picture's border under the top-down camera (contracts/way-through.md › What shows)
- [ ] T014 [US1] Write failing tests in `tests/unit/warp.test.ts`, then `stretch` in `src/universe/warp/painter.ts` and its driver in `src/universe/universe.tsx` (research R5): streaks only, from the lamp's place; the fade with reduced motion (FR-023)
- [ ] T015 [US1] Write failing tests in `tests/component/leaving.test.tsx`, then `src/universe/system/hud/leaving.tsx` and its styles in `app/globals.css`: the words, the nine dots, both gone when the course is lost, "Leaving the heliopause" announced once per passage (FR-004)
- [ ] T016 [US1] Write failing tests in `tests/unit/address.test.ts`, then the planet in `src/universe/logic/address.ts` and `src/universe/address.ts` (contracts/planet.md, P1 to P3 and P7): landed there counts as free flight (FR-009)
- [ ] T017 [P] [US1] Write failing tests in `tests/component/planet-404-art.test.tsx`, then the flat drawing in `src/ui/planet-404.tsx` and the patch in `src/ui/patch-404.tsx` (B3), numerals as paths
- [ ] T018 [US1] The two files, tests first in `tests/unit/patch-files.test.ts`: `app/planet-404-patch.svg/route.ts` and `app/planet-404-patch.png/route.tsx` (research R11), not in the sitemap (FR-010). Needs T017
- [ ] T019 [US1] Write failing tests in `tests/component/land-card.test.tsx`, then `src/universe/system/card/lost-found.tsx` with `contents.tsx` and `land-card.tsx` in the same folder (contracts/planet.md › The card): every fact, none at all, both downloads, the command, Take off alone in the footer; `find()` and its announcement the first time only (FR-008, FR-011)
- [ ] T020 [US1] The patch in the corner (H2), tests first in `tests/component/flight-controls.test.tsx` and `tests/component/sky-hud.test.tsx`: `src/universe/system/hud/hud.tsx` and `src/universe/sky/hud.tsx`; the button's name and action stay; plain pages, the loading screen and About keep the mission patch
- [ ] T021 [US1] "Off the map" in the autopilot's list, once found, tests first in `tests/component/autopilot-menu.test.tsx`: `src/universe/system/hud/autopilot.tsx` and `src/universe/logic/autopilot.ts`; no trace in the DOM before
- [ ] T022 [US1] `tests/e2e/planet-404.spec.ts` for the rows of quickstart 1 to 10 and 17 marked A, laptop and phone: the edge elsewhere, through by keys and by finger, the terminal in between, past the planet and back, the card, both downloads, address and history throughout, a reload, blocked storage; axe on the card and the corner, also at 400 % zoom
- [ ] T023 [US1] Run the specs this touches: `tests/e2e/{flight,landing,cards,autopilot,pointing,real-system,void-trip,void-edges,cameras,sky,sound,launch,cursor-launch,continue}.spec.ts`; fix what broke
- [ ] T024 [US1] Measure beyond the edge: frame rate, draw calls and triangles against the plan's goals, laptop and an emulated phone
- [ ] T025 [US1] Reviews in parallel (TypeScript, React), fixes, all unit and component tests, commit
- [ ] T026 [US1] Compare the sizes with T001: hero files + < 1 KB, every plain page + < 0.5 KB (FR-025). Move code to the system's files if needed
- [ ] T027 [US1] Look at it: lamp in all three cameras, passage, planet, card, corner and autopilot entry, laptop and phone, against the study and T001
- [ ] T028 [US1] **Gate: Diego on the preview** (pushed with Diego's OK), laptop and phone: first the search with only the probe's hint (SC-008), then the lamp under each camera, the feel of the edge, the planet and the card, the time from Earth (SC-002). Changes before phase 4

**Checkpoint**: the easter egg works, by flight.

## Phase 4: User Story 2 - Lost in space (P2)

**Goal**: a wrong address shows the planet, plain and in 3D, with a way home.
**Independent test**: quickstart 11 to 15 and 17.

- [ ] T029 [US2] Write failing tests in `tests/unit/journey-store.test.ts` and `tests/unit/autopilot.test.ts`, then `printLost`, `flyHome` and the target `home` in `src/state/journey-store.ts` and `src/universe/logic/autopilot.ts` (data-model.md `Journey.autopilot.target`, `Journey.outside`): ends beside Earth in free flight; while lost the planet can't be landed on by flying up to it (FR-021)
- [ ] T030 [US2] Write failing tests in `tests/unit/finalize-export.test.ts`, then the page as a route: `app/lost/page.tsx`, saved as `404.html` by `scripts/finalize-export.ts` (contracts/not-found.md › The export); `app/not-found.tsx` shows the same component
- [ ] T031 [US2] **First of the browser tests**, `tests/e2e/not-found.spec.ts`: from a wrong address, a link and then Back never reload the document, and neither does the address replaced by `/system` first (research R8). It must pass before T033
- [ ] T032 [US2] The poster (N1) in `src/ui/lost-page.tsx` with its styles in `app/globals.css`: the words, the links, the planet from `src/ui/planet-404.tsx` cut off by the page, the whole flag under the header, `data-lost` on the frame. Tests first in `tests/component/lost-page.test.tsx`
- [ ] T033 [US2] Write failing tests in `tests/unit/start-decision.test.ts`, `tests/component/universe-gate.test.tsx` and `tests/component/enter-universe.test.tsx`, then N1 to N5: `src/state/start-decision.ts`, `src/plain/universe-gate.tsx`, `src/plain/enter-universe.tsx` and the print-in in `src/universe/universe.tsx`; a page of this site as the referrer stays plain
- [ ] T034 [US2] Write failing tests in `tests/component/lost-box.test.tsx`, then `src/universe/system/hud/lost-box.tsx`, used by `hud.tsx` in the same folder (contracts/not-found.md › The scene): the box, Esc with nothing open, the announcement, no prompt and no label, the box again after steering away
- [ ] T035 [US2] Write failing tests in `tests/unit/address.test.ts`, then N6 to N12 in `src/universe/logic/address.ts` and `src/universe/address.ts`: the wrong address is replaced once, a landing adds one entry, Back to it parks the flight
- [ ] T036 [US2] Quickstart 11 to 15 and 17 in `tests/e2e/not-found.spec.ts`, laptop and phone: ten made-up addresses with and without scripting (SC-005), axe on the page and the scene, 400 % zoom; then run `tests/e2e/{pages,a11y,security,seo,arrive,switching,failure,flight-routes}.spec.ts`, where `/nope` stays plain today, and fix what broke
- [ ] T037 [US2] Look at the page and the scene, laptop and phone, also with wide fonts, against the study and T001; measure the page's largest text on a slowed phone (SC-006)
- [ ] T038 [US2] Reviews in parallel (TypeScript, React), fixes, all unit and component tests, commit
- [ ] T039 [US2] **Gate: Diego looks at the poster and the scene on the preview** (pushed with Diego's OK), and flies home

**Checkpoint**: every wrong address leads somewhere.

## Phase 5: User Story 3 - The hidden folder entry (P3)

**Goal**: the terminal knows the planet, and keeps it to itself.
**Independent test**: quickstart 9 and 16.

- [ ] T040 [US3] Write failing tests in `tests/unit/terminal-tree.test.ts` and `tests/unit/terminal-commands.test.ts`, then `ls -a`, `cat`, `open`, `cd` and `whoami --really` in `src/terminal/tree.ts` and `src/terminal/commands.ts`, every row of contracts/terminal.md, before and after it is found
- [ ] T041 [US3] The card's text in `src/terminal/place-text.ts`, compared with the card in `tests/component/terminal-text.test.tsx`; `cat` marks the planet found and announces it once, also over a plain page (FR-016)
- [ ] T042 [P] [US3] Write failing tests in `tests/unit/terminal-complete.test.ts` and `tests/unit/terminal-chips.test.ts`, then Tab in `src/terminal/complete.ts` and the suggestion in `src/terminal/chips.ts`: nothing before it is found
- [ ] T043 [US3] Write failing tests in `tests/unit/terminal-port.test.ts`, then the trip in `src/universe/terminal-port.ts` (FR-015): from the hero, the sky, the flight, the black hole's side, another card and while lost; on a plain page the terminal says so
- [ ] T044 [US3] Quickstart 9 and 16 in `tests/e2e/planet-404.spec.ts`, laptop and phone, and the search for any trace before it is found (SC-003); then run `tests/e2e/{terminal,terminal-phone,terminal-travel}.spec.ts` and fix what broke
- [ ] T045 [US3] Reviews in parallel (TypeScript, React), fixes, all unit and component tests, commit

**Checkpoint**: everyone can reach the facts, without 3D too.

## Phase 6: Finish

- [ ] T046 Measure: `pnpm check:size` against T001 (FR-025); frame rate beyond the edge again; no request or address contains anything about the find (SC-004)
- [ ] T047 Final reviews in parallel (code, accessibility, performance), fixes, then the browser tests' own review; commit
- [ ] T048 Docs: rule 24 in `specs/004-landing-and-cards/contracts/routes.md`, the acceptance list in `docs/features/11-easter-egg.md`, the content rules V1–V14 and the status in `CLAUDE.md`, the status in `docs/README.md`
- [ ] T049 `/speckit-converge`
- [ ] T050 The full browser run, on GitHub with the pull request (D-122), and Lighthouse on the preview against the live site, `/nope` included; push and pull request with Diego's OK
- [ ] T051 Diego's approval of the feature

## Dependencies

- Setup → Foundational → US1 → gate T028 → US2 → gate T039 → US3 → Finish.
- Foundational: T003, T004 and T005 are independent; T006 needs T003 and T005; T007 needs T003 and T005; T008 needs T003.
- US1: T010 needs T002 and T009; T012 needs T011; T013 needs T008, T010 and T012; T014 and T015 need T013; T016 needs T008; T018 and T019 need T017; T020 needs T004 and T017; T021 needs T004 and T007; T022 to T027 need everything before them.
- US2: T031 needs T030; T032 needs T017 and T030; T033 needs T029 and T031; T034 and T035 need T029; T036 to T038 need everything before them.
- US3 needs US1 only: T041 needs T040 and T019; T043 needs T008 and T013. "While lost" in T043 needs US2.
- **MVP**: US1. It can go live alone if `cat .planet-404` (T040, T041) comes along: without it the facts exist only in 3D (constitution I).

**In parallel**: T002 beside T001; T003, T004 and T005; T011 beside T009 and T010; T017 beside T013 to T016; T042 beside T041.

## Coverage

| Requirements | Tasks |
|---|---|
| FR-001 | T007, T011, T013, T027 |
| FR-002 | T002, T011 |
| FR-003 | T010, T013, T022 |
| FR-004 | T014, T015, T022 |
| FR-005 | T005, T006, T007 |
| FR-006 | T003, T011, T012, T027 |
| FR-007 | T013, T022 |
| FR-008 | T019, T022 |
| FR-009 | T008, T016, T022 |
| FR-010 | T017, T018, T022 |
| FR-011 | T019, T020, T021, T041 |
| FR-012 | T004, T022, T046 |
| FR-013 | T007, T021, T042, T044 |
| FR-014, FR-017 | T040, T044 |
| FR-015 | T040, T043, T044 |
| FR-016 | T040, T041, T044 |
| FR-018 | T030, T036 |
| FR-019 | T032, T036, T037 |
| FR-020 | T033, T034, T036 |
| FR-021 | T029, T034, T036 |
| FR-022 | T011, T022, T028 |
| FR-023 | T011, T014, T022 |
| FR-024 | T022, T036, T044, T047 |
| FR-025 | T024, T026, T046 |

| Success criteria | Tasks |
|---|---|
| SC-001 | T010 |
| SC-002, SC-008 | T028 |
| SC-003 | T007, T044 |
| SC-004 | T020, T022, T046 |
| SC-005 | T036 |
| SC-006 | T037, T050 |
| SC-007 | T022, T036, T047 |
