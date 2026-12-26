# Tasks: Terminal

**Input**: design documents in `specs/005-terminal/` (spec approved 2026-12-25 after clarify D-104 to D-108; plan approved 2026-12-25, recorded as D-109 to D-111; amended after the analysis, D-112)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: required (constitution IX, FR-031, FR-032). Pure logic is written test-first and must fail before the code exists. Browser tests run one spec at a time with `--workers=1` while building; ask Diego before a full run.

**Format**: `- [ ] T### [P?] [US#?] Description with file path`. `[P]` = different files, no dependency on an unfinished task.

**Rules for every task**: pnpm only (`pnpm exec`, `pnpm dlx`); `docs/` wins over this file; colours, sizes and timings only from tokens; no JSX `style` props, no hex values, no raw ms; `src/terminal/` never imports `src/universe/`, and other code reaches `src/terminal/` only through a dynamic `import()`; what visitors type is always rendered as text. Port values from `docs/explorations/space-terminal-console-study.html` (S2, P2, T1, L3, M2) exactly, except the dim amber (D-109).

**When Diego's PC is in use**: no builds, servers or browser tests. Unit and component tests for the touched files are fine. The "Run the checks" tasks wait until the PC is free.

**Two notes on the order**: the size check (T021) comes after the bare console, not in the setup as the plan says, because it needs the console's files to find. The `patch` drawing is built in US1, because the boot log shows it; the `patch` command comes with US4.

**Rule numbers**: O1 to O19 are the rules in [contracts/overlay.md](./contracts/overlay.md). "Quickstart 5" is scenario 5 in [quickstart.md](./quickstart.md).

---

## Phase 1: Setup

**Purpose**: the terminal's own tokens and font, and the import rules that keep it apart.

- [x] T001 Write failing tests in `tests/unit/tokens.test.ts` for data-model.md › Tokens: every colour, size, time and limit of `tokens/terminal.json` reaches `tokens/generated/terminal.css` and `terminal.ts` and no other generated file; the contrast pairs hold 4.5:1 on clear glass and under a scan line. Then add `tokens/terminal.json`, teach `scripts/tokens.ts` the new file, and run `pnpm tokens`
- [x] T002 [P] Add the font: `src/terminal/vt323.woff2` (Google Fonts VT323 v18, Latin, `https://fonts.gstatic.com/s/vt323/v18/pxiKyp0ihIEF2isfFJU.woff2`, 17,936 bytes, SHA-256 `8ddbebcc1048154132e1d78eb9b1f7850bca1b7d857035ccf1cb4318ebc615b6`) and its licence as `src/terminal/VT323-OFL.txt`. Credit it in `content/colophon.ts` next to "Type", with its licence and source, and run `pnpm check:content`
- [x] T003 [P] Give `src/terminal/` the plain code's import rules in `eslint.config.mjs`, plus `react-markdown`, and allow `tokens/generated/terminal` only there (contracts/commands.md › `pnpm lint`)

---

## Phase 2: Foundational

**Purpose**: the console opens and closes over everything without a trace, still bare. The shared labels, the command reader and the folders are ready. **Blocks every story.**

### Tests first ⚠️

- [x] T004 [P] Write failing tests in `tests/unit/labels.test.ts`: `src/lib/where.ts` gives every place the same text as its hover label today, missions included; `src/lib/labels.ts` holds the kinds, levels, categories, section and link names the cards show today
- [x] T005 [P] Write failing tests in `tests/unit/terminal-parse.test.ts` for data-model.md › Command: spaces, capitals, 200 characters, straight and curly quotes, `>` inside and outside quotes
- [x] T006 [P] Write failing tests in `tests/unit/terminal-tree.test.ts` for data-model.md › File system: folders and order; an added item appears; empty places and folders are left out; every way of naming a place, `..` at the top, a name in two folders
- [x] T007 [P] Write failing tests in `tests/unit/terminal-store.test.ts` for data-model.md › Terminal state: each allowed step, a toggle while loading and while closing, `paused` on a normal close and on one by `open`, and every "May it open?" case
- [x] T008 [P] Write failing tests in `tests/component/terminal-host.test.tsx` with a fake history: O4 to O12; the shortcut by typed character and by the key left of 1, never with Alt or AltGr, and from inside the console; reopening while it closes, with one step only; the busy button; a failed load, its notice and the next try; the order in which focus returns (contracts/overlay.md)
- [x] T009 [P] Write failing browser tests in `tests/e2e/terminal.spec.ts`, laptop and phone. **First the reload one** (O11, quickstart 6), also on `/projects/project-1` while the 3D loads behind it. Then O1 to O10 over the hero, the flight, a card and a plain page (quickstart 1 to 7, 28, 30): address, title, place, card, scroll and focus as before; nothing downloaded before the first press, and no 3D on a plain page
- [x] T010 [P] Extend `tests/unit/check-size.test.ts` for the terminal's line and its failures (contracts/commands.md › `pnpm check:size`)
- [x] T011 [P] Change the tests that use Terminal as the way to the map: `tests/component/hero.test.tsx`, `tests/e2e/hero.spec.ts`, `switching.spec.ts`, `navigation.spec.ts` and `a11y.spec.ts` (now a button that opens the terminal), and `tests/e2e/flight-routes.spec.ts` and `arrive.spec.ts`. Those two use it to pause the flight **on the map page**, which `/dev/null` can't replace ("Enter the universe" there leads to the hero): hold the terminal's file back and use the notice's "Open the map" instead, so rules 18, 19 and 26 stay covered. They pass after T020. Extend `tests/unit/keys.test.ts` for O3

### Implementation

- [x] T012 Move the label tables out of `src/ui/cards/` and the page files into `src/lib/labels.ts`, and the place labels out of `src/universe/logic/world.ts` into `src/lib/where.ts`, until T004 passes. **No change on any page or card**: the existing card, page and world tests stay green unchanged. Its own commit
- [x] T013 [P] Implement `src/terminal/parse.ts` (data-model.md › Command: `Command.verb`, `Command.args`, `Command.text`, `Command.redirect`) until T005 passes
- [x] T014 Implement `src/terminal/tree.ts` (data-model.md › File system: `Folder.path`, `Folder.items`, `Place.path`, `Place.name`, `Place.title`, `Place.where`) until T006 passes. After T012
- [x] T015 [P] Implement `src/state/terminal-store.ts` (data-model.md › Terminal state: `Terminal state.phase`, `Terminal state.paused`, `Terminal state.failed`, `Terminal state.port`) until T007 passes
- [x] T016 Build a bare `src/terminal/console.tsx` with `terminal.css`: the modal dialog, its name and hint, the text region, the labelled command line, the Off button, the marker `sp:terminal-entry`; `exit`, Esc and `cancel` ask the host to close; focus by pointer type; keys kept from the page and the flight (contracts/terminal-dom.md › Structure, Focus). Add a stand-in for `showModal` to `tests/setup.ts`
- [x] T017 Build `src/plain/terminal-host.tsx` and mount it in `app/layout.tsx`: the shortcut, the lazy load with a retry, the history step (data-model.md › History step: `History step.spTerminal`, `History step.stepped`), leaving a left-over step, closing in every way, reopening only when the step is gone, returning the focus, `html[data-terminal]`, and the page locked without a shift in `app/globals.css` (research R1 to R4) until T008 passes. **If the reload test (T009) can't pass this way, stop and take it to Diego: the plan changes**
- [x] T018 Let the universe step aside in `src/universe/universe.tsx` and `src/universe/system/hud/hud.tsx`: the frame driver idle and the frame-rate monitor off while `paused`, the first flight's hint waiting, held keys and touches let go, the autopilot menu closed, an open card invisible but mounted, Esc not reaching the flight (research R4). Let `src/universe/address.ts` say when it is at rest, with no other change there. Register the port with `Port.ready` and `Port.showMap` (data-model.md › Port)
- [x] T019 Add the openers (contracts/terminal-dom.md › Openers): `src/plain/terminal-button.tsx` in `src/plain/site-header.tsx`, only the icon under 760 px and nothing scrolling sideways at 320 px; Terminal as a button in `src/plain/home/hero-actions.tsx`; the flight's button in `src/universe/system/hud/hud.tsx`, and the backtick alone (O3) there and in `src/universe/input/keys.ts`. Remove the old `onTerminal` parking
- [x] T020 Add the failure notice to `src/plain/terminal-host.tsx` with an error boundary around the console, and "Open the map" through `Port.showMap` in flight (contracts/overlay.md › Failure notice; research R13)
- [x] T021 Add the terminal to `scripts/check-size.ts` until T010 passes
- [x] T022 Run the checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm check:content`, `pnpm build`, `pnpm check:size`; then terminal, hero, switching, navigation, flight-routes, arrive and failure one at a time

**Checkpoint**: a plain dark console opens and closes over every page and scene, and nothing behind it changes.

---

## Phase 3: User Story 1 - Read the site as text (P1) 🎯

**Goal**: on a laptop, the T4 console with its boot log, and every place on the site readable with `ls`, `cd` and `cat`.

**Independent test**: open it over the hero, the flight, an open card and a plain page; read every place with `ls` and `cat`; close it and check that nothing changed (quickstart 2, 8 to 10, 19, 26, 27).

### Tests first ⚠️

- [x] T023 [P] [US1] Write failing tests in `tests/unit/terminal-markdown.test.ts`: our reader against `react-markdown` on every Markdown field in `content/` and on samples of what the rules allow; HTML stays text; anything unknown prints as its text (research R6)
- [x] T024 [P] [US1] Write failing tests in `tests/component/terminal-text.test.tsx`: `cat` against the rendered plain page of **every** place, both ways, and `colophon` with its page. The exceptions are listed in contracts/shell.md › Tests, and nothing else is skipped (data-model.md › Place text)
- [x] T025 [P] [US1] Write failing tests in `tests/unit/terminal-commands.test.ts` for contracts/shell.md: the prompt, `help`, `ls`, `cd`, `cat`, `whoami`, `date`, `colophon`, `history`, `clear`, `exit`, the empty line, every message, `?SYNTAX ERROR`; laptop and phone wording; the name and the job title taken from the content. `help` lists only commands that exist, never `sudo` or `rm`
- [x] T026 [P] [US1] Write failing tests in `tests/unit/terminal-session.test.ts` (data-model.md › Session: ↑ and ↓, the draft, the limits) and `tests/unit/terminal-lamps.test.ts` (data-model.md › Lamps)
- [x] T027 [P] [US1] Write failing tests in `tests/unit/terminal-fit.test.ts` (columns, a row on one line or two, where the screen starts, when MORE shows; research R7) and `tests/unit/terminal-drawings.test.ts` (`patch` at every width from 24 to 80 columns; research R8)
- [x] T028 [P] [US1] Write failing tests in `tests/component/terminal-console.test.tsx`: typing and Enter; keys on the command line except Tab; MORE with Space, PageDown and PageUp; pressing a name; only the last command's names in the Tab order; each result announced once; the boot log finishing at a key, with the letter typed; reduced motion, also switched on while open; unsafe and placeholder links as text
- [x] T029 [P] [US1] Extend `tests/e2e/terminal.spec.ts` with quickstart 8, 9, 19, 25, 26 and 27, ready to type in 1.5 s and then 1 s (SC-001), and 16 lines of 80 characters (SC-006); `tests/e2e/a11y.spec.ts` with axe on the open console, 200 % and 400 % zoom and forced colours (quickstart 21); `tests/e2e/security.spec.ts` with a session under the page policy
- [x] T030 [P] [US1] Add quickstart 22 and 23 to `tests/e2e/failure.spec.ts` (the graphics context lost; the held-back files and the blocked font are in `tests/e2e/terminal.spec.ts`), and quickstart 24 beside the other memory tests there (ten openings, memory as after the first)

### Implementation

- [x] T031 [P] [US1] Implement `src/terminal/markdown.ts` until T023 passes
- [x] T032 [US1] Implement `src/terminal/place-text.ts` with `src/lib/labels.ts` and `safeHref` (data-model.md › Place text; `Line.text`, `Line.row`, `Line.gap`, and `Part` in data-model.md › Block) until T024 passes. After T031
- [x] T033 [P] [US1] Implement `src/terminal/session.ts` (data-model.md › Session: `Session.booted`, `Session.cwd`, `Session.blocks`, `Session.history`, `Session.position`, `Session.draft`, `Session.lastRead`; data-model.md › Block: `Block.id`, `Block.cwd`, `Block.command`, `Block.lines`) and `src/terminal/lamps.ts` until T026 passes
- [x] T034 [P] [US1] Implement `src/terminal/fit.ts`, and `patch` in `src/terminal/drawings.ts` (data-model.md › Block: `Line.drawing`), until T027 passes
- [x] T035 [US1] Implement `run()` and the command table in `src/terminal/commands.ts` (data-model.md › Command: `Result.lines` and the effects `cd`, `clear`, `exit`) until T025 passes. After T032
- [x] T036 [US1] Build `src/terminal/output.tsx`: blocks, wrapping, rows with names of at least 24 px, links, MORE, the reading place on a new command and on a resize, the live region (contracts/terminal-dom.md › Structure)
- [x] T037 [US1] Build `src/terminal/command-line.tsx`: the field, history keys, paging keys, the 200-character limit, typing from the text region (contracts/shell.md › Keys, except Tab)
- [x] T038 [US1] Build `src/terminal/panel.tsx` and the S2 look in `src/terminal/terminal.css`: housing with grain, name plate, vents, power key, screen with glow and scan lines, ADDRESS, DATA and switches; short windows; forced colours (contracts/terminal-dom.md › Layouts, Forced colours; D-109)
- [x] T039 [US1] Give `src/terminal/console.tsx` its motion: rise, power-on, power-off, sink, the boot log with `patch`, and the reduced-motion versions, also when switched while open (contracts/terminal-dom.md › Motion; contracts/shell.md › Boot log) until T028 passes
- [x] T040 [US1] Run the checks as in T022, then terminal, a11y, security, failure, flight and cards one at a time. Compare screenshots with the study at S2
- [x] T041 [US1] Review: `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only); fix in the main session

**Checkpoint**: the whole site can be read as text on a laptop. On a phone it works, without its own layout yet.

---

## Phase 4: User Story 2 - Travel with a command (P1)

**Goal**: `open <name>` switches the console off and takes the visitor there, from anywhere.

**Independent test**: from the hero, the flight, a card and a plain page, `open` one place of each kind; check the end, the address and Back (quickstart 11 to 13).

### Tests first ⚠️

- [x] T042 [P] [US2] Extend `tests/unit/terminal-commands.test.ts` with `open`: what each of O13 to O19 prints, its messages, the last line of `cat`, and the wording on a plain page
- [x] T043 [P] [US2] Extend `tests/component/terminal-host.test.tsx`: the history step is gone and the console off before the trip starts, with everything behind still paused until then; one trip however many keys are pressed; the port says no or is missing, then the page opens with focus on its heading; links in the text (contracts/overlay.md › Travelling)
- [x] T044 [P] [US2] Write failing browser tests in `tests/e2e/terminal-travel.spec.ts`, laptop and phone: O13 to O19 with address, title, Back, focus and announcements; one place of each kind; no warp from the hero; no 3D from a plain page; 7 s and 2 s (SC-004); `open` just before an autopilot arrival (quickstart 29)

### Implementation

- [x] T045 [US2] Add `open` to `src/terminal/commands.ts` with its effect (data-model.md › Command: `Result.open`) and the last line of `cat` there, until T042 passes
- [x] T046 [US2] Add `Port.here` and `Port.go` (data-model.md › Port) in `src/universe/terminal-port.ts`, tested in `tests/unit/terminal-port.test.ts` and registered in `src/universe/universe.tsx`: hero at least half visible, flight, card elsewhere, the same card, `/dev/null`, and no when the hero is scrolled past or the flight is parked (research R5). It uses only the journey's existing actions, and `src/universe/address.ts` doesn't change again
- [x] T047 [US2] Travel: `src/terminal/console.tsx` prints the line, waits, powers off and tells the host (its times are the terminal's own tokens); `src/plain/terminal-host.tsx` removes the step, keeps the pause, then asks the port or opens the page; links in the text (contracts/overlay.md › Travelling) until T043 passes
- [x] T048 [US2] Run the checks as in T022, then terminal-travel, terminal, flight-routes, continue, autopilot, landing and arrive one at a time
- [x] T049 [US2] Review: `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only); fix in the main session

**Checkpoint**: the terminal is a second way to fly.

---

## Phase 5: User Story 3 - Use it on a phone (P1)

**Goal**: the P2 layout: the amber screen edge to edge, chips instead of typing, everything above the phone's keyboard.

**Independent test**: on a phone, reach, read and open a project with chips alone, then by typing (quickstart 14 to 16).

### Tests first ⚠️

- [x] T050 [P] [US3] Write failing tests in `tests/unit/terminal-chips.test.ts` for contracts/shell.md › Chips: the order at the top, in a folder and after a `cat`. The `plot` chip comes with its command (T060, T066)
- [x] T051 [P] [US3] Extend `tests/component/terminal-console.test.tsx` with a stand-in for `visualViewport`: the height follows it, not while pinch-zoomed (that the reading place stays needs real sizes: T052); under 260 px chips and strip step aside and Off joins the command line's row; a chip runs at once and never focuses the command line; opening by touch focuses the text
- [x] T052 [P] [US3] Write failing browser tests in `tests/e2e/terminal-phone.spec.ts`: four taps to a landing without the keyboard (SC-003); quickstart 15 and 16; 18 lines, or 10 above a keyboard (SC-006); landscape; a tablet with touch; laptop to phone size and back keeping text, typed line and focus; back closing only the terminal; axe on the phone layout

### Implementation

- [x] T053 [P] [US3] Implement `src/terminal/chips.ts` until T050 passes
- [x] T054 [US3] Build the chip row in `src/terminal/chip-row.tsx` and place it in `src/terminal/console.tsx` (contracts/terminal-dom.md › Structure)
- [x] T055 [US3] Add the P2 layout to `src/terminal/terminal.css`: edge to edge, name plate and Off on top, the lamp strip, safe areas, 20/22 px text, the short screen with Off beside the command line (D-112), zoom (contracts/terminal-dom.md › Layouts)
- [x] T056 [US3] Implement `src/terminal/use-visible-height.ts` (research R11) until T051 passes
- [x] T057 [US3] Run the checks as in T022, then terminal-phone, terminal, terminal-travel, a11y and navigation one at a time. Compare screenshots with the study at P2
- [x] T058 [US3] Review: `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only); fix in the main session
- [x] T059 [US3] **Gate.** With Diego's OK, push `005-terminal`; Diego tries the preview on a laptop and a phone (quickstart › By hand): the look against S2 and P2, the phone's own keyboard, the back swipe, `open`. Changes go docs first, then code

**Checkpoint**: all three P1 stories work, on both devices.

---

## Phase 6: User Story 4 - Find the fun commands (P2)

**Goal**: `plot`, `sudo`, `rm -rf /`, the void, `reboot`, and Tab completion.

**Independent test**: type each command and compare it with FR-012, with and without reduced motion (quickstart 17, 18, 20).

### Tests first ⚠️

- [x] T060 [P] [US4] Extend `tests/unit/terminal-drawings.test.ts` with `plot` at every width from 24 to 80 columns and at several moments, and `tests/unit/terminal-chips.test.ts` with the `plot` chip at the top folder, and `tests/unit/terminal-commands.test.ts` with `plot`, `patch`, `echo` with and without `> /dev/null`, `reboot`, `sudo`, the panic, and other uses of `rm` and `>`
- [x] T061 [P] [US4] Write failing tests in `tests/unit/terminal-complete.test.ts` for contracts/shell.md › Keys: one match, a common part, the list on the second Tab, folders only after `cd`, names from other folders, no match
- [x] T062 [P] [US4] Extend `tests/component/terminal-console.test.tsx`: the disk stops after six seconds, at a key, a tap, a new command, a hidden tab and closing, and announces nothing; the panic's steps; Tab on a typed line and on an empty one, Shift+Tab; all of it with reduced motion
- [x] T063 [P] [US4] Extend `tests/e2e/terminal.spec.ts` with quickstart 17, 18 and 20

### Implementation

- [x] T064 [P] [US4] Add `plot` to `src/terminal/drawings.ts` (research R8)
- [x] T065 [P] [US4] Implement `src/terminal/complete.ts` until T061 passes
- [x] T066 [US4] Add the remaining commands and the effects `reboot` and `animate` (data-model.md › Command: `Result.animate`) to `src/terminal/commands.ts`, and the `plot` chip to `src/terminal/chips.ts`, until T060 passes
- [x] T067 [US4] Play the disk and the panic in `src/terminal/output.tsx`, and complete with Tab in `src/terminal/command-line.tsx`, until T062 passes
- [x] T068 [US4] Run the checks as in T022, then terminal, terminal-phone and a11y one at a time
- [x] T069 [US4] Review: `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only); fix in the main session

---

## Phase 7: Polish & cross-cutting

- [x] T070 [P] Final reviews in parallel: `ecc:code-reviewer`, `ecc:a11y-architect` (dialog, live region, focus, touch, zoom) and `ecc:performance-optimizer` (first load, the pause, memory, the turning disk). Report only; pnpm only; `docs/` is the source of truth; no Playwright. Fix in the main session
- [x] T071 Then `ecc:e2e-runner` to review the new specs for flakiness (report only); fix in the main session
- [x] T072 Run every quickstart scenario that no automated test covers; update `specs/005-terminal/quickstart.md` if a step changed. Tick the acceptance criteria in `docs/features/05-terminal.md`, and update `pnpm check:size` in `CLAUDE.md` and the pause rule in `.claude/skills/r3f-scene/SKILL.md`
- [x] T073 Diego's device checks on the preview (quickstart › By hand), with an OK to push first: the look (SC-011), a screen reader pass, the flight as smooth after closing as before (FR-028)
- [x] T074 With Diego's OK, the full Playwright run (`pnpm test:e2e`), with low resources if the PC is in use; fix any failure and record the results for the pull request. **2026-12-26:** 953 passed, 87 skipped by design (laptop-only or phone-only), and one test in `terminal.spec.ts` passed only on its second try, at both sizes. The test pressed `>_` while "Enter the universe" joined the header; it now waits for that button, and passes 80 times in a row
- [x] T075 Run `/speckit-converge`; implement any tasks it appends. **2026-12-26:** one finding, T077; converged after it
- [x] T076 Diego approves feature 05; update the status lines in `CLAUDE.md` and `docs/README.md`; then the commit, push and pull request into `main` when Diego asks

---

## Dependencies and execution order

### Phases

- **Setup (1)**: T001 to T003, in any order.
- **Foundational (2)**: needs T001 to T003. **Blocks every story.** Tests T004 to T011 together. T012, then T014; T013 and T015 beside them; then T016 → T017 → T018 → T019 → T020 → T021 → T022.
- **US1 (3)**: needs Phase 2.
- **US2 (4)**: needs US1's `cat` and command table.
- **US3 (5)**: needs US1. Its four-tap test needs US2.
- **US4 (6)**: needs US1. It can start before US3's gate if Diego isn't available, but changes from the gate come first.
- **Polish (7)**: needs every story.

### Inside US1

T031 → T032 → T035; T033 and T034 beside them; then T036 → T037 → T038 → T039 → T040 → T041.

### Gates

| Gate | Blocks |
|---|---|
| The reload test (T009) with the history step (T017) | Everything after T017. If it can't pass, the plan changes with Diego |
| T012, labels moved with the card and page tests unchanged and green | T014, T032 |
| T059, Diego tries it on a laptop and a phone | Polish |
| T073, device checks | T076 |
| T076, Diego approves | The pull request |

## Requirement coverage

| Requirements | Tasks |
|---|---|
| FR-001, FR-002, FR-004 opening and closing | T007–T009, T015–T019 |
| FR-003 what is behind it | T009, T016, T018 |
| FR-005, FR-006 motion and boot log | T027–T029, T034, T039 |
| FR-007, FR-008 the console and its lamps | T026, T029, T033, T038 |
| FR-009, FR-021 the phone, chips | T050–T056, T059 |
| FR-010, FR-011 folders and names | T006, T014, T025, T036 |
| FR-012 commands | T025, T035, T042, T045, T060, T066 |
| FR-013, FR-014 `cat`, wrapping, MORE | T012, T023, T024, T027, T028, T031, T032, T034, T036 |
| FR-015 to FR-018 `open` | T042–T047 |
| FR-019, FR-020 history, Tab | T026, T028, T033, T037, T061, T062, T065, T067 |
| FR-022 reduced motion | T028, T039, T062, T063, T067 |
| FR-023 to FR-026 accessibility | T008, T016, T024, T028, T029, T036, T052, T070, T073 |
| FR-027, FR-028 budgets, frame rate, memory | T009, T010, T018, T021, T030, T070, T073 |
| FR-029, FR-030 privacy, failure | T003, T008, T020, T028–T030 |
| FR-031, FR-032 tests | Every "Tests first" block |
| SC-001, SC-006 | T029, T052 |
| SC-002, SC-005, SC-007 | T009, T010, T021, T024, T029 |
| SC-003, SC-004 | T044, T052 |
| SC-008, SC-009, SC-010 | T028–T030, T052, T063 |
| SC-011 | T059, T073 |

## Parallel examples

```text
Foundational tests: T004–T011 together
Foundational code:  T013, T015 together with T012; T014 after T012
US1 tests:          T023–T030 together
US1 logic:          T031, T033, T034 together
US2 tests:          T042–T044 together
US3 tests:          T050–T052 together
US4 tests:          T060–T063 together
US4 logic:          T064, T065 together
```

Builder agents: at most two, only for [P] tasks in different folders. Only one agent runs tests at a time.

## Implementation strategy

1. **Phases 1 and 2**: the risky part first, opening and closing without a trace.
2. **MVP = US1**: the site as text, on a laptop. It is the first useful version, but it isn't merged alone, because a phone needs US3.
3. **Then US2 and US3**, and stop at T059 for Diego.
4. **Then US4** (P2), then the polish.
5. Each phase ends with its tests passing and its reviews done, so the work can stop safely after any of them.

## Effort level

From `docs/engineering/sdd-workflow.md`:

| Tasks | Effort |
|---|---|
| Most tasks | `high` |
| **T017, T018** (the history step, and the universe stepping aside) | `xhigh`, for those tasks only |
| **T046, T047** (`open` from every state) | `xhigh`, for those tasks only |
| **T055, T056** (the phone layout above its keyboard) | `xhigh`, for those tasks only |

---

## Phase 8: Convergence

- [x] T077 Settle the lines of text on small phones, before T076: SC-006 asks for 18, or 10 with the keyboard open, on any phone in portrait. Measured at a Pixel 7's size: 29, and 16 with 300 px of keyboard. At an iPhone 15's: 21, and 6 with an assumed 336 px. An iPhone SE has about 16 without the keyboard once Safari's bars are counted. With Diego's choice, change SC-006 (docs first) or the layout, with a test at that size, per SC-006 (partial). **Settled by D-114:** at least 15 lines, or 5 with the keyboard open
