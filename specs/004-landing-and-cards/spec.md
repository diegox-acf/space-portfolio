# Feature Specification: Real Solar System, Landing + Cards

**Feature Branch**: `004-landing-and-cards`

**Created**: 2026-12-23

**Status**: Approved by Diego, 2026-12-23 (after clarify: D-089 to D-093; amended after the analysis: D-097)

**Input**: User description: "Feature 04: Real solar system, landing + cards, from docs/features/04-landing-and-cards.md (the source of truth), with D-084 to D-088 (the real solar system and its scale rules, two clocks and today's positions, what lives where, landing framing F1, the real system as the first user story); design base docs/explorations/space-real-system-study.html, space-landing-study.html and ui-kit.html. The content field moons becomes instruments. Tests are required."

**Source**: [docs/features/04-landing-and-cards.md](../../docs/features/04-landing-and-cards.md). If this spec disagrees with `docs/`, the doc is right. The picked look is in [space-real-system-study.html](../../docs/explorations/space-real-system-study.html) (the real system, hover, landing and cards), [space-landing-study.html](../../docs/explorations/space-landing-study.html) (framing F1, the card variants, the S4 arrival) and [ui-kit.html](../../docs/explorations/ui-kit.html) (cards, tabs, chips). The map is [concept-and-map.md](../../docs/experience/concept-and-map.md); the scale rules and clocks are in [world-3d.md](../../docs/design/world-3d.md) › Layout.

## Clarifications

### Session 2026-12-23

- Q: When a visitor picks a destination in the autopilot, or clicks it in space, should the ship land there by itself, or stop beside it and wait for Land? → A: It lands by itself, and so does Continue flight; E and Land are for flying there yourself, and steering during the flight hands the ship back (D-089).
- Q: The black hole is now far outside the solar system, and the trip there comes with feature 06. Until then, what should choosing `/dev/null` in the autopilot do? → A: Open the plain `/dev/null` page with the poster swap, without changing the view choice; Back returns to the flight, and clicking the black hole only shows a short note (D-090).
- Q: When someone opens a shared link to a project, what should they see while the 3D loads? → A: The plain page, readable at once; when the scene is ready it prints in over the page with the card open. If the visitor has already scrolled or pressed something, the page stays and offers "Enter the universe" (D-091).
- Q: On the home page, when visitors scroll below the black hole and click a project in the plain sections, should they get its plain page or arrive at it in space? → A: The plain page, with "Enter the universe" on offer; links followed while reading stay plain, and Back returns to the same spot (D-092).
- Q: What should happen when someone opens a list address such as `/projects` directly on a device that can run the 3D? → A: It keeps jumping to that section of the home page, on every device, as today (D-093).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Fly the real solar system (Priority: P1)

A visitor launches and comes out beside Earth, in the real solar system drawn as a retro poster. The planets are in their real order, where they really are today. Earth shows its continents, with day and night matching the real time. The space station, six satellites and the Moon circle it. Diego's projects are missions to real bodies, the newest nearest home. Experiments are asteroids in the main belt, extras are probes leaving the system, and a comet is passing through. Flying, the cameras, the autopilot and Continue flight work as they did before.

**Why this priority**: every landing, frame and card depends on the real bodies. Diego flies this on the preview before the other stories are built ([D-088](../../docs/decisions.md)).

**Independent Test**: launch on a laptop and as a phone. Compare the planets' order and places with a published table for today's date, and Earth's day side with the real time. Reach every destination with the autopilot and by flying. Land still opens the plain page, as before.

**Acceptance Scenarios**:

1. **Given** the hero, **When** the visitor launches, **Then** the warp ends with the ship beside Earth, facing the sun, with no destination in range.
2. **Given** any date, **When** the system opens, **Then** each planet is where it really is on that date, seen from above the sun's north, and Earth's lit side matches the real time of day.
3. **Given** the system is open for a minute, **When** the visitor watches, **Then** Mercury has gone about half way round the sun, Neptune has barely moved, and the station has circled Earth more than once.
4. **Given** six projects with different dates and scopes, **When** the system opens, **Then** the newest is at the Moon and the next ones at Venus, Mars, Mercury, Jupiter and Saturn, each with the craft its scope sets.
5. **Given** Earth, **When** the visitor flies up to it, **Then** they see continents, polar ice, deserts and clouds, city lights only on the night side, the station, six satellites on three tilted orbits, and the Moon showing today's phase.
6. **Given** Uranus, Neptune or Pluto, **When** the visitor clicks or taps it, **Then** a short note says there is no mission there yet; it isn't in the autopilot.
7. **Given** the remembered last destination from before this feature, **When** a returning visitor presses Continue flight, **Then** the ship flies to that destination's new place.
8. **Given** the low device tier, **When** the system runs, **Then** every destination is still there, with fewer plain asteroids and less detail.

---

### User Story 2 - Land and read (Priority: P1)

A visitor flies close to a destination and presses **E** or **Land**, or picks it in the autopilot. The camera swoops in over 2–3 seconds until the destination fills the left of the screen, slowly turning, and its card opens on the right. On a phone the card is a sheet that slides up from the bottom, with the destination above it. The visitor reads, follows links, copies the address with **Share**, moves on with **Next mission →**, or presses **Take off** and is flying again beside the place they left.

**Why this priority**: this turns the game into a portfolio. Without it, the content is only on the plain pages.

**Independent Test**: land on one destination of each kind by keyboard, mouse and touch. Check the framing, the card's content against the plain page, the focus, and the take-off.

**Acceptance Scenarios**:

1. **Given** a destination in range, **When** the visitor presses E or Land, **Then** the camera swoops in within 2–3 seconds and the card opens.
2. **Given** the autopilot, **When** the visitor picks a destination, **Then** the ship flies there and lands by itself.
3. **Given** a laptop, **When** the visitor lands, **Then** the destination fills the left of the screen and the card grows as a circle out of it (C1), on the right.
4. **Given** a phone, **When** the visitor lands, **Then** the card prints up from the bottom (C2) over about 70% of the screen, with the destination visible above it.
5. **Given** each kind of destination, **When** its card opens, **Then** it shows that destination's content, the same as its plain page.
6. **Given** the Experience card, **When** the visitor uses the tabs or the arrow keys, **Then** the five roles show one at a time.
7. **Given** the Contact card, **When** the visitor presses the email button, **Then** a short "transmission" plays and their mail app opens.
8. **Given** a mission's card, **When** the visitor presses Next mission →, **Then** the ship takes off, flies to the next mission and lands there.
9. **Given** an open card, **When** the visitor presses Take off or Esc, or swipes the sheet down, **Then** the card closes, the camera swoops back, and the ship is flying beside the destination.
10. **Given** a keyboard or a screen reader, **When** the visitor lands, **Then** "Landing at [name]" is announced at the start; when the card opens, focus is on its heading, and Tab stays inside the card until take-off.
11. **Given** reduced motion, **When** the visitor lands or takes off, **Then** the camera cuts and the card fades in or out within 250 ms.

---

### User Story 3 - Every place has an address (Priority: P1)

A visitor sends a friend the address of one project. The friend opens it and arrives straight at that mission: the scene prints in as growing halftone dots, with the card already open. The browser's Back and Forward buttons move between the places visited, as on any website. On a device that can't run 3D, the same address is the plain page.

**Why this priority**: shared links are how most people will first see a project, and Back is the button people trust.

**Independent Test**: open each destination's address in a new tab on a laptop and as a phone, with and without 3D and with plain view remembered. Then visit three destinations and walk back and forward through them.

**Acceptance Scenarios**:

1. **Given** free flight, **When** the visitor lands, **Then** the address and the page title become that destination's.
2. **Given** an open card, **When** the visitor takes off, **Then** the address is `/system` again, and Back doesn't return to the card they just closed.
3. **Given** a visitor who landed at A and then went on to B from A's card, **When** they press Back, **Then** the ship takes off from B, flies to A and lands; Forward goes to B again.
4. **Given** a shared link on a device that can run 3D, **When** it opens, **Then** the page's text shows first, then the scene prints in (S4, about 1 second) already in orbit with the card open. The hero and the warp are skipped.
5. **Given** a shared link whose 3D is still loading, **When** the visitor starts scrolling or presses something, **Then** the plain page stays, with "Enter the universe" on offer.
6. **Given** a shared link has opened, **When** the visitor presses "Start from the beginning", **Then** the hero opens.
7. **Given** a device without 3D, or a visitor who chose plain view, **When** a shared link opens, **Then** the plain page shows and no 3D is downloaded.
8. **Given** a destination's plain page, **When** the visitor presses "Enter the universe", **Then** they arrive at that destination, not at the hero.
9. **Given** the address of a list (`/projects`, `/experiments`, `/extras`), **When** it opens on any device, **Then** the home page shows at that section.

---

### User Story 4 - Know what it is before going there (Priority: P2)

A visitor moves the pointer over a planet. A reticle snaps onto it, the planet grows a little, its orbit lights up, and a printed label pops out on a thin line: "Mars · orbiter mission". On a phone, the first tap shows the label and a second tap goes there.

**Why this priority**: it makes exploring pleasant and prevents wrong turns, but the names on screen, the autopilot and the land prompt already work without it.

**Independent Test**: hover each kind of destination on a laptop, including the crowded space near Earth. On a phone, tap a destination once, then again, then tap somewhere else.

**Acceptance Scenarios**:

1. **Given** a laptop in free flight, **When** the pointer is over a destination, **Then** the reticle locks onto it, it grows by about 6%, its orbit line lights up and its label appears, fully on screen.
2. **Given** the satellites around Earth, **When** the pointer is over Earth's disc, **Then** the label is Contact; over the satellites around it, the label is Stack.
3. **Given** Earth far away and small, **When** the visitor looks at it, **Then** only Earth is labelled; the station, satellites and Moon get their labels once Earth is big enough to tell them apart.
4. **Given** a phone, **When** the visitor taps a destination, **Then** its label shows; a second tap flies there and lands; a tap elsewhere clears the label.
5. **Given** reduced motion, **When** the visitor hovers, **Then** nothing grows; the reticle, the orbit line and the label simply appear.
6. **Given** the pointer comes near the black hole, **When** it moves closer, **Then** the reticle stretches toward the hole.

---

### Edge Cases

**The real system**

- **The device's clock is wrong:** the system opens with the planets placed for that date. Nothing fails and nothing is reported to the visitor.
- **Two bodies line up, or a destination is behind the sun:** the autopilot bends around the sun, and the closest destination relative to its reach gets the land prompt.
- **Fewer projects than bodies:** the bodies without a mission stay as scenery with their note. A seventh and an eighth project go to Uranus and Neptune.
- **More than eight projects:** the content check stops the build with a clear message, since there is no body left.
- **Two projects with the same date:** they keep the order the site already lists them in (by title), so the placing never changes between visits.
- **A stack category with no tools:** it has no satellite.

**Landing and cards**

- **E, Land or a click pressed twice, or during the swoop:** only one landing happens.
- **Take off or Esc during the swoop:** the landing is called off and the ship flies again.
- **The Observatory button, Terminal or plain view while landed:** the card closes first, then each works as it does in flight. Autopilot and Camera can't be used until take-off ([D-097](../../docs/decisions.md)).
- **Steering away on the way to the next mission:** the ship is free where it is, and the address goes back to `/system`.
- **Something passes between the camera and the destination while landed:** it steps out of view, so the destination stays visible.
- **The destination moves on its orbit while the card is open:** the camera stays with it.
- **Resize or phone rotation with a card open:** the card changes between side panel and sheet, keeping its place in the text, the selected role and the focus.
- **A card longer than the screen:** the card scrolls and Take off stays reachable. At 200% zoom and at 320 px wide nothing is cut off.
- **Missing optional content** (picture, instruments, links): that part is left out, with no empty headings. Placeholder links show as plain text.
- **Copying the address isn't allowed:** Share shows the address selected, ready to copy by hand.
- **No mail app:** the email address itself is readable on the card and can be copied.
- **The tab is hidden while landed:** everything pauses and picks up where it was.

**Addresses**

- **Back during a swoop or an autopilot flight:** the motion ends and the visitor goes to where Back points.
- **Back and Forward pressed quickly several times:** the visitor ends at the last one asked for, without playing every flight in between.
- **A link to a destination followed from the hero's plain sections or from a plain page:** it opens the plain page, and Back returns to the same spot on the page before ([D-092](../../docs/decisions.md)). Reloading that page counts as opening its address directly.
- **Data saver or a slow connection, with nothing chosen before:** a shared link stays plain and offers "Enter the universe" ([D-059](../../docs/decisions.md)).
- **The 3D fails while landed or while a shared link loads:** the plain page for the same address shows with the notice and "try again".
- **`/colophon` and unknown addresses:** always plain pages. Planet 404's place in the system comes with feature 11.

## Requirements *(mandatory)*

### Functional Requirements

**The real solar system** (replaces feature 03's FR-006 to FR-010, and the start point in its FR-001 and FR-027)

- **FR-001**: The system MUST be the real one ([D-084](../../docs/decisions.md)): the sun, the eight planets and Pluto in their real order on their real ellipses, with their real moons, rings and tilts as listed in [concept-and-map.md](../../docs/experience/concept-and-map.md) and [world-3d.md](../../docs/design/world-3d.md), the main belt between Mars and Jupiter, and the Kuiper belt past Neptune.
- **FR-002**: Distances and sizes MUST follow the scale rules in [world-3d.md](../../docs/design/world-3d.md) › Layout, for every body, with no exceptions other than the ones listed there. The colophon MUST tell visitors in plain words what is bent: distances, sizes, the clocks, the near orbits, the flat plane and the visible black hole; and that the comet is made up ([D-097](../../docs/decisions.md)).
- **FR-003**: On arrival, every planet MUST be where it really is on the visit's date, within about 1°. Earth's day and night MUST match the real time (UTC), and the Moon MUST show today's phase ([D-085](../../docs/decisions.md)). Only the device's clock is used; the visitor's location is never asked for or used.
- **FR-004**: Two clocks MUST run ([D-085](../../docs/decisions.md)): planets keep their real speed ratios, with Mercury taking 2 minutes an orbit; the Moon, the other moons, the station, the satellites and cloud drift run on the slower local clock, with the station circling Earth in about 40 seconds.
- **FR-005**: Earth MUST show its real continents, polar ice, deserts and drifting clouds, a 23.4° tilt, and city lights on the night side only. No Observatory and no dish stand on it. The outline of the continents is map data kept on the site itself and credited in the colophon.
- **FR-006**: Everything MUST live where [D-086](../../docs/decisions.md) puts it: About at the sun; Contact at Earth; Experience at the space station in low orbit (tilted 51.6°, one docked module per role); Stack at the satellites around Earth, one per category that has tools, two on each of three orbits tilted 55°; experiments as named asteroids in the main belt; extras as probes leaving past the Kuiper belt; Now at the comet; /dev/null at the black hole far beyond the system, in the direction of the galactic centre.
- **FR-007**: Projects MUST be missions, placed only from their content: ordered by date, the newest goes to the Moon, then Venus, Mars, Mercury, Jupiter, Saturn, Uranus and Neptune. Scope MUST set the craft: S a flyby on its bent path, M an orbiter, L a lander, or on Jupiter and the planets beyond, an orbiter with an entry probe. Nothing about a mission may be placed by hand.
- **FR-008**: The comet (until feature 07) and the black hole (until feature 06) MUST show in their picked look as simple placeholders. The comet's tails MUST always point away from the sun; its path is made up and the same on every visit. Planet 404 is neither shown nor listed.
- **FR-009**: Bodies without a destination (Uranus, Neptune and Pluto with six projects) MUST be scenery: a click or tap shows a short note, and they are never in the autopilot.
- **FR-010**: The flight MUST start beside Earth, facing the sun, outside every land range on every date. When a planet is too close to the usual spot, the ship starts at the nearest clear one around Earth ([D-097](../../docs/decisions.md)). A dashed ring MUST pulse around the newest mission until the visitor's first landing of the visit.
- **FR-011**: Everything feature 03 built around the system MUST keep working: the warp and the return, manual flight, the soft edge, the three cameras, the autopilot, Continue flight, pausing, and the failure path. The autopilot's groups and names stay as in [concept-and-map.md](../../docs/experience/concept-and-map.md).

**Pointing at a destination**

- **FR-012**: On a laptop in free flight, pointing at a destination MUST lock a reticle onto it, grow it by about 6%, light up its orbit line, and show a printed label with its name and kind on a leader line, above or below it and always fully on screen.
- **FR-013**: When destinations overlap on screen, the one nearest the pointer relative to its size MUST win, so small things in front of a planet stay reachable. The middle of a ring of satellites MUST belong to the body inside it: Earth's disc is Contact, the satellites around it are Stack.
- **FR-014**: The names of the station, the satellites and the Moon MUST show only while Earth is large enough on screen that they don't overlap each other or Earth's own name.
- **FR-015**: Clicking a destination on a laptop MUST fly there and land. On a phone, the first tap MUST show the label and a second tap on the same destination MUST fly there and land; a tap elsewhere clears the label. Holding still steers. This replaces D-077's single tap.
- **FR-016**: Near the black hole, the reticle MUST stretch toward it.

**In range, landing and take-off** (replaces feature 03's FR-028)

- **FR-017**: A destination MUST be in range when the ship is close to it across the flight plane, relative to that destination's own reach; of several, the closest relative to its reach gets the prompt. Near Earth: inside the satellites' orbits it is Contact, just outside them Stack, beside the station Experience, and beside the Moon its mission. After a take-off, the ship keeps pace with that destination and its prompt stays until the visitor steers away or picks another one ([D-083](../../docs/decisions.md)); at the station it rests beside Earth instead, while the station goes around ([D-098](../../docs/decisions.md)).
- **FR-018**: E, the Land button, a pick in the autopilot, a click or second tap, and Continue flight MUST all end in the same landing, without a second press ([D-089](../../docs/decisions.md)). Steering during an autopilot flight still hands the ship back, and then nothing lands by itself.
- **FR-019**: Landing MUST take 2–3 seconds: the camera swoops into a slow orbit with the destination on the left of the screen and the card on the right (F1, [D-087](../../docs/decisions.md)). Small bodies MUST be framed closer, so they are never lost on their own card. Earth MUST be framed from its sunlit side, turned aside when the Moon would be in front.
- **FR-020**: On a phone, the destination MUST stay visible above the sheet, except when the window is under 480 px high.
- **FR-021**: Take off, Esc, or swiping the sheet down MUST reverse the swoop and the card's animation and give back the ship beside the destination, ready to fly.

**The cards**

- **FR-022**: Landing MUST open the destination's card, with the look and anatomy of [components.md](../../docs/design/components.md) › Content card: C1 iris out of the destination on a laptop, C2 print-run sheet with a drag handle on a phone.
- **FR-023**: Each card MUST show the same content as the destination's plain page, read from the same place, so the two can never differ. "The same" means that everything in the plain page's content appears in the card, on whichever tab. The page's own heading and intro line and its "Next project" button don't count. The card may add only its kicker, tab names, the written-out email address and its own buttons:

| Destination | Card |
|---|---|
| Sun | Mission patch, full name, bio, the line with every tagline phrase ([D-066](../../docs/decisions.md)), links |
| Earth | Kicker "Earth · home · contact"; a large email button with the "transmission", the address in text, social links |
| Station | "Mission log": five role tabs coloured like the modules; each role with company, dates, what shipped, tools |
| Satellites | Every tool, grouped by how often it is used and, inside that, by category, as on the plain page (FR-028) |
| Mission | Kicker "[Body] · [craft] mission" (plus "newest" on the first); title, tagline, date, role, scope, tools, picture or clip, summary, highlights, instruments, links, **Next mission →** |
| Asteroid | Title, summary, year, tools, link |
| Probe | Kind, title, issuer, date, summary, link |
| Comet | "Passing through", the updated date, and the plain page's list; its special look is feature 07 |

- **FR-024**: Every card MUST have **Take off · Esc**, **Share** (copies the address and says so) and a link to the same content in plain view, which plays S3 and is remembered like the HUD's plain view button.
- **FR-025**: **Next mission →** MUST go from the newest project to the oldest and then start again. It takes off, flies there and lands.
- **FR-026**: Until feature 06, /dev/null can't be landed on: its place in the autopilot and its address MUST open its plain page with the S3 poster swap, without changing the remembered view choice, as the earlier stand-ins do ([D-056](../../docs/decisions.md), [D-090](../../docs/decisions.md)). Back MUST return to the flight where it was. A click on the black hole only shows a short note.
- **FR-027**: The project field for sub-features MUST be renamed from "moons" to **instruments** in the content, the content check, the cards and the plain pages.
- **FR-028**: The plain pages MUST tell the same story as the system: a project's kicker names its body and craft, sub-features are headed "Instruments", the Now page says "Passing through" instead of "The nursery", and the Stack page also groups by category inside each level of use ([D-097](../../docs/decisions.md)). The addresses and the rest of the plain pages stay as they are.

**Addresses, history and shared links**

- **FR-029**: Landing MUST change the address and the page title to the destination's, and MUST add one step to the browser's history. The addresses are the plain pages' addresses.
- **FR-030**: Take-off MUST bring the address back to `/system`. Afterwards Back MUST NOT land again on the card just closed when the visitor had come from free flight.
- **FR-031**: Back and Forward MUST move between the places visited: from one destination to another by take-off, a short autopilot flight and a landing; to `/system` by take-off; to `/` by the return to the hero.
- **FR-032**: Opening a destination's address directly MUST show the page's own text first and then, when the universe may start (the [feature 02](../002-loading-and-hero/spec.md) rules for the home page, FR-001 and FR-002, now apply to these addresses too), print the scene in with S4 (about 1 second), already in orbit with the card open ([D-091](../../docs/decisions.md)). No loading screen shows. If the visitor has already scrolled, tapped, clicked or used the keyboard on the page, or if the scene isn't ready 8 seconds after it began to load ([D-096](../../docs/decisions.md)), the scene MUST NOT take over: the page stays and offers "Enter the universe". The hero and the warp are skipped, and "Start from the beginning" (shown as "Start" on a phone) leads to the hero.
- **FR-033**: Opening `/system` directly under the same rules MUST print in free flight beside Earth. `/projects`, `/experiments` and `/extras` MUST keep leading to that section of the home page on every device ([D-093](../../docs/decisions.md)).
- **FR-034**: "Enter the universe" on a destination's plain page MUST arrive at that destination; on `/system` it MUST arrive in free flight, or resume a paused flight where it was; on other pages it opens the hero, as today. A link followed in the home page's plain sections or on a plain page MUST open the plain page, never the 3D, and Back MUST return to the same spot ([D-092](../../docs/decisions.md)).
- **FR-035**: Without 3D, with plain view remembered, or when the universe isn't allowed to start by itself, every address MUST be its plain page, and no 3D is downloaded.

**Reduced motion**

- **FR-036**: With reduced motion, swoops MUST be cuts, cards and S4 fades of at most 250 ms, and nothing grows, spins or pulses; the camera holds still while landed and the "transmission" is a text change. The orbits keep moving very slowly, since they show position. A change MUST apply at once, also with a card open.

**Accessibility**

- **FR-037**: When a card opens, focus MUST move to its heading and Tab MUST stay inside the card until take-off. After take-off, focus MUST return to the flight area, or to the autopilot button when the landing began there. Landing and take-off MUST be announced.
- **FR-038**: The cards, tabs, labels, notes and prompts MUST meet WCAG 2.2 AA, including contrast, 200% zoom, forced colours, 320 px width, and 44 px targets on touch. The role tabs MUST work with the arrow keys, Home and End. The scene, reticle and labels stay hidden from assistive technology; the autopilot is the accessible list.

**Budgets, cleanup, failure and privacy**

- **FR-039**: The system MUST stay under 100 draw calls and 150,000 triangles in view on every device tier, at 60 fps on the test laptop and 30+ fps on the mid-range test phone ([quality.md](../../docs/engineering/quality.md)). Everything the universe can load stays under 4 MB compressed, the hero under 1 MB, and no 3D or map data counts toward a plain page's first load.
- **FR-040**: Landing and taking off repeatedly MUST NOT make memory grow. A failure while landed or while a shared link loads MUST lead to the plain page for the same address with the notice and "try again".
- **FR-041**: Nothing may load from another domain, and nothing new is remembered on the device. The last destination counts landings as well as arrivals, also a landing that began by a shared link.

**Tests**

- **FR-042**: Pure logic MUST be tested first, as unit tests with a fixed clock: planet places against published positions for at least three dates; the scale rules; the two clocks; missions placed from date and scope; range near Earth; which destination the pointer means; and what each address and each history step leads to.
- **FR-043**: Browser tests at laptop size and as a phone with touch MUST cover: arrival beside Earth with no prompt; landing by E, by Land, by autopilot, by click and by second tap; one card of each kind matching its plain page; the role tabs; Share; Next mission; every way to take off; the address and title; Back and Forward across three destinations; a shared link with 3D, without it, with plain view remembered, and with the visitor scrolling before the 3D is ready; the list addresses; Enter the universe from a destination's page; a project opened from the home page's sections staying plain, and Back to the same spot; the /dev/null stand-in; reduced motion; focus and announcements; a failure while landed; no 3D in a plain page's first load; and accessibility checks on every kind of card. All tests MUST set the date and clock themselves.

### Key Entities

- **Body**: a real object of the solar system: its real orbit, size, tilt and moons, and its place on a date. It may host a destination or be scenery.
- **Destination**: something with content and an address: its body or craft, name, kind, autopilot group, reach for landing, and how it is framed.
- **Mission**: a project placed on a body: the body from its date, the craft from its scope, its instruments (0–2).
- **Clocks**: the planet clock and the local clock, both starting from the visit's date and time.
- **Card**: the content of one destination, the same as its plain page, with take off, share and plain view.
- **Journey step**: a place in the browser's history: the hero, free flight or a destination.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For at least three test dates, every planet is within 2° of its published position, and the Moon's phase is within one day of the real one.
- **SC-002**: From Earth, every destination except /dev/null is reached in 10 seconds or less by hand with boost, and in 2–3 seconds by autopilot.
- **SC-003**: Every destination except /dev/null can be landed on with at most three actions from free flight (open the autopilot, then at most two choices), by mouse, keyboard and touch.
- **SC-004**: The card is open and readable within 3 seconds of pressing Land, and its text matches the plain page (as FR-023 defines it) for every destination.
- **SC-005**: On the test laptop, a shared link shows its card within 2.5 seconds after the page first shows its text.
- **SC-006**: In every test run, Back and Forward across three destinations end at the right place, address and title.
- **SC-007**: The start view, the view at Earth and the busiest landing stay under 100 draw calls and 150,000 triangles on every tier, at 60 fps on the test laptop and 30+ fps on the test phone.
- **SC-008**: The world download stays under 4 MB, the hero under 1 MB and a plain page's first-load script under 150 KB, all compressed.
- **SC-009**: After ten landings and take-offs in a row, the count of drawing resources is back where it was after the first.
- **SC-010**: Automated checks find no WCAG 2.2 AA violations on any kind of card at laptop and phone size, and every card can be opened, read and closed by keyboard alone.
- **SC-011**: With reduced motion, nothing moves except fades and cuts of at most 250 ms and the slow orbits.
- **SC-012**: Diego flies the real system on the preview and approves it before landing is built, and at the end confirms on a real laptop and phone that the landings and cards match the studies.

## Assumptions

**Kept as the feature doc's defaults** (not asked in clarify):

- **Take-off changes the address to `/system`** (FR-030).
- **The station has one address, `/experience`**; the roles are tabs inside the card.

**Settled by reasonable defaults:**

- **The comet's card** shows the plain Now page's content in the standard card. How its items appear in space is feature 07's question.
- **The plain project page keeps "Next project →"**; "Next mission →" is the card's button in the system.
- **At most eight projects** fit the map; the content has six (D-003).
- **Content** stays bracketed placeholders until the real content arrives.
- **The reticle** appears over destinations next to the normal pointer; the hand-off from the ship cursor comes with feature 08.
- **No sound** with the transmission or the landing; sound is feature 10.

## Dependencies

- **Feature 03:** flight, cameras, autopilot, HUD, the land prompt, parking, Continue flight, and the rules that tie the flight to the address.
- **Feature 02:** the check whether the universe may start, the loading of its files, S3, the failure notice, and the remembered view choice.
- **Feature 01:** every destination's plain page and card content, the shared values (tokens), the content check, page titles, and the reduced-motion switch.
- **Decisions:** D-084 to D-088; D-050 and D-051 (cards and tabs); D-056, D-058, D-059 (stand-ins and view choice); D-066 (the About line); D-073, D-074, D-079 (cameras, touch, planar flight); D-083 (prompt and keys); D-089 to D-093 (landing by itself, /dev/null until feature 06, shared links while loading, links from plain pages, list addresses); D-097 (the start, Stack's categories, the HUD while landed, the comet). It replaces D-076 (Land's stand-in), the first-tap rule of D-077 and D-078's same layout on every visit.
- **Docs:** [concept-and-map.md](../../docs/experience/concept-and-map.md), [world-3d.md](../../docs/design/world-3d.md), [motion.md](../../docs/design/motion.md) (S4, C1, C2, world hover, reduced motion), [components.md](../../docs/design/components.md), [content-model.md](../../docs/experience/content-model.md), [architecture.md](../../docs/engineering/architecture.md), [quality.md](../../docs/engineering/quality.md).
- **Outside data:** the outline of the continents (Natural Earth, public domain) and published orbit figures for the planets.

## Out of Scope

The terminal and its way of opening cards (05); the trip to the black hole, its card, the gravity trap and feed the void (06); the comet's items and special look (07); the ship cursor and its hand-off to the reticle (08); the real-time night sky (09); sound (10); Planet Nine and the Planet 404 card (11); real content and launch checks (12).
