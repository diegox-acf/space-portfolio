# Implementation Plan: Sound

**Branch**: `010-sound` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

**Status**: Approved by Diego on 2026-12-29 (D-147 to D-149)

## Summary

The picked sounds become one small file of our own code. It listens to what the site already does (the journey, the terminal, the black hole) and plays a sound for each moment. A round button and one stored choice turn all of it off.

| Question | Choice | Why |
|---|---|---|
| What makes the sound ([R1](./research.md)) | The browser's Web Audio, with the study's own helpers; no library | The picked sounds are 2.3 KB; it is exactly what Diego heard |
| When it is fetched ([R2](./research.md)) | Its own file, once the universe shows, and not when muted (**D-148**) | The first press can be heard itself, and the first view doesn't wait |
| When it starts ([R3](./research.md)) | The first click on something pressable creates the audio output (**D-148**), or the key that turns the sound on (**D-150**) | Browsers and the constitution ask for it |
| How it knows what happens ([R4](./research.md)) | It follows the stores that exist; a small port reports what no store knows | Almost no change to finished features |
| Where it can be heard ([R5](./research.md)) | While the flight, the sky or the hero with its button is on the screen (**D-149**) | The mute button is there, and only there |
| How loud ([R6](./research.md)) | The study's levels behind one limiter, measured in the tests | Claude can't hear, but can measure |

## Technical Context

**Language/Version**: TypeScript 6.0.x (strict), React 19.3.x, Next.js static export

**Primary Dependencies**: none new. Web Audio, zustand

**Storage**: `localStorage`, key `sp:muted`

**Testing**: Vitest with a recording stand-in for the audio output (moments, limits, choice), Testing Library (button, switch), Playwright at laptop and phone size, with the real output counted and the real source files rendered offline for loudness, axe

**Target Platform**: current Chrome, Edge, Firefox and Safari, laptop and phone

**Project Type**: static website with a client-only 3D layer

**Performance Goals**: a sound starts within 50 ms of its moment; no change in frame rate

**Constraints**: sound's own file < 10 KB, hero files +< 2 KB, a plain page's first load +< 0.5 KB (Brotli); no audio output before the first click or the key that turns it on; no audio files

**Scale/Scope**: 2 stories, 17 requirements, 8 success criteria; 1 background, 14 moments, 3 places for the mute button

Nothing is left to clarify.

## Constitution Check

| Principle | Before the design | After the design |
|---|---|---|
| I. Content first | – | Pass: nothing needs sound. Without it the button isn't shown, and the site is as before |
| II. Print physics | How it sounds is Diego's choice | Pass: A2 E1 H0 B1 picked by ear. Two sounds the study didn't have wait for Diego's ear on the preview |
| III. One source | Sounds have times and strengths of their own | Pass: a sound that belongs to a movement takes its length from `tokens/motion.json`. What makes a stamp a stamp (pitch, decay) is its drawing and lives in one file, like a model's measurements |
| IV. Code-first 3D | – | Not touched |
| V. Budgets | New code | Pass: about 5 of 10 KB, checked by the build |
| VI. Motion is optional | Never before the first click; nothing by sound alone | Pass: the output is created in the click, or in the key press that turns the sound on (D-150, constitution 1.0.1). Softer and shorter with reduced motion |
| VII. Metaphors | – | Pass: every sound belongs to something that is seen |
| VIII. Privacy | – | Pass: one stored word on the device. Nothing requested from anywhere else |
| IX. Tests | – | Pass: moments and limits test-first; browser specs for both stories |
| X. Phones | Small speakers, silent mode | Pass: quieter, checked for what a small speaker can play; 44 px button |

No exceptions are needed.

## Project Structure

### Documentation (this feature)

```text
specs/010-sound/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/   moments.md · controls.md
├── checklists/  requirements.md
└── tasks.md     (next step)
```

### Source code

```text
src/audio/                    the sound's own file, fetched on demand
├── index.ts                  startSound(output): what the gate gets; marker for the size check
├── engine.ts                 limiter, echo, buses; a tone and a hiss with their envelopes
├── effects.ts                E1: one function per effect
├── chords.ts                 A2: the background
└── director.ts               which moment plays what, and what ends it
src/state/sound.ts            the choice (sp:muted) and the port for moments no store knows
src/universe/sound/
├── gate.ts                   fetches the file, creates the output in a click, says when it may be heard
├── mute-button.tsx           B1, for the hero, the flight and the sky
└── sound-switch.tsx          for Settings
```

**Touched:** `universe.tsx` (letters, asteroid and a skipped warp report; the hero's button; the gate starts with the stage), the scene's eaten texts, the places and the observatory that are pressed, the hero (an empty place for the button, as the sign has), `system/hud/hud.tsx` (button, `M`), `system/hud/settings.tsx`, the open card (`M`), `sky/hud.tsx` and `sky/look.ts` (button, `M`), the terminal (key presses report; the `mute` command), `app/globals.css`, `scripts/check-size.ts`, the help texts that list the keys.

**Structure Decision:** `src/audio/` knows the stores but no React, no three.js and nothing of the page. `src/state/sound.ts` is the only part the terminal and the universe both import.

## How it works

1. **The universe shows.** Unless the visitor muted the site, the gate fetches the sound's file when the browser is idle, after two seconds at the latest: a scene drawn without a graphics card leaves no idle moment. A press that comes first fetches it at once. The file prepares its noise as plain numbers; no audio output exists yet.
2. **The first click** on a button or link creates the output and hands it to the file. The stamp of that same click is already heard.
3. **The director** follows the journey, the terminal and the void, and plays the moment's sound. A movement has one voice: when it is skipped or turns back, it fades within 100 ms.
4. **Out of the picture** (a plain page, the text below the hero, a hidden tab) everything fades and the output is suspended, which also saves battery.
5. **Muting** fades within 30 ms, then suspends. Unmuting creates or resumes the output in that same press, click or key.
6. **If anything fails,** the button goes away and the site stays silent.

## Build order

| Step | What | Stop |
|---|---|---|
| 1. Foundation | The choice and the port; engine, effects and chords from the study, with the loudness tests; the size check | – |
| 2. US1 | Gate, director for clicks, launch, trips, landing, cards and the turn; background; button, switch, `M` | **Diego listens on the preview,** with speakers, headphones and a phone |
| 3. US2 | Terminal, letters and asteroid, void, trap; `mute` | – |
| 4. Finish | Sizes, frame rate, reviews, docs, the full run on GitHub | **Diego listens for ten minutes** and approves the feature |

## Needed from Diego

- **Approval of this plan** with D-148, D-149 and the last three points of D-147: given on 2026-12-29.
- **Ears,** twice: after step 2 and at the end.

## Docs to update

With the approval: `docs/decisions.md` (D-148, D-149; D-147 confirmed), `docs/engineering/architecture.md` (`src/audio/`, when it is fetched), `docs/features/10-sound.md` and `docs/features/05-terminal.md` (`mute`).

At the end: `docs/engineering/quality.md` (sizes, `M`), `docs/design/components.md` (the button), `docs/README.md`, `docs/roadmap.md`, `CLAUDE.md`.

## Risks

| Risk | What we do |
|---|---|
| It sounds different on real speakers than in the study | The tests hold the study's levels; Diego listens after step 2, before the rest is built |
| Safari starts the output late or not at all | It is created and resumed inside the click itself. Not tested by us: Diego's phone decides |
| The hero's files grow past 2 KB | Only the gate, the button and the choice are there; all sounds are in their own file |
| The background gets on somebody's nerves | It is the quietest thing, and the button is always in sight. A switch of its own would be a new decision |
