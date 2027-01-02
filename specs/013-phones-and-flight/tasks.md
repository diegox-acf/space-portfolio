# Tasks: Phones and flight

**Input**: design documents in `specs/013-phones-and-flight/` (spec and plan approved 2027-01-02, D-171 to D-184)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: required (constitution IX). Pure logic is written test-first. Browser specs run with one worker, only the ones a task names, and never beside the unit tests.

**Format**: `- [ ] T### [P?] [US#?] Description with file path`. `[P]` = different files, no dependency on an unfinished task.

**Rules for every task**: pnpm only; `docs/` wins over this file; colours, sizes and timings only from tokens; 3D code follows the `r3f-scene` skill; the looks come from `docs/explorations/space-phone-study.html` with its values, for M1, H2, J1, T1, B1, A1, S1, N1, K2 and L2 only. "Phone" means that the main pointer is a finger. Plain pages never import `src/universe/`.

---

## Phase 1: Setup

- [ ] T001 Record today's state from a fresh build, outside the repo: the output of `pnpm check:size` for T019 and T066; pictures of the landing page, the flight, an open card and the sky at 360 × 640, 568 × 320 and laptop size, for T020, T032 and T063
- [ ] T002 [P] Add the sizes `stick`, `thumb` and `width.menu` to `tokens/layout.json` and the groups `knob` and `trap.out` to `tokens/motion.json` (data-model.md › Tokens), run `pnpm tokens`, and check them in `tests/unit/tokens.test.ts`. The `planet404` numbers change in T041

## Phase 2: Foundational

**Purpose**: what several stories stand on. **Blocks all stories.**

- [ ] T003 [P] Write failing tests in `tests/unit/flight.test.ts`, then `most` in `src/universe/logic/flight.ts` (data-model.md `FlightInput.most`): a light push stays slow also after five seconds (research R4); with 1 nothing changes, with and without Boost
- [ ] T004 [P] One way to press Terminal, plain view and Camera in browser tests: `tests/e2e/support/menu.ts` with `choose(page, entry)`, which presses today's buttons. Use it in `tests/e2e/support/{flight,terminal,plain}.ts` and in the specs that press those buttons themselves (`cursor-space`, `hero`, `security`, `sky`, `sky-routes`, `sound`, `switching`, `terminal-travel`). Run `tests/e2e/{switching,terminal-travel}.spec.ts` to show that nothing changed
- [ ] T005 [P] The limit of 280 KB for the hero's files (D-184), tests first in `tests/unit/check-size.test.ts`, then `scripts/check-size.ts`: the build fails above it, and the line names both numbers

**Checkpoint**: the site is unchanged.

## Phase 3: User Story 1 - One menu, and room for the picture (P1) 🎯 MVP

**Goal**: one round button on three screens, bars of one row.
**Independent test**: quickstart 1 to 4 and 20.

- [ ] T006 [US1] Write failing tests in `tests/component/menu.test.tsx`, then `src/universe/menu/menu.tsx` and `src/universe/menu/menu.css` (contracts/menu.md, ME1, ME4 to ME12; data-model.md `Menu.open`): name and state, focus in and back, Esc before everybody else, the press beside it that does nothing else, closing when the journey, the page, the terminal or the universe changes, no sliding with reduced motion (FR-030)
- [ ] T007 [US1] Write failing tests in `tests/component/menu.test.tsx`, then the shared entries in `src/universe/menu/entries.tsx` (contracts/menu.md › Entries, FR-003): Terminal, Plain view, the links, "Always reduce motion" and "Ship cursor"; which ones each screen and pointer gets, and in which order. The pause and the keyboard switch join in T051 and T054
- [ ] T008 [US1] The landing page, tests first in `tests/component/hero.test.tsx` and `tests/component/mute-button.test.tsx`: `src/universe/overlay/hero-corner.tsx` with speaker and menu, in the slot of `app/page.tsx` that holds the speaker today and mounted by `src/universe/universe.tsx`; Terminal and plain view leave `src/plain/home/hero-actions.tsx`; Launch and Continue flight side by side on a phone in `app/globals.css` (FR-005)
- [ ] T009 [US1] The flight, tests first in `tests/component/flight-controls.test.tsx`, `tests/component/lost-box.test.tsx` and `tests/component/terminal-host.test.tsx`: patch, Autopilot, speaker and menu in `src/universe/system/hud/hud.tsx`; Camera as an entry with the view's name, announced (ME8); only one panel at a time with `hud/autopilot.tsx`; the controls let go while it is open (ME11); `hud/quiet-flight.ts` counts the menu; the ship cursor finds its buttons and rests over the menu in `src/cursor/look.ts`, with `tests/unit/cursor-look.test.ts`
- [ ] T010 [US1] The sky, tests first in `tests/component/sky-hud.test.tsx` and `tests/component/location-button.test.tsx`: the bar in `src/universe/sky/hud.tsx`; arrows, Constellations and Skills as entries; caption, compass and the round location button in `src/universe/sky/strip.tsx` and `sky.css` (FR-009); the strip's heights in `src/universe/sky/lens.ts`, with `tests/unit/sky-lens.test.ts`. The plain `/sky` page keeps its worded button
- [ ] T011 [US1] With a card open (ME13 to ME15, D-180), tests first in `tests/component/land-card.test.tsx` and `tests/component/menu.test.tsx`: `src/universe/system/card/land-card.tsx` without `aria-modal`, Tab from the card to the menu and back both ways, the menu above the card, Camera disabled, Esc first for the menu, the rest of the bar unreachable
- [ ] T012 [US1] Take out `src/universe/system/hud/settings.tsx`, `src/universe/sound/sound-switch.tsx`, the camera button in `hud/controls.tsx` and their styles in `app/globals.css`, with `tests/component/flight-settings.test.tsx`; what it proved and still holds moves to `tests/component/menu.test.tsx`
- [ ] T013 [US1] Write failing tests in `tests/component/menu.test.tsx`, then the bar without sound (the menu takes the speaker's place) and with "Start" beside the patch, in the three bars' files
- [ ] T014 [US1] `choose()` in `tests/e2e/support/menu.ts` now goes through the menu
- [ ] T015 [US1] `tests/e2e/menu.spec.ts` for quickstart 1 to 4 and 20, laptop and phone: one row and nothing overlapping at 360 × 640, 320 × 568 and 568 × 320 (SC-001); every entry in two presses (SC-002); closing in all ways, also over a planet; a card, Tab and back; axe with the menu open and closed, also at 400 % zoom (SC-008)
- [ ] T016 [US1] Run the specs this touches: `tests/e2e/{hero,loading,switching,security,cameras,cursor-space,landing,cards,autopilot,buttons,terminal,terminal-travel}.spec.ts`; fix what broke
- [ ] T017 [US1] And the sky's and the sound's: `tests/e2e/{sky,sky-look,sky-routes,sky-words,sound,planet-404,not-found,void-trip,a11y}.spec.ts`; fix what broke
- [ ] T018 [US1] Reviews in parallel (TypeScript, React), fixes, all unit and component tests, commit
- [ ] T019 [US1] Compare the sizes with T001: the hero's files at most 280 KB, every plain page at most 0.5 KB more
- [ ] T020 [US1] Look at it: the three screens with the menu open and closed, laptop and phone, against the study and T001

**Checkpoint**: everything is where it will stay; steering is as before.

## Phase 4: User Story 2 - Fly with two thumbs (P1)

**Goal**: joystick left, Boost and Land right.
**Independent test**: quickstart 5 to 9.

- [ ] T021 [P] [US2] Write failing tests in `tests/unit/knob.test.ts`, then `src/universe/logic/knob.ts` (contracts/flying.md, FL1 to FL4; data-model.md `Controls.knob`): a finger's place to the knob, its reach and dead zone; the knob, the camera's turn and the heading to thrust, turn and `FlightInput.most`; eight directions within 15° after two seconds, in three cameras, at 30, 60 and 120 frames a second (SC-003)
- [ ] T022 [US2] Write failing tests in `tests/component/joystick.test.tsx`, then `src/universe/system/hud/joystick.tsx` with its styles in `app/globals.css` (J1, FL1, FL5 to FL7): one finger, held outside the ring too, a cancelled touch, no React while it moves, keys and screen readers don't meet it
- [ ] T023 [US2] Wire it into `src/universe/system/runtime.ts` and `src/universe/system/scene.tsx`: `Controls.knob` and `Controls.push` (data-model.md `Controls.push`) replace the Boost flag; Boost from the button alone flies straight ahead, Shift alone doesn't (research R4); knob and Boost end an autopilot flight (FL6)
- [ ] T024 [US2] Boost and Land on a phone (B1, FL8 to FL11), tests first in `tests/component/flight-controls.test.tsx` and `tests/component/land-prompt.test.tsx`: `hud/controls.tsx`, `hud/land-prompt.tsx` with the name's pill, the warp offer in Land's place (FR-018), styles in `app/globals.css`
- [ ] T025 [US2] Write failing tests in `tests/unit/press.test.ts`, then no steering by a held finger where the main pointer is one, in `src/universe/input/press.ts` and `hud/hud.tsx` (FL12, FR-015); a laptop's touch screen and mouse hold as before
- [ ] T026 [US2] Everything lets go (FL13), tests first in `tests/component/joystick.test.tsx`: landing, pause, menu, terminal, hidden tab, a turned phone; a finger still down counts only after it was lifted
- [ ] T027 [US2] The first flight (FL15, FL16), tests first in `tests/unit/journey-store.test.ts` and `tests/component/flight-controls.test.tsx`: the list closed on a phone in `src/state/journey-store.ts`, the hint in `hud/controls.tsx` until the first touch of a control; the words that still say "hold the sky" in `hud/hud.tsx` and `src/universe/universe.tsx`
- [ ] T028 [US2] Places at the bottom of a phone (contracts/flying.md › Places on the screen): note, hint, warning, "leaving the heliopause…" and the box of Lost in space in `app/globals.css` and `src/universe/system/planet-404.css`, with the safe area (research R5)
- [ ] T029 [US2] A knob in `tests/e2e/support/touch.ts`, and `tests/e2e/joystick.spec.ts` for quickstart 5 to 8 on the phone project: three cameras, a little and fully, two fingers, letting go, taps, the hint, a landing by joystick, nothing overlapping at the sizes of T015, axe
- [ ] T030 [US2] Run the specs this touches: `tests/e2e/{flight,pointing,landing,autopilot,launch,void-trap,void-edges,planet-404,not-found,hero}.spec.ts`; holds on the sky become pushes of the knob; fix what broke
- [ ] T031 [US2] Reviews in parallel (TypeScript, React), fixes, all unit and component tests, commit
- [ ] T032 [US2] Look at it: upright and sideways, near a place and far from one, in all cameras, against the study; frame rate on an emulated phone against T001
- [ ] T033 [US2] **Gate: Diego on the preview** (pushed with Diego's OK), on the iPhone: the joystick's feel, Boost and Land with two thumbs, the distance to the home bar and the corners, the menu; Earth to another planet in under 60 seconds (SC-004). Changes before phase 5

**Checkpoint**: a phone flies with two thumbs.

## Phase 5: User Story 3 - The landing page is only the picture (P2)

**Goal**: no text below the 3D, and section addresses that still work.
**Independent test**: quickstart 10 to 12.

- [ ] T034 [P] [US3] Write failing tests in `tests/component/home-sections.test.tsx` and `tests/unit/boot-script.test.ts`, then `src/lib/home-sections.ts` with the names (data-model.md › Section names), used by `src/plain/home/sections.tsx` and the script in `src/plain/boot-script.ts` (LP3, LP4): plain before the first paint for a known name only
- [ ] T035 [US3] Write failing tests in `tests/unit/start-decision.test.ts`, `tests/unit/mode-store.test.ts` and `tests/component/universe-gate.test.tsx`, then `section` in `src/state/start-decision.ts`, `readHere()` in `src/state/mode-store.ts` (data-model.md › View) and both in `src/plain/universe-gate.tsx` (LP3 to LP9): from every status, nothing stored, the scroll and the focus on the heading
- [ ] T036 [US3] **First of this story's browser tests**, `tests/e2e/sections.spec.ts`: a link of the site to `/#projects` while the universe is loaded already has its section in the address when the page changes (research R3). Written before T035; T035 is done when it passes
- [ ] T037 [US3] Hide sections and footer in the 3D view in `app/globals.css` (LP1, LP2, FR-010); Launch's fallback in `src/plain/home/hero-actions.tsx` stays for the plain page
- [ ] T038 [US3] Quickstart 10 to 12 in `tests/e2e/sections.spec.ts`, laptop and phone: wheel, finger and space bar; known, old and unknown addresses with both remembered views and without JavaScript; after a failed start; the accessibility tree without the sections. Then run `tests/e2e/{hero,switching,failure,flight-routes,cursor,sound,a11y,navigation,pages,seo}.spec.ts` and fix what broke: what they scroll to moves to the plain view
- [ ] T039 [US3] Reviews in parallel (TypeScript, React), fixes, all unit and component tests, commit

**Checkpoint**: the landing page is one picture.

## Phase 6: User Story 4 - A fair chance at the edges (P2)

**Goal**: Boost breaks out; 20° is enough.
**Independent test**: quickstart 13 and 14.

- [ ] T040 [P] [US4] Write failing tests in `tests/unit/trap.test.ts`, then `src/universe/logic/break-free.ts` (contracts/edges.md, ED3 to ED5): 100 falls, a press at moments from the first to the last, all out within two seconds, the nose outward; 100 without a press fall in (SC-005); at 30, 60 and 120 frames a second
- [ ] T041 [P] [US4] Write failing tests in `tests/unit/heliopause.test.ts`, then the wider way in `src/universe/logic/heliopause.ts` and the `planet404` numbers in `tokens/motion.json` (ED10 to ED14; data-model.md `Way.turned`): courses from 0° to 30°, 36 directions at the first try, a knob held beside the lamp, turning away, 40 seconds with nobody steering (SC-006, D-182). The old test that only one direction gets through changes with D-176
- [ ] T042 [US4] Write failing tests in `tests/unit/journey-store.test.ts`, then `breakFree()` and `broke()` in `src/state/journey-store.ts` (data-model.md `Fall.breaking`): only while falling, and ended by everything that ends a fall
- [ ] T043 [US4] Write failing tests in `tests/component/void-trap.test.tsx`, then the press and the words: a new press of Shift or the button in `hud/hud.tsx` and `hud/controls.tsx` (ED1, ED2), the warning in `hud/void-notices.tsx`, "Free again." announced; `hud/quiet-flight.ts` counts the way out as not quiet. Needs T042
- [ ] T044 [US4] The way out in `src/universe/system/scene.tsx` (ED3 to ED9): the ship driven by `break-free.ts`, its stretch going, the autopilot taking over, pauses; the trap's sound ends in `src/audio/director.ts`, tests first in `tests/unit/sound-director.test.ts`
- [ ] T045 [US4] Quickstart 13 and 14 in `tests/e2e/void-trap.spec.ts` and `tests/e2e/planet-404.spec.ts`, by keys and by joystick; then run `tests/e2e/{void-edges,void-trip,void-feed,sound}.spec.ts` and fix what broke
- [ ] T046 [US4] Reviews in parallel (TypeScript, React), fixes, all unit and component tests, commit

**Checkpoint**: nobody is stuck any more.

## Phase 7: User Story 5 - Make it stand still (P2)

**Goal**: a switch that stops all that moves by itself.
**Independent test**: quickstart 15 and 16.

- [ ] T047 [P] [US5] Write failing tests in `tests/unit/still.test.ts`, then `src/state/still.ts` (data-model.md › Still): on, off, another tab, blocked storage, any other stored value, `data-still`
- [ ] T048 [US5] The landing page on the second clock (contracts/still.md), tests first in `tests/unit/tagline-type.test.ts`, `tests/unit/loop.test.ts` and `tests/unit/stage-driver.test.ts`: `src/universe/universe.tsx`, `src/universe/overlay/tagline-type.ts`, `src/universe/observatory/scene.ts`: name whole, one whole phrase, disk, drift and asteroid; the pointer still moves the hill; no letters heard. Needs T047
- [ ] T049 [US5] The flight on the second clock, tests first in `tests/unit/clocks.test.ts`, `tests/unit/comet.test.ts`, `tests/unit/aside.test.ts` and `tests/unit/landing.test.ts`: `flow` in `src/universe/system/{scene.tsx,assemble.ts,body.ts}` and every body that moves by itself (`belts`, `black-hole`, `comet`, `craft`, `station`, `planet-404`, `void-words`), the newest ring, the flame at rest, the camera's slow circle; stepping aside and landings in real time. Needs T047
- [ ] T050 [US5] The sky, tests first in `tests/unit/sky-gate.test.ts` and `tests/unit/sky-view.test.ts`: twinkling and the real turn in `src/universe/sky/index.ts`, catching up when the visitor turns it or ends the pause (D-183). Needs T047
- [ ] T051 [US5] "Pause moving details" in `src/universe/menu/still-switch.tsx` and `entries.tsx`, on all three screens, tests first in `tests/component/menu.test.tsx`; the ✦'s glow in `app/globals.css`. Needs T047
- [ ] T052 [US5] `tests/e2e/still.spec.ts` for quickstart 15, laptop and phone: two pictures ten seconds apart of each screen, beside the black hole with a card open, and at Planet 404 (SC-007); launch and landing still move; a reload; then run `tests/e2e/{hero,motion,real-system,now-comet,sky-look,void-feed}.spec.ts` and fix what broke
- [ ] T053 [US5] Reviews in parallel (TypeScript, React), fixes, all unit and component tests, commit; look at quickstart 16

**Checkpoint**: the site can be quiet.

## Phase 8: User Story 6 - The keys at hand (P3)

**Goal**: one quiet line on a laptop.
**Independent test**: quickstart 17.

- [ ] T054 [US6] Write failing tests in `tests/component/keys-line.test.tsx`, then `src/state/keys-line.ts` (data-model.md › Line of keys), `src/universe/system/hud/keys-line.tsx` with its styles in `app/globals.css` (contracts/flying.md, FL17 to FL23), and the switch "Keyboard shortcuts" in `src/universe/menu/entries.tsx`; the laptop's first-flight hint goes from `hud/controls.tsx`
- [ ] T055 [US6] Quickstart 17 in `tests/e2e/flight.spec.ts`, laptop: each key lights, closing, a reload, the menu brings it back, never over the land prompt at 760, 1024 and 1440 px and at 400 % zoom, axe; commit

**Checkpoint**: nobody has to guess the keys.

## Phase 9: User Story 7 - The ship has an engine (P3)

**Goal**: a rumble that follows the speed, and a rocket out of the button.
**Independent test**: quickstart 18 and 19.

- [ ] T056 [P] [US7] Write failing tests in `tests/unit/sound-engine.test.ts`, then `src/audio/hull.ts` and `src/state/engine-port.ts` (contracts/engine.md › The engine; data-model.md › Engine port): the study's numbers, silent at rest, in the chords' channel
- [ ] T057 [US7] When it is heard (EN1 to EN4), tests first in `tests/unit/sound-director.test.ts` and `tests/unit/sound-gate.test.ts`: `src/audio/director.ts` and `src/audio/index.ts`; the joystick and Boost as a first press in `src/universe/sound/gate.ts` (EN3a); the scene reports speed and Boost in `src/universe/system/scene.tsx`, by autopilot and on the way out of the pull too
- [ ] T058 [P] [US7] Write failing tests in `tests/unit/lead.test.ts`, `tests/unit/warp-painter.test.ts` and `tests/component/hero.test.tsx`, then the rocket from the button (EN6 to EN9; data-model.md `Handover.above`): `src/state/pointer-store.ts`, `src/plain/home/hero-actions.tsx`, `src/universe/logic/lead.ts`, `src/universe/warp/painter.ts`; on the screen at 390 × 760, 360 × 640 and 844 × 390
- [ ] T059 [US7] Loudness together with chords and effects (EN5) in `tests/e2e/sound-levels.spec.ts`; quickstart 18 and 19 in `tests/e2e/sound.spec.ts` and `tests/e2e/launch.spec.ts`; run those, `cursor-launch` and `continue`, and fix what broke
- [ ] T060 [US7] Reviews in parallel (TypeScript, React) for US6 and US7, fixes, all unit and component tests, commit
- [ ] T061 [US7] Compare the sizes with T001: hero at most 280 KB, sound at most 10 KB
- [ ] T062 [US7] Frame rate with sound, joystick and the line of keys, laptop and an emulated phone (SC-009)
- [ ] T063 [US7] Look at it: the rocket in each camera, the line of keys over sun and stars, the break-out
- [ ] T064 [US7] **Gate: Diego on the preview** (pushed with Diego's OK), iPhone and laptop: the engine's sound and loudness, the rocket, the black hole, the lamp, the pause, the line of keys (SC-010). Changes before phase 10

**Checkpoint**: the feature is whole.

## Phase 10: Finish

- [ ] T065 `tests/e2e/a11y.spec.ts` for all three screens with the menu open and closed, the line of keys and the joystick, at both sizes and at 400 % zoom (FR-031); every control on a phone at least 44 px
- [ ] T066 Measure: `pnpm check:size` against T001 (FR-032); triangles and draw calls unchanged; the landing page's text on a slowed phone (SC-009)
- [ ] T067 Final reviews in parallel (code, accessibility, performance), fixes, then the browser tests' own review; commit
- [ ] T068 Docs: the acceptance list in `docs/features/13-phones-and-flight.md`, what the pause stops in `docs/design/motion.md`, `readHere()` and the engine's port in `docs/engineering/architecture.md`, the bars in `docs/design/components.md`, W1 and W2 in `specs/011-easter-egg/contracts/way-through.md`, status and `check:size` in `CLAUDE.md`, the status in `docs/README.md`
- [ ] T069 `/speckit-converge`
- [ ] T070 The full browser run, on GitHub with the pull request (D-122), and Lighthouse on the preview against the live site; push and pull request with Diego's OK
- [ ] T071 Diego's approval of the feature

## Dependencies

- Setup → Foundational → US1 → US2 → gate T033 → US3 → US4 → US5 → US6 → US7 → gate T064 → Finish.
- Foundational: T003, T004 and T005 are independent.
- US1: T007 needs T006; T008 to T010 need T007; T011 needs T009; T012 needs T008 to T010; T013 needs T008 to T010; T014 needs T012; T015 to T017 need T014.
- US2 needs US1 (the room at the top, the menu that lets go). T022 and T023 need T021 and T003; T024 to T028 need T023; T029 and T030 need everything before them.
- US3 needs US1 only, since the footer's links and switches are in the menu first. The test of T036 is written before T035, which needs T034; T037 and T038 need both.
- US4 needs US2 only for its joystick tests. T043 and T044 need T042; T044 needs T040.
- US5 needs US1 (the menu). T048 to T051 need T047; T049 needs T044, for both change the scene's frame.
- US6 needs US1. US7 needs nothing but the scene as US4 and US5 leave it.
- **MVP**: US1. It can go live alone. US1 with US2 is what Diego noticed first.

**In parallel**: T003, T004 and T005; T021 beside T015 to T017; T034 beside T032; T040 and T041; T056 and T058. T048, T049 and T050 touch different folders, but one builder is enough.

## Coverage

| Requirements | Tasks |
|---|---|
| FR-001, FR-002 | T006, T008, T009, T010, T015 |
| FR-003 | T007, T009, T010, T051, T054 |
| FR-004 | T008, T009, T010, T012 |
| FR-005 | T008, T015, T013 |
| FR-006 | T006, T009, T015 |
| FR-007 | T006, T011, T015 |
| FR-008 | T009, T016, T017 |
| FR-009 | T010 |
| FR-010 | T037, T038 |
| FR-011 | T034, T035, T036, T038 |
| FR-012 | T022, T024, T029 |
| FR-013 | T003, T021, T023, T029 |
| FR-014 | T023, T024, T029 |
| FR-015 | T025, T029 |
| FR-016 | T021, T022, T029 |
| FR-017 | T027, T029 |
| FR-018 | T024, T028, T045 |
| FR-019, FR-020 | T040, T042, T043, T044, T045 |
| FR-021 | T041, T045 |
| FR-022, FR-023 | T048, T049, T050, T052 |
| FR-024 | T047, T051, T052 |
| FR-025, FR-026, FR-027 | T054, T055 |
| FR-028 | T056, T057, T059 |
| FR-029 | T058, T059 |
| FR-030 | T006, T040, T044 |
| FR-031 | T015, T029, T055, T065 |
| FR-032 | T005, T019, T061, T066 |

| Success criteria | Tasks |
|---|---|
| SC-001, SC-002 | T015 |
| SC-003 | T021, T029 |
| SC-004 | T033 |
| SC-005 | T040 |
| SC-006 | T041 |
| SC-007 | T052 |
| SC-008 | T015, T065 |
| SC-009 | T062, T066, T070 |
| SC-010 | T033, T064 |
