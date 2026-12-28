# Tasks: The ship cursor

**Input**: design documents in `specs/008-ship-cursor/` (spec approved 2026-12-27, D-131 to D-133; plan approved 2026-12-27, D-134 and D-135; analysis fixes D-136)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: required (constitution IX). Pure logic is written test-first. Browser specs run with one worker and never beside the unit tests.

**Format**: `- [ ] T### [P?] [US#?] Description with file path`. `[P]` = different files, no dependency on an unfinished task.

**Rules for every task**: pnpm only; `docs/` wins over this file; colours and timings only from tokens; no inline `style` attributes in markup; no React state and no layout reads while the mouse moves; `src/cursor/` never imports React, three.js, GSAP or `src/universe/`. Port the rocket, ring, mark and launch from `docs/explorations/space-cursor-study.html` exactly, except where research.md says otherwise.

---

## Phase 1: Setup

- [X] T001 Record today's state from the current build, outside the repo: pictures of the launch, the return and the trip to the black hole at fixed clock steps, laptop and phone, for T004 and T033; the output of `pnpm check:size`, for T010 and T039
- [X] T002 [P] Add the token groups `cursor` and `lead` (data-model.md › Rocket, › Lead) to `tokens/motion.json` and `scripts/tokens.ts`, with their tests in `tests/unit/tokens.test.ts`; run `pnpm tokens`

## Phase 2: Foundational

**Purpose**: one drawing of the rocket for the pointer and the warp, and one way to wait for the first paint. **Blocks every story.**

- [X] T003 [P] Move `afterFirstPaint` and `whenIdle` from `src/plain/universe-gate.tsx` to `src/plain/after-first-paint.ts`, unchanged; `tests/component/universe-gate.test.tsx` stays green
- [X] T004 [P] Create `src/cursor/shapes.ts` with the rocket's parts (data-model.md › Shapes), and make `src/universe/warp/painter.ts` draw its climbing rocket from them, without copies left behind; its pictures match T001's

**Checkpoint**: the site looks and loads as before.

## Phase 3: User Story 1 - Point with a rocket (P1) 🎯 MVP

**Goal**: on every page the pointer is the rocket, it aims with its nose, and it docks on what can be pressed.
**Independent test**: quickstart 1 to 9, 12 and 13.
**Built together with US2**: a rocket without its switch can't ship (plan › Build order).

- [X] T005 [P] [US1] Write failing tests in `tests/unit/cursor-look.test.ts`, then `src/cursor/look.ts`: rules 1 to 4 and 8 in their order (data-model.md › Pointer look), what is under the nose, and what it docks on (research R6), with switched-off controls, scrollbars, `<select>` and `<video>`
- [X] T006 [P] [US1] Write failing tests in `tests/unit/cursor-motion.test.ts`, then `src/cursor/motion.ts` (data-model.md › Rocket): angle the short way round, flame, trail, press, stamps; the same result at 60 and 120 Hz; it settles; reduced motion
- [X] T007 [US1] `src/cursor/drawing.ts` and `src/cursor/cursor.css` (contracts/pointer.md › The layer): rocket, ring, twelve dots, four stamps, moved by CSS transform and opacity only; the layer is a manual popover that is shown again when the terminal's dialog opens, and a plain fixed layer where popovers don't exist (research R3); not printed
- [X] T008 [US1] `src/cursor/index.ts` (contracts/pointer.md › Behaviour, › What it never does): the nose written in the event, a loop that ends when all has settled, a second look every 100 ms for 700 ms after a change (research R5), `<html data-cursor>` set in the same step as the drawing, leaving the window, touch, a clean stop
- [X] T009 [US1] Write failing tests in `tests/component/ship-cursor.test.tsx`, then `src/plain/ship-cursor.tsx` in `app/layout.tsx` (contracts/pointer.md › When it exists): fetched after the first paint with a fine pointer and without forced colours, following changes of both; nothing fetched otherwise; a failed fetch or start leaves the system pointer
- [X] T010 [US1] Write failing tests in `tests/unit/check-size.test.ts`, then the cursor's line in `scripts/check-size.ts` ([D-134](../../docs/decisions.md)): at most 8 KB, in no page's first load, its own entry file not in the universe's file list (`shapes.ts` is shared with the warp and may be), no three.js; what every page loads grew by less than 1 KB since T001 (SC-006)
- [X] T011 [US1] `tests/e2e/cursor.spec.ts` for quickstart 1 to 9, 12 and 13: the nose at 50 points and three zooms (SC-001), every control of the home page and a project page (SC-003), two equal pictures under reduced motion (SC-008), no request for its files on a phone; and the rocket above the open terminal, with its command line and Esc still working
- [X] T012 [US1] Look at it: photos on navy, cream and orange, moving, still, docked and stamped, against the study

**Checkpoint**: the rocket works on every page.

## Phase 4: User Story 2 - Have a normal pointer instead (P1)

**Goal**: one switch brings the system pointer back, for good.
**Independent test**: quickstart 10, 11 and 14. The switch in flight comes with Settings (T021).

- [X] T013 [P] [US2] Write failing tests in `tests/unit/cursor-preference.test.ts`, then `src/plain/cursor-preference.ts` (data-model.md › Cursor choice, key `sp:cursor`): on without a key, anything but `off` reads as on, blocked storage keeps the choice for the visit
- [X] T014 [US2] Write failing tests in `tests/component/cursor-switch.test.tsx`, then `src/plain/cursor-switch.tsx`, its place in `src/plain/site-footer.tsx` and its styles in `app/globals.css` (contracts/pointer.md › The footer's switch): only with scripting and a fine pointer
- [X] T015 [US2] `src/plain/ship-cursor.tsx` reads the choice before it fetches anything and follows it at once (FR-009, FR-011), with tests in `tests/component/ship-cursor.test.tsx`
- [X] T016 [US2] Quickstart 10, 11 and 14 in `tests/e2e/cursor.spec.ts`: back in under 0.1 s and off after a reload (SC-004), axe on the footer, focus rings as before (FR-021)
- [X] T017 [US2] Run the specs that live with a hidden system pointer from now on: `tests/e2e/{pointing,hero,loading,depth,terminal,launch,motion,navigation,security,a11y}.spec.ts`; fix what the rocket breaks
- [X] T018 [US2] Reviews of US1 and US2 (TypeScript, React), fixes, commit
- [X] T019 [US2] **Gate:** push with Diego's OK; Diego tries the rocket and its switch on the preview, with a mouse and a trackpad. In flight the pointer is still the rocket everywhere: the aiming mark comes with US3

**Checkpoint**: the rocket and its switch could ship as they are.

## Phase 5: User Story 3 - The rocket in space (P2)

**Goal**: an aiming mark over the sky in flight, the rocket over the controls, a stretch near a black hole, and Settings in the flight bar.
**Independent test**: quickstart 15 to 22.

- [X] T020 [P] [US3] Write failing tests in `tests/unit/pointer-store.test.ts` and `tests/unit/in-sight.test.ts`, then `src/state/pointer-store.ts` (data-model.md › `Pointer store.ship`, `Pointer store.reticle`, `Pointer store.hole`, `Pointer store.leave`, `Pointer store.lead`) and `src/universe/logic/in-sight.ts` (data-model.md › `ship` by phase): every phase and all four warps, the way back included
- [X] T021 [P] [US3] Write failing tests in `tests/component/flight-settings.test.tsx`, then `src/universe/system/hud/settings.tsx`, its button and state in `hud.tsx` and its styles in `app/globals.css` (contracts/launch.md › Settings): both switches, one panel at a time, focus, Esc, what closes it (not a press on the sky); with a card open the panel lies above it, the focus stays in the card and Esc closes the panel first; only with a fine pointer
- [X] T022 [US3] Feature 07's message waits while Settings is open: `src/universe/system/hud/quiet-flight.ts`, with a test in `tests/component/news-note.test.tsx`
- [X] T023 [US3] Add rules 6 and 7 to `src/cursor/look.ts`, tests first in `tests/unit/cursor-look.test.ts`: the reticle, the mark over the sky, the box around the bar's buttons, everything is sky during a warp; the box is measured when the window's size or the phase changes, never while the mouse moves
- [X] T024 [US3] The mark in `src/cursor/shapes.ts` and `src/cursor/drawing.ts` (data-model.md › Shapes); `src/cursor/index.ts` follows the pointer store, and holding to steer stamps nothing; it looks again when a card or message appears by itself, with the mouse still (US1 review)
- [X] T025 [US3] The universe writes to the store, only on a change: `ship` from `src/universe/universe.tsx` and, during a landing and a take-off, `src/universe/system/scene.tsx`; `reticle` where `src/universe/system/hud/reticle.tsx` shows it; `hole` for the hero from `universe.tsx` and beside the open `/dev/null` card from `scene.tsx` (data-model.md › `hole`); all of it cleared when the universe stops (data-model.md › When the universe stops). `hud.tsx` lets a hovering pen point like a mouse. Tests first for the reach, the clearing and the pen
- [X] T026 [US3] The pull in `src/cursor/motion.ts` and `index.ts`, tests first (data-model.md › Rocket › Pull, › States): growing steadily, the nose never moves, not over a control, a text field, a card or the terminal
- [X] T027 [US3] `tests/e2e/cursor-space.spec.ts` for quickstart 15 to 22: exactly one pointer on every page and in every state, also after the 3D fails in flight (SC-002), the nose within 1 px while stretched (SC-001), every control of a card, the autopilot and the terminal (SC-003), one row at 768, 1024 and 1280 px with wide fonts, axe on the panel (SC-009); then `tests/e2e/{pointing,autopilot,landing,void-feed,now-shipped}.spec.ts`
- [X] T028 [US3] Look at it: photos of the mark on the sky and beside the sun, the reticle while the mouse is on a name or label, the stretch in the hero and beside the card, Settings, against the study
- [X] T029 [US3] Reviews, fixes, commit

**Checkpoint**: one pointer in every state of the universe.

## Phase 6: User Story 4 - My pointer becomes my ship (P2)

**Goal**: a click on Launch sends the visitor's own rocket through the warp, and it is the ship on the other side.
**Independent test**: quickstart 23 to 29.

- [X] T030 [P] [US4] Write failing tests in `tests/unit/ship-pose.test.ts`, then `src/universe/logic/ship-pose.ts` (data-model.md › Ship pose, research R7 and R8): hull and side fins against the real model and camera, three views, four headings, five window sizes, within 4 px and 3°
- [X] T031 [P] [US4] Write failing tests in `tests/unit/lead.test.ts`, then `src/universe/logic/lead.ts` (data-model.md › Lead): no jump in 500 steps from the four corners and in every view, hold, skip, a late heading, a new window size
- [X] T032 [US4] `src/universe/warp/painter.ts` and `state.ts`: the led rocket with its flame and puffs, the stars' centre at 0.5 and 0.2, the drawing under the flash and gone at 30 % of it
- [X] T033 [US4] Without a lead every warp is drawn as before: the launch, the return and the trip match T001's pictures (FR-019)
- [X] T034 [US4] Write failing tests in `tests/component/hero.test.tsx` and `tests/unit/cursor-look.test.ts`, then the hand-over: a mouse click in `src/plain/home/hero-actions.tsx`, `Pointer store.leave` in `src/cursor/index.ts`, look rule 5 (contracts/launch.md › The launch). Keyboard, touch, switched off, forced colours, a crossfade and Continue flight launch as today
- [X] T035 [US4] The warp's driver in `src/universe/universe.tsx` leads the rocket to the ship: place from the remembered camera view, heading reported by `src/universe/system/scene.tsx` when it mounts, hold, skip, Back, failure and resize (contracts/launch.md › The launch; data-model.md › Lead › Ends); the warp's length, swap and hold don't change (FR-018)
- [X] T036 [US4] `tests/e2e/cursor-launch.spec.ts` for quickstart 23 to 29: one rocket at every step and the ship within 4 px and 3° in all three views (SC-007), the same length; then `tests/e2e/{launch,cameras,continue,switching,failure,void-trip}.spec.ts`
- [X] T037 [US4] Look at it: photo rows of the launch in all three views, above all the turn at the end from above, which nobody has seen yet; show Diego
- [X] T038 [US4] Reviews, fixes, commit

**Checkpoint**: all four stories work.

## Phase 7: Finish

- [X] T039 Quickstart 30 to 32: ten seconds of movement in the hero and in flight without layout work and at 60 fps (SC-005, FR-022); `pnpm check:size` against T001, the universe's files at most 3 KB larger (SC-006); every colour and time from the tokens (FR-024); all unit and component tests, lint, types, format. Measured 2026-12-28 on a laptop screen of 144 Hz, rocket off and on: hero 143.5 and 144 fps with 216 and 220 layouts in ten seconds, flight 144 and 144 fps with 156 and 159; the rocket 4.7 KB, first load at most 0.8 KB more, the universe's files 2.9 KB more
- [X] T040 Final reviews: code, accessibility, performance; then the end-to-end reviewer; fixes
- [X] T041 Docs: the list in plan.md › Docs to update, the size check in `specs/001-plain-view/contracts/commands.md`, the acceptance list in `docs/features/08-ship-cursor.md`, and the status lines and commands table in `CLAUDE.md` and `docs/README.md`
- [X] T042 `/speckit-converge`
- [X] T043 The full browser run, on GitHub with the pull request (D-122), and Lighthouse on the preview against the live site (SC-006); push and pull request with Diego's OK
- [X] T044 Diego's check: ten minutes with a mouse and with a trackpad (SC-010), a phone without any of it, and approval

## Dependencies

- Setup → Foundational → US1 → US2 → gate. T007 needs T002 and T004; T008 needs T005 to T007; T009 needs T003 and T008; T010 and T011 need T009; T015 needs T009 and T013.
- US3 needs US1 and US2: T021 uses the switch of T014. T022 needs T021; T024 needs T023; T025 needs T020; T026 needs T025; T027 needs T021 to T026.
- US4 needs `pointer-store.ts` (T020) and the mark (T024), which stands for the mouse during the warp. T032 needs T031; T034 needs T020; T035 needs T030 to T034.
- **MVP**: US1 with US2. US3 and US4 can each be shown on their own afterwards.

**In parallel**: T002 beside T001; T003 and T004; T005, T006 and T013; T020 and T021; T030 and T031. While Diego tries the preview (T019), US3 can go on.

## Coverage

| Requirements | Tasks |
|---|---|
| FR-001 to FR-003 | T004, T006 to T008, T011, T012 |
| FR-004, FR-005 | T005, T007, T008, T011, T027 |
| FR-006 | T005, T008, T023, T027, T034, T036 |
| FR-007, FR-008 | T005, T009 to T011, T039 |
| FR-009, FR-011 | T013 to T016 |
| FR-010 | T021, T022, T027 |
| FR-012, FR-020 | T006, T009, T011, T026, T034 |
| FR-013 | T025 to T028 |
| FR-014, FR-015 | T020, T023 to T025, T027 |
| FR-016 | T007, T011, T027 |
| FR-017, FR-018 | T030 to T032, T034 to T037 |
| FR-019 | T001, T033, T034, T036 |
| FR-021 | T007, T008, T016, T040 |
| FR-022 to FR-024 | T002, T009, T010, T039 |

## Phase 8: Convergence

- [X] T045 Prove in `tests/e2e/cursor-space.spec.ts` that the nose stays exact while the rocket is stretched at 200 % and 400 % zoom, per SC-001 (partial)
