# Feature Specification: The /now comet

**Feature Branch**: `007-now-comet`

**Created**: 2026-12-26

**Status**: Draft

**Input**: User description: "Feature 07: the /now comet, from docs/features/07-now-comet.md (the source of truth), with D-084 (no nebula), D-086 (the comet, "Passing through", its look), D-097 (the comet is made up), D-006 (a now item becomes a mission) and what features 01, 04 and 05 already built (the placeholder comet, the card, the plain page, the terminal text, graduatedTo). Design base docs/explorations/space-real-system-study.html (the comet). Tests are required."

**Source**: [docs/features/07-now-comet.md](../../docs/features/07-now-comet.md). If this spec disagrees with `docs/`, the doc is right. The comet's shape, colours and path come from [space-real-system-study.html](../../docs/explorations/space-real-system-study.html) ([D-086](../../docs/decisions.md)).

## What already exists

Features 01, 04 and 05 built more of this than the feature file suggests. This feature finishes it and must not break it.

| Part | Today | Left for this feature |
|---|---|---|
| The comet | A placeholder: nucleus, green coma, two tails away from the sun that grow near it | The final look, movement, and how it behaves from every side |
| Landing on it | Works by every way feature 04 has | On a phone the card covers part of the head and the screen's edge cuts the tails |
| The card, the plain page, `cat /now` | The items, the same everywhere | The date in the kicker |
| A finished item | One field in the content hides it everywhere | Nothing tells that it became a mission |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Meet the comet (Priority: P1)

A visitor picks Now in the autopilot. Past the asteroid belt a comet comes into view: an icy rock in a green glow, with two tails printed in dots like an old poster, one straight and teal, one wide, bent and yellow. The ship lands beside it, and the whole comet lies next to the card, on a phone too. Whoever stays in the system for ten minutes sees it fall toward the sun, its tails growing longer all the way.

**Why this priority**: the content is already there. What is missing is the reason to look: today the comet is a placeholder, and on a phone most of it can't be seen.

**Independent Test**: land on the comet at laptop and phone size; look at it from each of the three cameras and from all around; follow it past the sun.

**Acceptance Scenarios**:

1. **Given** free flight, **When** the visitor flies to the comet, **Then** it shows a nucleus with an ink outline, a coma and two tails in halftone dots, in the poster's palette, and looks like a comet from every camera.
2. **Given** any moment of its path, **When** the visitor looks at it, **Then** both tails point away from the sun, the yellow one bent behind the motion, also when the comet has passed the sun and flies out tails first.
3. **Given** the ship is landed at the comet with the card open, on a laptop or a phone, **When** the visitor looks at the free part of the screen, **Then** the head and both tails are whole, with nothing covering them.
4. **Given** the comet nears the sun, **When** the visitor watches, **Then** the tails grow steadily, without a jump.
5. **Given** normal motion, **When** the visitor watches from close by, **Then** the tails' dots drift slowly away from the head.
6. **Given** reduced motion, **When** they do the same, **Then** the tails and the coma hold still, and the comet only creeps along its path.
7. **Given** the comet's label is over one of its tails, **When** the visitor reads it, **Then** it is as easy to read as over the sky.

---

### User Story 2 - Read what Diego is on now (Priority: P1)

The card is titled "Passing through". Its first line says how fresh it is: "Comet · now · updated 2026-12-17". Below it are the two or three things Diego is learning or building, since when, why, and where each one stands. Someone in plain view, in the terminal or with a screen reader gets the same list.

**Why this priority**: this is the content of the feature, and a now page is only worth reading if its date is easy to find.

**Independent Test**: compare the card, the plain page and `cat /now`; then empty the list and look again.

**Acceptance Scenarios**:

1. **Given** the card is open, **When** the visitor reads its first line, **Then** it says that this is the comet, that it is about now, and the date of the last update.
2. **Given** the card, the plain page and the terminal, **When** they are compared, **Then** they show the same items in the same order, each with its title, learning or building, its start month, its note, and its progress when there is one.
3. **Given** there is nothing on the list, **When** the card or the plain page is opened, **Then** it says that there is nothing here yet, and the comet still flies. The home page and the terminal leave Now out.
4. **Given** plain view or a device without 3D, **When** the visitor opens `/now`, **Then** the page is complete and nothing 3D is downloaded.

---

### User Story 3 - See that something shipped (Priority: P2)

In October Diego was building something on the comet. In March it is gone from the list, and a new mission circles the Moon. Its card says where it came from: "Started on /now in 2026-10". Whoever remembers the item recognises it, and whoever doesn't sees that the things on the comet get finished.

**Why this priority**: it is the idea behind the comet ([D-006](../../docs/decisions.md)): the site visibly grows. It shows only once an item has shipped, so it can wait for the first two stories.

**Independent Test**: with a test content in which one item has become a project, check that the item is gone from `/now` everywhere and that the project's card, page and terminal text say when it started there.

**Acceptance Scenarios**:

1. **Given** an item that became a project, **When** the visitor opens the card, the plain page, the home page or the terminal, **Then** the item isn't listed under Now.
2. **Given** the project it became, **When** the visitor opens its card, its page or its text in the terminal, **Then** one short line says that it started on `/now`, and when.
3. **Given** a project that never was on `/now`, **When** the visitor opens it, **Then** nothing about `/now` shows.

---

### Edge Cases

**The comet**

- **Seen along its tails**, from right in front or behind: it still reads as a comet, and nothing spins, flickers or disappears.
- **The camera moves around it:** the yellow tail's bend never flips from one side to the other in one frame.
- **It passes the sun during a visit** (after about 11.6 minutes in the system): it turns around the sun and leaves, tails first. A landed ship stays with it, and the card stays open and readable.
- **It passes close to a planet or an asteroid:** the land prompt names the nearest, as everywhere.
- **The ship flies through the tails or the coma:** nothing happens. They are gas and dust.
- **The tab is hidden, the terminal is open or the flight is paused:** the comet and its dots stop too, and go on without a jump.
- **Weak devices:** the tails have fewer steps and still show both colours.
- **A long visit:** the comet flies out along its path for as long as anyone watches.

**The content**

- **A long title, note or progress line:** it wraps; the card and the sheet scroll.
- **An item without a progress line:** nothing takes its place.
- **Two items that became the same project:** the earlier start month shows.
- **An item that names a project that doesn't exist:** the content check fails before the site is built, as today.
- **All items shipped:** the same as an empty list.

## Requirements *(mandatory)*

### Functional Requirements

**The comet**

- **FR-001**: The comet MUST replace feature 04's placeholder with its final look: an icy nucleus with an ink outline, a coma in two layers (`teal` outside, `paper` inside), a straight ion tail (`teal`) and a wider dust tail (`sun`). The tails MUST be flat cut-paper shapes in halftone steps, stronger near the head ([art-direction.md](../../docs/design/art-direction.md)). There is no blur and no soft gradient.
- **FR-002**: Both tails MUST point away from the sun at every point of the path, before and after it passes the sun. The dust tail MUST bend toward where the comet came from.
- **FR-003**: The tails MUST grow as the comet nears the sun and shrink as it leaves, steadily.
- **FR-004**: The comet MUST read as a comet from every direction and in every camera. Turning around it MUST NOT make any part jump, flicker or spin, also when looking straight along the tails.
- **FR-005**: In normal motion the dots of the tails MUST drift slowly away from the head. Nothing in the comet may flash.
- **FR-006**: Its path stays as decided in [D-097](../../docs/decisions.md): made up, the same on every visit, always on its way in at the start, moved by the planets' clock. The colophon keeps saying so.
- **FR-007**: The now items MUST NOT appear as objects of their own: the comet flies alone, and the items are on the card.
- **FR-008**: Its label, its highlight and what a click or tap can hit MUST work as for every destination, and the label MUST stay readable in front of the tails.

**Landing**

- **FR-009**: With the card open, the head and both tails MUST be whole inside the free part of the screen, at laptop and phone size, at the comet's distance during the first five minutes of a visit. Nearer to the sun, where the tails are longest, the head and at least half of each tail MUST be.
- **FR-010**: Everything else about landing, take-off, the address, history, focus and announcements MUST follow feature 04's rules, and stay as it is.

**The card and its page**

- **FR-011**: The card's kicker MUST read "Comet · now · updated [date]", and the separate line with the date goes. The title stays "Passing through".
- **FR-012**: The card, the plain page and the terminal MUST show the same items, read from the same place, each with title, learning or building, start month, note and, when there is one, the progress line. The home page keeps showing only the names.
- **FR-013**: With no items, the card and the plain page MUST say so. The home page and the terminal leave Now out, as today.

**Shipped items**

- **FR-014**: An item that names the project it became MUST NOT appear under Now anywhere. Naming the project MUST be the only edit needed.
- **FR-015**: That project's card, plain page and terminal text MUST carry one short line: that it started on `/now`, and the item's start month. Other projects MUST NOT.

**Reduced motion**

- **FR-016**: With reduced motion the dots of the tails and the coma MUST hold still. The comet keeps moving very slowly along its path, and the tails keep pointing away from the sun. A change of the setting MUST apply at once.

**Phones and weak devices**

- **FR-017**: Everything MUST work on a phone. On weak devices the tails MUST have fewer steps, and keep their shape, colours and direction.

**Accessibility and privacy**

- **FR-018**: The comet is decoration for assistive technology; the card and the page carry everything. The card, the page and the new line MUST meet WCAG 2.2 AA, at 200 % and 400 % zoom, at 320 px and in forced colours.
- **FR-019**: This feature MUST NOT store anything on the device or send anything.

**Budgets**

- **FR-020**: The comet MUST stay under 2,000 triangles, and the system under 100 draw calls and 150,000 triangles in view on every tier, at 60 fps on the test laptop and 30+ fps on the test phone. The size limits of the pages, the hero, the world and the terminal stay as they are. Repeated landings MUST NOT make memory grow.

**Tests**

- **FR-021**: Pure logic MUST be tested first, as unit tests: the tails' direction, length and bend along the whole path; the view from every direction, including along the tails; the framing on both screen sizes; which project line shows, with none, one and two items.
- **FR-022**: Browser tests at laptop size and as a phone with touch MUST cover: landing on the comet with the whole comet in the free part of the screen; the card matching the plain page and the terminal, with the date; the empty list; the project line in all three places and its absence elsewhere; reduced motion; and accessibility checks of the card and the page.

### Key Entities

- **Now item**: something Diego is learning or building: title, kind, start month, note, sometimes a progress line, and, once it has shipped, the project it became. Already in the content.
- **Last update**: one date for the whole list, kept by hand.
- **Comet**: nucleus, coma, ion tail and dust tail, on a made-up path that is the same on every visit.
- **Project line**: "Started on /now in [month]", shown for a project that an item points to. It is worked out from the item, not written twice.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At 100 moments spread over the whole path, both before and after the sun, the straight tail is within 1° of the direction away from the sun, and the bent tail's end lies on the side the comet came from.
- **SC-002**: While the view goes once around the comet in small steps, from the side, from above and along the tails, no part turns or shifts by more than twice the step from one picture to the next.
- **SC-003**: Landed on the comet with the card open, 100 % of the comet is visible at laptop size and on a phone, in the first five minutes of a visit.
- **SC-004**: In every test run, the items and the date on the card, on the plain page and in the terminal are the same.
- **SC-005**: Marking an item as shipped takes one edit in one file, and changes all seven places that show it: four where it disappears, three where the project line appears.
- **SC-006**: With reduced motion, two pictures of the landed comet taken five seconds apart show the same dots and the same coma.
- **SC-007**: The system stays under 100 draw calls and 150,000 triangles in view on every tier, at 60 fps on the test laptop and 30+ fps on the test phone.
- **SC-008**: Automated checks find no WCAG 2.2 AA violations on the card and the plain page, at laptop and phone size.
- **SC-009**: Diego confirms on a real laptop and phone that the comet matches the look he picked.

## Assumptions

- **Halftone or flat bands:** the picked study draws the tails as flat see-through bands, while the art direction and the feature file ask for halftone. This spec follows the two docs. The comparison page shows both, and Diego picks.
- **The comet flies alone** (FR-007), the feature file's default. [D-084](../../docs/decisions.md) says to ask Diego before adding anything, so the comparison page also shows ways to give the items a shape.
- **The project line replaces the "a new mission launched" moment** for returning visitors, which the feature file marks as optional and the roadmap names as the first thing to cut. The line is there for everyone, on every device, and stores nothing.
- **Dates are written as they are in the content** (ISO), as on the rest of the site.
- **Content stays bracketed placeholders** until the real items arrive in feature 12. No placeholder item is marked as shipped, so the project line is tested with test content only.
- **The date is kept by hand.** Nothing warns when it gets old.

## Dependencies

- Feature 01: the content, its check, the plain page and the home page.
- Feature 04: the real system, its clocks, landing, framing, labels and cards.
- Feature 05: the terminal's text for `/now` and the projects.
- Decisions: [D-006](../../docs/decisions.md), D-084 to D-087, D-095 and D-097.

## Out of Scope

- Live data (GitHub activity, music, and so on): the list is edited by hand.
- The "a new mission launched" moment, and remembering what a visitor saw.
- Real now items (feature 12), sounds (10) and any change to the comet's path.
