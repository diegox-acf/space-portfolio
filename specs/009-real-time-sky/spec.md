# Feature Specification: Real-time sky

**Feature Branch**: `009-real-time-sky`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "Feature 09: the real-time sky, from docs/features/09-real-time-sky.md (the source of truth), with D-019 and D-030 (our own star file and constellation lines, place from the timezone), D-071 (the hero's placeholder constellations and planets) and what features 02 and 05 already built (the hero, its parallax and drag, the terminal's `date`). Tests are required."

**Source**: [docs/features/09-real-time-sky.md](../../docs/features/09-real-time-sky.md). If this spec disagrees with `docs/`, the doc is right.

## What already exists

| Part | Today | Left for this feature |
|---|---|---|
| The hero's stars | About 1,600 made-up points in two depths, the same for everybody | The real stars for the visitor's place and time |
| Constellations and planets | Two invented figures and three invented planets, placed by hand ([D-071](../../docs/decisions.md)) | Real figures, the Moon in its real phase, and the planets that are up |
| Dragging the sky | Turns the whole view by about 3° each way, as decoration | A real look around |
| The stack | Satellites around Earth, the Stack page, and the core tools on the home page | The same tools as constellations over the Observatory |
| The terminal's `date` | Prints the date | A summary of tonight's sky as well |

## Open for Diego

The spec uses the suggested answer for each. The first four are visual and will be shown on a comparison page before they are settled.

| Choice | Suggested in this spec |
|---|---|
| **How much sky shows at once.** At the hill's scale, a phone shows 19° across, less than the Big Dipper is wide, and a laptop 60° | The sky gets a wider lens than the hill, so that whole constellations fit. Their shapes stay true; only the scale changes |
| **How full the sky looks.** There are about 1,600 real stars down to magnitude 5 in the whole sky, and only a part of them is in view. Today's made-up sky has almost that many in view at once | Go down to magnitude 6, the limit of the naked eye under a dark sky (about 5,000 stars), and to magnitude 5 on weaker devices |
| **How big the Moon and the planets are.** At their true size the Moon is a few pixels wide, and the planets are points | Larger than life, in the poster style, at their true positions. The site says so |
| **Diego's skills among real stars.** Invented stars mixed into a real sky would make it wrong, and 17 labels are a lot around the name | A "Skills" switch over the sky, off at first. On, the real figures' lines step back and the skill constellations are printed on top |
| **How far you can look around.** The feature file says "within limits" | All the way round, sideways only. The hill and the black hole stay where they are, as in a planetarium |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tonight's sky above the Observatory (Priority: P1)

A visitor opens the site and the stars above the hill are the ones outside their own window tonight. The Moon has tonight's phase, the planets that are up are where they should be, and faint lines join the constellations. A small caption says which city the sky is for. If it is daytime, the caption says so and the sky shows tonight at 22:00. Nothing asked for permission.

**Why this priority**: this is the feature. Everything else builds on a sky that is right.

**Independent Test**: open the hero with the clock and the time zone set to three known places and times, and compare the positions with a planetarium program. Do it once by day, and once on a phone.

**Acceptance Scenarios**:

1. **Given** it is night in the visitor's time zone, **When** the hero opens, **Then** it shows the stars, the Moon and the planets that are above the horizon there at that moment, and the caption reads "Tonight's sky from [city]".
2. **Given** the sun is up there, **When** the hero opens, **Then** it shows that day's sky at 22:00, and the caption says that the sun is up and that this is tonight at 22:00.
3. **Given** a visitor in the southern half of the world, **When** the hero opens, **Then** they face north and see the southern sky as it looks from there, with the Moon's lit side the right way round.
4. **Given** the hero stays open for an hour at night, **When** the visitor looks again, **Then** the sky has moved on by that hour, without a jump.
5. **Given** the Moon is below the horizon, **When** the visitor looks all round, **Then** there is no Moon.
6. **Given** any place and time, **When** the hero opens, **Then** no permission is asked for, and nothing about the place or the time is sent anywhere.
7. **Given** reduced motion, **When** the hero is open, **Then** the sky is the same but still: no twinkling and no drifting.

---

### User Story 2 - Look around (Priority: P2)

The visitor drags the sky sideways, or swipes it on a phone, and turns to face another direction. The sky slides past behind the hill and the black hole, and a small compass says which way they are facing. The names of the constellations help them recognise what they see. The same works with buttons and with the keyboard.

**Why this priority**: the opening view shows only a part of the sky. Looking around is what turns a background into something to explore, but the hero is complete without it.

**Independent Test**: turn all the way round by dragging, by swiping on a phone, with the buttons, and with the keyboard alone. Check that scrolling and pinching still work on a phone.

**Acceptance Scenarios**:

1. **Given** the hero, **When** the visitor drags the sky to the right, **Then** the sky follows the pointer, they face further to the left, and the compass says where. The hill, the black hole, the name and the buttons stay in place.
2. **Given** the visitor keeps dragging the same way, **When** they have turned once around, **Then** they are back at the direction they started from, without an edge or a jump.
3. **Given** a phone, **When** the visitor swipes sideways over the sky, **Then** they look around; **When** they swipe up or down, **Then** the page scrolls as before.
4. **Given** a visitor who can't drag, **When** they use the look-around buttons with a click, a tap or the keyboard, **Then** they can reach every direction, and the new direction is announced to screen readers.
5. **Given** the lines and names of the constellations are shown, **When** the visitor turns their switch off, **Then** only the stars, the Moon and the planets remain.
6. **Given** reduced motion, **When** the visitor drags, **Then** the sky still follows; **When** they use the buttons, **Then** the view changes without a slide.
7. **Given** the visitor launches, or opens another page, **When** they come back to the hero, **Then** they face the opening direction again.

---

### User Story 3 - Diego's skills as constellations (Priority: P2)

The visitor turns on "Skills". The real figures' lines step back, and Diego's tools appear as printed constellations: one figure per category, joined by orange lines, with the tools he uses most as the brightest stars. Turning it off brings the real sky back.

**Why this priority**: it is the part that is about Diego, and the site is his portfolio. It comes after the sky because it is an overlay on it, and the same content is already on the Stack page.

**Independent Test**: turn the switch on and off with a mouse, a finger and the keyboard, and compare the names with the Stack page. Add a tool to the content and see it appear.

**Acceptance Scenarios**:

1. **Given** the hero, **When** the visitor turns Skills on, **Then** every tool on the Stack page shows as a star with its name, grouped by category, and its size says whether it is a core, a regular or an occasional tool.
2. **Given** Skills is on, **When** the visitor looks at the sky, **Then** the skill stars can't be mistaken for real ones, and the real figures' lines and names don't cross them.
3. **Given** Skills is on, **When** the visitor looks around, **Then** every skill constellation can be brought into view.
4. **Given** a tool is added to the content or moved to another tier, **When** the site is built, **Then** the constellations follow without any other change.
5. **Given** a phone, **When** Skills is on, **Then** every label can be read, and none covers another, the name or a button.

---

### User Story 4 - Use my exact location (Priority: P3)

Somebody who lives far from the city in the caption presses "use my location". Their browser asks, they agree, and the sky and the caption change to where they really are. If they say no, nothing breaks and the guess stays.

**Why this priority**: the guess is already right for most visitors to within a few degrees. This is for the ones who care, and the site must never push it.

**Independent Test**: press the button and allow, refuse, ignore, and take back the permission. Watch everything the page sends and stores during each.

**Acceptance Scenarios**:

1. **Given** the guessed sky, **When** the visitor presses "use my location" and allows it, **Then** the sky moves to their place and the caption reads "Tonight's sky from your location".
2. **Given** they refuse, or the browser can't find the place, **When** the answer comes, **Then** the guessed sky stays and a short message says so, without asking again.
3. **Given** the location was allowed, **When** they fly to a planet and come back, **Then** the hero still uses it; **When** they reload or come back another day, **Then** the guess is used again until they press the button.
4. **Given** any of these, **When** the visit is over, **Then** the location was sent nowhere and stored nowhere.

---

### User Story 5 - Tonight's sky in the terminal (Priority: P3)

A visitor types `date` in the terminal and gets the date, the Moon's phase and the planets that are up, for the same place and time as the sky over the Observatory.

**Why this priority**: it is a small treat for the people who open the terminal, and the only version of the sky in plain view.

**Independent Test**: run `date` over the hero, in flight and on a plain page, by day and by night, with a mocked clock and time zone.

**Acceptance Scenarios**:

1. **Given** the terminal is open anywhere, **When** the visitor types `date`, **Then** it prints the date, the Moon's phase, the planets above the horizon, and the place and time they are for.
2. **Given** no planet is up, **When** they type `date`, **Then** it says so.
3. **Given** the visitor used their exact location in this visit, **When** they type `date`, **Then** it is for that place and says "your location".
4. **Given** the sky can't be worked out, **When** they type `date`, **Then** it still prints the date.

### Edge Cases

**Place and time**

- **The browser hides the time zone** (some privacy settings report UTC), **or reports one we don't know:** the sky is drawn for Greenwich, and the caption says so.
- **An old name for a time zone** (`Asia/Calcutta`) gives the same city as the new one.
- **The visitor travels, or uses a VPN:** the device's time zone counts, not the network. With the exact location, "22:00" is still on the device's clock.
- **The device's clock is wrong:** the sky is wrong by the same amount. The site can't know.
- **The sun doesn't set** (summer in the far north): the sky at 22:00 is shown as if it were dark, and the caption says that the sun is up.
- **The sun doesn't rise** (winter there): it is night, and the sky is the one of this moment.
- **The sun rises or sets while the hero is open:** nothing jumps. The choice between "now" and "22:00" is made when the hero opens and when the visitor comes back to it.
- **At a pole, or on the equator:** there is still an opening direction, and the compass works.

**The picture**

- **The Moon or a planet stands behind the name, the tagline or a button:** the text stays readable.
- **The black hole covers a part of the sky:** what is behind it is hidden. Turning brings it out.
- **Two planets, or a planet and the Moon, stand close together:** both can be told apart, and their names don't overlap.
- **A full Moon** doesn't wash out the stars, as it would in the real sky.
- **The window changes size, or the phone turns:** the visitor still faces the same direction.
- **The black hole and the drag:** a drag that starts near the hole works like any other, and the hole still pulls the name faster when the pointer is near.

**When something fails**

- **The star file doesn't arrive or is damaged:** the hero opens with a plain field of stars, without a caption, figures or planets, so it never claims a sky that isn't real. Launch and everything else work.
- **The browser can't give a location at all:** "use my location" isn't offered.
- **The visitor doesn't answer the browser's question:** the button shows that it is waiting, and the sky and all other controls keep working.
- **No JavaScript, no 3D, or plain view:** nothing of this shows and none of it is downloaded, except by typing `date`.

## Requirements *(mandatory)*

### Functional Requirements

**The sky**

- **FR-001**: The Observatory's sky MUST show the real stars for a place and a moment, in their true directions, sized by brightness and lightly tinted by colour within the palette, from `cream` to `sun`. Apart from the skill constellations, while they are switched on (FR-018), nothing invented may stand among them.
- **FR-002**: It MUST show the Moon, with its phase and its lit side turned as seen from there, and Mercury, Venus, Mars, Jupiter and Saturn, each when it is above the horizon. The Moon and the planets are drawn larger than life in the poster style, and the site MUST say so.
- **FR-003**: Real constellations MUST be drawn as faint lines between their real stars, with their names, from our own drawings. They MUST cover both halves of the sky, so that from every place and at every hour at least five whole figures are above the horizon.
- **FR-004**: Nothing below the horizon MUST show. Stars rise and set behind the hill.
- **FR-005**: Shapes in the sky MUST be true: no figure may look stretched or squashed in the middle of the view. The whole sky MUST move as one piece, so parallax and dragging never shift stars against each other.
- **FR-006**: The opening direction MUST be the side where the Moon and the planets cross the sky: south in the northern half of the world, north in the southern half.
- **FR-007**: These MUST replace the hero's placeholder stars, figures and planets. The rest of the hero (the black hole, the name loop, the hill, the actions and the loading screen) MUST work as before.

**Place and time**

- **FR-008**: Without being asked, the site MUST take the place from the device's time zone, as a city in our own list. It MUST NOT ask for permission.
- **FR-009**: At night the sky MUST be the one of this moment, and MUST keep up with the time while the hero is open. While the sun is up at that place, it MUST be that date's sky at 22:00 on the device's clock.
- **FR-010**: A caption MUST always say which place the sky is for, and when the sky isn't the present one, why and for which time.

**Looking around**

- **FR-011**: Dragging or swiping sideways over the sky MUST turn the view around the horizon, without an end. The hill, the black hole, the name and the controls MUST keep their places.
- **FR-012**: Everything that dragging can do MUST also be possible with single clicks or taps, and with the keyboard alone.
- **FR-013**: The direction the visitor faces MUST be shown, and announced to screen readers when it changes through a control.
- **FR-014**: Swiping up and down MUST still scroll the page, and pinching MUST still zoom it.
- **FR-015**: One switch MUST show and hide the lines and names of the real constellations. They show at first.

**Skill constellations**

- **FR-016**: A "Skills" switch MUST show every stack item as a star with its name, one figure per category, joined by `orange` lines. The three tiers MUST differ in size, as core, regular and occasional do on the Stack page.
- **FR-017**: They MUST come from the site's content alone. A category with one item is a single star, and a category without items doesn't show.
- **FR-018**: While Skills is on, the real figures' lines and names MUST be hidden, and the skill stars MUST look different from the real ones in shape, not only in colour.
- **FR-019**: Every skill label MUST be readable and free of the name, the tagline, the controls and other labels, on a laptop and on a phone.

**Exact location**

- **FR-020**: Next to the caption there MUST be a "use my location" button. Only pressing it may bring up the browser's permission question. It MUST ask for a rough position, not a precise one.
- **FR-021**: The location MUST stay in the page's memory for the visit. It MUST NOT be sent, stored, logged or put in an address.
- **FR-022**: Refusal, failure or no answer MUST leave the sky as it was, with a short message where it helps. The button MUST stay usable.

**The terminal**

- **FR-023**: `date` MUST print the date, the Moon's phase, the planets above the horizon, and the place and the time they are for, using the same rules as FR-008 and FR-009. It MUST work wherever the terminal does, and print at least the date when the rest fails.

**Calm, access and cost**

- **FR-024**: Stars may twinkle gently. With reduced motion there MUST be no twinkling, no drifting and no sliding: the view changes at once, and dragging still follows the hand.
- **FR-025**: All text and controls over the sky MUST keep their contrast whatever stands behind them, and MUST meet WCAG 2.2 AA, also at 400 % zoom.
- **FR-026**: Screen readers MUST get the caption and a short summary of what is up: the Moon's phase and the planets.
- **FR-027**: The star file MUST be under 60 KB compressed, be served by the site itself and load with the hero, within the hero's 1 MB. Plain view MUST NOT download any of this feature, and its first load MUST NOT grow noticeably. The terminal MUST stay within its own limit.
- **FR-028**: The hero MUST keep its frame rate and drawing budgets. On weaker devices the faintest stars are left out.
- **FR-029**: If the sky's data fails, the hero MUST open with a plain star field and no caption.
- **FR-030**: Colours, durations and easings MUST come from the site's tokens, and the source of the star positions MUST be credited in the colophon.

### On a phone

Everything in this feature is there: the sky, the swipe, the look-around buttons, the caption, both switches, "use my location" and `date`. The view shows a narrower part of the sky and fewer faint stars. The controls join the hero without pushing Launch, Terminal or plain view off the first screen, and each is at least 44 px in size.

### Key Entities

- **Star**: a direction in the sky, a brightness and a colour. About 5,000 of them, the same for everybody.
- **Figure**: a real constellation, with its name and the stars its lines join.
- **Place**: a latitude and a longitude with the words for the caption. It comes from the time zone, from the visitor's location, or is Greenwich.
- **Moment**: the time the sky is drawn for: now, or tonight at 22:00, and why.
- **View**: the direction the visitor faces, and whether the real figures or the skills are drawn.
- **Skill figure**: a stack category with its items, their tiers and their places in the sky.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For three places (one northern, one southern, one near the equator) and three times each, 20 bright stars, the Moon and every planet are within 1° of a reference planetarium, and the Moon's lit part is within 2 percentage points.
- **SC-002**: What is drawn agrees with what is computed: on the screen, the angle between any two of ten bright stars in the middle of the view matches the real one after the lens is accounted for, within 1°.
- **SC-003**: For every city in the list and every hour of four days spread over a year, at least five whole figures are above the horizon.
- **SC-004**: In every test run, no permission question appears before "use my location" is pressed, and no request, stored value or address ever holds a place or a coordinate.
- **SC-005**: Every direction can be reached by drag, swipe, single taps and keyboard, and a full turn ends where it began.
- **SC-006**: The star file is under 60 KB compressed and the hero under 1 MB. A plain page's first load grows by less than 0.5 KB, and the terminal stays under 60 KB.
- **SC-007**: The hero keeps 60 fps on the test laptop and 30 fps on a phone while the sky is turned for ten seconds, and the loading screen isn't measurably longer.
- **SC-008**: With reduced motion, two pictures of the untouched sky taken ten seconds apart are the same.
- **SC-009**: Every tool on the Stack page is in the skill constellations, once, in the right category and tier, and no two labels overlap at laptop and phone size.
- **SC-010**: Automated checks find no WCAG 2.2 AA violations in the hero with the sky's controls, at laptop and phone size, and every control works by keyboard alone.
- **SC-011**: Diego compares the site with the real sky, or with a planetarium program, from where he is, and finds it right.

## Assumptions

- **The sky is always drawn dark**, also in twilight and under a full Moon. It is a poster, not a weather report. Clouds and city lights are left out.
- **"Up" means above the horizon** at the moment shown. Whether a planet is easy to spot, or lost in twilight, isn't judged.
- **The horizon is flat and sits at the hill's ridge.** The bending of light near the horizon, half a degree at most, may be left out.
- **The hill doesn't turn.** The black hole and the hill are the stage, and the sky turns behind them. Diego accepted the hero as a cartoon when he settled the site's astronomy rules (2026-12-23).
- **The near and the far stars become one layer**, because real stars all sit equally far away. The hero loses the small shift between the two; the other layers keep theirs.
- **The city is a guess.** Large countries with one time zone can be off by more than 10°. That is why the caption names the city and the button exists.
- **How the browser finds the location is up to the browser.** Some ask their maker's own service. The site itself sends nothing.
- **Skill stars can't be pressed.** The Stack page, the satellites and the home page's Stack section are the ways to the content.
- **The switches and the direction last for the visit's page**, and aren't remembered on the device.
- **Star positions are public facts** from a free catalogue, and the lines are ours ([D-030](../../docs/decisions.md)). The catalogue's terms are checked in the plan, as D-030 asks.

## Dependencies

- Feature 01: the content, the plain pages' budgets and the footer's reduced-motion switch.
- Feature 02: the hero, its layers, its drag, its loading screen and its device tiers.
- Feature 04: how the planets and the Moon look in the solar system, so that they are recognisable here.
- Feature 05: the terminal and its `date` command.
- Decisions: [D-019](../../docs/decisions.md), D-030, D-057, D-071, D-072, D-084 and D-085.

## Out of Scope

- Telescope zoom, and anything too faint for the naked eye.
- Nebulas, galaxies, the Milky Way, comets, satellites and meteor showers.
- Choosing another place or another time, and Diego's own sky over La Paz ([later.md](../../docs/later.md)).
- Looking straight up, or tilting the view up and down.
- A real-time sky in the solar system scene.
