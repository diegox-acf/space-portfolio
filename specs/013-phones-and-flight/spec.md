# Feature Specification: Phones and flight

**Feature Branch**: `013-phones-and-flight`

**Created**: 2027-01-02

**Status**: Approved by Diego on 2027-01-02

**Input**: User description: "Feature 13, Phones and flight, from docs/features/13-phones-and-flight.md (docs/ is the source of truth; D-171 to D-179). Tests are required."

**Source**: [docs/features/13-phones-and-flight.md](../../docs/features/13-phones-and-flight.md). If this spec disagrees with `docs/`, the doc is right. The looks are picked in [space-phone-study.html](../../docs/explorations/space-phone-study.html): M1 H2 J1 T1 B1 A1 S1 N1 K2 L2.

"The three screens" are the landing page, the flight and tonight's sky. "On a phone" means: where the main pointer is a finger.

## What already exists

| Part | Today | Left for this feature |
|---|---|---|
| The bars | In flight on a phone: two rows with Autopilot, Camera, Terminal, plain view and the speaker. On a laptop also the `···` Settings menu. The landing page shows Launch, Continue flight, Terminal and plain view; the sky has its own bar and a strip with arrows, compass, location and two switches | One menu that takes in all of it |
| Below the 3D landing page | The home page's text sections and the footer with the site's switches | They leave the 3D view |
| Steering by finger | Hold a finger on the sky, the ship flies toward it; round Boost button bottom left, Land bottom right | A joystick, and the two buttons under the right thumb |
| The keys | A hint on the first flight that goes after 8 seconds | One line that stays until it is closed |
| The black hole's pull | Only the autopilot gets the ship out; a fall takes 3 to 5 seconds | Boost gets it out too |
| The way to Planet 404 | Three seconds of flying at the lamp; 5° off gets through, 6° never does | 20°, and a gentle turn toward the lamp |
| Sound | Chords and effects; the ship is silent | Its engine |
| Things that move by themselves | Only reduced motion stops some of them, and a phone has no switch for it in flight | A pause switch for all of them |
| Launch on a phone | The warp, without the rocket | The rocket rises from the button |

## Clarifications

### Session 2027-01-02

Diego's picks from the study:

- Q: What does the menu look like on a phone? → A: **M1**, a sheet from the bottom. On a laptop it is a panel under its button.
- Q: Where do the landing page's buttons go on a phone? → A: **H2**, Launch and Continue flight side by side.
- Q: Which joystick, and what does it do? → A: **J1**, a ring with a knob, always bottom left; **T1**, push where you want to go.
- Q: Where are Boost, Land and Autopilot on a phone? → A: **B1**, Boost bottom right with Land above it; **A1**, Autopilot at the top beside the patch.
- Q: What stays on the hill in the sky? → A: **S1**, the location icon and the compass.
- Q: How does the engine sound? → A: **N1**, a deep rumble, as heard from inside the hull.
- Q: How are the keys shown on a laptop? → A: **K2**, one line, made simpler at Diego's request: plain words, no border, no background.
- Q: What does a laptop's bar look like? → A: **L2**, the same as the phone's.

Diego's answers in the clarify step:

- Q: What if somebody already holds Boost when they fly into the pull? → A: The ship still falls. Only a new press pulls it out, and the warning says so ([D-175](../../docs/decisions.md)).
- Q: What does "Pause moving details" stop? → A: Everything that moves by itself, the name and the planets too. What the visitor causes still moves ([D-178](../../docs/decisions.md)).
- Q: The autopilot's list opens by itself on the first flight and would cover the joystick. What happens on a phone? → A: It stays closed there, with a short hint that names both. On a laptop it still opens ([D-173](../../docs/decisions.md)).
- Q: Does the sky's strip on a laptop follow the phone too? → A: Yes ([D-171](../../docs/decisions.md)).

### What older decisions say differently

This feature changes D-057 (text below the hero), D-074 (finger on the sky), D-117 (only the autopilot frees the ship), D-130 (two rows), D-132 (rocket only from a mouse), D-133 (Settings), D-136 (keyboard with a card open), D-140 (the sky's strip), D-149 (silent below the hero) and the aim in D-154 and D-159. The new decisions are D-171 to D-179.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - One menu, and room for the picture (Priority: P1)

Somebody opens the shared link on a phone. They see the black hole, the name, and two things to press. Everything else is behind one round button at the top right that is there on every screen: the terminal, the plain view, the camera, the switches. In flight the bar is one row, and the sun is no longer behind buttons.

**Why this priority**: it is what Diego noticed first on a real phone, and the joystick, the pause switch and the line of keys need the room or the menu.

**Independent Test**: on a 360 × 640 phone and on a laptop, on each of the three screens, find and use every function that had a button before; open and close the menu by touch, by mouse and by keyboard, also with a card open.

**Acceptance Scenarios**:

1. **Given** a phone on any of the three screens, **When** they look at the top, **Then** the bar takes one row, and the speaker and the menu button are at its right end.
2. **Given** the landing page on a phone, **When** a visitor comes back who has flown before, **Then** Launch and Continue flight are side by side; **When** it is a first visit, **Then** Launch stands alone.
3. **Given** the menu button, **When** they press it on a phone, **Then** a sheet slides up from the bottom; **When** they press it on a laptop, **Then** a panel opens under the button.
4. **Given** the open menu, **When** they choose Terminal or Plain view, **Then** the menu closes and the same happens as with the old button.
5. **Given** the flight, **When** they press Camera in the menu, **Then** the next view is chosen, its name shows in the row, and the menu stays open so they can go on trying.
6. **Given** the sky, **When** they use the menu's arrows, Constellations or Skills, **Then** the sky turns or the lines change as before, and the menu stays open.
7. **Given** an open menu, **When** they press Esc, the close button, the menu button again or a place beside the menu, **Then** it closes, and the focus is on the menu button or, with a card open, in the card.
8. **Given** an open card, **When** they go on with Tab from its last control, **Then** they reach the menu button, and the menu opens above the card.

---

### User Story 2 - Fly with two thumbs (Priority: P1)

On a phone, the left thumb rests on a ring with a knob. They push it up and to the right, and the ship goes there. The right thumb holds Boost; a second button appears above it when a planet is near: "Land", with the planet's name. Nothing covers what they are flying to.

**Why this priority**: today's steering hides the destination under the finger. Flying is the heart of the site, and most first visits are on a phone.

**Independent Test**: on a phone with two thumbs, fly from Earth to another planet by hand in each of the three cameras, with Boost, and land; do the same with taps only.

**Acceptance Scenarios**:

1. **Given** the flight on a phone, **When** they push the knob in a direction, **Then** the ship turns to where it points on the screen and flies there, in all three camera views.
2. **Given** the knob, **When** it is pushed only a little, **Then** the ship flies slowly; **When** it is let go, **Then** the knob springs back and the ship coasts to a stop.
3. **Given** a thumb on the joystick, **When** the other thumb holds Boost or presses Land, **Then** both work at the same time.
4. **Given** nobody steers, **When** they hold Boost, **Then** the ship flies straight ahead.
5. **Given** a planet in reach, **When** the ship comes near, **Then** Land appears above Boost with the planet's name, and it goes when the ship leaves.
6. **Given** a first flight on a phone, **When** the ship is ready, **Then** the autopilot's list is closed, and a short hint says "Steer with the joystick, or tap Autopilot". It goes after a while or at the first touch of a control.
7. **Given** a place in view, **When** they tap it once and again, **Then** its name shows and then the ship flies there, as before. Holding a finger on the sky does nothing.
8. **Given** the autopilot is flying, **When** they push the knob or press Boost, **Then** they have the ship.

---

### User Story 3 - The landing page is only the picture (Priority: P2)

The 3D landing page no longer goes on below the fold. Whoever wants to read presses the menu and "Plain view", and gets everything on one page. A link to a section, like `/#projects`, still shows that section.

**Why this priority**: small, but the page's links and switches have to be in the menu first (story 1).

**Independent Test**: on the 3D landing page try to scroll by wheel, finger and keyboard; open each section address and each old list address, with both remembered views and without JavaScript; switch between the views.

**Acceptance Scenarios**:

1. **Given** the 3D landing page, **When** they scroll, swipe or press the space bar or Page Down, **Then** nothing but the hero is there, for a screen reader as well.
2. **Given** plain view, or no JavaScript, **When** the home page opens, **Then** all sections and the footer are there as before.
3. **Given** an address with a section, **When** it is opened by somebody whose view is the universe, **Then** the plain home page shows at that section with "Enter the universe", and the remembered view doesn't change.
4. **Given** the 3D fails or can't run, **When** the plain page takes over, **Then** the sections and the footer are there.
5. **Given** the menu on the landing page, **When** they look for what the footer had, **Then** Contact, Map, Colophon and both switches are in it.

---

### User Story 4 - A fair chance at the edges (Priority: P2)

The black hole pulls, the ship stretches, and the warning says: "Press Boost to break free". They press it, the ship swings round and climbs out. Later, far out, an orange light blinks. They fly roughly at it, the ship leans toward it by itself, and the edge lets them through.

**Why this priority**: both places are finished features in which Diego got stuck. They need the joystick only to be tried on a phone.

**Independent Test**: fly into the pull without Boost, with Boost held from before, and with a new press at the start, in the middle and at the last moment; fly at the lamp at angles from 0° to 30°, by keyboard and by joystick.

**Acceptance Scenarios**:

1. **Given** the ship is falling, **When** they press Boost once, **Then** it turns round and leaves the pull by itself, and then they have it back.
2. **Given** they held Boost when the pull began, **When** they keep holding it, **Then** the ship falls; **When** they let go and press again, **Then** it gets out.
3. **Given** the ship is falling, **When** they only steer or do nothing, **Then** it falls as before, the iris closes, and they are back beside Earth.
4. **Given** the iris has begun to close, **When** they press Boost, **Then** nothing changes.
5. **Given** a phone, **When** the ship falls, **Then** Boost is in sight, and the warning names it.
6. **Given** the ship is near the lamp, **When** they fly within 20° of it, **Then** the three seconds count, and the ship is turned gently toward the lamp.
7. **Given** that gentle turn, **When** they steer away, **Then** the ship follows them at once.
8. **Given** a course more than 20° off, or any other place on the edge, **When** the ship gets there, **Then** it is turned back as before.

---

### User Story 5 - Make it stand still (Priority: P2)

Somebody reads the card beside the black hole, and the words drifting past distract them. In the menu they switch on "Pause moving details", and it is quiet: nothing moves until they do something themselves.

**Why this priority**: the accessibility rules ask for it, and the question has been open since feature 06. It needs the menu.

**Independent Test**: switch it on and off on each of the three screens, with a card open and without, and compare two pictures taken ten seconds apart.

**Acceptance Scenarios**:

1. **Given** the switch is on, **When** nobody does anything on one of the three screens, **Then** nothing in the picture changes.
2. **Given** the switch goes on in the middle of the name loop, **When** the picture stands still, **Then** the name is whole and the typed line shows one whole phrase.
3. **Given** the switch is on, **When** they launch, fly, land, turn the sky or open a card, **Then** all of that moves as always.
4. **Given** the switch goes off, **When** things start again, **Then** they go on from where they stood, without a jump.
5. **Given** it was switched on, **When** they come back on another day, **Then** it is still on.

---

### User Story 6 - The keys at hand (Priority: P3)

On a laptop a quiet line at the bottom left says which keys fly, boost, land and so on. No box, just words over the stars. Once they know it, they close it, and it stays away.

**Why this priority**: helpful, small, and for laptops only.

**Independent Test**: on a laptop fly with the line in sight, press each key, close it, reload, and bring it back from the menu.

**Acceptance Scenarios**:

1. **Given** the flight where there is a mouse, **When** the ship is ready, **Then** the line shows W A S D fly, Shift boost, F autopilot, E land, C camera and M sound.
2. **Given** one of these keys is pressed, **When** they look at the line, **Then** that key is orange.
3. **Given** the line, **When** they press its ✕ or the menu's "Keyboard shortcuts" switch, **Then** it goes, now and on later visits; the switch brings it back.
4. **Given** a card, a landing or a trip, **When** it is on the screen, **Then** the line is hidden and comes back afterwards.

---

### User Story 7 - The ship has an engine (Priority: P3)

A tap on Launch, and a rocket rises out of the button, climbs through the stars and is the ship. They push the knob and hear a deep rumble that grows with the speed.

**Why this priority**: it makes the flight feel better, but everything works without it.

**Independent Test**: with sound on, launch by tap, fly slowly, fast and with Boost, let go, land, mute; the same by autopilot; the same with reduced motion.

**Acceptance Scenarios**:

1. **Given** sound is on, **When** the ship speeds up, **Then** the rumble gets louder and brighter; with Boost even more; at rest it is silent.
2. **Given** the speaker is pressed, a card is open, the terminal is open or the tab is hidden, **When** the ship was heard before, **Then** it fades out.
3. **Given** a phone, **When** they tap Launch, **Then** the rocket rises from the button, leads the way through the warp and is the ship on the other side, in the same place.
4. **Given** reduced motion, or Launch by keyboard, **When** the flight begins, **Then** it is the launch of today.

---

### Edge Cases

**The menu**

- **Only one panel at a time:** opening the menu closes the autopilot's list, and the other way round. A launch, a trip, a landing, a take-off, another page and the opening terminal close the menu.
- **The ship while the menu is open:** the flight goes on, but joystick, Boost and keys let go, so the ship coasts.
- **The "Lost in space" scene:** the bar is as in flight; its two own buttons, Autopilot home and Plain view, stay.
- **The visit began at an address:** the patch still says "Start" on a phone and "Start from the beginning" on a laptop.
- **A very low window or 400 % zoom:** the menu scrolls inside itself and never leaves the screen.
- **The text beside the switch or the camera's name is long, wide fonts:** rows grow, nothing is cut off.
- **A phone with a mouse, or a laptop with a touch screen:** the main pointer decides between joystick and keys. On a laptop with a touch screen a finger held on the sky still steers.

**The joystick**

- **The thumb slides off the ring:** it keeps steering until it is lifted.
- **A press on the ring without dragging** counts at once, in the direction of the press.
- **A call, a hidden tab, a turned phone, the terminal, the menu or a landing:** knob and Boost let go; the ship never flies by itself afterwards.
- **In the two views behind the ship** the picture turns with the ship, so a knob held to one side keeps it turning, and a knob pulled down turns it round.
- **A phone held sideways:** joystick, Boost, Land and the bar fit without touching each other from 568 × 320 on.
- **Rounded corners and the home bar of an iPhone:** the controls keep clear of them.
- **Beyond the edge and in the black hole's area:** the same controls.

**The landing page**

- **An address with an unknown section:** the landing page as usual.
- **A section address typed or followed while the 3D landing page is open:** the plain home page at that section.
- **Launch before the universe is ready:** as today, the buttons show only once it is.

**The black hole and the lamp**

- **Out again and back in:** the pull begins anew, and a new press is needed again.
- **The autopilot during a fall** still frees the ship.
- **The terminal or a hidden tab during a fall** pauses it as today; a press of Boost counts afterwards.
- **The gentle turn and the autopilot:** the autopilot flies as before.

**The pause switch**

- **With reduced motion** both can be on; the pause also stops the slow orbits, which reduced motion keeps.
- **The autopilot flies to a planet that stands still:** it arrives like at a moving one.
- **The lamp of Planet 404** stays lit inside its dotted ring, so that the planet can still be found.
- **The device's storage is blocked:** pause and closed line hold for the visit.

**The engine**

- **Autopilot flights** are heard like flights by hand. The warp, the trap and the landing keep their own sounds, and the engine fades under them.
- **Music, engine and effects together** never get louder than today's limit.

## Requirements *(mandatory)*

### Functional Requirements

**The menu**

- **FR-001**: The landing page, the flight and the sky MUST each have a round menu button at the top right, right of the speaker, on a phone and on a laptop. It MUST be named "Menu" and tell whether the menu is open.
- **FR-002**: On a phone the menu MUST open as a sheet from the bottom (M1), on a laptop as a panel under the button (L2), both in the look of the study.
- **FR-003**: The menu MUST hold, on each screen, exactly these entries, in this order:

| Entry | Landing page | Flight | Sky |
|---|---|---|---|
| Look around, four arrows | – | – | yes |
| Constellations and Skills, switches that turn each other off | – | – | yes |
| Camera, with the name of the view | – | yes | – |
| Terminal | yes | yes | yes |
| Plain view | yes | yes | yes |
| Contact | yes | – | – |
| Keyboard shortcuts, a switch, where there is a mouse | – | yes | – |
| Always reduce motion, a switch | yes | yes | yes |
| Pause moving details, a switch | yes | yes | yes |
| Ship cursor, a switch, where there is a mouse | yes | yes | yes |
| Map and Colophon, small links | yes | – | – |

- **FR-004**: Outside the menu there MUST be only: Launch and Continue flight (landing page), with the sign to the sky; the patch, Autopilot and the flight's own controls (flight); the patch, the caption, the location button and the compass (sky); and the speaker and the menu button everywhere. The `···` menu, its sound switch and the separate Camera, Terminal and plain view buttons MUST go.
- **FR-005**: Each bar MUST take one row from 320 px width on. On a phone Launch and Continue flight MUST be side by side, and share the row equally (H2).
- **FR-006**: Camera, the arrows and the switches MUST leave the menu open; every other entry MUST close it. Esc, the close button, the menu button and a press beside it MUST close it, before Esc does anything else.
- **FR-007**: The menu MUST be usable by keyboard alone. Opening it moves the focus into it; closing it gives the focus back to the menu button, or to the open card. With a card open, Tab MUST lead from the card to the menu button and back, and Camera MUST be switched off in the menu.
- **FR-008**: All keys that work today MUST keep working with the menu closed.
- **FR-009**: The sky's location button MUST show an icon only, be named as today ("use my location"), and keep the caption and its messages.

**The landing page**

- **FR-010**: In the 3D view the sections below the hero and the footer MUST NOT be shown, be reachable by scrolling or Tab, or be read by a screen reader. In plain view, without JavaScript and after a failure of the 3D they MUST all be there.
- **FR-011**: An address with the name of a section MUST show the plain home page at that section, with the link into the universe, and MUST NOT change the remembered view. The old list addresses lead there as before.

**Flying on a phone**

- **FR-012**: On a phone the flight MUST show the joystick at the bottom left (J1), Boost at the bottom right and, near a place, Land above it with the place's name (B1), in the sizes of the study. Autopilot MUST be at the top beside the patch (A1).
- **FR-013**: The ship MUST turn to where the knob points on the screen and fly there (T1), the same in all three cameras; how far the knob is pushed sets how hard the engine works. Near the centre nothing happens.
- **FR-014**: Joystick and Boost, and joystick and Land, MUST work at the same time. Boost alone MUST fly straight ahead.
- **FR-015**: On a phone, holding a finger on the sky MUST NOT steer any more. Tapping a place MUST work as before.
- **FR-016**: The joystick MUST also work with a press alone, without dragging, and every place that can be reached with it MUST also be reachable without it, by tapping the place, by the autopilot or, for Planet 404 before it is found, by the terminal.
- **FR-017**: On a phone's first flight the autopilot's list MUST stay closed, and the hint "Steer with the joystick, or tap Autopilot" MUST show until the first touch of a control, 8 seconds at most. On a laptop the list MUST open as before.
- **FR-018**: The offer to warp at the edge MUST use Land's place, and Boost MUST stay in sight during a fall.

**The black hole and the lamp**

- **FR-019**: While the ship falls, a new press of Boost (key or button) MUST turn it round and bring it out of the pull within two seconds, without being held, from anywhere until the iris begins to close. Then the visitor has the ship.
- **FR-020**: A Boost held since before the pull began MUST NOT count. The warning MUST say "Press Boost to break free", and it MUST be announced.
- **FR-021**: Near the lamp, a course within 20° of it MUST count toward the three seconds, and the ship MUST be turned gently toward the lamp while it does. Steering away MUST win at once. After the edge has turned the ship back, the closer aim of before MUST apply until the visitor steers ([D-182](../../docs/decisions.md)). The distance, the darkness, the rhythm, the three seconds and the single hint MUST NOT change.

**The pause switch**

- **FR-022**: With "Pause moving details" on, nothing on the three screens may move by itself: the name loop, the typed line and its cursor, the black hole's disk, the idle drift on phones, planets, craft, asteroids and the comet, blinking lights, the drifting words, the twinkling and the stars' real turn, which catches up when the visitor turns the sky or ends the pause ([D-183](../../docs/decisions.md)). The name MUST stand whole, with one whole phrase under it.
- **FR-023**: What the visitor causes MUST move as before. Planet 404's lamp MUST stay lit inside its dotted ring.
- **FR-024**: The switch MUST act at once, also with a card open, be remembered on the device only, and let everything go on without a jump when it is turned off.

**The line of keys**

- **FR-025**: Where there is a mouse, the flight MUST show one line of plain words at the bottom left (K2): keys in `sun`, words in `cream`, a thin ink edge around the letters, no border and no background. A key that is pressed MUST show in `orange`.
- **FR-026**: It MUST stay until the visitor closes it, with its ✕ or in the menu, and then stay closed on this device until the menu brings it back. It replaces the first flight's hint there.
- **FR-027**: It MUST never cover the land prompt, a label or a button: in a narrow window it wraps.

**The engine and the rocket**

- **FR-028**: With sound on, the ship's engine MUST be heard in flight (N1): made in code, following the speed, stronger with Boost, silent at rest. It MUST fade out under the terminal, on landing, when muted and in a hidden tab, and MUST NOT start before the visitor's first press. The joystick and Boost count as one.
- **FR-029**: On a phone a tap on Launch MUST let the rocket rise from the button, lead through the warp and become the ship without a jump. By keyboard and with reduced motion the launch MUST stay as it is. A tap during the warp still skips it.

**Everyone**

- **FR-030**: With reduced motion the menu MUST appear without sliding, and breaking free MUST be the same movement without the stretch.
- **FR-031**: The menu, the joystick's surroundings, the line of keys and all changed screens MUST pass the accessibility checks at laptop and phone size and at 400 % zoom. Every control on a phone MUST be at least 44 px.
- **FR-032**: The budgets in `docs/engineering/quality.md` MUST hold. The hero's files have used up the growth allowed by earlier features, so the plan MUST set a new limit for them, well under 1 MB, with a decision. Sound MUST stay within its 10 KB.

### Key Entities

- **Menu**: one list of entries; what it holds depends on the screen and on the pointer.
- **Knob**: a direction and a strength, both zero when nobody touches it.
- **Pull**: whether the ship is falling, and whether Boost has been pressed anew since it began.
- **Pause choice**: on or off, kept on the device.
- **Line of keys**: open or closed, kept on the device.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a 360 × 640 phone the flight's bar covers at most 60 px of the height, and each of the three screens shows at most five controls before the menu is opened, the flight's joystick and Boost not counted.
- **SC-002**: Everything that had a button before is reached in at most two presses.
- **SC-003**: Seen from above, for eight directions of the knob, the ship heads within 15° of where the knob points after two seconds at most. In the two views behind the ship, a knob pushed up flies straight ahead, and one pushed to a side turns the ship to that side every time.
- **SC-004**: Someone who has never seen the site flies by joystick from Earth to another planet and lands within 60 seconds.
- **SC-005**: A new press of Boost frees the ship in 100 of 100 falls, tried at moments from the first to the last before the iris; without a press 100 of 100 fall in.
- **SC-006**: From the lamp's stretch of the edge, every course up to 20° off gets through without further steering, and none at 25°. Flying straight outward in 36 directions, 10° apart and one of them at the lamp, the ship gets through in that one and at most in its two neighbours.
- **SC-007**: With the pause switch on, two pictures of each screen taken ten seconds apart are the same.
- **SC-008**: The accessibility checks find nothing on the three screens with the menu open and closed, at laptop and phone size and at 400 % zoom.
- **SC-009**: The landing page's text shows in under 2.0 s on a mid-range phone, and the flight keeps 30 frames a second there and 60 on a laptop.
- **SC-010**: Diego uses all of it on an iPhone and on a laptop on the preview, and is content with how the joystick feels and the engine sounds.

## Assumptions

- The sizes, colours, movements and the engine's values are those of the study; the plan carries them over into the tokens.
- "Contact", "Map" and "Colophon" in the menu lead to the same plain pages as the footer's links do today.
- The menu is made for these three screens. Plain pages keep their header and footer, with the switches that are there today; the pause switch isn't needed there, since nothing moves by itself.
- Whether the sheet or the panel opens follows the rule the autopilot's list already has.
- Left out on a phone: the line of keys (no keyboard) and the ship cursor's switch (no pointer).
- The joystick stays at the bottom left for everyone. Left-handed visitors can fly with Boost at the other side or by autopilot; a mirrored layout isn't part of this feature.
- The chords, the effects and the volumes stay as they are.
- Out of scope, as in the feature file: the loading page, smooth planets, the icy comet and star names (feature 14), flying by tilt, and the sky that follows the phone.
