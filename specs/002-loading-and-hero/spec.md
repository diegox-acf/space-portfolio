# Feature Specification: Loading + Observatory Hero

**Feature Branch**: `002-loading-and-hero`

**Created**: 2026-12-19

**Status**: Approved by Diego, 2026-12-19 (after clarify: D-056 to D-059). Changed after Diego's hero review (D-063 to D-065) and approved again by Diego, 2026-12-20; plain view's tagline phrases settled after the analysis (D-066), 2026-12-20

**Input**: User description: "Feature 02: Loading + Observatory hero, from docs/features/02-loading-and-hero.md (the source of truth), with D-053 (black hole E) and D-055 (hill H1 with door and windows, asteroid name return); design base docs/explorations/space-hero-study.html and site-mock.html (loading screen)"

**Source**: [docs/features/02-loading-and-hero.md](../../docs/features/02-loading-and-hero.md). If this spec disagrees with `docs/`, the doc is right. The picked look is in [space-hero-study.html](../../docs/explorations/space-hero-study.html) (the hero) and screen 01 of [site-mock.html](../../docs/explorations/site-mock.html) (the loading screen).

## Clarifications

### Session 2026-12-19

- Q: Launch opens the warp (feature 03) and Terminal opens the console (feature 05), and neither exists yet. What should the hero do with them in this feature? → A: Show both, leading to plain-view stand-ins: Launch to the plain home page's Projects section, Terminal to the map page, without changing the remembered choice (D-056). (Launch's target refined by the next answer, D-057.)
- Q: When the universe is on, should the home page show only the hero, or the hero as the first screen with the plain sections below it? → A: The hero first, the sections below: scrolling down shows the same plain sections as plain view, visible to everyone; Launch scrolls down to Projects until feature 03 (D-057).
- Q: When loading is slow and the visitor picks "continue in plain view", should the site remember plain view for their next visits, or use it for this visit only? → A: This visit only; the "plain view" link stays the remembered pick (D-058).
- Q: If a visitor has already chosen the universe before, should it still start by itself when their data-saver setting is on or their connection is slow? → A: Yes, their choice wins; data saver and slow connections only change the default for visitors who haven't chosen, and the universe then runs one device tier lower (D-059).

### Session 2026-12-20 (Diego's hero review, T045)

- Q: Should the observatory get more detail or a 3D model? → A: Only antennas beside it: a radio mast with a red light and a radio dish aimed at the black hole; the building stays as it is (D-063).
- Q: How should the arc over the black hole meet the disk, which shows a seam? → A: The disk's far half bends up into the arc as one shape, as thin as black hole E's arc, so the bands never break (D-064).
- Q: Should the tagline change, and how? → A: The phrase after "Software developer ·" flips to the next every 3 s on a split-flap board, centred on the board. Plain view and reduced motion keep the first phrase still; screen readers hear every phrase once (D-065).
- Q: Where does plain view show the tagline's other phrases, since content may not be reachable only through 3D? → A: The About section, on the home page and on /about, shows the lead and every phrase in one line; the plain hero keeps the still line (D-066).

### Session 2026-12-21 (Diego's second look at the hero, T045)

- Q: Where does the split-flap board sit? → A: On its own line under "Software developer", left-aligned on a laptop and centred on a phone; the lead drops its "·" (D-067).
- Q: The telescope reads as a stick: what shape should it take? → A: A refractor: a tube with a wider dew shield at the front, two rings and an eyepiece, without a finder scope (D-068).

### Session 2026-12-21 (Diego's third and fourth looks at the hero, T045)

- Q: The rings read too wide: how much narrower? → A: About 15%: the disk's outer edge at 4.2 times the hole's radius; the hole, the arc and the black hole's place stay (D-069).
- Q: The flap letters W and m don't fit, and the hinge line crosses the letters: which effect instead? → A: A typewriter: erase, then type the next phrase with a sun block cursor; each phrase stays whole for 3 s (D-070).
- Q: The sky feels empty: what goes in it? → A: Two placeholder constellations and three small planets in the solar system's style, no moon; feature 09 replaces them with the real sky (D-071).
- Q: The loading screen still shows over the hero: what order? → A: At T–00 the patch stamps and the loading screen fades out; only then does the hero fade in (D-072).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See the name at once, then a short, honest loading screen (Priority: P1)

A first-time visitor opens the home page. Diego's full name, the DIEGO✦ wordmark and the tagline appear straight away as ordinary text. If the device can run the universe, a loading screen gathers around them: the mission patch inside a ring of 12 segments that light up as the hero really downloads, and a countdown from T–03 to T–00. At T–00 the patch stamps and the hero appears.

**Why this priority**: this is the first second of the site. The name must never wait for 3D, and the wait must be honest.

**Independent Test**: open the home page on a laptop and as a phone, with a slowed connection. Check that the name and tagline show before any 3D code arrives, that the ring and countdown follow the real download, and that the "continue in plain view" link appears after 8 seconds.

**Acceptance Scenarios**:

1. **Given** a first-time visitor on a device that can run the universe, **When** they open the home page, **Then** the full name, the wordmark and the tagline show before any 3D code is downloaded, and they stay visible during loading.
2. **Given** the loading screen, **When** the hero downloads, **Then** the 12 segments light up in step with the real progress, and the countdown moves from T–03 to T–00 with it, with no minimum display time.
3. **Given** loading reaches T–00, **When** the hero is ready, **Then** the patch stamps and the loading screen fades out, and only after it has gone does the hero fade in (D-072).
4. **Given** loading has taken more than 8 seconds, **When** the visitor looks at the loading screen, **Then** a "continue in plain view" link has appeared; the "plain view" link is there from the start.
5. **Given** a device without 3D support, **When** the visitor opens the home page, **Then** there is no loading screen and the plain home page stays as it is.
6. **Given** reduced motion, **When** the loading screen runs, **Then** the ring fills without the stamp and the hero appears with a 250 ms fade.
7. **Given** the visitor picked "continue in plain view", **When** they come back later, **Then** the site tries the universe again; only the "plain view" link is remembered (D-058).

---

### User Story 2 - Watch the black hole eat the name and the asteroid bring it back (Priority: P1)

The visitor looks at the Observatory: a dark hill with a small observatory whose telescope points at a black hole high in the night sky. Every 12 seconds the black hole pulls the name into its disk, letter by letter, the ✦ first. After a flash of the disk, a small asteroid with a comet trail flies in and cracks open where the name sits, and the letters pop back. The name is readable most of the time.

**Why this priority**: this is the site's signature moment and the first 3D scene, so it also proves the poster look in 3D.

**Independent Test**: open the hero on a laptop and as a phone. Step through one loop with a controllable clock and check each phase against the timing, the readable time, the hero text for screen readers, and the keyboard order of the actions.

**Acceptance Scenarios**:

1. **Given** the hero, **When** the visitor looks at it, **Then** they see the scene of D-053 and D-055: the navy-to-horizon sky with stars, black hole E high in the frame with its hump on top, and the silhouette hill and observatory with an orange rim, an orange-ink door, sun windows and a sun telescope (a refractor with a dew shield, rings and an eyepiece, D-068) pointing at the black hole, with a radio mast and a radio dish beside it (D-063). The arc over the hole is the disk bent up, so its bands run from the disk without a seam (D-064).
2. **Given** the name loop, **When** 0–5 s pass, **Then** the name is whole and the disk turns slowly.
3. **Given** 5–8.5 s of the loop, **When** the pull runs, **Then** the ✦ goes first, then the letters nearest the hole; each becomes a thin ribbon, steps from cream to sun to orange to red, spirals into the disk and vanishes at the event horizon, with a print offset at the first tug.
4. **Given** 8.5–9.5 s, **When** the name is gone, **Then** the disk flares briefly.
5. **Given** 9.5–12 s, **When** the return runs, **Then** a small cream asteroid with an ink outline and a three-band comet trail flies in from the upper left on a straight line in about 0.6 s, cracks open where the name sits with a ring and shards, and the letters pop back from the middle outward, whole again by about 10.8 s.
6. **Given** a full loop, **When** its readable time is measured, **Then** the name is whole for at least a third of it (about half, as designed).
7. **Given** a screen reader, **When** it reads the hero, **Then** it announces the full name as the main heading, the nickname "Diegox", the tagline and the actions, once, and never the animation; the scene itself is hidden from it.
8. **Given** a keyboard, **When** the visitor tabs through the hero, **Then** they reach the actions in the order Launch, Terminal, plain view, each with a visible focus ring.
9. **Given** a phone, **When** the visitor opens the hero, **Then** the wordmark fills the width, the black hole sits above the name, and the actions are full width at the bottom.
10. **Given** reduced motion, **When** the hero shows, **Then** there is no loop: the name stays whole with a slow glow on the ✦, and the disk turns very slowly or stays still.
11. **Given** the hero before features 03 and 05 exist, **When** the visitor picks Launch, **Then** the page scrolls down to the Projects section below the hero (D-057); **When** they pick Terminal, **Then** the poster swap plays and the map page opens. Neither changes the remembered choice, so the next visit to the home page still opens the hero (D-056).
12. **Given** universe mode on the home page, **When** the visitor scrolls down past the hero, **Then** they see the same sections as plain view, can reach every link by keyboard, and the scene pauses (D-057).
13. **Given** the hero, **When** a phrase has been whole for 3 s, **Then** it is erased and the next phrase is typed in letter by letter on its own line under "Software developer", with a sun block cursor after it (D-065, D-067, D-070).
14. **Given** a screen reader, **When** it reads the tagline in the hero, **Then** it hears "Software developer" and every phrase once, and never a flip; with reduced motion or in plain view, the hero shows the first phrase only, still (D-065).
15. **Given** plain view, or any page with JavaScript off, **When** the visitor reads the About section on the home page or on /about, **Then** it shows the lead and every phrase in one line (D-066).

---

### User Story 3 - Switch between plain view and the universe, and keep the choice (Priority: P1)

From the hero the visitor can switch to plain view; from any plain page they can enter the universe. The switch plays a poster swap, and the site remembers the choice next time. A visitor who chose plain view never downloads the universe until they switch back.

**Why this priority**: plain view is the promise that content is never locked behind 3D. The choice must be easy, both ways, and respected.

**Independent Test**: switch both ways on a laptop and as a phone, reload, and check the remembered choice, the screen-reader announcement and, with plain view remembered, that no universe files are requested.

**Acceptance Scenarios**:

1. **Given** the hero, **When** the visitor picks "plain view", **Then** the poster swap plays, the plain home page shows, and the change is announced to screen readers.
2. **Given** any plain page on a device that can run the universe, **When** the visitor picks "Enter the universe" in the header, **Then** the poster swap plays and the hero opens on the home page.
3. **Given** a remembered choice, **When** the visitor reloads or comes back later, **Then** the site opens in that view.
4. **Given** plain view is remembered, **When** the visitor opens any page, **Then** no universe code or data is downloaded.
5. **Given** a device that can't run the universe, **When** the visitor opens any page, **Then** "Enter the universe" is not shown.
6. **Given** reduced motion, **When** the visitor switches, **Then** the poster swap becomes a 250 ms fade.

---

### User Story 4 - Still get everything when the 3D can't run or fails (Priority: P1)

Some devices can't run the universe, some visitors save data, and sometimes the 3D crashes or the browser drops it. In every case the visitor keeps the plain page for the same address, and after a failure a short notice offers to try again.

**Why this priority**: the constitution requires every failure in the universe to lead to plain view. A broken hero must never cost a visitor the content.

**Independent Test**: force a crash and a lost 3D context in a test, and turn on the data-saver setting, on a laptop and as a phone; check the plain page, the notice, "try again" and the address.

**Acceptance Scenarios**:

1. **Given** the universe is running, **When** it crashes or the browser drops the 3D context, **Then** the plain page for the same address shows with a short notice and a "try again" button.
2. **Given** that notice, **When** the visitor picks "try again", **Then** the universe starts again with the loading screen.
3. **Given** a failure, **When** the visitor reloads, **Then** the remembered choice is unchanged: a failure does not switch them to plain view for good.
4. **Given** a download of the hero fails, **When** loading stops, **Then** the visitor stays on the plain page with the same notice and "try again".
5. **Given** the browser's data-saver setting is on or the connection is slow, and the visitor has not chosen the universe before, **When** they open the home page, **Then** the universe does not start by itself; the plain page stays and "Enter the universe" is offered.
6. **Given** the same setting, and a visitor who chose the universe before, **When** they open the home page, **Then** the universe starts, one device tier lower (D-059).

---

### User Story 5 - Feel the depth: parallax and the pull (Priority: P2)

Moving the pointer shifts the scene in six depth layers, from the still sky to the hill in front. On a phone, tilting does the same once the visitor allows it. Bringing the pointer near the black hole speeds up its pull on the name. Dragging across the sky turns the view a little.

**Why this priority**: it makes the poster feel alive, but the hero works without it.

**Independent Test**: move the pointer across the hero, near the black hole and out of the window on a laptop; on a phone, allow and refuse tilt. Check the layer offsets against the limits, the loop speed and the return to rest.

**Acceptance Scenarios**:

1. **Given** the hero, **When** the visitor moves the pointer, **Then** the layers move by depth (sky still, hill most), within 28 px across and 16 px down, following smoothly.
2. **Given** the pointer leaves the window, **When** the scene settles, **Then** every layer returns to rest.
3. **Given** the pointer comes near the black hole, **When** the pull runs, **Then** the loop speeds up smoothly, up to 1.6×, and returns to normal when the pointer moves away.
4. **Given** a phone, **When** the visitor first taps the hero, **Then** the device asks for tilt permission where it requires one; once allowed, tilt drives the same parallax; without it, the scene drifts gently on its own.
5. **Given** the hero, **When** the visitor drags sideways across the sky, **Then** the view turns a little, within a limited range.
6. **Given** reduced motion, **When** the visitor moves the pointer or tilts, **Then** nothing shifts.

---

### Edge Cases

- **Switching during loading:** picking "plain view" while the hero loads stops loading at once and starts no further downloads.
- **Another page opened directly:** until destinations exist in the universe (feature 04), every page except the home page stays plain and offers "Enter the universe", which opens the hero on the home page.
- **Tab in the background, or hero scrolled away:** the scene and the loop pause, and pick up where they were when the visitor comes back.
- **Resize or phone rotation:** the layout follows (laptop or phone arrangement) without a reload and without losing the loop.
- **Reduced motion changed mid-loop:** the name becomes whole at once and the loop stops; turning it off starts the loop again from the readable phase.
- **The device forgets choices (storage blocked):** everything works for the visit; the choice just isn't remembered.
- **Tilt refused or not supported:** the gentle idle drift runs instead; nothing else changes.
- **Long tagline:** it wraps on its line; the loop only moves the wordmark.
- **200% zoom and forced colours:** the hero text and actions stay readable and usable; the scene may be cropped.
- **A plain page with the universe remembered:** before feature 04, it stays plain (as above); the remembered choice is kept for the home page.
- **JavaScript off:** the hero shows the still line and the About section the lead and every phrase, so no phrase can be read only in the universe (D-066).
- **The longest phrase on a 320 px phone:** the typed line's letters shrink so it stays one line inside the screen, with no sideways scrolling.

## Requirements *(mandatory)*

### Functional Requirements

**Starting the universe**

- **FR-001**: After a page's own text has painted, the site MUST decide whether the universe can run, from the device's 3D support, its device tier ([world-3d.md](../../docs/design/world-3d.md)), the reduced-motion setting, whether the device is touch-first, the data-saver setting, and the remembered choice.
- **FR-002**: The universe MUST start by itself only on the home page, when the device can run it and plain view is not remembered. With the data-saver setting on or a slow connection, it MUST start by itself only for a visitor who chose the universe before, and then one device tier lower; otherwise the site MUST stay plain and offer "Enter the universe" ([D-059](../../docs/decisions.md)). Without 3D support, or on a device too weak for the lowest tier, the site MUST stay plain and not offer it.
- **FR-003**: Until destinations exist in the universe (feature 04), every other page MUST stay plain and offer "Enter the universe", which opens the hero on the home page.

**Loading screen**

- **FR-004**: The full name, the wordmark and the tagline MUST paint as text before any 3D code is downloaded, and MUST stay visible during loading; the loading screen sits around them and never covers them.
- **FR-005**: The loading screen MUST show the mission patch inside a 12-segment ring whose segments light up with the real download progress of the hero, and a countdown from T–03 to T–00 tied to that progress. There MUST be no minimum display time.
- **FR-006**: At T–00 the patch MUST stamp and the loading screen fade out; the hero (scene, buttons and tagline) MUST fade in only after the loading screen has gone, so neither shows over the other ([D-072](../../docs/decisions.md)). A "plain view" link MUST be there from the start, and a "continue in plain view" link MUST appear if loading takes more than 8 seconds. The "plain view" link is remembered; "continue in plain view" lasts this visit only ([D-058](../../docs/decisions.md)).

**The Observatory scene**

- **FR-007**: The scene MUST match the picked study ([space-hero-study.html](../../docs/explorations/space-hero-study.html)): a navy-to-horizon sky, placeholder stars in two depth layers with two placeholder constellations and three small planets ([D-071](../../docs/decisions.md); feature 09 replaces them), black hole E high in the frame, tilted so the hump is always on top ([D-053](../../docs/decisions.md)), its disk reaching 4.2 times the hole's radius ([D-069](../../docs/decisions.md)), and the silhouette hill and observatory of [D-055](../../docs/decisions.md): one hill-coloured shape with a thin orange rim on its upper edge, an orange-ink door, sun windows, and a sun telescope, a refractor with a dew shield, two rings and an eyepiece (D-068), pointing at the black hole; beside it, a radio mast with a red light and a radio dish aimed at the black hole ([D-063](../../docs/decisions.md)). The arc over the hole MUST be the disk's far half bent up, as thin as E's arc, so the bands run from the disk into it without a seam ([D-064](../../docs/decisions.md)).
- **FR-008**: The scene MUST use the poster look of [art-direction.md](../../docs/design/art-direction.md) and [world-3d.md](../../docs/design/world-3d.md): the P1 palette only, 3-step shading, ink outlines and paper grain, with every model built in code and every colour and timing taken from the shared values.

**The name loop**

- **FR-009**: The name loop MUST follow the feature doc's 12 s timing: whole for 0–5 s; the pull from 5 to 8.5 s (the ✦ first, then the letters nearest the hole, each a thin ribbon stepping cream → sun → orange → red, spiralling into the disk and vanishing at the event horizon, with a print offset at the first tug); gone from 8.5 to 9.5 s while the disk flares; and the asteroid return of D-055 from 9.5 s (a small cream rock with an ink outline and a comet trail of orange, sun and cream flies in from the upper left on a straight line in about 0.6 s, cracks open where the name sits with a ring and shards, and the letters pop back from the middle outward, whole by about 10.8 s).
- **FR-010**: The name MUST be whole for at least a third of every loop.
- **FR-011**: The real name text MUST stay in the page for screen readers and search engines. It is hidden visually only while its drawn copy moves, and screen readers MUST hear it once, never the animation.
- **FR-012**: A pointer near the black hole MUST speed the loop up smoothly, to at most 1.6×, and moving away MUST bring it back to normal. This is an extra for pointers; nothing depends on it.

**Depth**

- **FR-013**: Pointer movement MUST move six depth layers (sky, far stars, near stars, black hole, name, hill) with the factors and limits of parallax X1 in [motion.md](../../docs/design/motion.md), following smoothly, and everything MUST return to rest when the pointer leaves the window.
- **FR-014**: On phones, device tilt MUST drive the same movement once the visitor allows it; where the device asks for permission, it is asked on the first tap on the hero. Without permission, the scene MUST drift gently on its own.
- **FR-015**: Dragging sideways across the sky MUST turn the view within a limited range. Until feature 09 fills the sky, this is decoration and nothing depends on it.

**Hero text and actions**

- **FR-016**: The hero text and actions MUST be page text and controls over the scene: the full name as the page's main heading in small caps above the wordmark, the wordmark with the accessible name "Diegox", and the tagline ([D-050](../../docs/decisions.md), FR-032). The scene MUST be hidden from assistive technology.
- **FR-017**: The laptop layout MUST follow the study: the name block on the left, the black hole upper right, the hill and observatory along the bottom, and the actions under the name. On phones the wordmark MUST scale to the width, the black hole MUST sit above the name, and the actions MUST be full width at the bottom, with every control at least 44 px.
- **FR-018**: The hero MUST offer **▶ Launch** (with the orbiting spark, B3), **>_ Terminal** and a small **plain view** link, reachable by keyboard in that order. Until features 03 and 05 exist, Launch MUST scroll down to the Projects section below the hero and move focus to its heading ([D-057](../../docs/decisions.md)), and Terminal MUST lead to the map page with the S3 poster swap; neither may change the remembered choice ([D-056](../../docs/decisions.md)).
- **FR-019**: **Continue flight** MUST NOT be shown in this feature; feature 03 brings the destinations it returns to.
- **FR-032**: In the universe hero, the tagline MUST show the fixed lead "Software developer" with the typed line on its own line under it, left-aligned on a laptop and centred on a phone ([D-067](../../docs/decisions.md)): each phrase stays whole for 3 s, then is erased and the next one typed in, with a blinking block cursor after the last letter ([D-070](../../docs/decisions.md)). The typed line MUST stay one line and fit the screen width down to a 320 px phone. Plain view MUST show the still line (the lead and the first phrase) in the hero, and the About section, on the home page and on /about, MUST show the lead and every phrase in one line, also with JavaScript off ([D-066](../../docs/decisions.md)). Replacing the still line with the typed line MUST NOT move anything around it. Screen readers MUST hear the lead and every phrase once and never a letter being typed ([D-065](../../docs/decisions.md)).

**Switching and the remembered choice**

- **FR-020**: The hero's "plain view" link and the plain header's "Enter the universe" MUST switch views with the S3 poster swap ([motion.md](../../docs/design/motion.md)). "Enter the universe" MUST appear on every plain page, at phone and laptop size, only when the device can run the universe.
- **FR-021**: The choice MUST be remembered on the device and survive a reload. With plain view remembered, no universe file may be downloaded until the visitor switches back. Universe files are the scene's code, the device-check code and the GPU benchmark data.
- **FR-022**: Every switch MUST be announced to screen readers and MUST move focus to the new view's main heading.
- **FR-023**: In universe mode, the home page's first screen MUST be the hero as designed, and the same plain sections as plain view, and the footer, MUST follow below it, visible to everyone and reachable by keyboard ([D-057](../../docs/decisions.md)). The plain header does not appear over the hero, as in the study; its links are reachable in the sections below and on every other page.

**Failure**

- **FR-024**: If the universe crashes, a hero download fails, or the browser drops the 3D context, the visitor MUST see the plain page for the same address, a short notice and a "try again" button, which starts the universe again. A failure MUST NOT change the remembered choice.

**Reduced motion**

- **FR-025**: With reduced motion (the device setting or the site's switch), the loop and the parallax MUST stop: the name stays whole with a slow glow on the ✦, the tagline stays on its first phrase, the disk turns very slowly or stays still, the loading ring fills without the stamp, and switches and the hero's arrival become 250 ms fades. A change MUST apply at once.

**Budgets, cleanup and privacy**

- **FR-026**: The hero download (code and data for the scene) MUST stay under 1 MB compressed, and no universe code may count toward the plain pages' first load.
- **FR-027**: The scene MUST run at 60 fps on a typical laptop and 30+ fps on a mid-range phone with the device tier applied, under 150,000 triangles and 100 draw calls ([quality.md](../../docs/engineering/quality.md)).
- **FR-028**: The scene and the loop MUST pause while the tab is hidden or the hero is off screen. When the universe stops (a switch to plain view or a failure), its drawing surface, graphics memory and listeners MUST be released.
- **FR-029**: Nothing may load from another domain; the universe's code and data MUST be served by the site itself. Any change to the page security policy MUST be recorded as a decision. The device stores only the reduced-motion choice and the view choice, and tilt readings never leave the browser.
- **FR-030**: The hero, the loading screen and the switches MUST meet WCAG 2.2 AA, including focus, contrast, 200% zoom and forced colours, and produce no console errors.

**Tests**

- **FR-031**: Automated browser tests, at laptop size and as a phone with touch, MUST cover: the name painting before any 3D code; the loading progress, countdown and the 8-second link, which is not remembered after a reload; the loading screen gone before the hero fades in; each phase of the loop with a controllable clock and the readable time; the tagline typed after each phrase has been whole for 3 s, one line on a 320 px phone, read once, still with reduced motion and in plain view, every phrase in About in plain view and with JavaScript off, and no layout shift when the typed line replaces the still line; the pull speed-up; the parallax limits and return to rest; switching both ways, remembered across a reload and announced; the Launch and Terminal stand-ins leaving the remembered choice unchanged; the plain sections below the hero, readable and reachable by keyboard; no universe downloads with plain view remembered; a forced crash and a forced lost context; data-saver, with and without a remembered universe choice; reduced motion; the keyboard order; accessibility checks on the hero and the loading screen; and no console errors. How the 3D looks and its frame rate are checked by hand on real devices.

### Key Entities

- **View choice**: plain view or the universe; remembered on the device only when the visitor picks it deliberately (the "plain view" link or "Enter the universe"), never after a failure, a stand-in or "continue in plain view"; when nothing is remembered, decided by what the device can run.
- **Device tier**: high, medium or low, from the capability check; sets the drawing resolution and how many stars the hero draws ([world-3d.md](../../docs/design/world-3d.md)). Below low, the universe doesn't run.
- **Loading progress**: the share of the hero's downloads that has arrived; drives the 12 segments and the countdown step.
- **Tagline**: a fixed lead and 1 to 6 phrases from the content ([content-model.md](../../docs/experience/content-model.md)); the still line is the lead and the first phrase; the full line, shown in About, is the lead and every phrase.
- **Name loop**: the 12-second cycle and its phases (whole, pull, gone, return), with a speed that the pointer near the black hole raises up to 1.6×.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a mid-range phone over 4G, the full name and tagline appear in under 2.0 s on every load, before any 3D is downloaded.
- **SC-002**: The hero download stays under 1 MB compressed, and the plain pages' first-load script stays under 150 KB.
- **SC-003**: Over three loops, the name is whole for at least 4 s of every 12 s.
- **SC-004**: The hero runs at 60 fps on the test laptop and 30+ fps on the mid-range test phone, with under 150,000 triangles and 100 draw calls.
- **SC-005**: In every test run, a switch is remembered across a reload, and with plain view remembered not a single universe file (scene, device check or benchmark data) is requested.
- **SC-006**: In every test run, a forced crash or lost 3D context shows the plain page with the notice within 1 s, at the same address.
- **SC-007**: Automated accessibility checks find no WCAG 2.2 AA violations on the hero and the loading screen at laptop and phone size, and a keyboard reaches every hero action in order.
- **SC-008**: With reduced motion, nothing moves except fades of at most 250 ms and the slow glow on the ✦.
- **SC-009**: Diego confirms on a real laptop and a real phone that the hero matches the picked study and his review picks (D-053, D-055, D-063 to D-066).
- **SC-010**: No hero journey logs a console error, and after a switch to plain view no drawing surface remains.

## Assumptions

- **The universe starts by itself only on the home page** until feature 04 adds destinations; other pages stay plain and offer "Enter the universe" (from the feature doc: "until feature 04 exists, entering from any page opens the hero").
- **Data saver and slow connections:** the universe is offered, not forced, to visitors who haven't chosen; a remembered universe choice wins and runs one device tier lower ([journey.md](../../docs/experience/journey.md), D-059).
- **Tilt permission** is asked on the first tap on the hero. Sound (feature 10) will share that tap later.
- **Dragging to look around** is sideways only and limited, as the drafts' "← drag to look around →" hint shows; feature 09 gives it a real sky.
- **The device stores a second choice:** feature 01 stored only the reduced-motion choice; this feature adds the view choice, still on the device only.
- **"Enter the universe" joins the plain header:** feature 01 left it out because the universe didn't exist yet.
- **No plain header over the hero:** the study shows the hero as a full poster without the header, so the header's links stay reachable in the sections below and on every other page (D-057).
- **No mute button yet:** the drafts show one in the hero, but sound and mute come with feature 10.
- **Placeholder content:** the tagline's phrases stay bracketed placeholders until Diego writes them (D-065).

## Dependencies

- **Feature 01:** the plain pages, the shared values (tokens), the mission patch, the spark, the paper grain, the reduced-motion switch and the page security policy.
- **Decisions:** D-050 (hero text), D-053 (black hole E), D-055 (hill, observatory and asteroid return), D-056 (Launch and Terminal stand-ins), D-063 to D-072 (antennas, the bent disk, the turning tagline, the About line, the tagline's own line, the refractor, the narrower disk, the typewriter, the sky placeholders, the loading-to-hero order).
- **Docs:** parallax X1, S3 and the reduced-motion table in [motion.md](../../docs/design/motion.md); the device tiers and the 3D pipeline in [world-3d.md](../../docs/design/world-3d.md); the budgets in [quality.md](../../docs/engineering/quality.md); the hero layer in [architecture.md](../../docs/engineering/architecture.md).

## Out of Scope

The real-time sky and skill constellations (09), the warp, the solar system and Continue flight (03), destination cards (04), the terminal itself (05), feed the void (06), the ship cursor (08) and sound and mute (10).
