# Tasks: Sound

**Input**: design documents in `specs/010-sound/` (spec and plan approved 2026-12-29, D-146 to D-149; analysis fixes with D-150)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: required (constitution IX). Pure logic is written test-first. Browser specs run with one worker, at low priority, and never beside the unit tests.

**Format**: `- [ ] T### [P?] [US#?] Description with file path`. `[P]` = different files, no dependency on an unfinished task.

**Rules for every task**: pnpm only; `docs/` wins over this file; colours, and lengths that belong to a movement, only from tokens; `src/audio/` never imports React, three.js or `src/universe/`, and the terminal never imports `src/universe/`. Port the sounds from `docs/explorations/space-sound-study.html` with their exact values: A2 and E1 only. An audio output is only ever created inside a click, or inside the key press that turns the sound on (D-150). Claude measures; Diego listens.

---

## Phase 1: Setup

- [X] T001 Record today's state from the current build, outside the repo: the output of `pnpm check:size` for T017 and T029; pictures of the hero, the flight, an open card and the sky, laptop and phone, for T020
- [X] T002 [P] A helper for the browser tests in `tests/e2e/support/sound.ts` (research R6): it serves the site's own `.ts` files to an empty test page and renders a sound offline, for its loudness and its peak, plain and through a small speaker's filter; and it counts the audio outputs a page creates, with their state and what they play

## Phase 2: Foundational

**Purpose**: the sounds and the choice, before anything on the site uses them. **Blocks both stories.**

- [X] T003 [P] Write failing tests in `tests/unit/sound-choice.test.ts`, then `src/state/sound.ts`: data-model.md `SoundChoice.muted` with blocked storage and a change in another tab, data-model.md `SoundChoice.available`, and the port `hear` (contracts/moments.md › Rules), which does nothing until somebody listens and never throws
- [X] T004 `src/audio/engine.ts` from the study: limiter, echo, the two buses, the tone and the hiss, one bus per sound with its level, a voice that can be faded early, 3 dB quieter on a phone (FR-013); the noise prepared as plain numbers when the file loads (research R3). Tests first in `tests/unit/sound-engine.test.ts` with a recording stand-in for the output, in `tests/unit/support/audio.ts`
- [X] T005 `src/audio/effects.ts` from the study's E1: one function for each data-model.md `Moment.name`; the launch without its built-in stamp; `trip` and `turn` as in research R8; whoosh lengths and the flash from `tokens/motion.json`; the breath of air and the softer rumble (FR-014); `key` and `zip` never twice the same (FR-012). Tests first in `tests/unit/sound-effects.test.ts`: every moment makes a sound, ends in time, and leaves nothing running
- [X] T006 `src/audio/chords.ts` from the study's A2, with data-model.md `Background.level`: full, back and off, no gap where the chords repeat, stops cleanly. Tests first in `tests/unit/sound-chords.test.ts`
- [X] T007 `tests/e2e/sound-levels.spec.ts`: contracts/moments.md › Loudness within 3 dB, measured a second after the start and with fixed chance; SC-003, everything at once below −1, and every sound still there on a small speaker (FR-013)
- [X] T008 [P] Write failing tests in `tests/unit/check-size.test.ts`, then the line "Sound" in `scripts/check-size.ts`: its marker, 10 KB, in no page's first load and in neither list of the universe's files

**Checkpoint**: each sound measures as in the study; the site is unchanged and silent.

## Phase 3: User Story 1 - Hear the trip, and mute it (P1) 🎯 MVP

**Goal**: the launch, the flight, landings, cards and the turn are heard, with a mute button always in sight.
**Independent test**: quickstart 1 to 9, 13 and 16.

- [X] T009 [US1] Write failing tests in `tests/unit/sound-gate.test.ts`, then `src/universe/sound/gate.ts` (research R2, R3, R5): data-model.md `Gate.file`, `Gate.output`, `Gate.audible`; fetched when idle and never while muted; created in the first click on something pressable, before that click's own handler; "ambient" where the browser offers it; the first click that is the mute button; a click before the file is there; unmuting, also by a key (D-150); fade, then suspend; the quieter phone; an output the browser stopped by itself; no audio in the browser; a failed file
- [X] T010 [US1] Write failing tests in `tests/unit/sound-director.test.ts`, then `src/audio/director.ts` and `src/audio/index.ts` with its marker (contracts/moments.md): `press`, `launch`, `trip`, `turn`, `land`, `cardOpen`, `cardClose` from the journey store; data-model.md `Moment.kind` and `Moment.gap`, at most 24 voices; the warp's flash and a skip, a landing called off or cut short by reduced motion, a card that was there before, a crossfade; the background steps back and returns; nothing is played later that was dropped
- [X] T011 [US1] Start the gate with the universe in `src/universe/universe.tsx` and end it with it: plain view, a failure or a lost context fades the sound. A skipped warp reports there, and a press on a place or the observatory in `src/universe/system/hud/hud.tsx`, `src/universe/observatory/sign.tsx` and `src/universe/sky/hud.tsx`
- [X] T012 [US1] Write failing tests in `tests/component/mute-button.test.tsx`, then `src/universe/sound/mute-button.tsx` and its styles in `app/globals.css` (contracts/controls.md › The mute button): name, `aria-pressed`, "Sound off" and "Sound on", hidden without sound; a click made while it loads isn't lost; the focus rules
- [X] T013 [US1] The button's three places: an empty slot in `src/plain/home/hero.tsx` that the universe fills, reported to the gate when it scrolls out of view (D-149); `src/universe/system/hud/hud.tsx` after "plain view", also beside an open card; `src/universe/sky/hud.tsx`. The phone's bar keeps to two rows (D-130), and the hero's button leaves with the turn to the sky
- [X] T014 [P] [US1] Write failing tests in `tests/component/flight-settings.test.tsx`, then `src/universe/sound/sound-switch.tsx` in `src/universe/system/hud/settings.tsx` (FR-006)
- [X] T015 [US1] `M` (contracts/controls.md › `M`): one handler for all, `muteByKey` in `src/universe/sound/mute-button.tsx`, heard in `src/universe/system/hud/hud.tsx` also during a landing; in `src/universe/system/card/land-card.tsx` outside its fields; in `src/universe/sky/hud.tsx`; `aria-keyshortcuts` and the help texts in the flight and the sky. Tests first in `tests/component/mute-button.test.tsx`, `tests/component/flight-settings.test.tsx`, `tests/component/land-card.test.tsx` and `tests/component/sky-hud.test.tsx`
- [X] T016 [US1] `tests/e2e/sound.spec.ts` for quickstart 1 to 9, 13 and 16, laptop and phone, with axe on the three screens and 400 % zoom (SC-001, SC-002, SC-004, SC-007); a sound begins within 50 ms of its moment (FR-010)
- [X] T017 [US1] Compare the sizes with T001: the hero's files +< 2 KB, every plain page +< 0.5 KB (FR-016)
- [X] T018 [US1] Run the specs this touches: `tests/e2e/{hero,a11y,launch,landing,flight,cursor-space,sky,sky-look,sky-routes,failure,switching,loading}.spec.ts`; fix what broke
- [X] T019 [US1] Reviews in parallel (TypeScript, React), fixes, all unit and component tests, commit
- [X] T020 [US1] Look at it: the button on the hero, the flight, a card and the sky, laptop and phone, on and muted, against the study and T001
- [X] T021 [US1] **Gate: Diego listens on the preview** (pushed with Diego's OK): speakers, headphones and a phone, with music playing and in silent mode (quickstart 14, 17); the trips and the turn, which the study didn't have (research R8); the button. Changes before phase 4

**Checkpoint**: the trip can be heard, and muted everywhere.

## Phase 4: User Story 2 - The terminal and the black hole (P2)

**Goal**: the console clacks and hums, the black hole zips, the trap rumbles.
**Independent test**: quickstart 10 to 12.

- [X] T022 [US2] Write failing tests in `tests/unit/sound-round.test.ts`, then data-model.md `Round.state` in `src/audio/director.ts`, and `src/universe/universe.tsx` reports letters, the asteroid and its crack through the port without allocating in a frame: one round per arrival, begun only by the ✦; the terminal, scrolling and the sky's turn as the data model says
- [X] T023 [US2] The terminal, tests first in `tests/unit/sound-director.test.ts` and `tests/component/terminal-console.test.tsx`: `switch` and `hum` from the terminal store; `src/terminal/console.tsx` reports keys and presses on its buttons, without repeats and pasted text, and a text its own void has eaten; the hum comes back with the sound
- [X] T024 [US2] Write failing tests in `tests/unit/terminal-commands.test.ts`, then `mute` in `src/terminal/commands.ts` and `src/terminal/console.tsx` (contracts/controls.md › Settings and the terminal): in `help` and Tab, over a plain page, without sound in the browser (data-model.md `SoundChoice.available`)
- [X] T025 [US2] The void and the trap in `src/audio/director.ts`, tests first in `tests/unit/sound-director.test.ts`: `zip` when `src/universe/system/scene.tsx` reports a text eaten, `trap` while the ship falls, waiting under the terminal and faded when the autopilot frees it, `collected` with its words
- [X] T026 [US2] Add quickstart 10 to 12 to `tests/e2e/sound.spec.ts`, and run `tests/e2e/{terminal,terminal-phone,void-feed,void-trap,hero}.spec.ts`; fix what broke
- [X] T027 [US2] Reviews in parallel (TypeScript, React), fixes, all unit and component tests, commit

**Checkpoint**: every moment in FR-009 has its sound.

## Phase 5: Finish

- [X] T028 [P] The colophon's line about the sounds in `content/colophon.ts`: made in code, no recordings
- [X] T029 Measure: `pnpm check:size` against T001 (SC-005); frame rate with sound on and off on the landing page, in flight and in the sky (SC-006); ten trips leave no voice running and one audio output
- [X] T030 Final reviews in parallel (code, accessibility, performance), fixes, then the browser tests' own review; commit
- [X] T031 Docs: the list in plan.md › Docs to update, the size limit in `specs/001-plain-view/contracts/commands.md`, the acceptance list in `docs/features/10-sound.md`, the status lines in `CLAUDE.md` and `docs/README.md`
- [X] T032 `/speckit-converge`
- [X] T033 The full browser run, on GitHub with the pull request (D-122), and Lighthouse on the preview against the live site; push and pull request with Diego's OK
- [X] T034 Diego's check: ten minutes on speakers, headphones and a phone (SC-008), and approval

## Dependencies

- Setup → Foundational → US1 → gate T021 → US2 → Finish. T004 → T005 and T006 → T007, which also needs T002.
- US1: T009 needs T003; T010 needs T003, T005 and T006; T011 needs T009 and T010; T012 and T014 need T003; T013 needs T009 and T012; T015 needs T012; T016 to T020 need everything before them.
- US2: T022, T023 and T025 share `director.ts`: one after the other. T024 needs T003 only.
- US2 doesn't change what US1 built, except the director's list of moments.
- **MVP**: US1. It can go live without US2, if `mute` (T024) comes along: the terminal covers the button while the chords play.

**In parallel**: T002 and T003 beside T001; T008 beside T004 to T007; T012 and T014 beside T009 and T010; T024 beside T022; T028 at any time.

## Coverage

| Requirements | Tasks |
|---|---|
| FR-001, FR-002 | T009, T016 |
| FR-003 | T012, T013, T016, T020 |
| FR-004 | T015, T016 |
| FR-005 | T003, T016 |
| FR-006 | T014, T024 |
| FR-007 | T009, T011, T013, T016 |
| FR-008 | T004 to T006, T016 |
| FR-009 | T005, T010, T022, T023, T025 |
| FR-010 | T005, T010, T016 |
| FR-011 | T006, T007, T010 |
| FR-012 | T004, T007, T010, T023 |
| FR-013 | T007, T009, T021 |
| FR-014 | T005, T010, T016 |
| FR-015 | T012, T030 |
| FR-016 | T008, T017, T029 |
| FR-017 | T022, T029 |

| Success criteria | Tasks |
|---|---|
| SC-001, SC-002 | T009, T016 |
| SC-003 | T007 |
| SC-004 | T010, T016, T026 |
| SC-005 | T008, T009, T029 |
| SC-006 | T029 |
| SC-007 | T012, T016, T030 |
| SC-008 | T034 |
