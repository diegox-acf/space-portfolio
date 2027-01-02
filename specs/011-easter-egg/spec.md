# Feature Specification: Easter egg: Planet 404

**Feature Branch**: `011-easter-egg`

**Created**: 2026-12-31

**Status**: Approved by Diego on 2026-12-31

**Input**: User description: "Feature 11, Easter egg: Planet 404, from docs/features/11-easter-egg.md (docs/ is the source of truth; D-026, D-084, D-086). Tests are required."

**Source**: [docs/features/11-easter-egg.md](../../docs/features/11-easter-egg.md). If this spec disagrees with `docs/`, the doc is right. The looks are picked in [space-planet-404-study.html](../../docs/explorations/space-planet-404-study.html) ([D-151](../../docs/decisions.md)).

## What already exists

| Part | Today | Left for this feature |
|---|---|---|
| The edge of the map | A soft edge past the probes slows the ship and turns it back. On the black hole's side it offers the warp to `/dev/null` | One place where it lets the ship through |
| A wrong address | A plain page, "404 · lost in space", with links home and to the map. No picture, and the universe never starts there | The planet, drawn and in 3D |
| The terminal | `ls` ignores `-a`; `whoami` prints the name; `cd` only changes the folder ([D-103](../../docs/decisions.md)); `open` travels, `cat` reads | The hidden entry and `whoami --really` |
| Off-CV facts | Four placeholders in the content, checked, shown nowhere | The card and the terminal |

## Clarifications

### Where the feature file is older than a later decision

- `cd .planet-404` "flies there" in the feature file. Since [D-103](../../docs/decisions.md) only `open` travels, so this spec says `open .planet-404`.
- The planet is "small, slightly wonky" in the feature file. Planet Nine, if it exists, has five to eight times Earth's mass; a body that heavy pulls itself round. Diego picked a round one in the study.

### Session 2026-12-31

Diego's picks from the study ([D-151](../../docs/decisions.md)):

- Q: What marks the way through? A planet doesn't blink (D-084). → A: **L3**, a small orange lamp on the planet's flag.
- Q: What does passing through look like? → A: **G2**, the stars stretch into short lines.
- Q: What does the planet look like? → A: **P3**, a big, round, dark ice world with the flag on it.
- Q: Which patch is the collectible? → A: **B3**, "4 0 4" with the planet as the zero.
- Q: Where does it sit in the bar? → A: **H2**, it replaces the mission patch.
- Q: How does the plain 404 page look? → A: **N1**, a poster with the planet large and cut off by the page.

Diego's answers in the clarify step:

- Q: May visitors read the off-CV facts without flying there? → A: Yes. `cat .planet-404` prints them in the terminal on every page and counts as finding the planet ([D-152](../../docs/decisions.md)).
- Q: Where does the new patch replace the mission patch? → A: In the flight's bar and in tonight's sky. Plain pages, the loading screen and About keep the mission patch.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find the planet nobody has found (Priority: P1)

An explorer reads on a probe's card about "an odd signal beyond the heliopause". Out past the Kuiper belt they notice a small orange light that goes out and comes back, and fly straight at it. This time the edge doesn't turn them back: "leaving the heliopause…". Beyond it, in the dark, a planet is waiting that isn't on any list. The light was a lamp on somebody's flag. They land, and a card opens: "Lost & found", with things about Diego that aren't on his CV, a patch to keep, and a secret command. From now on that patch sits in the corner of their bar.

**Why this priority**: this is the easter egg. The rest of the feature points to it.

**Independent Test**: from Earth, fly to the edge by hand on a laptop and on a phone; try the edge elsewhere and at the lamp; land, read the card, download the patch, take off, fly home; reload and check that the patch is still in the corner, also in the sky, and that plain pages keep the mission patch.

**Acceptance Scenarios**:

1. **Given** free flight, **When** the ship reaches the edge anywhere but at the lamp, **Then** it is slowed and turned back exactly as before this feature.
2. **Given** the ship is near the lamp, **When** the visitor keeps flying straight at it for three seconds, **Then** the stars stretch more and more under the words "leaving the heliopause…", and then the edge lets the ship through and this is announced.
3. **Given** they turn away before that, **When** the ship leaves the course, **Then** the stars and the words go back, the edge is as before, and they can try again.
4. **Given** a phone, **When** they hold a finger on the lamp for the same time, **Then** the ship flies at it and gets through.
5. **Given** the ship is through, **When** they fly on, **Then** the planet is ahead, in reach within ten seconds, and offers to land like any other place.
6. **Given** they land, **When** the card opens, **Then** it shows the kicker "Planet 404", the title "Lost & found", every off-CV fact, the patch with its download, and the secret command.
7. **Given** the card was open once, **When** they look at the corner of the flight or of tonight's sky, now or on another day, **Then** the new patch is there in place of the mission patch, and still leads where it led.
8. **Given** they are landed or beyond the edge, **When** they look at the address, **Then** it is still `/system`, and Back leads where it led before.
9. **Given** the planet was found, **When** they open the autopilot, **Then** it is listed; before that it isn't.
10. **Given** they fly back inward, **When** they cross the edge, **Then** nothing holds them up.

---

### User Story 2 - Lost in space (Priority: P2)

Someone follows a broken link. Instead of a dull error they see a lonely little world and "404 · lost in space", with a way home. Where the universe runs, the page prints into the real thing: the ship beside the planet, and one press that flies home.

**Why this priority**: more visitors will see this than the planet itself, but the page already works, only without the picture.

**Independent Test**: open a made-up address on a laptop, a phone, in plain view and without scripting; use both ways home; check that the planet doesn't count as found.

**Acceptance Scenarios**:

1. **Given** any address that doesn't exist, **When** it is opened, **Then** the answer says "not found" to browsers and search engines (status 404), and the page shows the planet, "404 · lost in space" and links to the home page and the map.
2. **Given** a device that runs the universe, **When** the page has been shown and the visitor hasn't pressed or scrolled anything, **Then** the scene prints in over it, as for a shared link ([D-091](../../docs/decisions.md)), with the ship beside the planet and the buttons **Autopilot home** and **Plain view**.
3. **Given** that scene, **When** they press **Autopilot home** or Esc, **Then** the ship flies home, beside Earth, and the address is `/system`.
4. **Given** that scene, **When** they press **Plain view**, **Then** the plain page of scenario 1 is back.
5. **Given** they came by a wrong address, **When** they look around, **Then** nothing opens the "Lost & found" card, except asking for the planet by name, and the planet doesn't count as found.
6. **Given** plain view, or no scripting, **When** the page opens, **Then** it is complete, and nothing 3D is downloaded.

---

### User Story 3 - The hidden folder entry (Priority: P3)

A developer types `ls -a`, because one always does. There it is: `.planet-404`. `open .planet-404` flies there. And `whoami --really`, which said "not yet… keep exploring" before, now answers.

**Why this priority**: small, and it needs the planet to exist. It is also the way for everyone who can't fly by sight.

**Independent Test**: in the terminal over the hero, the flight and a plain page, on a laptop and a phone, run `ls`, `ls -a`, `cat`, `open` and `cd` on the hidden entry and `whoami --really`, before and after finding the planet.

**Acceptance Scenarios**:

1. **Given** the top folder, **When** they type `ls`, **Then** nothing hints at the planet; **When** they type `ls -a`, **Then** `.planet-404` is in the list.
2. **Given** any other folder, **When** they type `ls -a`, **Then** it lists what `ls` lists.
3. **Given** the universe, **When** they type `open .planet-404`, **Then** the console powers off, the ship flies there through the edge and lands, and the planet counts as found.
4. **Given** the planet hasn't been found, **When** they type `whoami --really`, **Then** it prints "not yet… keep exploring"; **Given** it has, **Then** it prints the off-CV facts.
5. **Given** `help`, Tab or the suggestions on a phone, **When** they are used before the planet is found, **Then** none of them names the planet or the secret command.
6. **Given** any page, plain ones included, and a planet nobody has found yet, **When** they type `cat .planet-404`, **Then** it prints the card's text with every fact and the secret command, and the planet counts as found.

---

### Edge Cases

**The way through**

- **The lamp and the warp to the black hole:** they lie in different directions, so the two offers never show at once.
- **Full boost, no boost, or drifting:** the three seconds count while the ship is flying at the lamp under power. A ship nobody flies never gets through.
- **The terminal, a hidden tab or the phone turned while passing:** the time stands still while the flight is paused, and for one second after the thrust has stopped ([D-157](../../docs/decisions.md)). Whoever flies on goes on where they were; after that they start again.
- **Flying on past the planet:** the ship is turned back softly there too.
- **Seen from inside the edge:** before it is found, the planet is too dark to see, only the lamp shows, it has no name, and a click or tap toward it does nothing.

**Landed**

- **The Observatory button, a reload, "Continue flight":** as from free flight. The planet is never the remembered last destination, so a reload starts beside Earth.
- **The card has no address:** it offers no Share and no Plain view link of its own. The bar's plain view leads to the map, as in free flight.
- **Found again:** the card opens as the first time; the patch stays one patch.
- **Found in the terminal, on a plain page:** the new patch is there the next time the flight or the sky shows.
- **Storage is blocked:** the planet counts as found for the visit.
- **The download is blocked or fails:** the card stays usable, and the patch is still in the corner.
- **No off-CV facts in the content:** the card says that nobody has handed anything in yet; patch and command stay. `whoami --really` and `cat .planet-404` say the same.

**The 404 page**

- **A wrong address below a real one** (`/projects/nope`): the same page.
- **A wrong address opened from inside the site:** the same page. The universe doesn't open by itself for someone who is reading plain pages ([D-092](../../docs/decisions.md)).
- **The 3D fails there:** the plain page stays, with the usual notice.
- **The planet was found before:** the 404 scene is the same, still without the card.

## Requirements *(mandatory)*

### Functional Requirements

**The way through**

- **FR-001**: At one place on the edge of the solar system, a small orange lamp MUST tell that something is there (L3, D-151). It is the lamp on the planet's flag. It MUST lie on the side of the sky where Planet Nine is predicted, away from the black hole's side, and it MUST NOT have a name, a label or an announcement.
- **FR-002**: Its rhythm MUST read 4 · 0 · 4: it goes out four times, stays dark for a long moment, goes out four times again and rests, one round in about 11 seconds. It MUST never flash more than three times per second.
- **FR-003**: Flying straight at it under power for three seconds MUST let the ship through. Everywhere else, and on any other course, the edge MUST behave as before.
- **FR-004**: While the ship flies at the lamp, the stars MUST stretch into short lines more and more (G2, D-151) and "leaving the heliopause…" MUST show; once the ship is through, this MUST be announced. The ship stays in the visitor's hands.
- **FR-005**: One probe's card, and its plain page, MUST mention "an odd signal beyond the heliopause". Nothing else on the site may give the way in away.

**The planet and its card**

- **FR-006**: The planet MUST stand in the dark beyond the edge, drawn like every other body: a big, round, dark ice world with a lost-looking flag and its lamp (P3, D-151).
- **FR-007**: It MUST be landed on like any other place: prompt, `E` or Land, take-off, and the sounds that go with them.
- **FR-008**: The card MUST show "Lost & found", every off-CV fact from the content, the patch with its download, and the command `whoami --really`.
- **FR-009**: Landing MUST NOT change the address or the browser's history, and MUST NOT change the remembered last destination.
- **FR-010**: The patch, a "Planet 404 · Lost & Found" variant of the mission patch with "4 0 4" in its centre (B3, D-151), MUST be downloadable as SVG and as PNG.

**Found**

- **FR-011**: Once the card has been open, or its text read in the terminal, the planet counts as found: this MUST be announced once, the patch MUST replace the mission patch in the corner of the flight and of tonight's sky (H2, D-151), and the autopilot MUST list the planet. The button it sits on keeps its name and what it does. Plain pages, the loading screen and About MUST keep the mission patch.
- **FR-012**: This MUST be remembered on the device only, and hold for the visit where nothing can be stored. Nothing about it may be sent anywhere.
- **FR-013**: Before that, the planet MUST NOT appear in the autopilot, the map page, the sitemap, `help`, Tab completion, the suggestions or plain `ls`. After it, still not in the map page, the sitemap or plain `ls`.

**The terminal**

- **FR-014**: `ls -a` in the top folder MUST also list `.planet-404`.
- **FR-015**: `open .planet-404` MUST fly there and land where the universe runs, also when the planet hasn't been found yet. On a plain page, which has nowhere to go, it MUST say so and name `cat .planet-404`.
- **FR-016**: `cat .planet-404` MUST print the card's text on every page and count as finding the planet (D-152). `cd .planet-404` MUST answer as for every entry that isn't a folder.
- **FR-017**: `whoami --really` MUST print the off-CV facts once the planet is found, and "not yet… keep exploring" before.

**The 404 page**

- **FR-018**: Every unknown address MUST answer with status 404 and show the same page, kept out of search engines.
- **FR-019**: Its plain version MUST show a drawing of the planet, "404 · lost in space", and links to the home page and the map, complete without scripting: a poster with the words on one side and the planet large and cut off by the page (N1, D-151).
- **FR-020**: Where the universe runs, the plain page MUST show first, and the scene print in after it under the rules for shared links, with **Autopilot home** and **Plain view**.
- **FR-021**: Coming by a wrong address MUST NOT count as finding the planet or open its card, unless the visitor asks for the planet by name.

**Everyone**

- **FR-022**: On a phone the lamp MUST be slightly larger, and holding a finger on it MUST do what flying straight at it does.
- **FR-023**: With reduced motion, passing through MUST be a fade, and the lamp MUST stay lit, inside a thin dotted ring that keeps it findable.
- **FR-024**: The card, the patch in the corner, both 404 pages and the terminal's lines MUST pass the accessibility checks and work by keyboard.
- **FR-025**: The hero's own files MUST grow by less than 1 KB and a plain page's first load by less than 0.5 KB (compressed). The world's budgets (triangles, draw calls, frame rate) hold beyond the edge.

### Key Entities

- **Planet 404**: a body beyond the edge, with a place, a look and a card, and without an address.
- **The lamp**: where the edge lets a ship through, and the rhythm that draws attention to it.
- **Off-CV fact**: a label and a text, from the content.
- **Found**: whether this device has opened the card or read its text in the terminal.
- **Collectible patch**: the variant of the mission patch, as a drawing on the site and as a file.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 36 directions around the edge, 10° apart, only the one at the lamp lets a ship through; all others turn it back.
- **SC-002**: Someone who knows where the lamp is gets from Earth to the open card in under 60 seconds, by keyboard and by finger.
- **SC-003**: Before it is found, a search of the map page, the sitemap, the autopilot, `help`, Tab and `ls` finds the planet zero times.
- **SC-004**: After it is found, the new patch is in the corner of the flight and the sky in every later visit on that device, and no request, address or log contains anything about it.
- **SC-005**: Ten different made-up addresses all answer with status 404 and show the planet, with and without scripting, in both views.
- **SC-006**: The 404 page shows its text in under 2.0 s on a mid-range phone, like every plain page.
- **SC-007**: The accessibility checks find nothing on the card and on both 404 pages, at laptop and phone size and at 400 % zoom.
- **SC-008**: Diego finds the planet by himself on the preview, on a laptop and on a phone, with nothing but the probe's hint.

## Assumptions

- The off-CV facts stay placeholders until Diego writes them (feature 12). The repository is public, so only facts meant for everyone.
- The way through isn't a secret to protect: whoever reads the code finds it.
- Exactly one hint in the content, on one of the probes.
- Where Planet Nine is predicted, how far out and how big, is looked up in the plan from the published orbit, on the site's own scales ([D-084](../../docs/decisions.md)).
- Crossing the edge uses the sounds that exist; it gets none of its own.
- Out of scope, as in the feature file: more secrets, achievements, counting who found it.
