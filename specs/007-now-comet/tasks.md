# Tasks: The /now comet

**Input**: design documents in `specs/007-now-comet/` (spec approved 2026-12-26, D-123 to D-125; plan approved 2026-12-27, D-126 to D-128; analyze fixes, D-129)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: required (constitution IX, FR-021, FR-022). Pure logic is written test-first. Browser specs run with one worker and never beside the unit tests.

**Format**: `- [ ] T### [P?] [US#?] Description with file path`. `[P]` = different files, no dependency on an unfinished task.

**Rules for every task**: pnpm only; `docs/` wins over this file; colours and timings only from tokens; no allocations in a frame; no React state per frame; only slugs are ever stored, and nothing is sent. Port values from `docs/explorations/space-comet-study.html` exactly, except where research.md says otherwise.

---

## Phase 1: Setup

- [x] T001 Take pictures of the hero's return (rock in flight, trail, impact) at laptop and phone size from today's code, at fixed loop times, and keep them outside the repo for T006
- [x] T002 [P] Add the tokens of data-model.md › Tokens (`comet`, `framing.ahead`, `news`) to `tokens/motion.json` with their tests in `tests/unit/tokens.test.ts`; run `pnpm tokens`

## Phase 2: Foundational

**Purpose**: one asteroid for the hero and the system. **Blocks US1.** US2 and US3 don't need it.

- [x] T003 Write a test in `tests/unit/asteroid.test.ts` that pins today's rock points and trail proportions (data-model.md › Asteroid), taken from `src/universe/observatory/rock.ts` and `src/universe/overlay/trail.ts` before they change
- [x] T004 Create `src/universe/materials/asteroid.ts` with the rock's shape and the trail's bands and ink edge; T003 passes against it
- [x] T005 Make `src/universe/observatory/rock.ts` and `src/universe/overlay/trail.ts` read from it, without copies left behind
- [x] T006 Compare with T001's pictures: they must match; run `tests/unit/{loop,observatory-budget}.test.ts` and `tests/e2e/hero.spec.ts`

**Checkpoint**: the hero is unchanged.

## Phase 3: User Story 1 - Meet the comet (P1) 🎯 MVP

**Goal**: the hero's asteroid flies as `/now`, and landed the whole comet is in view.
**Independent test**: quickstart 1 to 9, 22 and 23.

- [x] T007 [P] [US1] Write failing tests in `tests/unit/comet.test.ts`, then `src/universe/logic/comet.ts` (data-model.md › Comet): direction within 1° at 100 moments before and after the sun (SC-001), length growing on the way in and shrinking on the way out, no jump
- [x] T008 [P] [US1] Write failing tests in `tests/unit/free-area.test.ts`, then `src/universe/logic/free-area.ts` (data-model.md › Free area): card, sheet, two bar rows ([D-130](../../docs/decisions.md)), never lower than 48 px
- [x] T009 [US1] Write failing tests in `tests/unit/system-budget.test.ts`, then rewrite `src/universe/system/comet.ts` as the rock and one mesh of nested cones named `comet-tail` along +X (research R2, contracts/comet.md › The model): 3 draw calls, under 2,000 triangles, the same on every tier, everything freed; add the outline's steadiness at five heights and along the axis (SC-002) to `tests/unit/comet.test.ts`
- [x] T010 [US1] Movement in `src/universe/system/comet.ts` (contracts/comet.md › Movement): tumble, tips, bulge from one time value; reduced motion holds it in the next frame; paused time doesn't count
- [x] T011 [US1] Write failing tests in `tests/unit/landing.test.ts`, then the framing `ahead` in `src/universe/logic/world.ts` and `src/universe/logic/landing.ts` (data-model.md › Framing, research R3): whole comet in the free area at the 13 sizes, 20 minutes, five start dates (SC-003); distance under 1 % a second; camera in no body; every other place framed as before
- [x] T012 [US1] Write failing tests in `tests/unit/{aside,comet-clear}.test.ts`, then let a body in front of the trail step aside in `src/universe/logic/aside.ts` and `src/universe/system/scene.tsx`, Earth included at the comet only (research R4); `src/universe/system/{earth,station,satellites}.ts` respect `hidden`; small things in the way shrink and grow back in `src/universe/system/{belts,craft,satellites}.ts` ([D-129](../../docs/decisions.md)), checked with the real system at 100 moments of the first 20 minutes, laptop and phone (SC-003); the view gets the screen's width and height in `scene.tsx`
- [x] T013 [P] [US1] The hard ink edge of every flight label in `app/globals.css` (contracts/comet.md › Labels)
- [x] T014 [US1] `tests/e2e/now-comet.spec.ts` for quickstart 2, 3, 5 and 8; the trail's direction in `tests/e2e/real-system.spec.ts`; ten landings (22) in `tests/e2e/failure.spec.ts`
- [x] T015 [US1] Look at it: photos in flight from each camera, from behind, landed, near the sun, at both sizes, against the study and the plan's picture; draw calls and triangles (quickstart 23)
- [x] T016 [US1] Reviews (TypeScript, React), fixes, commit
- [ ] T017 [US1] **Gate:** push with Diego's OK; Diego tries the comet on the preview, on a laptop and a phone

**Checkpoint**: the comet has its final look and view.

## Phase 4: User Story 2 - Read what Diego is on now (P1)

**Goal**: the card says how fresh it is, and all three texts agree.
**Independent test**: quickstart 10 and 11.

- [x] T018 [US2] Write failing tests in `tests/component/land-card.test.tsx`, then the first line with the date in `src/universe/system/card/contents.tsx`, without the separate date line (contracts/now-dom.md › The card's first line)
- [x] T019 [US2] Compare items and date on the card, the page and in the terminal in `tests/component/terminal-text.test.tsx` (SC-004); the empty list on the card and the page, and its absence on the home page and in the terminal (FR-013), in `tests/component/now-empty.test.tsx`
- [x] T020 [US2] Quickstart 10 in `tests/e2e/now-comet.spec.ts`, with axe on the card and the page
- [x] T021 [US2] Reviews, fixes, commit

**Checkpoint**: the three texts are the same.

## Phase 5: User Story 3 - See that something shipped (P2)

**Goal**: one edit ships an item: it leaves `/now`, its project gets the stamp, and a returning visitor hears it once.
**Independent test**: quickstart 12 to 20.

### The stamp

- [x] T022 [P] [US3] Write failing tests in `tests/unit/content-index.test.ts` for none, one and two items, then `shippedFrom()` in `content/index.ts`; add `now-4` to `content/now.ts` (data-model.md › Now item)
- [x] T023 [US3] Write failing tests in `tests/component/cards.test.tsx`, then the stamp in `src/ui/cards/parts.tsx`, `src/ui/cards/project.tsx` and `app/globals.css` (contracts/now-dom.md › The stamp); the landing card and `app/projects/[slug]/page.tsx` pass it; cards without one keep their markup
- [x] T024 [US3] The stamp's line in `src/terminal/place-text.ts`, with `tests/component/terminal-text.test.tsx`; one edit changes all seven places (SC-005): the shipped item is on the card, the page, the home page and in the terminal's text nowhere, and the stamp on the project's card, page and text

### The message

- [x] T025 [P] [US3] Write failing tests in `tests/unit/seen-now.test.ts`, then `src/state/seen-now.ts`: `saw`, `told`, `news` for every mix of seen, shipped, removed and told, two items in one project, broken and blocked storage (data-model.md › Seen items, › Message)
- [x] T026 [US3] Call it where `/now` and the projects are read: `src/universe/system/card/contents.tsx`, `src/terminal/console.tsx`, and `src/plain/seen-now.tsx` in `app/now/page.tsx` and `app/projects/[slug]/page.tsx`, with slugs from the server; component tests
- [x] T027 [US3] Write failing tests in `tests/component/news-note.test.tsx`, then `src/universe/system/hud/news-note.tsx`, its place in `hud.tsx` and its styles in `app/globals.css` (contracts/now-dom.md › The message): each thing it waits for, 8 s of visible time, stepping back, one announcement, no slide under reduced motion

### Together

- [x] T028 [US3] `tests/e2e/now-shipped.spec.ts` for quickstart 12 to 21: stamp, message once, storage, no request, blocked storage, 320 px with a wide font, axe
- [x] T029 [US3] Photos of the stamp (card, page, long title, 320 px) and the message at both sizes against the study
- [x] T030 [US3] Reviews, fixes, commit

**Checkpoint**: all three stories work.

## Phase 6: Finish

- [ ] T031 `pnpm check:size` and `pnpm check:content`; all unit and component tests, lint, types, format
- [ ] T032 Final reviews: code, accessibility, performance; fixes
- [ ] T033 Docs: the list in plan.md › Docs to update, and the status lines in `CLAUDE.md` and `docs/README.md`
- [ ] T034 `/speckit-converge`
- [ ] T035 The full browser run, on GitHub with the pull request (D-122); push and pull request with Diego's OK
- [ ] T036 Diego's device check (SC-007, SC-010) and approval

## Dependencies

- Setup → Foundational → US1. T009 needs T004 and T007; T011 needs T007 and T008; T012 needs T011; T014 needs T009 to T012.
- US2 needs nothing from US1 except the browser spec's file (T014).
- US3: T023 and T024 need T022; T026 and T027 need T025; T028 needs T023 to T027. T026 touches the same card file as T018, so US2 comes first.
- **MVP**: US1. Each story can be shown on its own.

**In parallel**: T002 beside T001; T007, T008 and T013 together; T022 and T025 together. While Diego tries the preview (T017), US2 can go on.

## Coverage

| Requirements | Tasks |
|---|---|
| FR-001 | T003 to T006, T009, T015 |
| FR-002, FR-003, FR-006 | T007, T009, T014 |
| FR-004, FR-005 | T009, T010, T015 |
| FR-007, FR-008 | T009, T013 to T015 |
| FR-009, FR-010 | T008, T011, T012, T014 |
| FR-011 to FR-013 | T018 to T020 |
| FR-014, FR-015 | T022 to T024, T028 |
| FR-016, FR-017 | T010, T014, T015, T027 |
| FR-018 | T013, T020, T023, T027, T028, T032 |
| FR-019, FR-023, FR-024 | T025 to T028 |
| FR-020 | T009, T014, T015, T031 |
| FR-021, FR-022 | every test task |
