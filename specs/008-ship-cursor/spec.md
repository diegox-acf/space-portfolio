# Feature Specification: The ship cursor

**Feature Branch**: `008-ship-cursor`

**Created**: 2026-12-27

**Status**: Approved by Diego 2026-12-27

**Input**: User description: "Feature 08: the ship cursor, from docs/features/08-ship-cursor.md (the source of truth), with D-022 (V2 retro rocket), D-029 (on Launch the cursor rocket becomes the ship) and what features 02, 03, 04, 05 and 06 already built (the hero and its black hole, the launch warp, the reticle and pointing, the terminal, /dev/null). Design base docs/explorations/space-motion-study.html (ship cursor V2). Tests are required."

**Source**: [docs/features/08-ship-cursor.md](../../docs/features/08-ship-cursor.md). If this spec disagrees with `docs/`, the doc is right. The rocket's drawing and behaviour come from section 7 of [space-motion-study.html](../../docs/explorations/space-motion-study.html), option V2 ([D-022](../../docs/decisions.md)); its ring, the aiming mark, the launch and the Settings menu from [space-cursor-study.html](../../docs/explorations/space-cursor-study.html), options D1, F2, A1, L2 and S1 (D-131 to D-133).

## What already exists

| Part | Today | Left for this feature |
|---|---|---|
| The pointer | The system's own, on every page and in flight | The rocket in its place, where there is a mouse |
| The reticle | Locks onto a destination in flight and stretches near the black hole, with the system pointer still on top of it | The pointer steps aside for it |
| The hero's black hole | Pulls the name faster when the pointer is near | The rocket turns toward it and stretches |
| The launch | A drawn rocket climbs away in the warp, then the ship appears | The visitor's own rocket leads the way instead and is that ship |
| Switches | "Always reduce motion", in the footer. In flight the footer can't be reached, and the settings menu in the design docs was never built | A second switch, reachable in flight too |

## Clarifications

### Session 2026-12-27

Diego's picks from [space-cursor-study.html](../../docs/explorations/space-cursor-study.html), where each can be tried with a mouse.

- Q: What shows that something can be pressed? → A: **D1**, the dashed `sun` ring printed on a solid `ink` one ([D-131](../../docs/decisions.md)).
- Q: How does the rocket leave the pointer on Launch? → A: **L2**, it leads the visitor through the warp and is the ship on the other side ([D-132](../../docs/decisions.md)).
- Q: What is the pointer while the ship flies? → A: **F2**, an aiming mark over the sky and the rocket over the controls ([D-131](../../docs/decisions.md)).
- Q: What does the aiming mark look like? → A: **A1**, the reticle made small ([D-131](../../docs/decisions.md)).
- Q: Where is the switch while flying? → A: **S1**, in the `···` Settings menu, with the reduced-motion switch ([D-133](../../docs/decisions.md)).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Point with a rocket (Priority: P1)

A visitor on a laptop moves the mouse and their pointer is a small retro rocket: cream body, red fins, teal window. It turns to face where it is going, leaves a short trail of orange dots, and settles back to the angle of a normal arrow when it stops. Its nose is the click point, so it aims as well as the arrow did. Over a button or a link it docks: the flame goes out and a dashed ring circles the nose, so it is clear what can be clicked.

**Why this priority**: this is the feature. It is also the part that can do harm: a pointer that aims badly, lags or disappears makes the whole site worse.

**Independent Test**: on a laptop, move around the home page and a project page, click small links, type in the void's field, select text, and leave and re-enter the window. Then do it with reduced motion, and on a phone.

**Acceptance Scenarios**:

1. **Given** a visitor with a mouse, **When** they first move it over any page, **Then** the rocket is there with its nose at the pointer's position, and the system pointer isn't shown.
2. **Given** the rocket is moving, **When** it changes direction, **Then** the body turns to face the direction of travel and a short trail of dots follows it, while the nose stays exactly on the pointer's position.
3. **Given** the visitor stops, **When** a moment has passed, **Then** the rocket is back at the usual arrow angle, nose up and to the left, with no flame and no trail.
4. **Given** the rocket is over something that can be clicked, **When** the visitor looks at it, **Then** the flame is out and a dashed ring on a dark one circles the nose, clear on navy, cream and orange; **When** they click, **Then** a ring is stamped there once.
5. **Given** a button that is switched off, **When** the rocket is over it, **Then** it doesn't dock.
6. **Given** a text field, **When** the pointer is over it, **Then** the system's text pointer shows and the rocket doesn't.
7. **Given** reduced motion, **When** the visitor moves, docks and clicks, **Then** the rocket keeps the arrow angle, with no flame, trail, stretch or stamp, and the docking ring shows without turning.
8. **Given** a phone or a tablet used by touch, **When** the visitor uses the site, **Then** nothing of this shows.

---

### User Story 2 - Have a normal pointer instead (Priority: P1)

Someone who finds the rocket distracting, or who set up a large pointer on their computer because they need it, turns it off with a switch and never sees it again on that device.

**Why this priority**: the rocket replaces something people rely on and may have adjusted to their needs. Without an easy way back it can't ship.

**Independent Test**: turn the switch off with the mouse and with the keyboard, on a page and in flight; reload; turn it on again.

**Acceptance Scenarios**:

1. **Given** the footer of any page on a device with a mouse, **When** the visitor turns "Ship cursor" off, **Then** the system pointer is back at once, and every pointer shape the site had before works as it did.
2. **Given** it was turned off, **When** the visitor reloads, opens another page or comes back another day, **Then** it stays off, and the rocket doesn't show even for a moment.
3. **Given** free flight, **When** the visitor opens Settings in the flight bar, **Then** they find the ship cursor and the reduced-motion switches there, and both act at once.
4. **Given** a device without a mouse, **When** the visitor looks at the footer, **Then** the ship cursor's switch isn't offered.
5. **Given** a system set to forced colours or to more contrast, **When** the visitor arrives, **Then** the system pointer stays.

---

### User Story 3 - The rocket in space (Priority: P2)

Near the hero's black hole the rocket turns toward it and gets stretched, like the letters of the name. In flight the visitor pilots the rocket, so over the sky their pointer is only an aiming mark, and over a planet the reticle takes over. Over the controls it is the rocket, which docks as everywhere else. Whenever the ship is out of sight, as when a card is open, the pointer is the rocket again.

**Why this priority**: it ties the pointer to the world the site is about, but the rocket is already complete without it.

**Independent Test**: move toward the hero's black hole and away again; fly, point at the sky, a planet, a button and the black hole; land and move over the card.

**Acceptance Scenarios**:

1. **Given** the hero is on the screen, **When** the rocket comes near the black hole, **Then** it turns toward the hole and stretches, more the closer it is; **When** it leaves, **Then** it returns to its shape.
2. **Given** the stretched rocket, **When** the visitor clicks, **Then** the click still lands where the nose is.
3. **Given** the ship is flying, by hand or by autopilot, **When** the pointer is over the sky, **Then** it is an aiming mark, and there is one rocket on the screen: the ship.
4. **Given** the ship is flying, **When** the pointer is over a destination, **Then** only the reticle shows; **When** it leaves the destination, **Then** the aiming mark is back.
5. **Given** the ship is flying, **When** the pointer moves from the sky to the flight bar, the autopilot, Settings or the land prompt, **Then** it is the rocket and docks on their buttons; **When** it goes back to the sky, **Then** it is the aiming mark again. Between two buttons of the bar it doesn't change.
6. **Given** a card is open, **When** the pointer moves, **Then** it is the rocket, over the card and beside it. Beside `/dev/null` it stretches toward the hole.
7. **Given** the terminal is open over the hero, a page or the flight, **When** the pointer is over it, **Then** the rocket is visible on top of it, docks on its buttons, and gives way to the text pointer on the command line.

---

### User Story 4 - My pointer becomes my ship (Priority: P2)

The visitor clicks Launch. The rocket under their hand lights its flame, leaves the pointer and curves to the middle of the screen; the stars stretch and it flies ahead of the visitor through them. The flash clears, and it is the ship they steer.

**Why this priority**: it is the story beat the rocket was chosen for ([D-029](../../docs/decisions.md)), but Launch already works without it.

**Independent Test**: click Launch with the rocket on; then with it off, by keyboard, with reduced motion, and with a second click during the warp.

**Acceptance Scenarios**:

1. **Given** the rocket is on, **When** the visitor clicks Launch, **Then** the rocket flies from where it was clicked, along its nose and then on a curve, to the middle of the screen and leads the way through the warp, and the warp takes as long as before.
2. **Given** the flash clears, **When** the solar system shows, **Then** the ship is where the rocket was, at the same size and facing the same way, in whichever of the three camera views is remembered.
3. **Given** the warp is playing, **When** the visitor moves the mouse, **Then** they see where they point, as an aiming mark.
4. **Given** the warp is playing, **When** the visitor skips it, **Then** the rocket that was leading is gone with it and the ship is there.
5. **Given** Launch by keyboard, with the rocket turned off, or on a phone, **When** the warp plays, **Then** it looks as it does today.
6. **Given** reduced motion, **When** the visitor launches, **Then** nothing flies off: the pointer changes with the crossfade.
7. **Given** the visitor returns to the hero, **When** they have arrived, **Then** the pointer is the rocket again.
8. **Given** Continue flight, **When** the visitor clicks it, **Then** it works as today, with its short crossfade and no take-off.

### Edge Cases

**The pointer itself**

- **Before the first movement** nothing shows: a page can't know where the mouse is. Until then the system pointer stays.
- **The mouse leaves the window, or the window loses focus:** the rocket hides, and no trail or stamp is left behind. It comes back where the mouse re-enters.
- **The browser's own parts** (scrollbars, context menus, the date or file pickers, the edge of a resized window): they show the system pointer, and never both.
- **A laptop with a touchscreen:** a touch hides the rocket and stamps nothing. The next mouse movement brings it back.
- **A mouse plugged in or unplugged during a visit:** the rocket and its switch follow.
- **The page scrolls under a still mouse:** the rocket docks or undocks for what is now under the nose.
- **What is under the nose changes without a movement** (a card opens, a menu closes, a button is switched off): the rocket follows within a moment.
- **Dragging and selecting text:** the rocket stays, points where the drag is, and the selection works as before.
- **Fast circles, or a jump across the screen:** the rocket turns the short way round and never spins more than half a turn at once.
- **Zoomed pages, up to 400 %:** the nose stays on the click point.

**When the page is busy or broken**

- **The page is held up** (it is still loading, or the 3D is starting): the rocket can't move while the page can't. The system pointer stays until the page is ready, so nobody sees a frozen pointer while loading.
- **The rocket's code fails or never arrives:** the system pointer is simply there.
- **The 3D fails during a visit and plain view takes over:** the rocket keeps working on the plain page, and no aiming mark, stretch or missing pointer is left over from the flight.
- **The browser stores nothing:** the switch works for the visit.

**In the world**

- **Between two states** (the ship lands, takes off, or is swallowed by the hole): the pointer changes once, without flickering between rocket and mark.
- **The trap** ([D-117](../../docs/decisions.md)): while the ship falls, the pointer keeps working as in flight, so the autopilot can still be clicked.
- **The gaps between the bar's buttons** count as the bar, so crossing it doesn't flicker. If a destination is behind a gap, the reticle shows there. The wide empty space between the Observatory button and the Autopilot button is sky, as in the study.
- **The solar system isn't ready when the launch has played:** the rocket keeps flying ahead, in its place, for as long as the stars keep running.
- **Holding the mouse button to steer:** the aiming mark stays under the pointer, and nothing is stamped.
- **Something in the page covers the black hole** (the terminal, a menu): the rocket on top of it doesn't stretch.

## Requirements *(mandatory)*

### Functional Requirements

**The rocket**

- **FR-001**: Where the main pointer is a mouse, a trackpad or a pen, the pointer MUST be the V2 rocket on every page, in plain view and in the universe: `cream` body, `red` fins, `teal` window, `orange` flame, `ink` outline, with the shape and size of the study. It MUST be readable on every background of the site.
- **FR-002**: The nose MUST be the click point, within 1 px of the system pointer's, at every angle, stretch and page zoom. Nothing may delay or smooth the nose's position. Only the angle, the flame and the stretch may follow gently.
- **FR-003**: Moving, the rocket MUST face its direction of travel, with a flame that grows with speed and a short trail of `orange` and `sun` dots that fades within half a second. Still, it MUST settle to the arrow angle (nose up-left, −125°).
- **FR-004**: Over anything that can be pressed and is available (links, buttons, switches, tabs, chips, and their labels) the rocket MUST dock: arrow angle, flame off, a dashed `sun` ring on a solid `ink` one around the nose. A press MUST stamp the same ring once.
- **FR-005**: Over a text field the system's text pointer MUST show instead. Selecting text, dragging, the context menu, the wheel and double clicks MUST work as before: the rocket MUST NOT receive or block any input.
- **FR-006**: The system pointer and the rocket MUST NOT show at the same time, and one of them, the aiming mark or the reticle MUST always show while the mouse is over the page. The one exception is right after a click on Launch: until the mouse moves again, the rocket that is flying off is all there is.
- **FR-007**: The system pointer MUST only be hidden once the rocket is ready to be drawn and the page is no longer loading. If anything about the rocket fails, the system pointer MUST come back.
- **FR-008**: On a device whose main pointer is a finger, nothing MUST show, and the rocket's own files MUST NOT be downloaded. The launch and Settings are part of the universe's files, which a phone loads too; they may add at most 3 KB there ([D-136](../../docs/decisions.md)).

**The switch**

- **FR-009**: A switch, "Ship cursor", MUST be in the footer of every page where FR-001 applies, next to the reduced-motion switch and in its style. It is on by default. It MUST act at once, work by keyboard and be announced as a switch with its state.
- **FR-010**: In flight, the bar MUST have a Settings button, on devices where FR-001 applies, that opens a panel with the ship cursor and the reduced-motion switches. It MUST follow the autopilot panel's look and its rules for focus, Esc and closing. With a card open it MUST lie above the card, leave the keyboard's focus in the card, and be what Esc closes first. The bar MUST still fit in one row on a laptop.
- **FR-011**: The choice MUST be kept on the device only, and applied before the rocket is first shown.
- **FR-012**: With forced colours, or where the device asks for more contrast ([D-137](../../docs/decisions.md)), the system pointer MUST stay, whatever the switch says.

**In the world**

- **FR-013**: Within reach of the hero's black hole, and beside `/dev/null` while its card is open, the rocket MUST turn toward the hole and stretch along that direction, up to about twice its length at the centre, growing steadily with nearness.
- **FR-014**: While the ship is on the screen, the pointer over the sky MUST be the aiming mark: the reticle made small, a ring with four ticks and a dot, `sun` on `ink`, its centre on the click point. Over everything in front of the sky (the flight bar and the gaps between its buttons, the autopilot, Settings, the land prompt, the terminal) it MUST be the rocket, which docks as in FR-004. While the ship is out of sight, it MUST be the rocket everywhere.
- **FR-015**: Over a destination in flight, and near the black hole where the reticle stretches, only the reticle MUST show. A destination's printed name, its label and the line to it count as the destination, as in feature 04. The reticle's own behaviour (feature 04) doesn't change.
- **FR-016**: The pointer MUST show on top of everything the site draws, including cards, the autopilot, the terminal and its glass.

**Launch**

- **FR-017**: A click on Launch with the rocket on MUST send the rocket from the pointer, along its nose and then on a curve, to the middle of the screen and ahead of the visitor through the warp, with its flame and trail. When the flash clears, the ship MUST be in the rocket's place, at its size and facing its way, in whichever camera view is remembered. There MUST be one rocket at any moment, and its position, size and angle MUST NOT jump. In this launch the stars MUST run from a point above the middle of the screen.
- **FR-018**: The take-off MUST NOT make the launch longer, delay the 3D, or change what skipping, Back or a failure do during the warp (feature 03). It lasts as long as the warp does, also when the warp waits for the solar system.
- **FR-019**: Without the rocket (keyboard, touch, switched off, forced colours, more contrast) and for Continue flight, a shared link, the return and the trip to the black hole, the warp or crossfade MUST look as it does today.

**Calm, access and cost**

- **FR-020**: With reduced motion the rocket MUST keep the arrow angle and its shape, without flame, trail, stamp, stretch or take-off. Docking MUST still show, without a turning ring, since it says what can be pressed.
- **FR-021**: The rocket MUST be invisible to assistive technology, never take focus, and change nothing about keyboard use or focus rings. Nothing may be told by the rocket alone: every hover and focus style of the site stays.
- **FR-022**: Following the pointer MUST NOT cause layout work, and MUST NOT lower the frame rate of the hero or the flight. When nothing about the pointer changes, it MUST do no work.
- **FR-023**: On plain pages the rocket MUST be fetched after the page is painted and usable. It MUST NOT bring any 3D code with it, and the page's size and loading budgets MUST hold ([quality.md](../../docs/engineering/quality.md)).
- **FR-024**: Its colours, durations and easings MUST come from the site's tokens.

### On a phone

There is no pointer on a touch device, so the rocket, its switch and the take-off are left out there ([D-029](../../docs/decisions.md), [journey.md](../../docs/experience/journey.md)). The Settings button is left out too: it exists to reach the ship cursor's switch in flight, and the phone's bar is full ([D-130](../../docs/decisions.md)). Reduced motion stays reachable on a phone in the footer and through the device's own setting. Nothing else about the phone version changes.

### Key Entities

- **Pointer look**: what stands for the mouse now: the system pointer, the rocket, the aiming mark, or nothing because the reticle is there. One at a time.
- **Rocket state**: moving, still, docked or pulled, with its angle, flame and stretch.
- **Cursor choice**: on or off, kept on this device. No choice means on.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At 50 points across a page, still, moving, docked and stretched, and at 100 %, 200 % and 400 % zoom, the nose is within 1 px of the pointer's position.
- **SC-002**: On every page and in every state of the universe, a check of what is shown finds exactly one pointer: never two, and never none except as FR-006 allows after Launch.
- **SC-003**: Every control that can be pressed on the home page, a project page, a card, the autopilot and the terminal makes the rocket dock, and no switched-off control does.
- **SC-004**: Turning the switch off brings the system pointer back in under 0.1 seconds, and it is still off after a reload and on another page, in every test run.
- **SC-005**: Moving the mouse without a pause for ten seconds causes no layout work, and the hero and the flight keep 60 fps on the test laptop.
- **SC-006**: A plain page's first load stays under 150 KB, and its loading times and blocking time don't get measurably worse. What every page loads up front grows by less than 1 KB. A phone never requests the rocket's own files, and the universe's files grow by at most 3 KB (Brotli).
- **SC-007**: During Launch, pictures taken in small steps never show two rockets, and between two pictures the rocket never moves further than its speed explains. In each camera view the ship appears within 4 px and 3° of where the rocket was. The launch lasts as long as before.
- **SC-008**: With reduced motion, two pictures of a still or docked rocket taken a second apart are the same.
- **SC-009**: Automated checks find no WCAG 2.2 AA violations in the footer and the Settings panel, and both switches work by keyboard alone.
- **SC-010**: Diego uses the site for ten minutes with a mouse and with a trackpad, and confirms that it aims like a normal pointer and matches the look he picked.

## Assumptions

- **On by default**, as the feature file proposes, with the switch as the way out.
- **Plain view gets the rocket too.** The feature file says "across the site". Plain view stays free of 3D; the rocket is a small drawing.
- **A site can't see that somebody enlarged or recoloured their system pointer.** Forced colours and a wish for more contrast are the only hints it gets ([D-137](../../docs/decisions.md)); for everything else the switch has to be easy to find. That is why it is also offered in flight.
- **A pen is treated like a mouse** when it hovers, as the parallax and the pull already do. In flight a hovering pen points at destinations too; a pen that presses stays a finger, as in feature 03.
- **The nose may trail the system pointer by one picture** (a sixtieth of a second), as everything a page draws does. "Exact" in FR-002 means that nothing is added to that.
- **The ship counts as "on the screen"** from the moment of Launch until a landing hides it, and from take-off until the visitor is back at the hero. The warps and a paused flight (behind the terminal) are included. During a warp there is only sky, so the pointer is the aiming mark.
- **The stretch in the hero** uses the zone in which the pointer already speeds up the pull ([D-062](../../docs/decisions.md)), so both start together.
- **The site's other pointer shapes** (the hand, "busy" and "grab") are replaced by docking and the rocket. The busy state is still shown by the button itself.

## Dependencies

- Feature 01: the footer, the reduced-motion switch and the plain pages' budgets.
- Feature 02: the hero, its black hole and the pull zone.
- Feature 03: the launch warp, the flight bar and the ship.
- Feature 04: the reticle, pointing and the cards.
- Features 05 and 06: the terminal, which covers everything else, and the black hole beside `/dev/null`.
- Decisions: [D-018](../../docs/decisions.md), D-020 to D-022, D-029, D-051, D-062, D-080, D-082, D-117, D-130 to D-133, D-136 and D-137.

## Out of Scope

- Other rockets, skins, or settings for the trail.
- Sounds for docking or the stamp (feature 10), and the mute switch in Settings, which arrives with it.
- A Settings button on phones, and moving any other control into Settings.
- Changing the reticle, the parallax or the pull of the name.
