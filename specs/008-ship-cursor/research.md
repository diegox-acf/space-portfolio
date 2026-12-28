# Research: The ship cursor

Phase 0 of [plan.md](./plan.md). Each entry says what was decided, why, and what was turned down. "Study" is [space-cursor-study.html](../../docs/explorations/space-cursor-study.html). Measurements were made on 2026-12-27 on the built site in Chromium, on Diego's laptop.

## R1 · Drawn by plain DOM, outside React

**Decision:** one fixed layer over the window with an SVG rocket, an SVG mark, twelve dots and four stamps. Each moves by `transform` and `opacity` only.

**Measured** with the mouse moving all the time, for 4 s each:

| | Frames a second | Pointer's own time per frame | Layouts, without → with |
|---|---|---|---|
| Flight | 60 | 0.02 ms | 11 → 9 |
| Hero, processor slowed 4 times | 60 | 0.08 ms | 48 → 49 |
| Flight, processor slowed 4 times | 60 | 0.09 ms | 9 → 9 |

**Found on the way:** a turn written into the SVG's `transform` attribute costs a layout in most frames (202 in 4 s instead of 11, with nothing else changed). The turn goes into the CSS transform instead. And the page's policy (`style-src 'self'`) blocks `style="…"` in markup, so styles are set from code or come from `cursor.css`.

**Turned down:** a CSS `cursor: url(…)` picture (can't turn, stretch or trail); a canvas over the window (redraws the whole screen); React state (a render for every movement).

## R2 · The nose is written in the event

**Decision:** `pointermove` writes the place itself. The loop only adds what may follow gently. The loop starts with an event and ends once angle, flame, stretch, trail and stamps have settled. Its easing is time-based, so 60 and 120 Hz screens look the same.

**Why:** FR-002 allows no delay, FR-022 no work without change. The study polled every frame.

## R3 · Above the terminal

**Problem:** the terminal is a modal `<dialog>`, which the browser puts above any `z-index`.

**Decision:** the layer is a `popover="manual"` with `pointer-events: none`. When a dialog opens, the layer is hidden and shown again, which puts it on top. **Tested:** visible above the dialog; clicks, typing, focus and Esc still reach the dialog; it stays when the dialog closes.

**Without popovers** (older browsers): a plain fixed layer; while a dialog is open the system pointer shows.

**Turned down:** moving the layer into the dialog (the terminal would have to know about it, and its glass covers it); opening the terminal without `showModal()` (feature 05's focus rules rest on it).

## R4 · One function decides

**Decision:** `lookFor(state)` returns `system`, `rocket`, `mark` or `none`; the order of its rules is in the [data model](./data-model.md). It is pure, so every mix of states is a unit test. `cursor.css` hides the system pointer while `<html data-cursor>` is set. The attribute and the drawing change in the same step, so there is one truth and never two pointers.

**What it reads:** what is under the nose, `mode-store` (loading), `terminal-store`, and the new `pointer-store`: ship in sight, reticle, hole, lead. The universe writes there only on a change. The store is a few lines in the first load; the rest arrives with the rocket.

**"Loading"** is `document.readyState` before `complete`, or a universe that is `checking` or `loading`. So the system pointer stays through the loading screen (FR-007).

## R5 · The page changes under a still mouse

**Measured:** when a button appears or goes away under a still mouse, no pointer event comes. After scrolling one does.

**Decision:** after a click, a key, a scroll, a resize, a change in one of the stores or a new page, the pointer looks again at what is under it every 100 ms for 700 ms, longer than any panel or card takes to open. Then it rests.

**Turned down:** asking in every frame (work without change); watching the whole page for mutations (the hero and the terminal change all the time).

## R6 · What it docks on

**Decision:** the nearest `a[href]`, `button`, `summary`, `label` or element with a button-like role that isn't `disabled` or `aria-disabled`. A disabled button does get pointer events in Chromium, so the check is needed.

**Where the browser draws its own pointer,** the rocket hides: scrollbars (the event lies beyond the element's inner width), `<select>`, `<video>` with controls, and outside the window.

## R7 · Where the ship will be

**Decision:** `ship-pose.ts` calculates place, angle, length and span on the screen from the remembered camera view, the start heading and the window's size, with the camera functions the scene itself uses.

**Known in time:** in the two chase views the ship always points up, so everything is known at the click. From above, the heading depends on the date. The solar system is mounted 0.3 s into the launch and reports it, and the rocket turns only in the last quarter, after 1.9 s.

**Measured** at 1280 × 720:

| View | Nose | Angle |
|---|---|---|
| Top-down, 2026-12-27 | 641, 379 | 86°, almost straight down |
| Chase | 640, 442 | −90° |
| High chase | 640, 413 | −90° |

**If the solar system is late,** the warp holds as today, and the rocket holds with it, facing up. The pose then arrives together with the flash. Nothing waits for the rocket (FR-018).

**Turned down:** reading the place from the running scene only (known too late when it is slow); always turning the ship to face up (changes where the flight starts).

## R8 · The flat rocket becomes the ship

**Tried** on the built site in all three views: the drawing laid over the real ship, then seen through the flash.

- **Fitting the whole outline fails in the chase view:** the ship is seen from behind and its lower fin hangs far below the body, so the drawing came out much too long.
- **Decision:** fit the hull and the two side fins. Length and span are fitted separately, because the drawing is stubbier than the ship: 1.47 and 0.93 from above, 2.60 and 3.64 in the chase view, 1.55 and 1.24 in the high one (at 1440 × 810).
- **The drawing lies under the flash** and is gone when 30 % of the flash has passed. Drawn over it, as in the study, the two outlines were visible together for a moment in the chase view.

**Turned down:** drawing the 3D ship during the warp (two scenes at once); a second drawing of the ship from behind (a third rocket to keep in step).

## R9 · Settings

**Decision:** `hud/settings.tsx`, a cream panel in the autopilot's place and look, with the footer's two switches as the same components. One panel at a time; the terminal closes both. Focus moves into it and goes back as with the autopilot. Its state lives in the HUD, not in the journey.

**Measured:** with the `···` button the bar stays in one row from 768 px up, with 163 px to spare, and 133 px with a wide font.

**Limit found:** with a card open, the bar is out of the Tab order (feature 04: the card has the keyboard). A mouse reaches Settings then, a keyboard only after take-off. So Settings alone doesn't settle the pause button of `docs/later.md`.

## R10 · The switch and the choice

**Decision:** `sp:cursor` holds `off`; no key means on. The gate reads it before it fetches anything, so a rocket that is off never appears and is never downloaded. The switch is a copy of the reduced-motion one, shown by CSS only where the main pointer is fine.

**Not needed:** the script in `<head>`, which the plan draft mentioned. Nothing shows before the code arrives, so nothing can flash.

## R11 · Tests

- The browser tests move a real mouse and read the layer: one look at a time, and the nose's place through `getBoundingClientRect()` of a marked point in the drawing.
- Phone size: no request for the cursor's files, no switch, no `···`.
- The launch: pictures and the drawn pose at fixed steps of the fake clock, then the ship's real place through three's devtools hook, as features 03 and 04 do.
