# Feature Specification: /dev/null

**Feature Branch**: `006-dev-null`

**Created**: 2026-12-26

**Status**: Approved by Diego 2026-12-26

**Input**: User description: "Feature 06: /dev/null, from docs/features/06-dev-null.md (the source of truth), with D-005, D-050, D-053, D-074, D-086 (the black hole far beyond the system; this feature adds the trip), D-090 (its plain page until now) and feature 005's `echo "…" > /dev/null` and `open /dev/null`; motion S2; design base docs/explorations/site-mock.html (06), space-motion-study.html (S2) and space-real-system-study.html (the second warp). Tests are required."

**Source**: [docs/features/06-dev-null.md](../../docs/features/06-dev-null.md). If this spec disagrees with `docs/`, the doc is right. The looks are picked in [space-dev-null-study.html](../../docs/explorations/space-dev-null-study.html) ([D-116](../../docs/decisions.md) to [D-118](../../docs/decisions.md)), on top of the draft in [site-mock.html](../../docs/explorations/site-mock.html) (screen 06) and S2 in [space-motion-study.html](../../docs/explorations/space-motion-study.html); the black hole itself is design E of [space-blackhole-study.html](../../docs/explorations/space-blackhole-study.html) ([D-053](../../docs/decisions.md)).

## Clarifications

### Session 2026-12-26

- Picked by Diego in [space-dev-null-study.html](../../docs/explorations/space-dev-null-study.html): W1 (a shorter launch warp), V2 (words that break up), E2 (a fed text is slurped in like a noodle), K1 (the phone's keyboard closes after each text), no danger ring, G2 (the ship stretches, then S2), C2 (`echo` drawn in characters).
- Q: What should visitors see on the plain page when they feed the void? → A: P2, a small hole opens at the end of the text field and swallows the letters.
- Q: Where should the pull start, now that no ring is drawn? → A: Before the disk, in empty space. Only the warning tells.
- Q: Where should a trapped ship come back? → A: Beside Earth.
- Q: How hard should it be to get away once the ship is pulled? → A: No escape by hand. Only the autopilot gets it out.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Travel to the black hole and read what fell in (Priority: P1)

A visitor picks `/dev/null` in the autopilot. The ship turns toward the black hole that has been hanging far outside the solar system, and warps. It comes out beside the same black hole that eats the name in the hero, now huge, and lands in a safe orbit. The card opens: "Things that fell in", with the projects Diego abandoned, why he stopped, and what each one taught him.

**Why this priority**: the graveyard is the content of this feature, and `/dev/null` is the only destination the ship can't reach yet. Without the trip, the rest has no place to happen.

**Independent Test**: from Earth, reach `/dev/null` with the autopilot, the terminal and a click on the black hole; read the card; take off; go back to another destination; open the address directly as a shared link.

**Acceptance Scenarios**:

1. **Given** free flight in the solar system, **When** the visitor picks `/dev/null` in the autopilot, **Then** the ship turns toward the black hole, a short warp plays, the ship arrives beside it and lands, and the card opens without another press.
2. **Given** the warp is playing, **When** they click, tap, or press Space or Esc, **Then** it jumps to its end.
3. **Given** the card is open, **When** they read it, **Then** it shows the kicker `/dev/null`, the title "Things that fell in", and every abandoned project with its years, why it stopped, its lessons and its last commit, the same as the plain page.
4. **Given** the black hole is on screen in the solar system, **When** they click it on a laptop, or tap it twice on a phone, **Then** the same trip starts.
5. **Given** the card is open, **When** they take off, **Then** they are in free flight beside the black hole, which stays still, and the address is `/system`.
6. **Given** the black hole's surroundings, **When** they pick any other destination, **Then** the ship warps back to the solar system, flies there and lands.
7. **Given** a shared link to `/dev/null`, **When** a visitor opens it on a device that runs the universe, **Then** its plain page shows first and the scene then prints in, already in orbit with the card open, as for every other destination.
8. **Given** they were at a project before `/dev/null`, **When** they press Back, **Then** they land at that project again; Forward brings them back to `/dev/null`.
9. **Given** plain view or a device without 3D, **When** they open `/dev/null`, **Then** the plain page shows the same projects and nothing 3D is downloaded.

---

### User Story 2 - Feed the void (Priority: P1)

Old commit messages and the names of abandoned projects drift toward the black hole, easy to read, and fall apart at the edge of its disk: `wip`, `final_final_v2`, `fix: actually fix it`. In the card there is one text field: "type anything; the void will take it". The visitor types "my monday meeting" and presses Enter. The words leave the field, appear beside the black hole, and are slurped in like a noodle, the front end first. "Eaten. 0 bytes kept."

**Why this priority**: this is the moment people remember and show to others. It is also the promise the site must keep most strictly: the text never leaves the browser.

**Independent Test**: on a laptop, a phone and the plain page, feed a few texts, also very quickly, and check what shows, what is announced, and that nothing is sent, stored or put in the address.

**Acceptance Scenarios**:

1. **Given** the ship is beside the black hole or landed there, **When** the visitor watches, **Then** short texts keep drifting in, level and readable, and at the disk's edge break into letters that stretch, redden and spiral into the hole.
2. **Given** the card is open, **When** they type a text and press Enter or the button, **Then** the field empties at once, the text appears beside the black hole and is slurped in as one line from its front end, and "Eaten. 0 bytes kept." shows and is announced.
3. **Given** an empty field or only spaces, **When** they press Enter, **Then** nothing happens.
4. **Given** a text of 60 characters, **When** they type more, **Then** no more is accepted.
5. **Given** they hold Enter or send texts very quickly, **When** three texts are still being eaten, **Then** the next one waits in the field until there is room, and the scene stays smooth.
6. **Given** any text, code or HTML included, **When** it is eaten, **Then** it is shown exactly as typed, never run, and no request, stored value or change of address contains it.
7. **Given** a phone, **When** they send a text, **Then** the phone's keyboard closes, the sheet comes back to its place, and the effect is visible above it.
8. **Given** the plain `/dev/null` page, **When** they feed the same field there, **Then** a small hole opens at the end of the field and swallows the letters, with the same message and without any 3D.

---

### User Story 3 - Fly too close (Priority: P2)

A player takes off from the card and flies toward the black hole. Nothing marks the place where it gets dangerous. Suddenly the ship is pulled, a warning says "Too close!", and neither turning nor boost helps any more. The ship stretches like the letters did. The picture closes in a circle on the black hole, "garbage-collected" appears, and it opens again at home: "You were freed from memory. Try the autopilot."

**Why this priority**: it is the best joke in the flight, but all content is there without it.

**Independent Test**: by hand, with keys and with touch, fly toward the hole until it pulls, try to boost out, and fall in; do it again and get out with the autopilot; then send the autopilot past the hole in several directions and check that it never falls in.

**Acceptance Scenarios**:

1. **Given** a ship flown by hand toward the black hole, **When** it comes near, **Then** the land prompt shows before any pull begins.
2. **Given** they fly on, **When** the ship enters the danger zone, **Then** it slows down and is pulled toward the hole, faster the closer it gets, and a short warning shows and is announced: only the autopilot gets it out.
3. **Given** the ship is being pulled, **When** they steer away, with or without boost, **Then** it keeps falling.
4. **Given** the ship keeps falling, **When** it reaches the black hole's edge, stretched thin, **Then** the picture closes in a circle on the hole, "garbage-collected" shows, and it opens on the ship back home, still, with nothing in range, and a short note "You were freed from memory. Try the autopilot."
5. **Given** the ship is being pulled, **When** they pick a destination in the autopilot, **Then** the autopilot takes the ship out and flies there.
6. **Given** any autopilot flight, landing or take-off at the black hole, **When** it plays, **Then** the ship never enters the danger zone.
7. **Given** the trap has closed, **When** they press Back, **Then** it leads where it led before the trap: falling in adds no step to the history.

---

### User Story 4 - Throw it away in the terminal (Priority: P3)

A developer types `echo "my bugs" > /dev/null`. The void accepts the offering: a small black hole made of characters appears on the amber screen, the letters circle it and fall in, and `[ok] 0 bytes kept` prints.

**Why this priority**: a small, cheap extension of story 2 for the visitors most likely to try it. The command already works and prints its message (feature 05).

**Independent Test**: run the command over the hero, the flight, the card and a plain page, on a laptop and a phone, with and without reduced motion.

**Acceptance Scenarios**:

1. **Given** the terminal anywhere on the site, **When** they run `echo "my bugs" > /dev/null`, **Then** a black hole drawn in characters eats the text on the terminal's own screen, the drawing goes away, and `[ok] 0 bytes kept` prints.
2. **Given** the effect is playing, **When** they type or run another command, **Then** the effect ends at once and nothing is lost or delayed.
3. **Given** the universe, **When** they type `open /dev/null`, **Then** the console powers off and the trip of story 1 starts, from the hero too.
4. **Given** a plain page, **When** they type `open /dev/null`, **Then** its plain page opens, as before.
5. **Given** a screen reader, **When** the command runs, **Then** only the printed message is read, not the letters one by one.

---

### Edge Cases

**The trip**

- **`/dev/null` picked while already there:** in free flight beside it, the ship lands without a warp. With its card open, nothing moves.
- **Steering during the warp:** it doesn't hand back the ship; the warp is short and can be skipped. Steering before it starts or after it ends does, as in any autopilot flight.
- **The terminal, the tab hidden or the phone turned during the warp:** the terminal doesn't open, as in the launch warp; a hidden tab pauses it; turning the phone redraws it.
- **Flying toward the black hole by hand:** thrust alone never gets there. At the edge of the solar system, on the black hole's side, the prompt offers the warp; elsewhere the ship is turned back as today.
- **Flying away from the black hole:** its surroundings have a soft edge too. There, the prompt offers the warp home.
- **Continue flight when `/dev/null` was the last destination:** the hero crossfades straight to the black hole and lands, without the warp.
- **Reload in free flight beside the black hole:** the address is `/system`, so the flight starts beside Earth, as every direct visit there.
- **The Observatory button beside the black hole:** the usual return to the hero.
- **The 3D fails there:** the plain page of the same address with the usual notice and "try again".

**Feeding**

- **Emoji, accents, right-to-left text:** eaten sign by sign as people read them, never as broken halves.
- **A pasted text that is too long:** its first 60 characters are kept.
- **Esc in the field:** takes off, as everywhere in the card. The letters E, F, C and the backtick are typed, not flown.
- **Take-off while a text is being eaten:** it goes on beside the black hole. A trip away ends it.
- **The phone's keyboard is open:** the field and its button stay visible above it.
- **JavaScript off:** the plain page shows the projects and no field, so nothing can ever be submitted.
- **No abandoned projects in the content:** the card and the page say that nothing has fallen in yet; the field stays.

**The trap**

- **The terminal opened, the tab hidden or the page paused during a fall:** the fall pauses too, and goes on afterwards.
- **A phone:** a finger held on the hole steers into the trap as keys do; once the pull begins, steering and Boost no longer help.
- **Entering at full boost:** the ship slows down at once, so there is as much time to react as for a slow one.
- **Pressing Land during a fall:** there is no land prompt inside the danger zone.
- **A ship nobody flies:** it never drifts into the danger zone, whether it rests after a take-off or coasts to a stop beside the black hole.
- **Trapped before ever landing anywhere:** same result. The last destination remembered on the device doesn't change.
- **The trap again and again:** each time ends the same, with nothing in range at the start, so nobody is caught in a loop.

## Requirements *(mandatory)*

### Functional Requirements

**The place**

- **FR-001**: The black hole of the solar system MUST be the hero's (design E, [D-053](../../docs/decisions.md)) at the size of a destination, and replace feature 04's placeholder, seen from afar as well as close up, from the side as well as from above. It stays in the real direction of the galactic centre, far beyond the planets ([D-086](../../docs/decisions.md)), and the colophon keeps saying that this is a bend of reality, now with the trip.
- **FR-002**: Around it MUST be a small area of free flight with a soft edge of its own, where the ship, the three cameras, the autopilot, the terminal and pausing work as in the solar system. From there the solar system is far away.

**The trip**

- **FR-003**: `/dev/null` MUST become a destination like the others: a pick in the autopilot, a click on the black hole on a laptop or a second tap on a phone, `open` in the terminal, Continue flight, Back and Forward, a shared link and "Enter the universe" on its page MUST all end landed there with the card open. This ends the stand-in of [D-090](../../docs/decisions.md).
- **FR-004**: Between the solar system and the black hole the ship MUST travel by a short warp, in both directions: the launch warp's streaks, in 2 seconds instead of 3 (W1, [D-116](../../docs/decisions.md)). A click, a tap, Space or Esc skips it.
- **FR-005**: The black hole MUST also be reachable while flying by hand: at the edge of the solar system on its side, and at the edge of the black hole's surroundings, the prompt MUST offer the warp to the other one, with E or the button on a phone. Without a press, the ship is turned back gently, as today.
- **FR-006**: The warp home MUST lead beside Earth, to the flight's usual start ([D-097](../../docs/decisions.md)). A pick of another destination leads to that destination.

**Landing and the card**

- **FR-007**: Landing, framing, take-off, address, page title, history, focus and announcements MUST follow feature 04's rules for every destination: the black hole on the left and the card on the right, or above the sheet on a phone. After a take-off the ship rests beside the black hole, outside the danger zone.
- **FR-008**: The card MUST show the kicker `/dev/null`, the title "Things that fell in" ([D-050](../../docs/decisions.md)), every abandoned project with name, years, why it stopped, 1–3 lessons and its last commit when there is one, then the feed field, then the usual **Take off · Esc**, **Share** and plain view link. The projects MUST be the same as on the plain page, read from the same place.

**The void's stream**

- **FR-009**: While the visitor is beside the black hole, short texts MUST stream into it: the void feed lines of the content, the names of the abandoned projects and their last commits. They drift in level and readable, and at the disk's edge break up letter by letter, with the stretching and reddening of the hero's letters (V2, [D-116](../../docs/decisions.md)). The list repeats, so the stream never runs dry.
- **FR-010**: The lines MUST be decoration: hidden from assistive technology, never over the card, and never so many that the black hole can't be seen.

**Feed the void**

- **FR-011**: One labelled text field MUST take up to 60 characters, with the hint "type anything; the void will take it", a button and the note "nothing is sent anywhere · 60 characters at most". A message says when the rest of a longer text was left out. It MUST be in the card and on the plain `/dev/null` page, and nowhere else ([D-050](../../docs/decisions.md)).
- **FR-012**: On Enter or the button, the field MUST empty and keep the focus on a laptop; on a phone its keyboard MUST close and the sheet return, so the effect can be seen (K1). The text appears beside the black hole and is slurped in as one line, the front end first, stretching and reddening, within 4 seconds (E2, [D-116](../../docs/decisions.md)). A short message says so on screen and to assistive technology.
- **FR-013**: At most three texts MUST be eaten at the same time. A further one stays in the field until there is room, and is never dropped in silence. Holding Enter MUST NOT send more than one text.
- **FR-014**: On the plain page a small hole MUST open at the end of the field, swallow the letters and close, without any 3D (P2, [D-116](../../docs/decisions.md)). Without JavaScript the field MUST NOT be there.
- **FR-015**: What is typed MUST never leave the browser, never be stored, and never appear in an address, the history, a title or an error report. The field MUST ask the browser not to remember it, complete it or check its spelling. It is only ever shown as text.

**The gravity trap**

- **FR-016**: The danger zone MUST begin before the disk, in empty space, and nothing may be drawn to mark it ([D-117](../../docs/decisions.md)). Outside it there is no pull. The land prompt MUST reach farther out than the danger zone, so whoever flies toward the hole sees the prompt first.
- **FR-017**: A ship flown by hand into the danger zone MUST be pulled toward the hole, faster the closer it gets, and neither steering nor boost may get it out. It slows down as it enters, so that a fall takes 3 to 5 seconds at any speed. A short warning MUST show and be announced once per fall, and say that only the autopilot gets the ship out.
- **FR-018**: On its way in the ship MUST stretch like the hero's letters (G2, [D-117](../../docs/decisions.md)). When it reaches the edge of the black hole, S2 MUST play ([motion.md](../../docs/design/motion.md)): a circle closes on the black hole, "garbage-collected" shows, and it opens on the ship at the flight's usual start beside Earth. Control MUST be back within 3 seconds, with the note "You were freed from memory. Try the autopilot."
- **FR-019**: The trap MUST NOT change the address, the history, the remembered last destination or anything else on the device.
- **FR-020**: The autopilot, landings and take-offs MUST never enter the danger zone from outside. During a fall the autopilot MUST stay usable by mouse, keyboard and touch, and picking a destination MUST free the ship, until S2 begins.

**The terminal**

- **FR-021**: `echo "…" > /dev/null` MUST draw a small black hole in characters on the terminal's own screen, let the letters circle it and fall in, remove the drawing, and then print `[ok] 0 bytes kept`, over any page or scene, in both layouts (C2, [D-118](../../docs/decisions.md)). It takes at most 5 seconds. The drawing is hidden from assistive technology. Typing or another command MUST end the effect at once. FR-015 applies to this text too.
- **FR-022**: `open /dev/null` MUST make the trip in the universe, from the hero, the flight and a card, and keep opening the plain page on a plain page. It replaces feature 05's FR-018 for this name.

**Reduced motion**

- **FR-023**: With reduced motion, the warp and S2 MUST be fades of at most 250 ms, the void's texts stand still around the disk, an eaten text fades out (on the plain page and in the terminal too, where the drawing stands still), the ship doesn't stretch, and the disk doesn't turn. The trap still works and still says what happened. A change MUST apply at once.

**Phones**

- **FR-024**: Everything MUST work on a phone: the trip by a pick or two taps, the field in the sheet with its keyboard, the effect above the sheet, and the trap with touch steering ([D-074](../../docs/decisions.md)). Nothing is left out.

**Accessibility**

- **FR-025**: The card, the field, its message, the warning, the notes and the new prompts MUST meet WCAG 2.2 AA: labels, contrast, visible focus, 200 % and 400 % zoom, 320 px width, forced colours, and 44 px targets on touch. Nothing flashes more than 3 times per second.
- **FR-026**: The warp, the arrival, the warning, the trap and the way home MUST be announced politely, each once. All content and the feed field MUST be reachable without flying by hand.

**Budgets and failure**

- **FR-027**: The black hole's surroundings MUST stay under 100 draw calls and 150,000 triangles in view on every tier, with 60 fps on the test laptop and 30+ fps on the test phone, also with three texts being eaten. The world MUST stay under 4 MB and the hero under 1 MB, compressed. The plain pages MUST stay under 150 KB at first load.
- **FR-028**: Going there and back, feeding and being trapped repeatedly MUST NOT make memory grow. A failure there MUST lead to the plain page for the same address, as everywhere.

**Tests**

- **FR-029**: Pure logic MUST be tested first, as unit tests: the pull (none outside the danger zone, growing inside, no way out by hand, the time a fall takes at every entry speed), the land prompt before the pull, the paths of the autopilot around the danger zone, where the prompts offer the warp, the stream's order, a text cut into the signs people read, the limit of three, and what each address and history step leads to.
- **FR-030**: Browser tests at laptop size and as a phone with touch MUST cover: the trip from the autopilot, by click or second tap, from the terminal, from the hero with Continue flight, and by a shared link; skipping the warp; the card matching its plain page; Back and Forward between a project and `/dev/null`; the way home by pick and by prompt; feeding in the card and on the plain page, with the limit, the length and the empty field; no request, no stored value and no address change while feeding, in the terminal too; the trap by hand with the warning, the fall and the way home; getting out with the autopilot, also by keyboard; the autopilot beside the danger zone; reduced motion; a failure while landed there; no field without JavaScript; and accessibility checks of the card and the page.

### Key Entities

- **The black hole's surroundings**: the second place where the ship can fly, with the black hole, the danger zone, a soft edge and the way home.
- **Abandoned project**: name, years, why it stopped, 1–3 lessons, and sometimes its last commit. Already in the content.
- **Void line**: a short text of the stream, from the content's list or an abandoned project.
- **Fed text**: what a visitor typed: at most 60 characters, being eaten, and then gone. It exists nowhere else.
- **Danger zone**: the unmarked area around the black hole, from before the disk to the hole's edge, with a pull that depends on the distance.
- **Warp home, warp out**: the short trip between the two places.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From anywhere in the solar system, the card at `/dev/null` is open and readable within 8 seconds of the pick, and within 5 when the warp is skipped.
- **SC-002**: `/dev/null` can be reached from free flight with at most two actions, by mouse, keyboard and touch.
- **SC-003**: In every test run, the text on the card and on the plain page is the same.
- **SC-004**: While feeding in the card, on the plain page and in the terminal, the number of requests, stored values and address changes that contain the text is zero.
- **SC-005**: A fed text is gone within 4 seconds, and the field is ready for the next one at once.
- **SC-006**: In 100 simulated autopilot flights to and from the black hole, from all directions, the ship never enters the danger zone.
- **SC-007**: From the first pull to the hole's edge a fall takes 3 to 5 seconds, whether the ship enters slowly, at full speed or with boost. After S2 begins, the ship is back under the visitor's control within 3 seconds.
- **SC-008**: The view at the black hole stays under 100 draw calls and 150,000 triangles on every tier, at 60 fps on the test laptop and 30+ fps on the test phone.
- **SC-009**: Automated checks find no WCAG 2.2 AA violations on the card and the plain page, at laptop and phone size.
- **SC-010**: With reduced motion, nothing moves at the black hole except fades of at most 250 ms and the ship itself.
- **SC-011**: After ten trips there and back, the count of drawing resources is where it was after the first.
- **SC-012**: Diego confirms on a real laptop and phone that the trip, the stream, the feeding and the trap match the looks picked in the study.

## Assumptions

- **The trip by hand:** the warp is offered at the edge of the solar system and at the edge of the black hole's surroundings (FR-005), as the study shows it.
- **A fall leaves time for the autopilot.** Since only the autopilot gets the ship out, a fall lasts at least 3 seconds and the warning says so.
- **The solar system keeps its soft edge.** Only the prompt on the black hole's side is new.
- **Take-off keeps the ship at the black hole**, as feature 04 does at every destination, instead of bringing it home.
- **The plain page keeps its title `/dev/null`** and its intro line; "Things that fell in" is the card's title.
- **The home page** keeps showing only the names of the abandoned projects.
- **`cat /dev/null`** prints the projects as today, without the field.
- **Content** stays bracketed placeholders until the real content arrives. The void lines are jokes, not facts.
- **No sound**; the void's sounds are feature 10.
- **The ship cursor's stretch** near the black hole is feature 08.

## Dependencies

- **Feature 05:** `echo`, `open` and the console's screen.
- **Feature 04:** landing, framing, the card and its parts, take-off, the address rules, shared links, the far black hole and its place in the autopilot.
- **Feature 03:** the flight, the three cameras, touch steering, the autopilot, the soft edge, the launch warp, Continue flight.
- **Feature 02:** the hero's black hole and the stretching of its letters, S3, the failure notice.
- **Feature 01:** the plain page, the content of the abandoned projects and the void lines, the shared values (tokens), the reduced-motion switch.
- **Decisions:** D-004 and D-005 (the black hole in two places, the destination), D-050 (title, no field in the hero), D-053 (its look), D-074 and D-079 (touch, planar flight), D-086 (where it is), D-087 (framing), D-089 to D-092 (landing by itself, shared links, links while reading), D-095 to D-097 (address rules, the start beside Earth), D-104 and D-110 (the terminal over the scene), D-116 to D-118 (the picks and answers of this feature). It ends the stand-in of D-090.

## Out of Scope

Saving or sharing fed texts, and showing what others fed; leaderboards; the ship cursor near the black hole (08); sounds (10); Planet Nine and the way past the edge (11); real content (12).
