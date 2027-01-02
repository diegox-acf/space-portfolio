# Implementation Plan: Phones and flight

**Branch**: `013-phones-and-flight` | **Date**: 2027-01-02 | **Spec**: [spec.md](./spec.md)

**Status**: Approved by Diego on 2027-01-02 (D-180 to D-184)

## Summary

One menu component replaces the buttons of three bars, and the switches move into it. The joystick is one more way to fill the flight's input, next to keys and a hold on the sky. The risky rules (breaking out of the pull, the 20° at the lamp, the joystick's turning) were tried against the real flight code first, and their numbers are in the plan.

| Question | Choice | Why |
|---|---|---|
| The menu ([R1](./research.md), [R2](./research.md)) | One component for three screens; the card is no longer modal (**D-180**) | The pause switch has to be reachable with a card open, also for a screen reader |
| `/#projects` ([R3](./research.md)) | Plain from the first paint; the universe is unloaded, nothing is remembered (**D-181**) | The same path as "continue in plain view" |
| The joystick ([R4](./research.md)) | The push sets the thrust and the top speed | Without the second, a light push would reach full speed within seconds |
| Out of the pull ([R6](./research.md)) | One press starts a movement of its own, 1.4 s at most | 294 of 294 tries got out |
| The lamp ([R7](./research.md)) | 20° to start, 30° to go on; the old aim after the edge has turned the ship, until somebody steers (**D-182**) | Otherwise ships that bounce along the edge get through by chance |
| The pause ([R8](./research.md)) | A second clock that waits; the sky's real turn waits too (**D-183**) | Nothing jumps, and what the visitor does isn't touched |
| The engine ([R9](./research.md)) | One held sound in the chords' channel | It steps back under the launch and the trap by itself |
| The hero's files ([R12](./research.md)) | 280 KB, checked by the build (**D-184**) | The allowance per feature is used up; today 268.5 KB |

## Technical Context

**Language/Version**: TypeScript 6.0.x (strict), React 19.3.x, Next.js 16.5 static export

**Primary Dependencies**: none new. three.js 0.187, React Three Fiber, zustand, Web Audio

**Storage**: `localStorage`, new keys `sp:pause` and `sp:keys`

**Testing**: Vitest (knob, break-out, way through, clock, store, sections), Testing Library (menu, bars, card, line of keys), Playwright at laptop and phone size with two fingers and axe

**Target Platform**: current Chrome, Edge, Firefox and Safari, laptop and phone

**Project Type**: static website with a client-only 3D layer

**Performance Goals**: 60 fps laptop, 30+ phone; the landing page's text under 2.0 s on a mid-range phone

**Constraints**: hero files at most 280 KB, sound 10 KB, a plain page's first load at most 150 KB and not over 0.5 KB more than today (Brotli); nothing new in the 3D scene

**Scale/Scope**: 7 stories, 32 requirements, 10 success criteria; 3 screens, 1 menu with 13 entries

Nothing is left to clarify.

## Constitution Check

| Principle | Before the design | After the design |
|---|---|---|
| I. Content first | The sections leave the 3D landing page | Pass: they stay in the HTML, and show in plain view, without JavaScript, after a failure and at their own addresses |
| II. Print physics | Looks picked: M1 H2 J1 T1 B1 A1 S1 N1 K2 L2 | Pass: built from the study's values |
| III. One source | The same entries on three screens | Pass: one component; sizes and timings in `tokens/`, section names in one file |
| IV. Code-first 3D | – | Pass: no new objects; the sound is made in code |
| V. Budgets | The hero's allowance is used up | Pass with D-184: about 274 of 280 KB, far under 1 MB |
| VI. Motion is optional | New movements: sheet, knob, break-out, rocket | Pass: each has its calm version, and the pause goes further than before |
| VII. Metaphors | – | Pass: an engine strong enough leaves the pull, because the ship never crosses the horizon |
| VIII. Privacy | – | Pass: two words on the device, nothing is sent |
| IX. Tests | – | Pass: the rules test-first, a browser spec for every story |
| X. Phones | The reason for the feature | Pass: 44 px at least, two thumbs, tried on an iPhone at the first stop |

No exceptions are needed.

## Project Structure

### Documentation (this feature)

```text
specs/013-phones-and-flight/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/   menu.md · landing-page.md · flying.md · edges.md · still.md · engine.md
├── checklists/  requirements.md
└── tasks.md     (next step)
```

### Source code

```text
src/lib/home-sections.ts              the sections' names
src/state/still.ts                    the pause choice
src/state/keys-line.ts                line of keys, open or closed
src/state/engine-port.ts              speed and Boost, for the sound
src/universe/menu/menu.tsx            button, sheet or panel, Esc, focus
src/universe/menu/entries.tsx         the shared entries; still-switch.tsx
src/universe/menu/menu.css
src/universe/overlay/hero-corner.tsx  speaker and menu on the landing page
src/universe/logic/knob.ts            finger to knob, knob to input
src/universe/logic/break-free.ts      out of the pull
src/universe/system/hud/joystick.tsx
src/universe/system/hud/keys-line.tsx
src/audio/hull.ts                     the engine's sound
```

**Touched**: `app/page.tsx`, `app/globals.css`; `tokens/{layout,motion}.json`; `src/plain/{boot-script.ts,universe-gate.tsx,nav-links.tsx}`, `src/plain/home/{hero-actions,sections}.tsx`; `src/state/{mode-store,start-decision,journey-store,pointer-store}.ts`; `src/universe/{universe.tsx,stage-driver.ts}`, `src/universe/logic/{flight,trap,heliopause,lead,tagline-type}.ts`, `src/universe/input/press.ts`, `src/universe/warp/painter.ts`; `src/universe/system/{runtime.ts,scene.tsx,assemble.ts,body.ts}` and the bodies that move by themselves, `system/hud/{hud,controls,land-prompt,void-notices}.tsx`, `system/card/land-card.tsx`; `src/universe/sky/{hud,strip}.tsx`, `sky/{index.ts,lens.ts,sky.css}`; `src/audio/{director,index}.ts`; `scripts/check-size.ts`.

**Removed**: `system/hud/settings.tsx`, `sound/sound-switch.tsx`, the camera button.

**Structure Decision**: as before. Pure rules in `universe/logic`, HTML over the flight in `system/hud`, what all three screens share in the new `universe/menu`.

## How it works

1. **The menu** sits in the corner of each bar. Each screen hands in its own entries, and closes the menu when something else begins. The flight also lets go of its controls while it is open.
2. **Every frame in flight** the scene merges keys, knob, a hold (laptop only) and the Boost button into one input, as it does today with three of them. Autopilot, edges and trap don't know where the input came from.
3. **A press of Boost during a fall** sets `breaking` in the journey. The scene then moves the ship outward itself and gives it back 2 units past the ring.
4. **At the lamp** `heliopause.ts` keeps its count. New are the wider angles, the leaning, and the memory of having been turned back.
5. **The pause** makes one number 0: the seconds that ambient things count. Name, typed line and sky have a rule each.
6. **The engine** hears speed and Boost through its port; the director opens and closes it with the journey, the terminal and the speaker.
7. **A section address** is recognised in `<head>`, before the first paint, so the page is plain at once and no 3D is loaded.

## Build order

| Step | What | Stop for Diego |
|---|---|---|
| 1. Foundation | Tokens, section names, stores, `most` in the flight, the menu helper for browser tests | – |
| 2. US1 | Menu, the three bars, landing page buttons, the sky's strip, the card's Tab order, old buttons out | – |
| 3. US2 | Joystick, Boost and Land, tap only, hint | **On the preview, on the iPhone**: how the joystick feels, the home bar, the menu |
| 4. US3 | Sections hidden, section addresses | – |
| 5. US4 | Break-out, the lamp | – |
| 6. US5 | The second clock in all three scenes, the switch | – |
| 7. US6, US7 | Line of keys, engine, rocket | **On the preview, iPhone and laptop**: the engine's sound, the rocket, the black hole, the lamp |
| 8. Finish | Sizes, access, final reviews, docs, converge | Approval, then the pull request |

First tests: in step 4, that a link to `/#projects` already has its section in the address when the page changes (R3). In step 6, two pictures ten seconds apart (SC-007), before the switch is called done.

## Decisions

In full in [docs/decisions.md](../../docs/decisions.md).

- **D-180 · The card beside the menu:** a card no longer tells screen readers that it is the only thing on the page (`aria-modal`). Tab leads from it into the menu and back; everything else behind it stays unreachable.
- **D-181 · A section address is plain for now:** opening or following `/#projects` shows the plain page and unloads the universe. Nothing is remembered. A paused flight is over then; "Enter the universe" starts at the landing page.
- **D-182 · The way to Planet 404 in numbers:** 20° to start, 30° to go on, and the ship leans toward the lamp. After the edge has turned a ship back, it needs the old 6° until the visitor steers, so nobody gets through by letting the ship bounce.
- **D-183 · The pause also holds the real sky:** the stars' real turn waits, and catches up when the visitor turns the sky. Otherwise the picture would still change.
- **D-184 · One limit for the hero's files:** 280 KB (Brotli), checked by the build, for features 13 and 14 together. Today 268.5 KB; this feature uses 7 KB at most.

## Needed from Diego

- An OK to push at the two stops, so that there is a preview.

## Docs to update

Done with the approval: `decisions.md`, features 04, 11 and 13, `engineering/quality.md`, `engineering/architecture.md`. While building: `CLAUDE.md` (status, `check:size`), `design/motion.md` (what the pause stops), `engineering/architecture.md` (`readHere`, the engine's port), and W1 and W2 in feature 011's `way-through.md`, which point here.

## Risks

| Risk | Answer |
|---|---|
| The joystick feels wrong on a real iPhone | It comes early, and Diego tries it at the first stop. All its numbers are tokens |
| Safari's home bar, rubber-band scrolling or double-tap zoom get in the way | I can only test Chrome's phone mode here. It is on the list of the first stop |
| The engine is too quiet on a phone's speaker, which hardly plays below 200 Hz | Diego listens at the second stop; the filter is one number |
| Something still moves while paused | A browser test compares two pictures of each screen |
| Many browser tests press the old buttons | One helper, changed in step 1, before the buttons go |
| `universe.tsx` and `scene.tsx` are long already | New rules go into files of their own; both only call them |
| Google sees the home page in the 3D view, where the sections aren't displayed | They stay in the HTML, and every section has pages of its own in the sitemap |
| 280 KB is too little for feature 14 | It is measured after each step; feature 14's loading page can have a file of its own |
