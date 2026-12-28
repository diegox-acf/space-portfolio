# Implementation Plan: The ship cursor

**Branch**: `008-ship-cursor` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

**Input**: the approved spec, Diego's picks (D-131 to D-133) and the plan draft he approved on 2026-12-27. The choices below are recorded as D-134 and D-135, and what the analysis changed as D-136.

## Summary

A small program of its own draws the pointer above everything, on every page. It arrives after the page has painted, and its files never on a phone. One pure function decides what stands for the mouse: the system pointer, the rocket, the aiming mark, or nothing because the reticle is there. A click on Launch hands the rocket to the warp, which draws it until the ship stands in its place.

| Question | Choice | Why |
|---|---|---|
| What draws the pointer? | Plain DOM and SVG outside React, moved by transforms (R1) | No layout work; 0.09 ms a frame on a processor slowed four times |
| How does it stand above the terminal? | It is a manual popover, shown again when a dialog opens (R3) | The only place above a modal dialog; it takes no input |
| Who decides which pointer shows? | One pure function over a small store (R4) | Exactly one pointer, testable without a browser |
| What if the page changes under a still mouse? | It looks again after things that can change it (R5) | The browser sends no event for that |
| How does the rocket know where the ship will be? | Calculated from the remembered camera and the start heading (R7) | Known long before the flash, in every view |
| How does the flat rocket become the 3D ship? | Fitted by length and span, swapped under the flash (R8) | The two are drawn differently; the flash hides the change |

## Technical Context

**Language/Version**: TypeScript 6.0.x strict, React 19.3, Next.js 16.5 static export

**Primary Dependencies**: none new. The cursor's own code uses no React, no three.js and no GSAP

**Storage**: `localStorage`, one new key `sp:cursor`

**Testing**: Vitest + Testing Library, Playwright + axe; pure logic first

**Target Platform**: browsers whose main pointer is a mouse, a trackpad or a pen; touch devices show nothing new

**Project Type**: single web app

**Performance Goals**: 60 fps in the hero and in flight with the rocket on

**Constraints**: cursor code at most 8 KB Brotli and in no first load; plain page < 150 KB; less than 1 KB more in what every page loads, at most 3 KB more in the universe's files, which a phone loads too (D-136); no layout work while the mouse moves; no inline `style` attributes (the page's security policy blocks them)

**Scale/Scope**: 1 pointer with 3 looks, 1 switch, 1 panel, 1 launch, 4 stories, 24 requirements

## Constitution Check

| Principle | Before design | After design |
|---|---|---|
| I Content first | The pointer adds nothing that is told only by it; hover and focus styles stay | Pass |
| II Print physics | The picked render: flat colours, ink edges, stamp. No glow | Pass |
| III One palette, one source | Colours from tokens; new `cursor` and `lead` groups in `motion.json` | Pass |
| IV Code-first 3D | No model added; the rocket is an SVG path in code | Pass |
| V Budgets | Its own limit, checked after every build (D-134) | Pass |
| VI Motion is optional | Reduced motion: no flame, trail, stamp, stretch or take-off; docking stays | Pass |
| VII Every metaphor earns its place | The pointer is the ship the visitor flies | Pass |
| VIII Privacy | One word on the device; nothing sent | Pass |
| IX Tests | Logic test-first; three browser specs | Pass |
| X Phones | Left out there with the reason (spec, On a phone); a test proves the rocket's files aren't downloaded | Pass |

No violations, so no complexity to justify.

## Project Structure

```text
specs/008-ship-cursor/        plan, research, data-model, quickstart, contracts/, tasks

src/cursor/index.ts           start and stop; the events it listens to (new)
src/cursor/look.ts            which pointer shows; what is under the nose (new, pure)
src/cursor/motion.ts          angle, flame, stretch, trail (new, pure)
src/cursor/drawing.ts         the rocket, mark, ring, stamps and dots (new)
src/cursor/shapes.ts          the rocket's paths, for the pointer and the warp (new)
src/cursor/cursor.css         hides the system pointer (new, arrives with the code)
src/state/pointer-store.ts    what the universe and the pointer tell each other (new)
src/plain/ship-cursor.tsx     decides whether to fetch it, and when (new)
src/plain/after-first-paint.ts   moved out of universe-gate.tsx (changed)
src/plain/cursor-preference.ts, cursor-switch.tsx, site-footer.tsx   the switch (new, changed)
src/plain/home/hero-actions.tsx  a mouse click on Launch hands the rocket over (changed)
src/universe/logic/in-sight.ts   whether the ship is in sight, by phase (new, pure)
src/universe/pointer-facts.ts     writes the flight's facts for the pointer (new)
src/universe/logic/ship-pose.ts  the waiting ship on the screen (new, pure)
src/universe/logic/lead.ts    the rocket's way through the warp (new, pure)
src/universe/warp/painter.ts, state.ts   draw it; the stars' centre (changed)
src/universe/universe.tsx     the warp's driver, the hero's hole (changed)
src/universe/system/scene.tsx, runtime.ts   ship in sight, reticle, hole, heading (changed)
src/universe/system/hud/settings.tsx, hud.tsx, quiet-flight.ts   `···`; a hovering pen points (new, changed)
app/layout.tsx, app/globals.css, tokens/motion.json, scripts/check-size.ts   (changed)
tests/unit, tests/component, tests/e2e/cursor{,-space,-launch}.spec.ts
```

**Structure decision:** `src/cursor/` as [architecture.md](../../docs/engineering/architecture.md) already names it. It never imports from `src/universe/`; the two meet only in `pointer-store.ts`.

## How it works

1. **`ship-cursor.tsx`** sits in the root layout. With a fine pointer, no forced colours, no wish for more contrast (D-137) and the switch on, it fetches `src/cursor/` after the first paint and starts it. Anything else stops it and brings the system pointer back.
2. **A mouse movement** writes the new place at once, in the event itself. Angle, flame, stretch and trail follow in a loop that ends when they have settled.
3. **`look.ts`** gets what is under the nose and what the store says (loading, ship in sight, reticle, terminal) and names the one pointer to show.
4. **The universe** writes to the store only when something changes: the ship comes into or goes out of sight, the reticle appears, a black hole is in reach.
5. **A mouse click on Launch** asks the pointer to leave. It answers with its place and angle and hides. The warp's driver draws the rocket along `lead.ts`, ends in `ship-pose.ts`, and forgets it under the flash.

## Build order

1. **Setup:** tokens, the shared rocket paths, `after-first-paint.ts`, the size check.
2. **US1 and US2 together,** because a rocket without its switch can't ship: looks, motion, drawing, the layer above the terminal, gate, switch. Gate: Diego tries it on the preview.
3. **US3:** the store, the mark, the holes, Settings.
4. **US4:** pose, path, painter, the hand-over in all three cameras.
5. Reviews, sizes, docs, the full run on GitHub, converge.

## Needed from Diego

- His OK to push after step 2, to try the rocket on the preview; the final check with a mouse and with a trackpad (SC-010) and approval; the pull request.
- **Not part of this plan, still open:** a pause button for the drifting words and the comet's trail ([later.md](../../docs/later.md)). Settings helps with a mouse only: while a card is open the flight bar can't be reached by keyboard (feature 04), and phones have no Settings (R9).

## Docs to update

`decisions.md` (D-134 to D-136, already written), `engineering/quality.md` (8 KB, and 3 KB in the universe's files), `engineering/architecture.md` (`src/cursor/`, the store, `sp:cursor`), `design/motion.md` (the final numbers), `features/08-ship-cursor.md`, `later.md` (what Settings does for the pause button), the terminal's `colophon` if it lists the cursor.

## Risks

| Risk | Answer |
|---|---|
| Two pointers, or none | One function decides; a browser test walks every page and state and counts (SC-002) |
| The pointer freezes while the page is busy | The system pointer stays while anything loads; the busiest moment after that, the scene change in the launch, happens while the warp draws the rocket |
| Every laptop browser test now runs with a hidden system pointer | Tests read behaviour, not the pointer; the hover, pointing and terminal specs run in step 2, not at the end |
| The flat rocket and the ship differ, most of all from behind in the chase view | Fitted and swapped under the flash (R8); pictures of all three views, looked at |
| An old browser without popovers | The rocket works everywhere except in the terminal, where the system pointer shows |
