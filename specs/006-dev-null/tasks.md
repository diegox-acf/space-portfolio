# Tasks: /dev/null

**Input**: design documents in `specs/006-dev-null/` (spec approved 2026-12-26, D-116 to D-118; plan on the recommended choices, D-119 to D-121)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: required (constitution IX, FR-029, FR-030). Pure logic is written test-first. Browser specs run with at most 2 workers and never beside the unit tests.

**Format**: `- [ ] T### [P?] [US#?] Description with file path`. `[P]` = different files, no dependency on an unfinished task.

**Rules for every task**: pnpm only; `docs/` wins over this file; colours and timings only from tokens; no allocations in a frame; no React state per frame; a visitor's text is only ever drawn as text and never logged, stored or sent. Port values from `docs/explorations/space-dev-null-study.html` exactly, except where research.md says otherwise.

**Rule numbers**: V1 to V13 are in [contracts/trip.md](./contracts/trip.md).

---

## Phase 1: Setup

- [x] T001 Add the tokens of data-model.md › Tokens to `tokens/motion.json` and `tokens/terminal.json` with their tests in `tests/unit/tokens.test.ts`; run `pnpm tokens`
- [x] T002 [P] Add the `void` area and the hole's new sizes to `src/universe/system/layout.ts` (data-model.md › Area geometry)

## Phase 2: Foundational

**Purpose**: the journey, the address and the lists know the second area. **Blocks every story.**

- [x] T003 [P] Write failing tests in `tests/unit/area.test.ts`, then `src/universe/logic/area.ts`: the area of a place, the offers at both edges, the start beside the hole on the sun's side
- [x] T004 Write failing tests in `tests/unit/journey-store.test.ts` for data-model.md › Steps, then change `src/state/journey-store.ts`
- [x] T005 [P] Give `src/universe/logic/warp.ts` the directions `far` and `home` (2 s, no tilt), test-first in `tests/unit/warp.test.ts`
- [x] T006 [P] Make `/dev/null` a place like the others: drop `landablePaths` from `src/lib/destinations.ts` and its users, `landable()` in `src/universe/logic/address.ts`, `landable` in `src/universe/logic/world.ts`; update `tests/unit/{destinations,address,world,start-decision}.test.ts` and `tests/component/universe-gate.test.tsx`
- [x] T007 Address rules V5 to V8 in `src/universe/address.ts`, and the port in `src/universe/terminal-port.ts`, with `tests/unit/terminal-port.test.ts`
- [x] T008 `data-area` on the layer (`src/plain/universe-gate.tsx`) and on the HUD

**Checkpoint**: unit and component tests pass.

## Phase 3: User Story 1 - Travel to the black hole and read what fell in (P1) 🎯

**Goal**: every way to pick `/dev/null` ends landed there with the card open, and back again.
**Independent test**: quickstart 1 to 10.

- [x] T009 [P] [US1] Write failing tests in `tests/unit/departure.test.ts`, then `src/universe/logic/departure.ts`: the turn in 0.9 s from any heading, slowing down, never into the danger zone
- [x] T010 [P] [US1] Write failing tests in `tests/unit/autopilot.test.ts`: 100 flights at the hole from every direction, and the departures, never nearer than 24 (SC-006); the prompt's range is wider than the danger zone
- [x] T011 [US1] `bend` in `src/universe/shaders/disk.ts` and `src/universe/observatory/black-hole.ts` (1 in the hero); the System's black hole in `src/universe/system/black-hole.ts` from the same model, far and near
- [x] T012 [US1] A sky group and the area's visibility in `src/universe/system/assemble.ts`; places in area coordinates; `tests/unit/system-budget.test.ts` for both areas
- [x] T013 [US1] The area's edge, colliders and start in `src/universe/logic/flight.ts` and `src/universe/system/scene.tsx`; departure, trip, landing and labels in both areas
- [x] T014 [US1] The hole's framing in `src/universe/logic/landing.ts` and `logic/world.ts` (void-dom.md › The black hole), test-first
- [x] T015 [US1] Trips in `WarpDriver` and the announcements in `src/universe/universe.tsx`
- [x] T016 [US1] Offers: `src/universe/system/hud/land-prompt.tsx`, E and the round button in `hud.tsx`, component tests in `tests/component/land-prompt.test.tsx`
- [x] T017 [P] [US1] The card in `src/universe/system/card/contents.tsx` and `src/ui/cards/dev-null-entry.tsx` (levels), against the plain page in `tests/component/`
- [x] T018 [P] [US1] The colophon's note in `content/colophon.ts`
- [x] T019 [US1] `tests/e2e/void-trip.spec.ts` for quickstart 1 to 10, 27 (open) and 30; update `real-system`, `arrive`, `cards`, `pointing`, `terminal-travel` where they assert the stand-in
- [x] T020 [US1] Look at it: photos of the far hole, the arrival, the card on both sizes and each camera, against the study; draw calls and triangles (quickstart 32)
- [x] T021 [US1] Reviews (TypeScript, React), fixes, commit

**Checkpoint**: the trip works from everywhere.

## Phase 4: User Story 2 - Feed the void (P1)

**Goal**: words stream in; a visitor's text is eaten; nothing leaves the browser.
**Independent test**: quickstart 11 to 19.

- [x] T022 [P] [US2] Write failing tests in `tests/unit/graphemes.test.ts`, then `src/lib/graphemes.ts`: families, flags, accents, right-to-left; the cut at 60; without `Intl.Segmenter`
- [x] T023 [P] [US2] Write failing tests in `tests/unit/void-store.test.ts`, then `src/state/void-store.ts`
- [x] T024 [P] [US2] Write failing tests in `tests/unit/void-lines.test.ts`, then `src/universe/logic/void-lines.ts`
- [x] T025 [US2] Move the fall path to `src/universe/logic/fall-path.ts` with tests; `src/universe/overlay/ink.ts` uses it, and the hero's tests still pass
- [x] T026 [P] [US2] Write failing tests in `tests/unit/noodle.test.ts`, then `src/universe/logic/noodle.ts`: one line, front end first, gone within 4 s at 1 and at 60 signs
- [x] T027 [US2] `src/universe/system/void-words.ts`: stream and meals on `universe-ink`, calm version, beside the card; shown only in the area `void` (`app/globals.css`)
- [x] T028 [US2] Write failing tests in `tests/component/void-feed.test.tsx`, then `src/ui/void-feed.tsx` (void-dom.md › The field)
- [x] T029 [US2] The field in the card, and the sheet above the keyboard in `src/universe/system/card/land-card.tsx`
- [x] T030 [US2] `src/plain/void-feed-plain.tsx` and the page `app/dev/null/page.tsx`, with P2 and its calm version
- [x] T031 [US2] `tests/e2e/void-feed.spec.ts` for quickstart 11 to 19 and 29; `pages.spec.ts` without JavaScript
- [x] T032 [US2] Photos of the stream and the meals on both sizes against the study
- [x] T033 [US2] Reviews, fixes, commit

**Checkpoint**: feeding works in the card and on the page.

## Phase 5: User Story 3 - Fly too close (P2)

**Goal**: thrust past 24 units and there is only one other way out.
**Independent test**: quickstart 20 to 25.

- [x] T034 [P] [US3] Write failing tests in `tests/unit/trap.test.ts`, then `src/universe/logic/trap.ts` (data-model.md › Trap)
- [x] T035 [P] [US3] Write failing tests in `tests/unit/iris.test.ts`, then `src/universe/logic/iris.ts`
- [x] T036 [US3] The fall in `src/universe/system/scene.tsx`: pull, stretch, coasting stops, the way out by autopilot
- [x] T037 [US3] S2 in `src/universe/iris-driver.tsx`, on the warp's canvas and slot
- [x] T038 [US3] Warning, words and note: `src/universe/system/hud/void-notices.tsx`, `hud.tsx`, `app/globals.css`; component tests
- [x] T039 [US3] `tests/e2e/void-trap.spec.ts` for quickstart 20 to 25 and 28
- [x] T040 [US3] Reviews, fixes, commit

**Checkpoint**: the trap closes, and always lets go.

## Phase 6: User Story 4 - Throw it away in the terminal (P3)

**Goal**: `echo "…" > /dev/null` shows its small black hole.
**Independent test**: quickstart 26 and 27.

- [x] T041 [P] [US4] Write failing tests in `tests/unit/terminal-drawings.test.ts`, then the drawing in `src/terminal/drawings.ts`
- [x] T042 [US4] The command, `flies()` and `departure()` in `src/terminal/commands.ts`; the show in `use-show.ts` and `output.tsx`; unit and component tests
- [x] T043 [US4] `tests/e2e/terminal.spec.ts` and `terminal-travel.spec.ts` for quickstart 26 and 27
- [x] T044 [US4] Reviews, fixes, commit

## Phase 7: Finish

- [x] T045 Ten trips (quickstart 31) in `tests/e2e/failure.spec.ts`, beside the other memory tests; `pnpm check:size`
- [x] T046 Final reviews: code, accessibility, performance; fixes
- [x] T047 Docs: `features/06-dev-null.md`, status lines in `CLAUDE.md` and `docs/README.md`
- [x] T048 The full browser run, on GitHub with the pull request (D-122)
- [x] T049 `/speckit-converge`
- [x] T050 Diego's device check (SC-012) and approval

## Dependencies

Setup → Foundational → US1 → US2 → US3; US4 needs only the foundation. US2's field and page (T022, T028, T030) need no 3D. T027 needs T011 and T025.

## Coverage

| Requirements | Tasks |
|---|---|
| FR-001, FR-002 | T002, T011 to T013, T018, T020 |
| FR-003 to FR-006, FR-022 | T004 to T007, T009, T013, T015, T016, T019, T042 |
| FR-007, FR-008 | T013, T014, T017 |
| FR-009, FR-010 | T024, T025, T027 |
| FR-011 to FR-015 | T022, T023, T026 to T031 |
| FR-016 to FR-020 | T010, T034 to T039 |
| FR-021 | T041 to T043 |
| FR-023 to FR-026 | T015, T016, T027 to T031, T036 to T039, T046 |
| FR-027, FR-028 | T012, T019, T020, T045 |
| FR-029, FR-030 | every test task |

## Phase 8: Convergence

- [x] T051 Browser test that a text echoed into the void is in no request, stored value or address, in `tests/e2e/void-edges.spec.ts` per SC-004, FR-030 (partial)
- [x] T052 Browser test that the prompts and the warning fit at 320 px, in `tests/e2e/void-edges.spec.ts` per FR-025 (partial)
