# Feature Specification: Real-time sky

**Feature Branch**: `009-real-time-sky`

**Created**: 2026-12-28 · **Rewritten**: 2026-12-28, after both studies, for a screen of its own

**Status**: Approved by Diego on 2026-12-28

**Input**: User description: "Feature 09: the real-time sky, from docs/features/09-real-time-sky.md (the source of truth), with D-019 and D-030 (our own star file and constellation lines, place from the timezone), D-138 (its own screen at `/sky`), D-139 (how it looks and turns), D-140 (the way in) and what features 02, 04 and 05 already built (the Observatory, addresses and arriving by link, the terminal). Tests are required."

**Source**: [docs/features/09-real-time-sky.md](../../docs/features/09-real-time-sky.md). If this spec disagrees with `docs/`, the doc is right.

**Design base**: [space-sky-study.html](../../docs/explorations/space-sky-study.html) (V2, N2, P2, L3, K2, R1, U1) and [space-sky-screen-study.html](../../docs/explorations/space-sky-screen-study.html) (D2, H1, T2, F1). The renders win over the words here ([D-048](../../docs/decisions.md)).

## What already exists

| Part | Today | Left for this feature |
|---|---|---|
| The Observatory | The black hole eating the name, a made-up sky, and a small observatory with a telescope that does nothing | A sign at the telescope and the way to the sky. Everything else stays as it is |
| The stack | Satellites around Earth, the Stack page, and the core tools on the home page | The same tools as constellations in the real sky |
| Addresses | Every destination has a page, and a shared link prints the universe over it | The same for `/sky` |
| The terminal's `date` | Prints the date | A summary of tonight's sky as well |

## Confirmed with the spec

The studies didn't settle these. Diego approved the suggestions with the spec.

| Question | Answer |
|---|---|
| **What the plain page at `/sky` holds** | What is up tonight as text (the Moon's phase, the planets and where to look for them, the constellations), and Diego's stack by category. In plain view, the map page links to it |
| **The way from the flight** | "Tonight's sky" is the last entry of the autopilot. The ship makes its usual trip back to the hill, which ends at the sky and not at the black hole |
| **Launching from the sky** | Not offered. The way out is back to the hill, where Launch is |
| **The pointer** | The rocket, everywhere on this screen. The aiming mark belongs to flying |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - From the hill to tonight's sky (Priority: P1)

A visitor on the landing page sees a small printed sign on a line to the telescope: "Tonight's sky over Madrid". They point at it, and the observatory lights up and its telescope gently grows and shrinks. They press it and turn round: the black hole and the name slide away, the observatory stays beside them, and the stars that are above their own window tonight fill the screen. The Moon has tonight's phase, and the planets are where they should be. A caption names the city. "Diegox" turns them back.

**Why this priority**: this is the feature. Everything else builds on a sky that is right and that people can find.

**Independent Test**: set the clock and the time zone to three known places and times, go in from the landing page, and compare the positions with a planetarium program. Do it once by day, once on a phone, and go back each time.

**Acceptance Scenarios**:

1. **Given** the landing page, **When** the visitor points at the sign or the observatory, or reaches the sign by keyboard, **Then** the observatory lights up and the telescope's tube grows and shrinks softly, and it settles when they leave.
2. **Given** the landing page, **When** they press the sign or the observatory, **Then** the black hole and the name slide out on one side and the real sky comes in from the other, while the hill and the observatory stay in place, and the address becomes `/sky`.
3. **Given** it is night in the visitor's time zone, **When** the sky opens, **Then** it shows the stars, the Moon and the planets that are above the horizon there at that moment, and the caption reads "Tonight's sky from [city]".
4. **Given** the sun is up there, **When** the sky opens, **Then** it shows that day's sky at 22:00, and the caption says that the sun is up and that this is tonight at 22:00.
5. **Given** a visitor in the southern half of the world, **When** the sky opens, **Then** they face north and see the southern sky as it looks from there, with the Moon's lit side the right way round.
6. **Given** the sky, **When** they press "Diegox", the observatory, Esc or the browser's Back, **Then** the same turn brings them back to the black hole, and the keyboard focus is on the sign again.
7. **Given** the sky stays open for an hour at night, **When** the visitor looks again, **Then** it has moved on by that hour, without a jump.
8. **Given** any place and time, **When** the sky opens, **Then** no permission is asked for, and nothing about the place or the time is sent anywhere.
9. **Given** reduced motion, **When** they go in or back, **Then** the picture changes with a short fade, the observatory only lights up, and the sky is still.
10. **Given** a visitor who never goes to the sky, **When** they use the landing page, **Then** nothing of the sky was downloaded, and the page looks and behaves as before apart from the sign.

---

### User Story 2 - The sky has an address, also without 3D (Priority: P1)

Somebody sends a friend the link `/sky`. The friend sees a page that says, for their own city, what is up tonight, and then the sky prints itself over it. On a device without 3D, or in plain view, the page stays: the Moon's phase, the planets and where to look for them, the constellations, and Diego's stack by category.

**Why this priority**: every place on this site exists as a readable page. Without it, the sky would shut out screen readers, search engines and weak devices.

**Independent Test**: open `/sky` with 3D, in plain view, with a screen reader, and without scripting.

**Acceptance Scenarios**:

1. **Given** plain view, **When** the visitor opens `/sky`, **Then** the page lists tonight's Moon phase, the planets that are up with their direction and height in words, and the constellations that are up, for their city and time.
2. **Given** a shared link on a device with 3D, **When** it opens, **Then** the page shows first and the sky prints over it, with the same rules as any destination: somebody who is already reading isn't interrupted.
3. **Given** no scripting, **When** `/sky` opens, **Then** the page explains what it would show, and still lists Diego's stack by category.
4. **Given** the sky is on the screen, **When** the visitor chooses plain view, **Then** the page at `/sky` takes over, and "Enter the universe" there leads back to the sky.
5. **Given** plain view, **When** the visitor opens the map page, **Then** it links to `/sky`.

---

### User Story 3 - Look around (Priority: P2)

The visitor drags the sky, or swipes it on a phone, and turns to face another direction, or looks straight up. The sky moves behind the observatory, and a small compass says which way they face. While they look around, the constellations show their names; when they stop, the names rest. The same works with buttons and with the keyboard.

**Why this priority**: the opening view shows only a part of the sky. Looking around is what turns a picture into something to explore, but the sky is worth seeing without it.

**Independent Test**: turn all the way round and up to the top by dragging, by swiping on a phone, with the buttons, and with the keyboard alone.

**Acceptance Scenarios**:

1. **Given** the sky, **When** the visitor drags it to the right, **Then** it follows the pointer and they face further to the left; **When** they drag it down, **Then** they look further up and the hill sinks out of the picture. The strip and the bar stay in place.
2. **Given** they keep turning the same way, **When** they have turned once round, **Then** they are back where they started, without an edge or a jump.
3. **Given** they look further and further up, **When** they reach the top of the sky, **Then** the view stops there softly.
4. **Given** a visitor who can't drag, **When** they use the arrow buttons or the arrow keys, **Then** they can reach every direction, and the new direction is announced to screen readers.
5. **Given** the view moves, **When** they look at a constellation, **Then** its name shows, and it fades again soon after the view rests. A pointer resting on a constellation shows its name too.
6. **Given** the Constellations switch is turned off, **When** they look around, **Then** only the stars, the Moon and the planets with their names remain.
7. **Given** reduced motion, **When** they drag, **Then** the sky still follows the hand; **When** they use the buttons or keys, **Then** the view changes without a slide.

---

### User Story 4 - Diego's skills as constellations (Priority: P2)

The visitor turns on "Skills". The real figures' lines give way, and Diego's tools appear as printed constellations all round them: one figure per category, joined by orange lines, with the tools he uses most as the brightest stars. Turning Constellations on again brings the real figures back.

**Why this priority**: it is the part that is about Diego, and the site is his portfolio. It comes after the sky because it is an overlay on it, and the same content is already on the Stack page.

**Independent Test**: turn the switch on and off with a mouse, a finger and the keyboard, look all the way round, and compare the names with the Stack page. Add a tool to the content and see it appear.

**Acceptance Scenarios**:

1. **Given** the sky, **When** the visitor turns Skills on, **Then** every tool on the Stack page is somewhere round them as a star with its name, grouped by category, and its size says whether it is a core, a regular or an occasional tool.
2. **Given** Skills is turned on, **When** they haven't turned yet, **Then** three groups are in view on a laptop and two on a phone.
3. **Given** Skills is on, **When** they look at the sky, **Then** the skill stars can't be mistaken for real ones, and no real figure's line or name is shown.
4. **Given** one of the two switches is on, **When** they turn on the other, **Then** the first turns off. Both may be off.
5. **Given** a tool is added to the content or moved to another tier, **When** the site is built, **Then** the constellations follow without any other change.
6. **Given** a phone, **When** Skills is on, **Then** every label can be read, and none covers another or a control.

---

### User Story 5 - Use my exact location (Priority: P3)

Somebody who lives far from the city in the caption presses "use my location". Their browser asks, they agree, and the sky and the caption change to where they really are. If they say no, nothing breaks and the guess stays.

**Why this priority**: the guess is already right for most visitors to within a few degrees. This is for the ones who care, and the site must never push it.

**Independent Test**: press the button and allow, refuse, ignore, and take back the permission. Watch everything the page sends and stores during each.

**Acceptance Scenarios**:

1. **Given** the guessed sky, **When** the visitor presses "use my location" and allows it, **Then** the sky moves to their place and the caption reads "Tonight's sky from your location".
2. **Given** they refuse, or the browser can't find the place, **When** the answer comes, **Then** the guessed sky stays and a short message says so, without asking again.
3. **Given** the location was allowed, **When** they go back to the hill and in again, or fly and come back, **Then** the sky still uses it; **When** they reload or come back another day, **Then** the guess is used again until they press the button.
4. **Given** any of these, **When** the visit is over, **Then** the location was sent nowhere and stored nowhere.

---

### User Story 6 - From the terminal and from the flight (Priority: P3)

A visitor types `date` in the terminal and gets the date, the Moon's phase and the planets that are up. `open sky` takes them there. Somebody in flight finds "Tonight's sky" at the end of the autopilot's list and travels back to the hill, to the sky.

**Why this priority**: these are second ways to something that already has a front door.

**Independent Test**: run `date`, `cat sky` and `open sky` over the landing page, in flight, on a card and on a plain page, by day and by night, with a mocked clock and time zone. Pick the sky in the autopilot.

**Acceptance Scenarios**:

1. **Given** the terminal is open anywhere, **When** the visitor types `date`, **Then** it prints the date, the Moon's phase, the planets above the horizon, and the place and time they are for. `cat sky` prints the same summary, and `ls` lists `sky`.
2. **Given** the terminal is open anywhere, **When** they type `open sky`, **Then** it powers off and they arrive at the sky; over a plain page, at the plain page.
3. **Given** no planet is up, **When** they type `date`, **Then** it says so. **Given** the sky can't be worked out, **Then** it still prints the date.
4. **Given** the visitor used their exact location in this visit, **When** they type `date`, **Then** it is for that place and says "your location".
5. **Given** the flight, **When** they pick "Tonight's sky" in the autopilot, **Then** the trip back to the hill ends at the sky.

### Edge Cases

**Coming and going**

- **The sky's files are still loading when the visitor presses the sign:** the sign says so, and the turn starts when they are there. A second press doesn't start a second turn.
- **They press Esc or "Diegox" in the middle of the turn:** it goes back from where it is.
- **They press Launch, open the terminal or scroll down while the files load:** that counts, and the turn doesn't start behind their back.
- **The name is just being eaten, or the asteroid is on its way:** the turn doesn't wait. When they come back, the loop goes on.
- **The visit began at `/sky`:** "Diegox" leads to the landing page, not out of the site.
- **The window changes size, or the phone turns:** the visitor still faces the same direction.
- **The tab is hidden or the terminal is open:** the sky stops drawing, and catches up with the time afterwards.

**Place and time**

- **The browser hides the time zone** (some privacy settings report UTC), **or reports one we don't know:** the sky is drawn for Greenwich, and the sign and the caption say so.
- **An old name for a time zone** (`Asia/Calcutta`) gives the same city as the new one.
- **A long city name** fits on the sign, also on a phone.
- **The visitor travels, or uses a VPN:** the device's time zone counts, not the network. With the exact location, "22:00" is still on the device's clock.
- **The device's clock is wrong:** the sky is wrong by the same amount. The site can't know.
- **The sun doesn't set** (summer in the far north): the sky at 22:00 is shown as if it were dark, and the caption says that the sun is up.
- **The sun doesn't rise** (winter there): it is night, and the sky is the one of this moment.
- **The sun rises or sets while the sky is open:** nothing jumps. The choice between "now" and "22:00" is made when the sky opens.
- **At a pole, or on the equator:** there is still an opening direction, and the compass is right.

**The picture**

- **The Moon or a planet stands behind the bar or a hint:** the text stays readable.
- **Two planets, or a planet and the Moon, stand close together:** both can be told apart, and their names don't overlap.
- **A full Moon** doesn't wash out the stars, as it would in the real sky.
- **Straight up:** the hill and the observatory are out of view, the compass still says which way is ahead, and the way down is clear.
- **The Moon, a planet or a name comes behind the observatory:** the observatory covers it. Names keep clear of it, and turning brings everything out.

**When something fails**

- **The sky's files don't arrive or are damaged:** the plain page at `/sky` shows, with a short message and what can still be shown. The site never draws a made-up sky here. Launch and everything else work.
- **The browser can't give a location at all:** "use my location" isn't offered.
- **The visitor doesn't answer the browser's question:** the button shows that it is waiting, and the sky and all other controls keep working.

## Requirements *(mandatory)*

### Functional Requirements

**The way in and back**

- **FR-001**: The landing page MUST show a printed sign on a line to the telescope, with "Tonight's sky" and the visitor's city. The sign and the observatory MUST both lead to the sky; the sign MUST be a real link to `/sky` that also works by keyboard, by touch and in a new tab.
- **FR-002**: While the visitor points at the sign or the observatory, or the sign has the visible keyboard focus, the observatory MUST light up and the telescope's tube MUST grow and shrink a little from where it leaves the dome, and settle when they leave. The tube MUST stay aimed where it is, and the building MUST NOT move.
- **FR-003**: Going in MUST turn the view from the black hole to the real sky in one movement, while the hill with the observatory stays in place, on both screens the same one. In the sky the landing page's depth effect MUST be off ([D-145](../../docs/decisions.md)). Going back MUST be the same turn reversed, by "Diegox", the observatory, Esc and the browser's Back.
- **FR-004**: The rest of the landing page (the black hole, the name loop, its made-up sky, the actions, the loading screen and the sections below) MUST stay as it is. The sign MUST NOT cover or touch any of it, on a laptop or a phone.
- **FR-005**: `/sky` MUST behave as the site's other addresses do: Back and Forward, a reload, and a shared link that shows the page first and prints the sky over it without interrupting a reader. Back or Forward to it from the flight MUST fly the ship home, to the sky.

**The sky**

- **FR-006**: The sky MUST show the real stars down to magnitude 6 for a place and a moment, in their true directions, sized by brightness and lightly tinted by colour within the palette, from `cream` to `sun`. Apart from the skill constellations, nothing invented may stand among them.
- **FR-007**: It MUST show the Moon, with its phase and its lit side turned as seen from there, and Mercury, Venus, Mars, Jupiter and Saturn, each with its name and when it is above the horizon. They are drawn larger than life in the poster style, and the site MUST say so.
- **FR-008**: Real constellations MUST be drawn as faint lines between their real stars, from our own drawings. They MUST cover both halves of the sky, so that from every place and at every hour at least five whole figures are above the horizon.
- **FR-009**: Nothing below the horizon MUST show. Stars rise and set behind the hill, which stays in place while the sky turns, and sinks out of the picture as the visitor looks up.
- **FR-010**: The view MUST be wide: about 120° across on a laptop and 50° on a phone. Shapes MUST stay true: no figure may look stretched or squashed in the middle of the view.
- **FR-011**: The opening direction MUST be the side where the Moon and the planets cross the sky: south in the northern half of the world, north in the southern half.
- **FR-012**: The screen MUST have a bar at the top ("Diegox", Terminal, plain view) and a strip on the hill with the caption, "use my location", the arrow buttons with a compass between them, and the two switches. All of them MUST always be in sight.

**Place and time**

- **FR-013**: Without being asked, the site MUST take the place from the device's time zone, as a city in our own list. It MUST NOT ask for permission.
- **FR-014**: At night the sky MUST be the one of this moment, and MUST keep up with the time while it is open. While the sun is up at that place, it MUST be that date's sky at 22:00 on the device's clock.
- **FR-015**: A caption MUST always say which place the sky is for, and when the sky isn't the present one, why and for which time.

**Looking around**

- **FR-016**: Dragging or swiping MUST turn the view round the horizon without an end, and up to the top of the sky. The bar and the strip MUST keep their places.
- **FR-017**: Everything that dragging can do MUST also be possible with single clicks or taps, and with the keyboard alone.
- **FR-018**: The compass MUST show the direction the visitor faces, and a change through a control MUST be announced to screen readers.
- **FR-019**: A "Constellations" switch MUST show and hide the real figures. They show at first. Their names MUST show while the view moves or the pointer rests on a figure, and fade when it rests.

**Skill constellations**

- **FR-020**: A "Skills" switch, off at first, MUST show every stack item as a star with its name, one figure per category, joined by `orange` lines and spread all round the visitor. The three tiers MUST differ in size, as core, regular and occasional do on the Stack page.
- **FR-021**: They MUST come from the site's content alone. A category with one item is a single star, and a category without items doesn't show.
- **FR-022**: Turning on one of the two switches MUST turn off the other. The skill stars MUST look different from the real ones in shape, not only in colour.
- **FR-023**: Every skill label MUST be readable and free of the controls and other labels, on a laptop and on a phone. At first, three groups are in view on a laptop and two on a phone.

**Exact location**

- **FR-024**: Next to the caption there MUST be a "use my location" button. Only pressing it may bring up the browser's permission question. It MUST ask for a rough position, not a precise one.
- **FR-025**: The location MUST stay in the page's memory for the visit. It MUST NOT be sent, stored, logged or put in an address.
- **FR-026**: Refusal, failure or no answer MUST leave the sky as it was, with a short message where it helps. The button MUST stay usable.

**Without 3D, the terminal and the flight**

- **FR-027**: The plain page at `/sky` MUST say what is up tonight, with the same place and time as the sky, and list the stack by category. Without scripting it MUST explain what it would show. The map page MUST link to it, and the site map for search engines MUST include it.
- **FR-028**: `date` MUST print the date, the Moon's phase, the planets above the horizon, and the place and the time they are for. `cat sky` MUST print the same summary and `open sky` MUST go there, wherever the terminal works.
- **FR-029**: The autopilot MUST list "Tonight's sky" last. Picking it MUST make the usual trip back to the hill and end at the sky.

**Calm, access and cost**

- **FR-030**: Stars may twinkle gently. With reduced motion there MUST be no twinkling, drifting, turning or breathing: the way in and back is a short fade, the view changes at once, and dragging still follows the hand.
- **FR-031**: All text and controls over the sky MUST keep their contrast whatever stands behind them, and MUST meet WCAG 2.2 AA, also at 400 % zoom.
- **FR-032**: Screen readers MUST get the caption and what the plain page says, whether or not the sky is drawn.
- **FR-033**: The star file MUST be under 60 KB compressed and everything the sky needs under 120 KB. It MUST be served by the site itself, and nothing of it may be downloaded before the visitor points at, focuses or presses the way in, or gets there by another way.
- **FR-034**: The hero's download and every plain page's first load MUST NOT grow noticeably, and the terminal MUST stay within its own limit.
- **FR-035**: The sky MUST keep the site's frame rate and drawing budgets. On weaker devices the faintest stars are left out.
- **FR-036**: Colours, durations and easings MUST come from the site's tokens, and the source of the star positions MUST be credited in the colophon.

### On a phone

Everything in this feature is there. The sign sits left of the telescope, between the tagline and the buttons, and pushes nothing off the first screen. On a short phone it moves just under the tagline, or above the name where even that has no room. In the sky, the caption, the arrow buttons and the two switches stand in three rows on the hill, each control at least 44 px in size. The view shows a narrower part of the sky, and fewer faint stars on weaker phones. There is no pointer, so the telescope doesn't breathe.

### Key Entities

- **Star**: a direction in the sky, a brightness and a colour. About 5,000 of them, the same for everybody.
- **Figure**: a real constellation, with its name and the stars its lines join.
- **Place**: a latitude and a longitude with the words for the sign and the caption. It comes from the time zone, from the visitor's location, or is Greenwich.
- **Moment**: the time the sky is drawn for: now, or tonight at 22:00, and why.
- **View**: the direction the visitor faces, how high they look, and which switch is on.
- **Tonight**: the Moon's phase, the planets and the figures that are up, for a place and a moment. The page, the terminal, screen readers and the sky all say the same.
- **Skill figure**: a stack category with its items, their tiers and their places in the sky.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For three places (one northern, one southern, one near the equator) and three times each, 20 bright stars, the Moon and every planet are within 1° of a reference planetarium, and the Moon's lit part is within 2 percentage points.
- **SC-002**: What is drawn agrees with what is computed: on the screen, the angle between any two of ten bright stars in the middle of the view matches the real one after the lens is accounted for, within 1°.
- **SC-003**: For every city in the list and every hour of four days spread over a year, at least five whole figures are above the horizon.
- **SC-004**: In every test run, no permission question appears before "use my location" is pressed, and no request, stored value or address ever holds a place or a coordinate.
- **SC-005**: Every direction can be reached by drag, swipe, single taps and keyboard, and a full turn ends where it began.
- **SC-006**: The star file is under 60 KB and all of the sky under 120 KB compressed. A visit that never heads for the sky requests none of it. The hero's own files grow by less than 5 KB, a plain page's first load by less than 0.5 KB, and the terminal stays under 60 KB.
- **SC-007**: The turn and ten seconds of looking around keep 60 fps on the test laptop and 30 fps on a phone.
- **SC-008**: Going in and back ten times leaves no more memory in use than the first time, and the landing page's loop still runs.
- **SC-009**: Apart from the sign and its line, pictures of the landing page at rest are the same as before this feature, on a laptop and on a phone.
- **SC-010**: With reduced motion, two pictures of the untouched sky taken ten seconds apart are the same.
- **SC-011**: Every tool on the Stack page is in the skill constellations, once, in the right category and tier, and no two labels overlap at laptop and phone size.
- **SC-012**: Automated checks find no WCAG 2.2 AA violations on the landing page, the sky and the plain page at `/sky`, at laptop and phone size, and every control works by keyboard alone.
- **SC-013**: Diego compares the site with the real sky, or with a planetarium program, from where he is, and finds it right.

## Assumptions

- **The sky is always drawn dark**, also in twilight and under a full Moon. It is a poster, not a weather report. Clouds and city lights are left out.
- **"Up" means above the horizon** at the moment shown. Whether a planet is easy to spot, or lost in twilight, isn't judged.
- **The horizon is flat and sits at about the hill's ridge.** Where the hill is higher, it hides a few degrees more. The bending of light near the horizon, half a degree at most, may be left out.
- **The landing page's sky stays made up.** Diego accepted the hero as a cartoon when he settled the site's astronomy rules (2026-12-23), and D-138 keeps it. Only `/sky` claims to be real.
- **The turn isn't a true angle.** Where the black hole would stand in the real sky is left open.
- **The city is a guess.** Large countries with one time zone can be off by more than 10°. That is why the sign and the caption name the city and the button exists.
- **How the browser finds the location is up to the browser.** Some ask their maker's own service. The site itself sends nothing.
- **Skill stars can't be pressed.** The Stack page, the satellites and the home page's Stack section are the ways to the content.
- **The sky opens fresh each time:** the opening direction, Constellations on and Skills off. Nothing about it is remembered on the device.
- **A second visit within the same page is quick,** because the files are already there.
- **Star positions are public facts,** and the lines are ours ([D-030](../../docs/decisions.md)). The studies used Wikidata's star data, which is public domain; the plan confirms the source.

## Dependencies

- Feature 01: the content, the plain pages' budgets, the map page and the footer's reduced-motion switch.
- Feature 02: the Observatory, its loading screen and its device tiers.
- Feature 03 and 04: the trip back to the hill, the autopilot, addresses and arriving by link, and how the planets and the Moon look in the solar system, so that they are recognisable here.
- Feature 05: the terminal, its places and its `date` command.
- Feature 08: the ship cursor.
- Decisions: [D-019](../../docs/decisions.md), D-030, D-048, D-071, D-084, D-096, D-110, D-131, D-138, D-139, D-140 and D-145.

## Out of Scope

- Telescope zoom, and anything too faint for the naked eye.
- Nebulas, galaxies, the Milky Way, comets, satellites and meteor showers.
- Choosing another place or another time, and Diego's own sky over La Paz ([later.md](../../docs/later.md)).
- Launching from the sky, and a real-time sky in the solar system or behind the black hole.
- Sound (feature 10).
