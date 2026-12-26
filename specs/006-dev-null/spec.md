# Feature Specification: /dev/null

**Feature Branch**: `006-dev-null`

**Created**: 2026-12-26

**Status**: Draft

**Input**: User description: "Feature 06: /dev/null, from docs/features/06-dev-null.md (the source of truth), with D-005, D-050, D-053, D-074, D-086 (the black hole far beyond the system; this feature adds the trip), D-090 (its plain page until now) and feature 005's `echo "…" > /dev/null` and `open /dev/null`; motion S2; design base docs/explorations/site-mock.html (06), space-motion-study.html (S2) and space-real-system-study.html (the second warp). Tests are required."

**Source**: [docs/features/06-dev-null.md](../../docs/features/06-dev-null.md). If this spec disagrees with `docs/`, the doc is right. The one known difference is where a trapped ship comes back, listed under [Open for clarify](#open-for-clarify). The drafted look is in [site-mock.html](../../docs/explorations/site-mock.html) (screen 06) and [space-motion-study.html](../../docs/explorations/space-motion-study.html) (S2); the black hole itself is design E of [space-blackhole-study.html](../../docs/explorations/space-blackhole-study.html) ([D-053](../../docs/decisions.md)).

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

Around the disk, old commit messages and the names of abandoned projects spiral in: `wip`, `final_final_v2`, `fix: actually fix it`. In the card there is one text field: "type anything; the void will take it". The visitor types "my monday meeting" and presses Enter. The words leave the field, appear beside the black hole, stretch, redden and are gone, letter by letter. "Eaten. 0 bytes kept."

**Why this priority**: this is the moment people remember and show to others. It is also the promise the site must keep most strictly: the text never leaves the browser.

**Independent Test**: on a laptop, a phone and the plain page, feed a few texts, also very quickly, and check what shows, what is announced, and that nothing is sent, stored or put in the address.

**Acceptance Scenarios**:

1. **Given** the ship is beside the black hole or landed there, **When** the visitor watches, **Then** short lines of text stream into the disk without end, smaller and redder the closer they get, and pass behind the hole on its far side.
2. **Given** the card is open, **When** they type a text and press Enter or the button, **Then** the field empties at once, the text appears beside the black hole and is eaten letter by letter, and "Eaten. 0 bytes kept." shows and is announced.
3. **Given** an empty field or only spaces, **When** they press Enter, **Then** nothing happens.
4. **Given** a text of 60 characters, **When** they type more, **Then** no more is accepted.
5. **Given** they hold Enter or send texts very quickly, **When** three texts are still being eaten, **Then** the next one waits in the field until there is room, and the scene stays smooth.
6. **Given** any text, code or HTML included, **When** it is eaten, **Then** it is shown exactly as typed, never run, and no request, stored value or change of address contains it.
7. **Given** a phone, **When** they send a text, **Then** the phone's keyboard closes and the effect is visible above the sheet.
8. **Given** the plain `/dev/null` page, **When** they feed the same field there, **Then** a small version of the effect plays beside the field, with the same message and without any 3D.

---

### User Story 3 - Fly too close (Priority: P2)

A player takes off from the card and flies around the black hole. A dashed red ring marks the danger zone. Curious, they cross it. The ship starts to drift toward the hole and a warning says so. They can still turn around and boost out, but they don't. The picture closes in a circle on the black hole, "garbage-collected" appears, and it opens again at home: "You were freed from memory. Try the autopilot."

**Why this priority**: it is the best joke in the flight, but all content is there without it.

**Independent Test**: by hand, with keys and with touch, cross the ring and escape; cross it again and fall in; then send the autopilot past it in several directions and check that it never falls in.

**Acceptance Scenarios**:

1. **Given** free flight beside the black hole, **When** the visitor looks at it, **Then** a dashed red ring shows where the danger zone begins.
2. **Given** the ship flies by hand, **When** it crosses the ring, **Then** a pull toward the hole begins, stronger the closer it gets, and a short warning shows and is announced.
3. **Given** the ship has just crossed the ring, **When** they steer away with boost, **Then** it gets out and the pull ends.
4. **Given** they do nothing or fly on, **When** the ship reaches the black hole's edge, **Then** the picture closes in a circle on the hole, "garbage-collected" shows, and it opens on the ship back home, still, with nothing in range, and a short note "You were freed from memory. Try the autopilot."
5. **Given** the ship is being pulled, **When** they pick a destination in the autopilot, **Then** the autopilot takes the ship out and flies there.
6. **Given** any autopilot flight, landing or take-off at the black hole, **When** it plays, **Then** the ship never enters the ring.
7. **Given** the trap has closed, **When** they press Back, **Then** it leads where it led before the trap: falling in adds no step to the history.

---

### User Story 4 - Throw it away in the terminal (Priority: P3)

A developer types `echo "my bugs" > /dev/null`. The void accepts the offering: the words on the amber screen are pulled away letter by letter, and `[ok] 0 bytes kept` prints.

**Why this priority**: a small, cheap extension of story 2 for the visitors most likely to try it. The command already works and prints its message (feature 05).

**Independent Test**: run the command over the hero, the flight, the card and a plain page, on a laptop and a phone, with and without reduced motion.

**Acceptance Scenarios**:

1. **Given** the terminal anywhere on the site, **When** they run `echo "my bugs" > /dev/null`, **Then** the text is eaten on the terminal's own screen and `[ok] 0 bytes kept` prints.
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

- **Entering the ring with the terminal open, the tab hidden or the page paused:** the pull pauses too.
- **A phone:** a finger held on the hole steers into the trap as keys do; lifting it lets the pull take over.
- **Pressing Land inside the ring:** there is no land prompt inside it; it comes back outside.
- **Trapped before ever landing anywhere:** same result. The last destination remembered on the device doesn't change.
- **The trap again and again:** each time ends the same, with nothing in range at the start, so nobody is caught in a loop.

## Requirements *(mandatory)*

### Functional Requirements

**The place**

- **FR-001**: The black hole of the solar system MUST be the hero's (design E, [D-053](../../docs/decisions.md)) at the size of a destination, and replace feature 04's placeholder, seen from afar as well as close up. It stays in the real direction of the galactic centre, far beyond the planets ([D-086](../../docs/decisions.md)), and the colophon keeps saying that this is a bend of reality, now with the trip.
- **FR-002**: Around it MUST be a small area of free flight with a soft edge of its own, where the ship, the three cameras, the autopilot, the terminal and pausing work as in the solar system. From there the solar system is far away.

**The trip**

- **FR-003**: `/dev/null` MUST become a destination like the others: a pick in the autopilot, a click on the black hole on a laptop or a second tap on a phone, `open` in the terminal, Continue flight, Back and Forward, a shared link and "Enter the universe" on its page MUST all end landed there with the card open. This ends the stand-in of [D-090](../../docs/decisions.md).
- **FR-004**: Between the solar system and the black hole the ship MUST travel by a short warp, in both directions. It takes at most 2.5 seconds, and a click, a tap, Space or Esc skips it. It MUST be recognisable as a relative of the launch warp.
- **FR-005**: The black hole MUST also be reachable while flying by hand: at the edge of the solar system on its side, and at the edge of the black hole's surroundings, the prompt MUST offer the warp to the other one, with E or the button on a phone. Without a press, the ship is turned back gently, as today.
- **FR-006**: The warp home MUST lead beside Earth, to the flight's usual start ([D-097](../../docs/decisions.md)). A pick of another destination leads to that destination.

**Landing and the card**

- **FR-007**: Landing, framing, take-off, address, page title, history, focus and announcements MUST follow feature 04's rules for every destination: the black hole on the left and the card on the right, or above the sheet on a phone. After a take-off the ship rests beside the black hole, outside the ring.
- **FR-008**: The card MUST show the kicker `/dev/null`, the title "Things that fell in" ([D-050](../../docs/decisions.md)), every abandoned project with name, years, why it stopped, 1–3 lessons and its last commit when there is one, then the feed field, then the usual **Take off · Esc**, **Share** and plain view link. The projects MUST be the same as on the plain page, read from the same place.

**The void's stream**

- **FR-009**: While the visitor is beside the black hole, short lines MUST stream into its disk: the void feed lines of the content, the names of the abandoned projects and their last commits. They spiral in, get smaller and redder, pass behind the hole on the far side, and vanish at its edge, with the stretching of the hero's letters. The list repeats, so the stream never runs dry.
- **FR-010**: The lines MUST be decoration: hidden from assistive technology, never over the card, and never so many that the black hole can't be seen.

**Feed the void**

- **FR-011**: One labelled text field MUST take up to 60 characters, with the hint "type anything; the void will take it", a button and the note "nothing is sent anywhere". It MUST be in the card and on the plain `/dev/null` page, and nowhere else ([D-050](../../docs/decisions.md)).
- **FR-012**: On Enter or the button, the field MUST empty and keep the focus on a laptop; on a phone its keyboard MUST close so the effect can be seen. The text appears beside the black hole and is eaten letter by letter within 4 seconds. A short message says so on screen and to assistive technology.
- **FR-013**: At most three texts MUST be eaten at the same time. A further one stays in the field until there is room, and is never dropped in silence. Holding Enter MUST NOT send more than one text.
- **FR-014**: On the plain page the same field MUST play a small version of the effect without any 3D. Without JavaScript the field MUST NOT be there.
- **FR-015**: What is typed MUST never leave the browser, never be stored, and never appear in an address, the history, a title or an error report. The field MUST ask the browser not to remember it, complete it or check its spelling. It is only ever shown as text.

**The gravity trap**

- **FR-016**: A dashed red ring MUST mark the danger zone around the black hole. Outside it there is no pull.
- **FR-017**: When the ship is flown by hand inside the ring, it MUST be pulled toward the hole, stronger the closer it gets. A short warning MUST show and be announced once per entry. In the outer half of the zone, steering away with boost MUST always get the ship out. A ship that nobody steers MUST take at least 3 seconds from the ring to the hole.
- **FR-018**: When the ship reaches the edge of the black hole, S2 MUST play ([motion.md](../../docs/design/motion.md)): a circle closes on the black hole, "garbage-collected" shows, and it opens on the ship at the flight's usual start beside Earth. Control MUST be back within 3 seconds, with the note "You were freed from memory. Try the autopilot."
- **FR-019**: The trap MUST NOT change the address, the history, the remembered last destination or anything else on the device.
- **FR-020**: The autopilot, landings and take-offs MUST never enter the ring from outside. Picking a destination while being pulled MUST free the ship.

**The terminal**

- **FR-021**: `echo "…" > /dev/null` MUST show its text being eaten on the terminal's own screen and then print `[ok] 0 bytes kept`, over any page or scene, in both layouts. Typing or another command MUST end the effect at once. FR-015 applies to this text too.
- **FR-022**: `open /dev/null` MUST make the trip in the universe, from the hero, the flight and a card, and keep opening the plain page on a plain page. It replaces feature 05's FR-018 for this name.

**Reduced motion**

- **FR-023**: With reduced motion, the warp and S2 MUST be fades of at most 250 ms, the void's lines stand still around the disk, an eaten text fades out, and the disk doesn't turn. The trap still works and still says what happened. A change MUST apply at once.

**Phones**

- **FR-024**: Everything MUST work on a phone: the trip by a pick or two taps, the field in the sheet with its keyboard, the effect above the sheet, and the trap with touch steering ([D-074](../../docs/decisions.md)). Nothing is left out.

**Accessibility**

- **FR-025**: The card, the field, its message, the warning, the notes and the new prompts MUST meet WCAG 2.2 AA: labels, contrast, visible focus, 200 % and 400 % zoom, 320 px width, forced colours, and 44 px targets on touch. Nothing flashes more than 3 times per second.
- **FR-026**: The warp, the arrival, the warning, the trap and the way home MUST be announced politely, each once. All content and the feed field MUST be reachable without flying by hand.

**Budgets and failure**

- **FR-027**: The black hole's surroundings MUST stay under 100 draw calls and 150,000 triangles in view on every tier, with 60 fps on the test laptop and 30+ fps on the test phone, also with three texts being eaten. The world MUST stay under 4 MB and the hero under 1 MB, compressed. The plain pages MUST stay under 150 KB at first load.
- **FR-028**: Going there and back, feeding and being trapped repeatedly MUST NOT make memory grow. A failure there MUST lead to the plain page for the same address, as everywhere.

**Tests**

- **FR-029**: Pure logic MUST be tested first, as unit tests: the pull (none outside the ring, growing inside, the escape and the fall), the paths of the autopilot around the ring, where the prompts offer the warp, the stream's order, a text cut into the signs people read, the limit of three, and what each address and history step leads to.
- **FR-030**: Browser tests at laptop size and as a phone with touch MUST cover: the trip from the autopilot, by click or second tap, from the terminal, from the hero with Continue flight, and by a shared link; skipping the warp; the card matching its plain page; Back and Forward between a project and `/dev/null`; the way home by pick and by prompt; feeding in the card and on the plain page, with the limit, the length and the empty field; no request, no stored value and no address change while feeding, in the terminal too; the trap by hand with the escape, the fall and the way home; the autopilot beside the ring; reduced motion; a failure while landed there; no field without JavaScript; and accessibility checks of the card and the page.

### Key Entities

- **The black hole's surroundings**: the second place where the ship can fly, with the black hole, the ring, a soft edge and the way home.
- **Abandoned project**: name, years, why it stopped, 1–3 lessons, and sometimes its last commit. Already in the content.
- **Void line**: a short text in the stream, from the content's list or an abandoned project.
- **Fed text**: what a visitor typed: at most 60 characters, being eaten, and then gone. It exists nowhere else.
- **Danger zone**: the area between the ring and the edge of the black hole, with a pull that depends on the distance.
- **Warp home, warp out**: the short trip between the two places.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From anywhere in the solar system, the card at `/dev/null` is open and readable within 8 seconds of the pick, and within 5 when the warp is skipped.
- **SC-002**: `/dev/null` can be reached from free flight with at most two actions, by mouse, keyboard and touch.
- **SC-003**: In every test run, the text on the card and on the plain page is the same.
- **SC-004**: While feeding in the card, on the plain page and in the terminal, the number of requests, stored values and address changes that contain the text is zero.
- **SC-005**: A fed text is gone within 4 seconds, and the field is ready for the next one at once.
- **SC-006**: In 100 simulated autopilot flights to and from the black hole, from all directions, the ship never enters the ring.
- **SC-007**: A ship that falls in is back under the visitor's control within 3 seconds, and one that turns around with boost in the outer half of the zone always gets out.
- **SC-008**: The view at the black hole stays under 100 draw calls and 150,000 triangles on every tier, at 60 fps on the test laptop and 30+ fps on the test phone.
- **SC-009**: Automated checks find no WCAG 2.2 AA violations on the card and the plain page, at laptop and phone size.
- **SC-010**: With reduced motion, nothing moves at the black hole except fades of at most 250 ms and the ship itself.
- **SC-011**: After ten trips there and back, the count of drawing resources is where it was after the first.
- **SC-012**: Diego confirms on a real laptop and phone that the trip, the stream, the feeding and the trap match the looks picked for them.

## Assumptions

- **The warp's look**, the stream's density and how a fed text enters it are visual choices. They are picked from a rendered comparison before the plan, as the constitution asks.
- **The solar system keeps its soft edge.** Only the prompt on the black hole's side is new.
- **Take-off keeps the ship at the black hole**, as feature 04 does at every destination, instead of bringing it home.
- **The plain page keeps its title `/dev/null`** and its intro line; "Things that fell in" is the card's title.
- **The home page** keeps showing only the names of the abandoned projects.
- **`cat /dev/null`** prints the projects as today, without the field.
- **Content** stays bracketed placeholders until the real content arrives. The void lines are jokes, not facts.
- **No sound**; the void's sounds are feature 10.
- **The ship cursor's stretch** near the black hole is feature 08.

### Open for clarify

Each point has a default in this spec, so nothing is blocked. The first and the third also need a look at rendered options.

1. **The trip:** by a short second warp, as the real-system study announced, and by hand from the edge of the system (FR-004, FR-005). The alternatives are a warp only from the autopilot, or an open path that is flown all the way.
2. **Where a trapped ship comes back:** beside Earth (FR-018). [D-005](../../docs/decisions.md) and the feature file say "at the sun", but they were written before Earth became home ([D-086](../../docs/decisions.md)).
3. **`echo` in the terminal:** eaten on the amber screen (FR-021). The scene behind the console is dimmed and paused while it is open ([D-110](../../docs/decisions.md)), so an effect there would not be seen.
4. **Escaping the pull:** possible with boost from the outer half of the zone (FR-017). The feature file only says that a pull starts.
5. **Feeding on a phone:** the keyboard closes after each text so the effect shows (FR-012). The alternative keeps it open, for feeding several texts, and hides most of the effect.

## Dependencies

- **Feature 05:** `echo`, `open` and the console's screen.
- **Feature 04:** landing, framing, the card and its parts, take-off, the address rules, shared links, the far black hole and its place in the autopilot.
- **Feature 03:** the flight, the three cameras, touch steering, the autopilot, the soft edge, the launch warp, Continue flight.
- **Feature 02:** the hero's black hole and the stretching of its letters, S3, the failure notice.
- **Feature 01:** the plain page, the content of the abandoned projects and the void lines, the shared values (tokens), the reduced-motion switch.
- **Decisions:** D-004 and D-005 (the black hole in two places, the destination), D-050 (title, no field in the hero), D-053 (its look), D-074 and D-079 (touch, planar flight), D-086 (where it is), D-087 (framing), D-089 to D-092 (landing by itself, shared links, links while reading), D-095 to D-097 (address rules, the start beside Earth), D-104 and D-110 (the terminal over the scene). It ends the stand-in of D-090.

## Out of Scope

Saving or sharing fed texts, and showing what others fed; leaderboards; the ship cursor near the black hole (08); sounds (10); Planet Nine and the way past the edge (11); real content (12).
