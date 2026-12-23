# Feature Specification: Launch + Flight

**Feature Branch**: `003-launch-and-flight`

**Created**: 2026-12-22

**Status**: Approved by Diego, 2026-12-22 (after clarify: D-075 to D-079)

**Input**: User description: "Feature 03: Launch + flight, from docs/features/03-launch-and-flight.md (the source of truth), with D-073 (three switchable flight cameras, first visit C3, remembered) and D-074 (phone touch to steer, Boost and Land buttons); design base docs/explorations/space-flight-study.html, site-mock.html (flight screen, HUD, autopilot panel, S1 warp) and space-model-samples.html (planet, ship, station)"

**Source**: [docs/features/03-launch-and-flight.md](../../docs/features/03-launch-and-flight.md). If this spec disagrees with `docs/`, the doc is right. The picked look is in [space-flight-study.html](../../docs/explorations/space-flight-study.html) (the system, the flight, the cameras and the phone controls), the flight screen, HUD, autopilot panel and warp of [site-mock.html](../../docs/explorations/site-mock.html), and the planet, ship and station of [space-model-samples.html](../../docs/explorations/space-model-samples.html).

## Clarifications

### Session 2026-12-22

- Q: While the visitor flies after the warp, what should the page be: its address, and what happens to the plain sections below the hero? → A: The address becomes `/system` and the system fills the screen; the autopilot is everyone's list of destinations, keyboard and screen readers included; Back or the Observatory button returns to `/` with the hero and the sections below it (D-075).
- Q: Until feature 04 brings landing and cards, what should Land do next to a destination? → A: Open that destination's plain page with the S3 poster swap, without changing the remembered view choice; "Enter the universe" on that page brings the visitor back to the hero (D-076).
- Q: On a phone, where holding a finger on the sky steers, what should a quick tap on a destination do? → A: Start the autopilot to it, as a click does on a laptop; holding steers; steering, a flight key or Boost during an autopilot flight hands control back to the visitor (D-077).
- Q: Should the planets, the station and the belt keep moving along their orbits during flight? → A: Yes, slowly: the innermost planet takes about 2 minutes per orbit and the outer ones longer; every visit starts from the same layout; the autopilot follows a moving planet; with reduced motion the orbits continue very slowly (D-078).
- Q: Should the ship fly only across the plane the planets orbit on, or freely up and down in 3D? → A: Only across the plane (planar): thrust, brake, turn and boost, banking into turns; its height never changes and the cameras look down at the plane (D-079).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Launch into the solar system and always get back (Priority: P1)

A visitor on the Observatory hero presses **▶ Launch**. The S1 warp plays for about 3 seconds: the camera tilts up, the stars stretch into streaks, the black hole's bent light sweeps past, and the ship comes out near the sun. The whole solar system is there, laid out from the content: the sun, the satellite ring, the station with its beacon, the six project planets, the asteroid belt with the four experiments, the nebula, the four probes and the black hole. A click, Space or Esc skips the warp. The **Observatory** button in the HUD plays the warp in reverse and brings the hero back.

**Why this priority**: the warp is the door into the playable layer; without it nothing else in this feature can be reached. Getting back must always work, or visitors feel trapped.

**Independent Test**: on a laptop and as a phone, press Launch on the hero, watch the warp and skip it on a second try; check that every destination type is in the system and placed from the content; press the Observatory button and check that the hero returns. Repeat ten times and check that memory doesn't grow.

**Acceptance Scenarios**:

1. **Given** the Observatory hero, **When** the visitor presses Launch, **Then** the S1 warp plays for about 3 seconds and ends with the ship near the sun, ready to fly.
2. **Given** the warp is playing, **When** the visitor clicks, taps, or presses Space or Esc, **Then** the warp jumps to its end at once.
3. **Given** the visitor has arrived, **When** they look around the system, **Then** every destination type from the map is there, in the map's order from the sun outward, with project planets ordered by date (newest closest) and sized by scope.
4. **Given** the visitor is flying, **When** they press the Observatory button in the HUD, **Then** the warp plays in reverse (shorter) and the hero is back, with the plain sections below it.
5. **Given** reduced motion, **When** the visitor launches or returns, **Then** a 250 ms crossfade replaces the warp.
6. **Given** a phone, **When** the visitor launches, **Then** the same warp plays, the system fits the screen, and the autopilot opens first as a bottom sheet.
7. **Given** ten launches and returns in a row, **When** the visitor goes back and forth, **Then** only one scene exists at a time and memory use doesn't keep growing.

---

### User Story 2 - Reach any destination with the autopilot (Priority: P1)

An impatient visitor, or one using a keyboard, a screen reader or a phone, opens the **autopilot**: a grouped menu (About · Now · Projects ▸ 6 · Experiments ▸ 4 · Experience · Stack · Extras ▸ 4 · /dev/null · Contact). Choosing a destination draws a dotted path from the ship, and the ship flies along it in 2–3 seconds, ending next to the destination with the land prompt.

**Why this priority**: the autopilot is the main way to travel on phones and the way keyboard and screen-reader visitors use the universe. Every destination must be reachable without flying skills.

**Independent Test**: from flight, reach every destination through the autopilot with the mouse, with the keyboard only, with a screen reader and with touch; check the dotted path, the 2–3 s flight, the arrival and the land prompt.

**Acceptance Scenarios**:

1. **Given** the first flight, **When** the visitor arrives in the system, **Then** the autopilot is open with the controls hint; after that it starts folded into its HUD button.
2. **Given** the autopilot is open, **When** the visitor picks a destination (an item, or a group and then its item), **Then** a dotted path appears from the ship to it and the ship flies there in 2–3 seconds.
3. **Given** a moving planet, **When** the autopilot flies to it, **Then** the ship arrives at where the planet is at the end of the flight, not where it was at the start.
4. **Given** the autopilot has arrived, **When** the visitor looks at the destination, **Then** the land prompt shows that destination's name with a Land button ("Land (E)" on a laptop, the round Land button on a phone), and the ship keeps pace with the destination until the visitor steers (D-083).
5. **Given** keyboard only, **When** the visitor presses F (or Tabs to the autopilot button), **Then** they can move through the menu with the arrow keys, open groups, choose with Enter and close it with Esc, with focus returning to the flight.
6. **Given** a screen reader, **When** the visitor opens the autopilot, **Then** it is announced as a menu with labelled items and groups, and arriving at a destination is announced.
7. **Given** reduced motion, **When** the autopilot flies, **Then** a short fade-through cut replaces the flight.
8. **Given** a destination in view, **When** the visitor clicks it (laptop) or taps it quickly (phone), **Then** the autopilot flies there, as if it had been picked in the menu.
9. **Given** an autopilot flight, **When** the visitor steers, presses a flight key or holds Boost, **Then** the autopilot stops and the visitor flies from where the ship is.

---

### User Story 3 - Fly the ship yourself and choose the view (Priority: P1)

A player flies the **V2 retro rocket** across the system's plane: thrust, brake, turn and boost, with a slight bank and a halftone exhaust. On a laptop it's W/S/A/D or the arrow keys, Shift to boost, or holding the mouse button to fly toward the pointer. On a phone there is no joystick: holding a finger on the sky flies the ship toward it, with **Boost** and **Land** buttons (D-074). Three camera views follow the ship (top-down, chase, high chase); the HUD camera button or C switches between them, a first visit starts in the high chase, and the last view picked is remembered (D-073). Flying past the outer edge slows the ship and turns it back.

**Why this priority**: flying is the fun the feature promises; it must feel responsive on both a laptop and a phone.

**Independent Test**: fly to three destinations with the keyboard, with the mouse and with touch; switch through the three views and reload to check the view is remembered; fly past the edge and check the turn back; check the frame rate on a laptop and a phone.

**Acceptance Scenarios**:

1. **Given** flight on a laptop, **When** the visitor holds W or ↑, **Then** the ship speeds up; S or ↓ brakes; A/D or ←/→ turn it, and it banks into the turn; Shift boosts.
2. **Given** flight on a laptop, **When** the visitor holds the mouse button on the sky, **Then** the ship turns toward the pointer and flies there; releasing lets it coast.
3. **Given** a phone, **When** the visitor holds a finger on the sky, **Then** the ship turns toward that point and flies there; lifting the finger lets it coast and slow down; holding Boost (bottom-left) speeds it up.
4. **Given** any view, **When** the visitor presses C or the HUD camera button, **Then** the view changes top-down → chase → high chase with a glide (a cut with reduced motion), and a short note names the new view.
5. **Given** a first visit, **When** the visitor arrives, **Then** the camera is the high chase; **Given** a later visit, **Then** it is the last view the visitor picked.
6. **Given** the ship near the edge of the system, **When** it flies past it, **Then** it slows down and turns back toward the sun on its own.
7. **Given** the ship near the sun or a planet, **When** it flies at it, **Then** it slides around it instead of passing through.
8. **Given** a destination in range, **When** the visitor flies close to it, **Then** the land prompt appears; it disappears when they fly away.

---

### User Story 4 - Continue where you left off (Priority: P2)

A returning visitor sees **Continue flight** on the hero. It skips the warp, opens the system and flies the ship to the last destination they reached.

**Why this priority**: it saves returning visitors the warp and the search, but the site works fully without it.

**Independent Test**: reach a destination, reload, check that the hero offers Continue flight, press it and check that the warp is skipped and the ship flies to that destination. With nothing remembered, check that Continue flight is not shown.

**Acceptance Scenarios**:

1. **Given** a visitor who reached a destination before, **When** they open the hero, **Then** Continue flight is offered beside Launch.
2. **Given** Continue flight, **When** the visitor presses it, **Then** the warp is skipped and the ship flies to the last destination in 2–3 seconds.
3. **Given** a first-time visitor, or storage that forgets, **When** they open the hero, **Then** Continue flight is not shown.
4. **Given** the remembered destination no longer exists in the content, **When** the visitor opens the hero, **Then** Continue flight is not shown and the stale value is dropped.

---

### Edge Cases

- **Skipping twice, or pressing Launch twice:** the warp plays once; a second press or skip during the warp only ends it.
- **The Observatory button during a warp or an autopilot flight:** the current motion ends, then the reverse warp plays.
- **Browser Back while flying:** returns to the Observatory hero, as the Observatory button does.
- **Tab in the background:** the flight and the orbits pause and pick up where they were; the ship doesn't jump on return.
- **Resize or phone rotation mid-flight:** the layout and the camera follow without a reload and without losing the ship's place.
- **A second destination picked during an autopilot flight:** the flight turns toward the new destination from where the ship is.
- **Steering during an autopilot flight:** a flight key, a held finger or mouse button on the sky, or Boost stops the autopilot and hands the ship back where it is (D-077).
- **A tap that is really the start of a hold:** a touch that lasts past a short moment or moves steers; only a short touch that doesn't move counts as a tap.
- **Keys while a menu has focus:** arrow keys move in the menu, not the ship; flight keys work again when the menu closes or focus leaves it.
- **Touches on HUD buttons, Boost or Land:** they never steer the ship; steering and Boost work together with two fingers.
- **Reduced motion changed mid-flight:** banking, tumbling, blinking and the exhaust stop at once; a running autopilot flight finishes as a cut.
- **Storage blocked:** every visit starts in the high chase with the autopilot open, and Continue flight is not offered.
- **Content changes:** with fewer projects, experiments or extras than D-003's counts, the system leaves no empty slots, and the autopilot lists only what exists.
- **The 3D fails mid-flight** (crash, lost context, a failed download of the system's files): the visitor sees the plain page for the current address with the notice and "try again", as in feature 02.
- **A destination owned by a later feature** (the nebula 07, the black hole 06): it shows as a simple placeholder, the autopilot still reaches it, and Land still works.
- **Planet 404:** not drawn until feature 11; it is never listed, and the soft edge keeps the ship inside the system.
- **200% zoom and forced colours:** the HUD, the autopilot, the land prompt and the phone buttons stay readable and usable; the scene may be cropped.

## Requirements *(mandatory)*

### Functional Requirements

**Launch and the way back**

- **FR-001**: The hero's **▶ Launch** MUST play the S1 warp ([motion.md](../../docs/design/motion.md)): about 3 seconds in which the camera tilts up, the stars stretch into streaks, the black hole's bent light sweeps past, and the ship comes out near the sun, ready to fly. This replaces feature 02's stand-in (Launch scrolling down to Projects, D-057).
- **FR-002**: A click, a tap, Space or Esc during the warp MUST end it at once.
- **FR-003**: The Observatory scene MUST be released by the time the warp ends, so only one scene exists at a time. The system's files MUST be fetched while the hero is showing; if they haven't all arrived when the warp reaches its end, the streaks MUST hold until they have, and a failed download leads to FR-037.
- **FR-004**: The **Observatory** button in the HUD, and the browser Back button while flying, MUST play the warp in reverse (shorter than the launch) and bring back the hero with the plain sections below it.
- **FR-005**: While flying, the address MUST be `/system` ("free flight without a card", [concept-and-map.md](../../docs/experience/concept-and-map.md)) and the system fills the screen; the autopilot is the list of destinations for everyone, keyboard and screen-reader visitors included ([D-075](../../docs/decisions.md)). Back or the Observatory button MUST return to `/` with the hero and the plain sections below it. Opening `/system` directly keeps feature 02's rule for pages other than the home page (the plain map page with "Enter the universe") until feature 04 adds direct links into the universe.

**The solar system**

- **FR-006**: The system MUST show every destination of the map ([concept-and-map.md](../../docs/experience/concept-and-map.md)), from the sun outward: the sun (About), the satellite ring (Stack), the space station with five modules (Experience) and the relay beacon beside it (Contact), project planets 1–3, the asteroid belt with the four experiments as named asteroids, project planets 4–6, the nebula with about three protostars (Now), four deep-space probes (Extras) and the black hole (/dev/null).
- **FR-007**: Every destination MUST be placed from the content: project planets ordered by date (newest closest to the sun) and sized by scope (S, M, L), coloured with the project's palette colour and with its moons; experiments, extras and roles from their content lists. Nothing about a destination may be written into the scene by hand.
- **FR-008**: Objects owned by later features (the nebula 07, the black hole as a destination 06) MUST show as simple placeholders that still map to their destination; Planet 404 sits beyond the visible edge and is never shown or listed in this feature.
- **FR-009**: The system MUST move gently ([D-078](../../docs/decisions.md)): planets orbit slowly, the innermost taking about 2 minutes per orbit and each one further out taking longer, and spin; the station and the belt turn with them; asteroids tumble; the station's lights blink; probes drift; the newest planet pulses until the visitor reaches a destination. Every visit MUST start from the same layout. The background is a static star field.
- **FR-010**: Each destination MUST show its name beside it on screen; the name of the nearest one also shows its kind (for example "planet · newest"). These names are visual only; the autopilot is their accessible list.
- **FR-011**: The system MUST use the poster look of [art-direction.md](../../docs/design/art-direction.md) and [world-3d.md](../../docs/design/world-3d.md): the P1 palette only, 3-step shading, ink outlines and paper grain, with every model built in code and every colour and timing taken from the shared values; the models follow the picked samples and the flight study.

**The ship and flight**

- **FR-012**: The ship MUST be the V2 retro rocket (cream body, red fins, teal window) ([D-022](../../docs/decisions.md)). If the ship cursor (feature 08) isn't built, the ship simply appears at the end of the warp ([D-029](../../docs/decisions.md)).
- **FR-013**: Flight MUST be arcade flight across the system's plane only ([D-079](../../docs/decisions.md)): thrust, brake, turn and boost, with a slight bank into turns and a halftone exhaust while thrusting; the ship's height never changes. It MUST respond to input on the next frame.
- **FR-014**: On a laptop: W/S or ↑/↓ thrust and brake, A/D or ←/→ turn, Shift boosts, and holding the mouse button on the sky flies toward the pointer. Flight keys MUST work whenever focus is in the flight area and not in a menu or a text field.
- **FR-015**: On a phone ([D-074](../../docs/decisions.md)): holding a finger on the sky MUST turn the ship toward that point and fly there, and lifting it lets the ship coast and slow down; **Boost** (bottom-left, held) and **Land** (bottom-right, only in range) MUST be round buttons of at least 44 px; there is no joystick. Touches on the HUD and the buttons MUST never steer.
- **FR-016**: Flying past the outer edge MUST slow the ship and turn it back toward the sun on its own; the ship MUST NOT pass through the sun or a planet.
- **FR-017**: Any destination MUST be reachable by manual flight in about 10 seconds or less from the sun, using boost ([world-3d.md](../../docs/design/world-3d.md)).

**Cameras**

- **FR-018**: There MUST be three camera views ([D-073](../../docs/decisions.md)): **top-down** (high above the ship, tilted about 20°, north always up), **chase** (close behind and above the ship, turning with it) and **high chase** (behind the ship and turning with it, about 50° up). All three follow the ship smoothly and pull back as it speeds up.
- **FR-019**: The HUD camera button and the C key MUST switch top-down → chase → high chase. The switch glides to the new view (a cut with reduced motion), a short note names the new view, and the button's accessible name says which view is on.
- **FR-020**: A first visit MUST start in the high chase; after that, the last view the visitor picked MUST be used, remembered on the device only.

**Autopilot**

- **FR-021**: The autopilot MUST be a grouped menu: About · Now · Projects ▸ 6 · Experiments ▸ 4 · Experience · Stack · Extras ▸ 4 · /dev/null · Contact, built from the content. Planet 404 is never listed.
- **FR-022**: It MUST be open the first time the visitor arrives (with the controls hint) and start folded into its HUD button after that. It opens with the HUD button or F; on a laptop it is a cream panel under the HUD, on a phone a bottom sheet.
- **FR-023**: Choosing a destination MUST draw a dotted path from the ship and fly the ship along it in 2–3 seconds, following a moving destination, ending beside it with the land prompt. Choosing another destination during a flight turns toward the new one.
- **FR-024**: Once the autopilot is open, every destination MUST be at most two choices away: an item, or a group and then its item.
- **FR-025**: The autopilot MUST work fully by keyboard (arrow keys to move, right and left to open and close groups, Enter to choose, Esc to close with focus returning to the flight) and MUST be a labelled menu for screen readers.
- **FR-026**: Clicking a destination in view on a laptop, or a quick tap on one on a phone (short and without moving), MUST start the autopilot to it; holding steers ([D-077](../../docs/decisions.md)). A flight key, steering or Boost during an autopilot flight MUST stop it and hand the ship back to the visitor where it is.

**The land prompt**

- **FR-027**: Near a destination (or at the end of an autopilot flight to it), a prompt MUST show its name with a **Land** button ("Land (E)" on a laptop, the round button on a phone; E also lands from the keyboard), and MUST be announced to screen readers once on entering range. Right after an autopilot flight, its destination wins over anything else in range, and the ship keeps pace with it on its orbit until the visitor steers, boosts or picks another destination, so the prompt never expires on its own (D-083). The flight starts outside every destination's range.
- **FR-028**: Until feature 04 brings landing and cards, Land (E or the button) MUST open that destination's plain page with the S3 poster swap, without changing the remembered view choice, as feature 02's stand-ins do ([D-056](../../docs/decisions.md), [D-076](../../docs/decisions.md)); "Enter the universe" on that page brings the visitor back to the hero.

**HUD**

- **FR-029**: The HUD MUST be page controls over the scene: the mission patch as the **Observatory** button (top-left, with "Diegox" on a laptop), and top-right the **Autopilot** button, the **camera** button, **>_ Terminal** and the **plain view** button. On a phone the Autopilot button sits top-left beside the patch. Every control MUST be reachable by keyboard and at least 44 px on touch screens.
- **FR-030**: Until feature 05 exists, Terminal MUST lead to the map page with the S3 poster swap without changing the remembered choice ([D-056](../../docs/decisions.md)); the plain view link MUST switch to plain view for the current address with S3 and remember it, as the hero's link does.
- **FR-031**: A one-time controls hint MUST show on the first flight: the keys and the mouse on a laptop ("W A S D fly · Shift boost · F autopilot · E land · C camera"), holding a finger on the sky on a phone.

**Continue flight**

- **FR-032**: The last destination the visitor reached (by the autopilot or by flying into its range) MUST be remembered on the device. When one is remembered and still exists in the content, the hero MUST offer **Continue flight** beside Launch, which skips the warp, opens the system and flies the ship there in 2–3 seconds. Otherwise Continue flight MUST NOT be shown, and a stale value is dropped.

**Reduced motion**

- **FR-033**: With reduced motion (the device setting or the site's switch), the warp and the return MUST be a 250 ms crossfade, autopilot flights short fade-through cuts, camera switches cuts; banking, the exhaust, tumbling, blinking and the pulse stop; planets still orbit slowly, since that shows where they are ([motion.md](../../docs/design/motion.md)). A change MUST apply at once.

**Budgets, cleanup, failure and privacy**

- **FR-034**: Everything the universe can load MUST stay under 4 MB compressed, and the hero's own download stays under its 1 MB; no system code may count toward the plain pages' first load.
- **FR-035**: Flight MUST run at 60 fps on a typical laptop and 30+ fps on a mid-range phone with the device tier applied, under 150,000 triangles and 100 draw calls in view ([quality.md](../../docs/engineering/quality.md)); the low tier draws fewer asteroids, as [world-3d.md](../../docs/design/world-3d.md) sets.
- **FR-036**: The system MUST pause while the tab is hidden. When a scene is released (the warp, the return, a switch to plain view, a failure), its drawing resources and listeners MUST be freed, and repeated launches and returns MUST NOT make memory grow.
- **FR-037**: A crash, a lost 3D context or a failed download of the system's files MUST lead to the plain page for the current address with the notice and "try again", as in feature 02; a failure MUST NOT change the remembered choice.
- **FR-038**: Nothing may load from another domain. The device stores only the reduced-motion choice, the view choice, the camera view, the last destination and whether the first-flight hint has been shown, and none of it leaves the browser.
- **FR-039**: The HUD, the autopilot, the land prompt, the camera note and the phone buttons MUST meet WCAG 2.2 AA, including focus, contrast, 200% zoom and forced colours; the scene MUST be hidden from assistive technology; no journey may log a console error.

**Tests**

- **FR-040**: Automated browser tests, at laptop size and as a phone with touch, MUST cover: Launch playing the warp and each way of skipping it; the reduced-motion crossfade; the address becoming `/system` and the way back to `/` with the Observatory button and with Back; every destination type present and placed by date and scope from the content; the autopilot by mouse, keyboard only and touch, with the menu's roles and labels, the dotted path, the arrival and the announcement; clicking a destination on a laptop and a quick tap on one on a phone, and steering handing control back during an autopilot flight; keyboard flight moving and turning the ship; touch steering and Boost on the phone; the three camera views switching and the last one remembered across a reload; the soft edge turning the ship back; the land prompt and Land's stand-in; Continue flight shown, working and hidden when nothing (or something stale) is remembered; a forced crash and a lost context leading to plain view; no system file in the plain pages' first load; repeated launches and returns releasing the scene; and accessibility checks on the HUD, the autopilot and the phone controls. Pure logic (placing destinations from content, flight steps, the autopilot path, camera choice and memory) MUST be tested first, as unit tests.

### Key Entities

- **Destination**: something in the system that maps to content: its kind (sun, ring, station, beacon, planet, asteroid, nebula, probe, black hole), its name, its autopilot group, its plain page, and its place and size derived from the content (orbit order from date, size from scope).
- **Camera view**: top-down, chase or high chase; remembered on the device after the visitor picks one; high chase when nothing is remembered.
- **Last destination**: the last destination reached; remembered on the device; drives Continue flight; dropped when it no longer exists in the content.
- **Flight**: the ship's place, heading and speed on the system's plane; lives only during the visit.
- **First-flight hint**: whether the controls hint and the open autopilot have been shown; remembered on the device.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The warp lasts about 3 seconds (2.5–3.5 s), and a skip reaches the end within 100 ms in every test run.
- **SC-002**: From flight, every destination is reached by the autopilot with at most three actions (open the autopilot, then at most two choices), and the autopilot flight lasts 2–3 seconds.
- **SC-003**: With boost, a player reaches any destination from the sun in 10 seconds or less.
- **SC-004**: Flight runs at 60 fps on the test laptop and 30+ fps on the mid-range test phone, with under 150,000 triangles and 100 draw calls in view.
- **SC-005**: Everything the universe can load stays under 4 MB compressed, the hero under 1 MB, and the plain pages' first-load script under 150 KB with no system code.
- **SC-006**: After ten launches and returns in a row, only one scene exists, and the count of drawing resources is back where it was after the first return.
- **SC-007**: In every test run, the camera view picked is the one used after a reload, and a first visit starts in the high chase.
- **SC-008**: Automated accessibility checks find no WCAG 2.2 AA violations on the HUD, the autopilot and the phone controls at laptop and phone size, and every destination is reached by keyboard alone.
- **SC-009**: With reduced motion, nothing moves except fades and cuts of at most 250 ms and the slow orbits.
- **SC-010**: Diego confirms on a real laptop and a real phone that the system and the flight match the flight study and his picks (D-073, D-074), and that flying feels responsive and fun.

## Assumptions

- **"At most 2 interactions from flight"** (the feature doc) is read as at most two choices once the autopilot is open, since a grouped item needs its group opened first; opening the autopilot is one more action (SC-002).
- **No mute button yet:** the feature doc's HUD lists Mute, but sound and mute come with feature 10, as in feature 02.
- **No off-screen destination indicator:** the feature doc marks it optional; the autopilot and the newest planet's pulse cover finding destinations.
- **The cursor rocket hand-off** waits for feature 08; until then the ship simply appears (D-029).
- **The last destination** counts a destination reached by the autopilot or by flying into its land range; landing itself comes with feature 04.
- **Content counts** follow D-003 (6 projects, 4 experiments, 4 extras, 5 roles); placeholders stay bracketed until the real content arrives.

## Dependencies

- **Feature 02:** the universe layer, the hero and its Launch button, the loading and device check, the device tiers, the failure notice and "try again", the remembered view choice and the S3 switch.
- **Feature 01:** the plain pages (including the `/system` map page and every destination's page), the shared values (tokens), the mission patch, the paper grain and the reduced-motion switch.
- **Decisions:** D-003 (content counts and metaphors), D-020 (motion picks, S1), D-022 and D-029 (the V2 rocket and the cursor hand-off), D-056 (stand-ins), D-057 (the home page in universe mode), D-073 (cameras), D-074 (phone touch steering), D-075 to D-079 (flight at `/system`, Land until feature 04, a tap on a destination, moving planets, planar flight).
- **Docs:** the map and the autopilot menu in [concept-and-map.md](../../docs/experience/concept-and-map.md); S1 and the reduced-motion table in [motion.md](../../docs/design/motion.md); the objects, layout, tiers and budgets in [world-3d.md](../../docs/design/world-3d.md); the budgets in [quality.md](../../docs/engineering/quality.md); the routes, the state machine and persistence in [architecture.md](../../docs/engineering/architecture.md); the phone controls in [components.md](../../docs/design/components.md).

## Out of Scope

Landing, cards and destination addresses (04), direct links into the universe and the S4 print-in (04), the terminal itself (05), the black hole's gravity trap and feed the void (06), the nebula's look (07), the ship cursor (08), the real-time sky (09), sound and mute (10) and the way through to Planet 404 (11).
