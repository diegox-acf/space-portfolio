# Feature Specification: The /now comet

**Feature Branch**: `007-now-comet`

**Created**: 2026-12-26

**Status**: Approved by Diego 2026-12-26

**Input**: User description: "Feature 07: the /now comet, from docs/features/07-now-comet.md (the source of truth), with D-084 (no nebula), D-086 (the comet, "Passing through", its look), D-097 (the comet is made up), D-006 (a now item becomes a mission) and what features 01, 04 and 05 already built (the placeholder comet, the card, the plain page, the terminal text, graduatedTo). Design base docs/explorations/space-real-system-study.html (the comet). Tests are required."

**Source**: [docs/features/07-now-comet.md](../../docs/features/07-now-comet.md). If this spec disagrees with `docs/`, the doc is right. The comet's path comes from [space-real-system-study.html](../../docs/explorations/space-real-system-study.html) ([D-086](../../docs/decisions.md)); its look, movement and view, the stamp and the message from [space-comet-study.html](../../docs/explorations/space-comet-study.html) ([D-123](../../docs/decisions.md) to [D-125](../../docs/decisions.md)).

## What already exists

Features 01, 04 and 05 built more of this than the feature file suggests. This feature finishes it and must not break it.

| Part | Today | Left for this feature |
|---|---|---|
| The comet | A placeholder: nucleus, green coma, two tails away from the sun that grow near it | The hero's rock and trail in its place, movement, and how it behaves from every side |
| Landing on it | Works by every way feature 04 has | On a phone the card covers part of the head and the screen's edge cuts the tails; near the sun the card covers the tails on a laptop too |
| The card, the plain page, `cat /now` | The items, the same everywhere | The date in the kicker |
| A finished item | One field in the content hides it everywhere | Nothing tells that it became a mission |

## Clarifications

### Session 2026-12-26

- Picked by Diego in [space-comet-study.html](../../docs/explorations/space-comet-study.html): T3 (tails of fine printed lines), H0 (the head as built), M2 (the lines drift, with a puff now and then), F2 (landed, the whole comet seen from ahead), I0 (the comet alone), N0 (its name above the head, as today), L3 (a stamp on the shipped project's card), Q1 (one message for returning visitors).
- Changed by Diego after approving this spec: the comet is the hero's asteroid, its rock and its trail (A1, [D-125](../../docs/decisions.md)). It replaces T3 and H0; M2 becomes slowly stretching tips and soft bulges. One placeholder now item is marked as shipped.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Meet the comet (Priority: P1)

A visitor picks Now in the autopilot. Past the asteroid belt a comet comes into view: the same rough rock that brought the name back in the hero, with the same orange, yellow and cream trail. The ship lands ahead of it, and the whole comet lies next to the card with its trail running away behind it, on a phone too. Whoever stays in the system for ten minutes sees it fall toward the sun, its trail growing longer all the way.

**Why this priority**: the content is already there. What is missing is the reason to look: today the comet is a placeholder, and on a phone most of it can't be seen.

**Independent Test**: land on the comet at laptop and phone size; look at it from each of the three cameras and from all around; follow it past the sun.

**Acceptance Scenarios**:

1. **Given** free flight, **When** the visitor flies to the comet, **Then** it shows the hero's rock with its ink outline and the hero's trail of three bands, and looks like the same comet from every camera.
2. **Given** any moment of its path, **When** the visitor looks at it, **Then** the trail points away from the sun, also when the comet has passed the sun and flies out trail first.
3. **Given** the ship is landed at the comet with the card open, on a laptop or a phone, at any point of its path, **When** the visitor looks at the free part of the screen, **Then** the comet is seen from ahead, and the rock and its trail are whole, with nothing covering them.
4. **Given** the comet nears the sun, **When** the visitor watches, **Then** the trail grows steadily, without a jump.
5. **Given** normal motion, **When** the visitor watches from close by, **Then** the rock tumbles slowly, the bands' tips stretch and shrink a little, and about every ten seconds a soft bulge travels down the trail.
6. **Given** reduced motion, **When** they do the same, **Then** the rock and the trail hold still, without bulges, and the comet only creeps along its path.
7. **Given** the comet's label is over its trail, **When** the visitor reads it, **Then** every letter stands out from the bands behind it by its dark edge.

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

In October Diego was building something on the comet. In March it is gone from the list, and a new mission circles the Moon. Its card carries a stamp that says where it came from: "From /now 2026-10". Someone who read about it on the comet back then gets a message on their next flight: "New mission: [title] was on /now last time you were here." Everyone else sees from the stamp that the things on the comet get finished.

**Why this priority**: it is the idea behind the comet ([D-006](../../docs/decisions.md)): the site visibly grows. It shows only once an item has shipped, so it can wait for the first two stories.

**Independent Test**: with a test content in which one item has become a project, check that the item is gone from `/now` everywhere and that the project's card, page and terminal text say when it started there. Then see the item on `/now`, let it ship, and come back to fly: the message shows once.

**Acceptance Scenarios**:

1. **Given** an item that became a project, **When** the visitor opens the card, the plain page, the home page or the terminal, **Then** the item isn't listed under Now.
2. **Given** the project it became, **When** the visitor opens its card, its page or its text in the terminal, **Then** a stamp says that it comes from `/now`, and since when. In the terminal it is a line of text.
3. **Given** a project that never was on `/now`, **When** the visitor opens it, **Then** nothing about `/now` shows.
4. **Given** a visitor who saw an item on `/now` that has shipped since, **When** their ship flies freely for the first time on a later visit, **Then** one message names the new mission, and it is announced to screen readers.
5. **Given** that message was shown, **When** they fly again, on this visit or a later one, **Then** it doesn't come back.
6. **Given** a visitor who never saw the item, or whose browser stores nothing, **When** they fly, **Then** no message shows and nothing fails.

---

### Edge Cases

**The comet**

- **Seen along its trail**, from right in front or behind: it still reads as a comet, and nothing spins, flickers or disappears.
- **The camera moves around it:** the trail keeps its shape and its direction in space, and never jumps from one side to the other in one frame.
- **It crosses the asteroid belt:** its trail and its thicker outline tell it apart from the belt's cream rocks. While the ship is landed on it, rocks that would stand in front of it step aside ([D-129](../../docs/decisions.md)).
- **It passes the sun during a visit** (after about 11.6 minutes in the system): it turns around the sun and leaves, trail first. A landed ship stays with it, and the card stays open and readable.
- **It passes close to a planet or an asteroid:** the land prompt names the nearest, as everywhere.
- **The ship flies through the trail or the rock:** nothing happens, as for every destination.
- **The tab is hidden, the terminal is open or the flight is paused:** the comet and its trail stop too, and go on without a jump.
- **Weak devices:** the comet looks the same.
- **A long visit:** the comet flies out along its path for as long as anyone watches.

**The content**

- **A long title, note or progress line:** it wraps; the card and the sheet scroll.
- **An item without a progress line:** nothing takes its place.
- **Two items that became the same project:** the stamp shows the earlier start month, and there is one message.
- **An item that names a project that doesn't exist:** the content check fails before the site is built, as today.
- **All items shipped:** the same as an empty list.

**The stamp and the message**

- **A long title, a long date line, or 320 px:** the stamp takes its own place and never covers text.
- **Several items shipped since the last visit:** one message names the newest and says how many more there are.
- **The visitor opens the new mission before the message showed:** they know already, so it doesn't show.
- **An item taken off the list without becoming a project:** it is forgotten, and nothing shows.
- **Another note, the warning at the black hole, the terminal or a landing is on:** the message waits until the ship flies freely and nothing else speaks.
- **The visitor only uses plain view:** no message; the stamp is on the page.

## Requirements *(mandatory)*

### Functional Requirements

**The comet**

- **FR-001**: The comet MUST replace feature 04's placeholder with its final look: the hero's asteroid ([D-055](../../docs/decisions.md), [D-125](../../docs/decisions.md)). It MUST have the hero's rock (`cream`, rough, with a thick ink outline) and the hero's trail: three tapered bands in the same proportions, `orange` with an ink edge, `sun` and `cream`. Both places MUST take the rock's shape and the bands' proportions from one source. There is no coma, no blur and no soft gradient.
- **FR-002**: The trail MUST point straight away from the sun at every point of the path, before and after it passes the sun.
- **FR-003**: The trail MUST grow as the comet nears the sun and shrink as it leaves, steadily. The rock keeps its size.
- **FR-004**: The comet MUST read as a comet from every direction and in every camera. Turning around it MUST NOT make any part jump, flicker or spin, also when looking straight along the trail.
- **FR-005**: In normal motion the rock MUST tumble slowly, the bands' tips MUST stretch and shrink a little, and about every ten seconds a soft bulge MUST travel down the trail. Nothing in the comet may flash.
- **FR-006**: Its path stays as decided in [D-097](../../docs/decisions.md): made up, the same on every visit, always on its way in at the start, moved by the planets' clock. The colophon keeps saying so.
- **FR-007**: The now items MUST NOT appear as objects of their own: the comet flies alone, and the items are on the card.
- **FR-008**: Its label, its highlight and what a click or tap can hit MUST work as for every destination. The label keeps its place above the rock. Its letters MUST have an ink edge strong enough to read them in front of the trail. The same edge goes on every destination's label.

**Landing**

- **FR-009**: With the card open, the comet MUST be seen from ahead and a little above, with the rock in front and the trail running away behind it. The rock and the trail MUST be whole inside the free part of the screen, at laptop and phone size, at every point of the path, also at its nearest to the sun. The camera MUST follow as the trail grows and turns, without a jump. Whatever would stand between the camera and the comet MUST step out of view until it has passed ([D-127](../../docs/decisions.md), [D-129](../../docs/decisions.md)).
- **FR-010**: Everything else about landing, take-off, the address, history, focus and announcements MUST follow feature 04's rules, and stay as it is.

**The card and its page**

- **FR-011**: The card's kicker MUST read "Comet · now · updated [date]", and the separate line with the date goes. The title stays "Passing through".
- **FR-012**: The card, the plain page and the terminal MUST show the same items, read from the same place, each with title, learning or building, start month, note and, when there is one, the progress line. The home page keeps showing only the names.
- **FR-013**: With no items, the card and the plain page MUST say so. The home page and the terminal leave Now out, as today.

**Shipped items**

- **FR-014**: An item that names the project it became MUST NOT appear under Now anywhere. Naming the project MUST be the only edit needed.
- **FR-015**: That project's card and plain page MUST carry an ink stamp, "From /now [month]", with the item's start month ([D-124](../../docs/decisions.md)). Its terminal text MUST say the same in a line. Other projects MUST NOT. The stamp MUST be real text, MUST NOT cover other text, and its letters MUST reach 4.5 : 1 (`orangeInk` in a `red` frame).
- **FR-023**: A visitor who saw an item on `/now` that has shipped since MUST get one message, once, when the ship flies freely: "New mission: [title] was on /now last time you were here." With several, it names the newest and says how many more. It MUST stay at least six seconds, MUST be announced to screen readers without moving the focus, MUST wait while anything else speaks or covers the flight, and MUST NOT stop the flight.
- **FR-024**: "Saw" means that the Now card, the plain page or the terminal's text of `/now` was open on this device. The items named on the home page don't count. Opening the new mission's card, page or terminal text also counts as being told.

**Reduced motion**

- **FR-016**: With reduced motion the rock and the trail MUST hold still, without bulges, and the message appears without sliding. The comet keeps moving very slowly along its path, and the trail keeps pointing away from the sun. A change of the setting MUST apply at once.

**Phones and weak devices**

- **FR-017**: Everything MUST work on a phone. On weak devices the comet MUST look the same.

**Accessibility and privacy**

- **FR-018**: The comet is decoration for assistive technology; the card and the page carry everything. The card, the page, the stamp and the message MUST meet WCAG 2.2 AA, at 200 % and 400 % zoom, at 320 px and in forced colours.
- **FR-019**: This feature MUST store only the names in the address (slugs) of the now items seen, on the device, and MUST forget each one once its message was shown or the item is gone. It MUST NOT send anything. When the browser stores nothing, everything else MUST work.

**Budgets**

- **FR-020**: The comet MUST stay under 2,000 triangles, and the system under 100 draw calls and 150,000 triangles in view on every tier, at 60 fps on the test laptop and 30+ fps on the test phone. The size limits of the pages, the hero, the world and the terminal stay as they are. Repeated landings MUST NOT make memory grow.

**Tests**

- **FR-021**: Pure logic MUST be tested first, as unit tests: the trail's direction and length along the whole path; the view from every direction, including along the trail; the framing on both screen sizes along the whole path; which stamp shows, with none, one and two items; and which message shows, for every mix of seen, shipped, removed and already told items.
- **FR-022**: Browser tests at laptop size and as a phone with touch MUST cover: landing on the comet with the whole comet in the free part of the screen; the card matching the plain page and the terminal, with the date; the stamp in all three places and its absence elsewhere; the message once, and not again; what is stored, and that nothing is sent; reduced motion; and accessibility checks of the card and the page. The empty list is covered by component tests, because the built site always has items.

### Key Entities

- **Now item**: something Diego is learning or building: title, kind, start month, note, sometimes a progress line, and, once it has shipped, the project it became. Already in the content.
- **Last update**: one date for the whole list, kept by hand.
- **Comet**: the hero's rock and trail, on a made-up path that is the same on every visit.
- **Stamp**: "From /now [month]", shown for a project that an item points to. It is worked out from the item, not written twice.
- **Seen items**: the slugs of the now items that were seen on this device. Kept only there, and only until their message was shown.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At 100 moments spread over the whole path, both before and after the sun, the trail is within 1° of the direction away from the sun.
- **SC-002**: While the view goes once around the comet in small steps, from the side, from above and along the trail, no part turns or shifts by more than twice the step from one picture to the next.
- **SC-003**: Landed on the comet with the card open, 100 % of the comet is visible at laptop size and on a phone, at 100 moments spread over the first 20 minutes of a visit, its turn around the sun included.
- **SC-004**: In every test run, the items and the date on the card, on the plain page and in the terminal are the same.
- **SC-005**: Marking an item as shipped takes one edit in one file, and changes all seven places that show it: four where it disappears, three where the stamp appears.
- **SC-006**: With reduced motion, two pictures of the landed comet taken five seconds apart show the same rock and the same trail.
- **SC-007**: The system stays under 100 draw calls and 150,000 triangles in view on every tier, at 60 fps on the test laptop and 30+ fps on the test phone.
- **SC-008**: Automated checks find no WCAG 2.2 AA violations on the card and the plain page, at laptop and phone size.
- **SC-009**: Over ten visits after an item ships, a visitor who saw it gets the message exactly once, and one who didn't gets none.
- **SC-010**: Diego confirms on a real laptop and phone that the comet matches the look he picked.

## Assumptions

- **"About every ten seconds"** is the pace on the study page (11 seconds), which sets the look.
- **The message has no button.** The autopilot already lists the missions, newest first.
- **The trail moves for as long as the card is open** and only reduced motion stops them. It is the same open point as the words beside the black hole; both are in [later.md](../../docs/later.md) and get settled together, before launch.
- **Dates are written as they are in the content** (ISO), as on the rest of the site.
- **Content stays bracketed placeholders** until the real items arrive in feature 12. A fourth placeholder item, `[Shipped 1]`, is marked as shipped and points to a placeholder project, so that the stamp and the message can be seen on the preview and tested in the browser. Feature 12 replaces it with real content.
- **The date is kept by hand.** Nothing warns when it gets old.

## Dependencies

- Feature 01: the content, its check, the plain page and the home page.
- Feature 04: the real system, its clocks, landing, framing, labels and cards.
- Feature 05: the terminal's text for `/now` and the projects.
- Decisions: [D-006](../../docs/decisions.md), D-084 to D-087, D-055, D-095, D-097 and D-123 to D-129.

## Out of Scope

- Live data (GitHub activity, music, and so on): the list is edited by hand.
- Remembering anything else about a visitor, and messages in plain view.
- Real now items (feature 12), sounds (10) and any change to the comet's path.
