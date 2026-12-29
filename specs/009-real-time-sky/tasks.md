# Tasks: Real-time sky

**Input**: design documents in `specs/009-real-time-sky/` (spec approved 2026-12-28, D-138 to D-140; plan approved 2026-12-28, D-141 to D-144; analysis fixes D-145)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: required (constitution IX). Pure logic is written test-first. Browser specs run with one worker, at low priority, and never beside the unit tests.

**Format**: `- [ ] T### [P?] [US#?] Description with file path`. `[P]` = different files, no dependency on an unfinished task.

**Rules for every task**: pnpm only; `docs/` wins over this file; colours and timings only from tokens; no inline `style` attributes in markup; no React state per frame; `src/sky/` never imports from `src/universe/`, React or three.js. Port the lens, the drawing, the sign, the turn, the compass and the skills from `docs/explorations/space-sky-screen-study.html` exactly, except where research.md says otherwise. A place or a coordinate never goes into a request, storage, an address or a log.

---

## Phase 1: Setup

- [X] T001 Record today's state from the current build, outside the repo: pictures of the landing page at fixed clock steps, at rest and with reduced motion, laptop and phone, for T026; the output of `pnpm check:size`, for T023 and T056; the 3D memory counts after the first picture, for T056
- [X] T002 [P] Add astronomy-engine 2.1.19 as a development dependency, and the token group `sky` (data-model.md › Tokens) to `tokens/motion.json` and `scripts/tokens.ts`, with its tests in `tests/unit/tokens.test.ts`; run `pnpm tokens`
- [X] T003 [P] `scripts/sky/figures.txt` from the study's figures, and `scripts/sky/build-data.ts` with the command `pnpm sky:data` (contracts/files.md › Commands, › Generated files; research R1, R3): writes `src/sky/data/stars.ts` (data-model.md `Star.ra`, `Star.dec`, `Star.mag`, `Star.tint`), `figures.ts` (data-model.md `Figure.points`, `Figure.lines`) and `zones.ts`; the values set by hand each have a comment; Prettier and ESLint skip the three files. Tests first in `tests/unit/sky-data.test.ts`: 20 bright stars against fixed positions, the count, the order, every figure's stars exist, every zone name the browser can report has a place

## Phase 2: Foundational

**Purpose**: a sky that is right, without a screen. **Blocks every story.**

- [X] T004 Move `src/universe/logic/ephemeris.ts` to `src/sky/ephemeris.ts` and add the tilt of the orbits (research R2); the solar system's tests stay green and its planets stay where they are
- [X] T005 Write failing tests in `tests/unit/sky-bodies.test.ts`, then `src/sky/bodies.ts` and `src/sky/horizon.ts`: three places × three times, 20 stars, the Moon and every planet within 1° of astronomy-engine and of fixed JPL values, the lit part within 2 points (SC-001); poles, equator, below the horizon
- [X] T006 [P] Write failing tests in `tests/unit/sky-place.test.ts`, then `src/sky/city.ts` and `src/sky/place.ts` (data-model.md `Place.lat`, `Place.lon`, `Place.from`, `Place.name`): old spellings, hidden or unknown zones, long names. The states of the exact location come with T047
- [X] T007 Write failing tests in `tests/unit/sky-moment.test.ts`, then `src/sky/moment.ts` (data-model.md `Moment.time`, `Moment.why`): night, day, a sun that never sets, a sun that never rises, 22:00 on the device's clock with a place far away
- [X] T008 Write failing tests in `tests/unit/tonight.test.ts`, then `src/sky/tonight.ts`, `src/sky/words.ts` and `src/sky/index.ts` with its marker (data-model.md `Tonight.moon`, `Tonight.planets`, `Tonight.figures`, › In words): the eight phases, directions and heights, no planet up; and SC-003 for every place in the table at every hour of four days
- [X] T009 [P] Write failing tests in `tests/unit/sky-lens.test.ts`, then `src/universe/sky/lens.ts` (data-model.md › View › Lens; research R6): there and back within 0.01°, the angle between ten bright stars (SC-002), 120° and 50° across, true shapes in the middle, the horizon at the ridge
- [X] T010 [P] Write failing tests in `tests/unit/journey-store.test.ts`, then the phases `turning` and `sky` in `src/state/journey-store.ts` (data-model.md `Journey.turn`, `Journey.homeTo`, › the table of actions, K6, K8 and a page opened in the middle of a turn included); every place that lists phases handles both: `underway` in `src/universe/universe.tsx`, `src/universe/logic/in-sight.ts`, `src/universe/terminal-port.ts`, `src/plain/enter-universe.tsx`

**Checkpoint**: for any place and moment the numbers are right, and the site looks as before.

## Phase 3: User Story 1 - From the hill to tonight's sky (P1) 🎯 MVP

**Goal**: a sign at the telescope, a turn, the real sky with its caption, and the way back.
**Independent test**: quickstart 3 to 12, 22 and 24.
**Goes out together with US2**: an address without its page can't ship (plan › Build order).

- [X] T011 [US1] Write failing tests in `tests/unit/sky-turn.test.ts`, then `src/universe/turn.ts` (research R7): in, back, turned round in the middle, the short fade with reduced motion
- [X] T012 [US1] `src/universe/observatory/scene.ts` and `hill.ts`: everything behind the hill slides by a share of the stage and is hidden in the sky; the observatory's light; the tube's breath from where it leaves the dome, which stops the sway (FR-002, research R11); the depth effect fades out with the turn (D-145, research R7); the hill can sink. Tests first in `tests/unit/observatory-ground.test.ts`: the hill's place is the same at both ends, the building doesn't move
- [X] T013 [US1] The picture grows only at its right edge when the scrollbar goes (research R7): camera and lens, with tests in `tests/unit/observatory-ground.test.ts`; on a phone the sky keeps the height of the hero's stage
- [X] T014 [US1] `src/universe/sky/paint.ts` and `moon.ts`: stars by size, tint and tier, figure lines with gaps, the planets in the look of feature 04, the Moon with its lit side toward the sun, each with its name (FR-007), the smaller one in front with its ink edge and the names apart when two stand close, gentle twinkling; nothing below the horizon. Tests first in `tests/unit/sky-moon.test.ts` for the lit side from both halves of the world
- [X] T015 [US1] Write failing tests in `tests/unit/sky-load.test.ts`, then `src/universe/sky-files.ts` (data-model.md › Sky files), part of the hero's files: loads on pointing, focus or press; a press waits; Launch, the terminal, scrolling, Esc or another page forgets it; a failure can be tried again
- [X] T016 [US1] `src/universe/sky/index.ts` with its marker, and the sky's frame in `src/universe/universe.tsx`: the canvas behind the 3D one, `src/universe/sky/view.ts` with the opening direction and height (data-model.md `View.front`, › `up`), the time followed while it is open, planets once a minute; the name's loop, the hero's texts and its two canvases slide out, pause and come back; still under the terminal, in a hidden tab and with reduced motion; the canvas is given back on the hill
- [X] T017 [US1] Write failing tests in `tests/component/sky-sign.test.tsx`, then `src/universe/observatory/sign.tsx`, its empty place in `src/plain/home/hero.tsx` and its styles in `app/globals.css` (contracts/screen.md › The sign): a real link after the hero's buttons, the line that follows the telescope, the observatory for mouse and touch, the breath only with visible focus, "Loading the sky", clicks with a modifier key left alone
- [X] T018 [US1] Write failing tests in `tests/component/sky-hud.test.tsx`, then `src/universe/sky/hud.tsx` and `sky.css` (contracts/screen.md › The screen): the bar from the start of the turn, the strip with the caption, the observatory as a way back, focus and announcements at both ends, what is up tonight for screen readers (the list in `src/plain/sky/tonight-text.tsx`, which T027 puts on the page too); the page behind is out of reach
- [X] T019 [US1] Write failing tests in `tests/unit/address.test.ts`, then K1 to K4 and K15 in `src/universe/address.ts` and `src/universe/logic/address.ts` (contracts/routes.md): the address follows on the way in and leads on the way back; the entry behind `/sky`
- [X] T020 [US1] K14 (contracts/routes.md; contracts/screen.md › When something fails): the page with its message and "try again", and the rest of the universe still running; an error while drawing takes the universe's own way out
- [X] T021 [US1] The terminal waits during the turn and holds the sky still, and the pointer is the rocket everywhere in the sky: `src/universe/terminal-port.ts`, `src/universe/pointer-facts.ts`, with tests in `tests/unit/terminal-port.test.ts` and `tests/component/pointer-facts.test.tsx`
- [X] T022 [US1] Write failing tests in `tests/unit/check-size.test.ts`, then the line "Sky" in `scripts/check-size.ts` (contracts/files.md › Sizes): 60 KB for the stars, 120 KB for all, its marked files in no page's first load and not in the universe's or the solar system's list; the shared planets' formulas may be
- [X] T023 [US1] Compare the sizes with T001: hero +< 5 KB, every plain page +< 0.5 KB (SC-006)
- [X] T024 [US1] `tests/e2e/sky.spec.ts` for quickstart 3 to 12, 22 and 24, with the clock and the time zone set: ten stars at their pixels (SC-002), three cities (SC-001), nothing requested before the sign is pointed at, no permission question (SC-004), two equal pictures with reduced motion (SC-010), the hill's pixels before, during and after the turn
- [X] T025 [US1] Run the specs this touches: `tests/e2e/{hero,loading,launch,depth,motion,failure,switching,flight-routes,cursor,cursor-launch,cursor-space}.spec.ts`; fix what broke
- [X] T026 [US1] Look at it: pictures of the sign, the light, the turn and three skies, laptop and phone, against the study; the landing page against T001 (SC-009)

**Checkpoint**: from the hill to the sky and back.

## Phase 4: User Story 2 - The sky has an address, also without 3D (P1)

**Goal**: `/sky` as a page that says what is up, and a link that prints the sky over it.
**Independent test**: quickstart 13 and 14.

- [X] T027 [US2] Write failing tests in `tests/component/tonight-text.test.tsx`, then the rest of `src/plain/sky/tonight-text.tsx` and `app/sky/page.tsx` (contracts/tonight.md › The plain page): the words without scripting, the summary after the first paint with its place kept free, the stack by category, the message when the file fails
- [X] T028 [P] [US2] `/sky` in `src/lib/site-map.ts` and on the map page, title and canonical in `src/lib/metadata.ts`, with tests in `tests/unit/seo.test.ts` and `tests/unit/site-map.test.ts`; it is no destination
- [X] T029 [US2] K6 to K8 (contracts/routes.md), tests first in `tests/unit/start-decision.test.ts`, `tests/unit/loader.test.ts` and `tests/component/universe-gate.test.tsx`: `src/state/start-decision.ts`, `src/plain/universe-gate.tsx`, `src/plain/enter-universe.tsx`, `app/layout.tsx`; `src/universe/loader.ts` leaves out the solar system's files for `/sky`
- [X] T030 [US2] S4 with both canvases in `src/universe/print-in.ts` and the arrival in `src/universe/universe.tsx`, with a test in `tests/unit/print-in.test.ts`; "Diegox" then leads to the landing page (K3)
- [X] T031 [US2] K5, K9, K10 and K13 (contracts/routes.md): `src/plain/switch-view.ts`, `src/universe/address.ts`; the sky ends when another page opens
- [X] T032 [US2] `tests/e2e/sky-routes.spec.ts` for K1 to K10 and K13 to K15, and `tests/e2e/sky-words.spec.ts` for the page: 3D, plain, without scripting, the page wins, axe; then `tests/e2e/{arrive,pages,seo,security,navigation,a11y}.spec.ts`
- [X] T033 [US2] Reviews of US1 and US2 (TypeScript, React), fixes, commit
- [X] T034 [US2] **Gate:** push with Diego's OK; Diego tries the way in, the sky and its page on the preview, on a laptop and a real phone. Frame rate there: 60 and 30 (SC-007). If the phone misses it, research R5's two ways out come before US3. The sky can't be turned yet

**Checkpoint**: the sky could ship as it is.

## Phase 5: User Story 3 - Look around (P2)

**Goal**: every direction and up to the top, by hand, buttons and keys, with a compass and names.
**Independent test**: quickstart 15, 16 and 25.

- [X] T035 [P] [US3] Write failing tests in `tests/unit/sky-view.test.ts`, then the rest of `src/universe/sky/view.ts` (data-model.md `View.turn`, `View.up`, `View.lines`, `View.names`): once round without an end, a soft stop at the top, steps, the same direction after a resize
- [X] T036 [US3] `src/universe/sky/look.ts`: drag and swipe that follow the hand and glide on, arrow keys, two fingers left to the browser; with reduced motion no glide and no slide (FR-016, FR-017, FR-030), with tests in `tests/component/sky-hud.test.tsx`
- [X] T037 [US3] The arrow buttons and `src/universe/sky/compass.ts` in `hud.tsx`, with the announcements (contracts/screen.md › The screen), tests first; 44 px on touch
- [X] T038 [US3] Looking up: the hill, the observatory's area and the strip's ground in `src/universe/universe.tsx`, `hud.tsx` and `sky.css`; the strip stays in place
- [X] T039 [US3] Write failing tests in `tests/unit/sky-names.test.ts`, then `src/universe/sky/names.ts` and the Constellations switch: names while the view moves and under a resting mouse, clear of each other, the observatory, the bar and the strip; the brightest first
- [X] T040 [US3] `tests/e2e/sky-look.spec.ts` for quickstart 15, 16 and 25 (SC-005); `sky.spec.ts` again
- [X] T041 [US3] Look at it against the study, reviews, fixes, commit

**Checkpoint**: the whole sky can be explored.

## Phase 6: User Story 4 - Diego's skills as constellations (P2)

**Goal**: the stack as printed constellations all round the visitor.
**Independent test**: quickstart 17.

- [X] T042 [P] [US4] Write failing tests in `tests/unit/sky-skills.test.ts`, then `src/universe/sky/skills.ts` (data-model.md `Skill figure.category`, `Skill figure.items`, `Skill figure.shape`, `Skill figure.where`; research R14): every item once, in its category and tier; no two labels overlap at both sizes, with the real content and a longer list; three groups in view at first on a laptop, two on a phone (SC-011, FR-023)
- [X] T043 [US4] The places in `src/universe/sky/skills.ts` are typed by the content's list of categories, so a new category without a place doesn't compile; more items than the study's shapes continue the figure (research R14), with a test in `tests/unit/sky-skills.test.ts`
- [X] T044 [US4] Draw them in `src/universe/sky/paint.ts` (✦ with an ink edge, three sizes, `orange` joins) and add the Skills switch to `hud.tsx`: turning one switch on turns the other off, both may be off (FR-022); the figures are read to screen readers
- [X] T045 [US4] Quickstart 17 in `tests/e2e/sky-look.spec.ts`; look at it against the study; reviews, fixes, commit
- [X] T046 [US4] **Gate:** push with Diego's OK; Diego tries looking around and the skills on the preview

**Checkpoint**: the sky is also about Diego.

## Phase 7: User Story 5 - Use my exact location (P3)

**Goal**: exact on request, and nothing leaves the page.
**Independent test**: quickstart 18 and 19.

- [X] T047 [P] [US5] Write failing tests in `tests/unit/sky-place.test.ts`, then the exact location in `src/sky/place.ts` (data-model.md › The exact location's states): the permission's state read first (research R13), rough accuracy, the time limit, one question per press, kept for the visit
- [X] T048 [US5] Write failing tests in `tests/component/location-button.test.tsx`, then `src/plain/sky/location-button.tsx` in the strip and on the page (contracts/screen.md › "use my location"): every answer and its message, not offered without the browser's support; the sign, the caption and the sky follow
- [X] T049 [US5] Quickstart 18 and 19 in `tests/e2e/sky-words.spec.ts`: allow, refuse, ignore, block, with every request, stored value and address recorded (SC-004)

**Checkpoint**: exact for those who ask.

## Phase 8: User Story 6 - From the terminal and from the flight (P3)

**Goal**: `date`, `cat sky`, `open sky`, and the last entry of the autopilot.
**Independent test**: quickstart 20 and 21.

- [X] T050 [US6] Write failing tests in `tests/unit/terminal-commands.test.ts` and `tests/component/terminal-console.test.tsx`, then `date` and `cat sky` (contracts/tonight.md › The terminal; research R12): `src/terminal/commands.ts`, `tree.ts`, `place-text.ts`, `session.ts`, `console.tsx`; the date at once, the summary in the same block, the date alone when the file fails; `ls`, Tab and `help`
- [X] T051 [US6] `open sky`, K16 to K19 (contracts/routes.md), tests first in `tests/unit/terminal-port.test.ts`: `src/universe/terminal-port.ts`, `src/universe/address.ts`; `open` for another place from inside the sky, whose `/system` is added after `/sky`
- [X] T052 [US6] "Tonight's sky" as the last entry in `src/universe/system/hud/autopilot.tsx` and the trip that ends in the sky, also by Back or Forward (K11, K12, K20; data-model.md `Journey.homeTo`; research R9): `src/universe/address.ts`, `src/universe/universe.tsx`; the return waits for the sky's first picture, and ends at the hill if it fails. Tests first in `tests/component/autopilot-menu.test.tsx` and `tests/unit/journey-store.test.ts`
- [X] T053 [US6] Quickstart 20 and 21 in `tests/e2e/sky-words.spec.ts` and `sky-routes.spec.ts`; then `tests/e2e/{terminal,terminal-phone,terminal-travel,autopilot,landing}.spec.ts`
- [X] T054 [US6] Reviews of US5 and US6, fixes, commit

**Checkpoint**: every way in works.

## Phase 9: Finish

- [X] T055 [P] The colophon's section "Night sky" in `content/colophon.ts` (contracts/tonight.md › The colophon; FR-007, FR-036)
- [X] T056 Measure: `pnpm check:size` against T001 (SC-006); frame rate during the turn and ten seconds of looking around, on the test laptop (SC-007); ten trips in and back without more memory, and the loop still runs (SC-008, in `tests/e2e/sky.spec.ts`)
- [X] T057 Access: axe on the landing page, the sky and the page at both sizes, 400 % zoom, contrast over the brightest parts, everything by keyboard, long city names (SC-012, FR-031), in `tests/e2e/sky.spec.ts`
- [X] T058 Final reviews in parallel (code, accessibility, performance), fixes, then the browser tests' own review; commit
- [X] T059 Docs: the list in plan.md › Docs to update, the sky's size limit in `docs/engineering/quality.md`, the size check in `specs/001-plain-view/contracts/commands.md`, the acceptance list in `docs/features/09-real-time-sky.md`, and the status lines and commands in `CLAUDE.md` and `docs/README.md`
- [X] T060 `/speckit-converge`
- [X] T061 The full browser run, on GitHub with the pull request (D-122), and Lighthouse on the preview: `/sky` shows in under 2.0 s on a phone and shifts by less than 0.05, the other pages as on the live site; push and pull request with Diego's OK
- [X] T062 Diego's check: the sky against the real one or a planetarium program (SC-013), once more on a phone, and approval

## Dependencies

- Setup → Foundational → US1 → US2 → gate. T005 needs T003 and T004; T007 needs T005 and T006; T008 needs T007.
- US1: T012 needs T011; T013 needs T009 and T012; T014 needs T005 and T009; T016 needs T010 to T015; T017 needs T006, T012 and T015; T018 needs T008 and T016; T019 needs T010 and T016; T020 needs T015 and T019; T021 needs T016; T023 needs T022; T024 to T026 need everything before them.
- US2: T027 needs T008; T030 needs T016 and T029; T031 needs T019 and T027. T020's page exists only with T027, so its browser test runs in T032.
- US3 needs the gate T034 (what draws the stars is settled there): T036 to T038 need T035. T042 needs T009 only; T044 needs T035 for the switch and T039 for the labels. US5 needs T018 and T027. US6 needs T008 and T019.
- US5 and US6 don't depend on US3 or US4.
- **MVP**: US1 with US2. Every later story can be shown on its own.

**In parallel**: T002 and T003 beside T001; T006, T009 and T010; T027 and T028 beside each other; T035 and T042; T047 beside T050; T055 at any time after T003.

## Coverage

| Requirements | Tasks |
|---|---|
| FR-001, FR-002 | T012, T015, T017, T024, T026 |
| FR-003, FR-004 | T010 to T013, T016, T019, T024 to T026 |
| FR-005 | T019, T020, T029 to T032 |
| FR-006, FR-009 | T003, T005, T014, T024 |
| FR-007 | T005, T014, T024, T055 |
| FR-008 | T003, T008, T014 |
| FR-010, FR-011 | T009, T016, T024 |
| FR-012 | T018, T037, T039, T044, T048 |
| FR-013 to FR-015 | T006, T007, T016, T018, T024 |
| FR-016 to FR-018 | T035 to T038, T040 |
| FR-019 | T014, T035, T039, T040 |
| FR-020 to FR-023 | T042 to T045 |
| FR-024 to FR-026 | T047 to T049 |
| FR-027 | T027, T028, T032 |
| FR-028 | T050, T051, T053 |
| FR-029 | T052, T053 |
| FR-030 | T011, T016, T024, T036 |
| FR-031, FR-032 | T018, T057, T058 |
| FR-033, FR-034 | T015, T022 to T024, T056 |
| FR-035 | T014, T034, T056 |
| FR-036 | T002, T055, T058 |

| Success criteria | Tasks |
|---|---|
| SC-001 to SC-003 | T005, T008, T009, T024 |
| SC-004 | T024, T049 |
| SC-005 | T040 |
| SC-006 to SC-008 | T022, T023, T034, T056 |
| SC-009, SC-010 | T024, T026 |
| SC-011 | T042, T045 |
| SC-012 | T032, T057 |
| SC-013 | T062 |
