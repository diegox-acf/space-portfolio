# Research: The /now comet

Phase 0 of [plan.md](./plan.md). Each entry says what was decided, why, and what was turned down. "Study" is [space-comet-study.html](../../docs/explorations/space-comet-study.html). Measurements were made on 2026-12-27 with the site's own path, planets and clocks: 20 minutes of flight from five start dates.

## R1 · One asteroid for the hero and the system

**Decision:** `src/universe/materials/asteroid.ts` holds the rock's shape (an icosahedron pushed out by fixed waves) and the trail's proportions (three bands: half-width, length, colour; the ink edge). `observatory/rock.ts`, `overlay/trail.ts` and `system/comet.ts` read them from there.

**Why:** FR-001 asks for one source. The hero draws its trail in 2D and the system in 3D, so they can share the numbers, not the drawing.

**Check:** the numbers are moved without a change. A test compares the rock's points with today's; pictures of the hero's return before and after must match.

**Turned down:** drawing the system's trail on the 2D canvas (planets couldn't stand in front of it); a copy of the numbers.

## R2 · The trail is nested cones

**Decision:** one mesh of four cones around the axis away from the sun: ink, `orange`, `sun`, `cream`, drawn in that order without writing depth. 20 rings of 10 points each: 1,600 triangles, one draw call. With the rock and its outline: 3 draw calls and 1,760 triangles (today 6 draw calls).

- **Depth:** each point counts as 0.85 units farther away than it is, so the rock always covers the trail's root, as the hero cuts it out. Its place on the screen doesn't change. Planets in front still cover it.
- **Movement** (study, M2): the tips stretch by 5 % in 13 s; a bulge of 26 % travels down every 11 s; the rock turns once in 32 s. All in the vertex shader from one time value.
- **Direction:** a turn around the vertical axis only, because the path lies on the flight plane. No sudden flip at any angle.

**Why not the study's flat strip, turned to the camera?** Measured by circling the comet in steps of 0.5°: seen almost along its axis, the strip's outline moves 1.47 times as fast as the view turns, and faster the closer it gets. The cones never exceed 0.67. From the side, from above and landed the two look the same. **From behind** the cones show rings (orange, yellow, cream) where the strip shows a sliver.

**Turned down:** the strip; a texture; particles.

## R3 · The view from ahead is calculated

**Decision:** the camera's direction is fixed relative to the comet and the sun: 0.95 rad from the side toward the front, 0.42 rad up (study, F2). Distance and aim follow from two things: the rock with its outline, 0.8 around, and the trail's end. For each direction of the screen, the nearest distance at which both fit is one fraction; the larger of the two counts, and never under 5.5. The spare room is split evenly.

**The free area** is pure: from the screen's size and the layout tokens (bar rows, card width, the sheet's 70 %).

**The sway:** a landed view circles slowly (feature 04). Here it sways by 0.15 rad. The distance is taken as the largest needed within the sway, so it holds still while swaying.

**Measured** at 13 sizes from 320 × 568 to 1920 × 1080: nothing outside the free area in 78,065 pictures; the distance changes by at most 0.5 % a second; the camera is never inside a body, and at least 6 units from the sun's surface.

**Turned down:** the study's search in seven steps (needs a drawn picture first); one fixed distance (F0, rejected by Diego); feature 04's sway of 0.35 (the comet looks half as big at its ends on a phone); fitting without the steady distance (up to 10 % a second: it seems to breathe).

## R4 · What stands in front steps aside

**Finding:** in 64 of 9,015 measured moments a planet covers part of the comet, most often Mars, on a phone. Feature 04 already hides a body in front of the destination, but it looks only at its middle, and Earth never hides.

**Decision:** while landed on the comet, the line to the trail's middle and to its end counts too, and Earth can step aside, with its station and satellites. Everywhere else feature 04's rule stays.

**Small things too** ([D-129](../../docs/decisions.md), found by `/speckit-analyze`): rocks of the belts stood in front in 184 of 1,500 moments at 1280 × 800 and 390 of 1,500 at 390 × 844, measured roughly with bounding spheres; craft, satellites and the experiments' asteroids less often. While landed on the comet, each of them shrinks to nothing when it comes between the camera and the rock or the trail, and grows back when it has passed, over 0.3 s. The space kept free is a tapered tube from the camera to the comet, a little wider than the comet, so a rock is gone before it covers anything. With reduced motion it goes at once.

**Turned down:** moving the camera around the planet (a jump, or a long detour); leaving it (breaks FR-009); hiding the whole belt (the comet would fly through nothing).

## R5 · The stamp is worked out

**Decision:** `content/index.ts` offers `shippedFrom(project)`: the items that name it, earliest start first. The card, the page and the terminal show the first one's month. The rule that the project must exist is already checked (V4).

**Its place:** a row with the title, beside it when there is room, under it when not. It is never laid over text, whatever the title's length. The study's corner position could cover a long title.

**Turned down:** a field on the project (two edits, two truths).

## R6 · What this device has seen

**Decision:** `src/state/seen-now.ts`, on the pattern of `journey-storage.ts`: a JSON list of slugs in `sp:now`; anything else reads as empty; blocked storage keeps it for the visit.

- `saw(visible, all)` when `/now` is read: adds the visible items, drops those that no longer exist.
- `told(slugs)` when the project is read, or when the message appears: drops them.
- `news(items, projects)` is pure: the seen items that have shipped, as one message or none.

The plain pages get the slugs as properties from the server, so the content's code isn't added to their download.

**The title** in the message is the project's: that is the name in the autopilot and on the card.

## R7 · When the message speaks

**Decision:** only in free flight: no target, no card, no menu, no terminal, no warning, hint, prompt or other note, and the page is visible. After 2 quiet seconds it shows for 8 s (the spec asks for 6), at the top under the bar, and is announced once. It is forgotten the moment it appears. If something covers the flight before its time is up, it steps back and shows the rest afterwards.

**Turned down:** the small pill at the bottom that other notes use (the message is two lines on a phone and would sit on the Boost button); a button (spec, Assumptions).

## R8 · Labels that can be read over the trail

**Decision:** a hard ink edge of 2 px in eight directions replaces the soft shadow of every flight label. Each letter then stands on ink, whatever is behind it. No blur, which also fits the art direction better than today's.

## R9 · Tests that change

- `system-budget.test.ts` and `real-system.spec.ts` find the trail as `comet-tail`, along its own +X. The new mesh keeps both.
- `landing.test.ts` expects every place left of centre at mid height. The comet gets its own expectations, as the black hole did.
- `terminal-text.test.tsx` allows a separate "Updated" line. The card's first line now carries the date.
- `[Shipped 1]` adds one placeholder to the content check's list and a stamp to `[Project 1]`.
