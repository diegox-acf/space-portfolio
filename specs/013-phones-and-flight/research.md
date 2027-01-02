# Research: Phones and flight

Phase 0 of [plan.md](./plan.md). "Tried" means: run against the site's real flight code in a throwaway script, not in the browser. Sizes are Brotli, from the last local build (2027-01-02).

## R1: One menu component, in the hero's files

**Decision**: one component in `src/universe/menu/`: a button with `aria-expanded`, and a labelled region right after it. The three screens hand in their own first entries; the rest is shared. CSS alone decides between sheet and panel, by the window's width, as for the autopilot's list. An invisible layer under the bar takes the press beside it, so that press closes the menu and nothing else.

**Why**: the landing page needs it before the solar system's files are there. It holds switches, links and buttons together, which `role="menu"` doesn't allow. Without the layer, a tap beside the menu would also pick a planet.

**Looked at**: the browser's own popover, which closes itself on Esc and on a press outside. But Esc also takes off, leaves the sky and skips a warp here, and the menu has to lie between the card and the terminal. Loading the menu on its first press saves about 2 KB and adds a wait and one more thing that can fail.

## R2: The menu with a card open

**Decision**: the card stays a dialog but is no longer `aria-modal`. Tab goes from its last control to the menu button, through the open menu, and back to the card's first. The rest of the bar stays out of the Tab order, as today.

**Why**: `aria-modal` tells a screen reader that nothing outside the card exists, and then the pause switch couldn't be reached (FR-007). Everything else behind the card is already unreachable.

**Looked at**: a second menu button inside the card. It would be on every card twice for everybody else.

## R3: Sections, and addresses that name one

**Decision**:

- The sections and the footer stay in the HTML. `display: none` hides them while `data-view` is `universe`; that also takes them out of scrolling, Tab and screen readers.
- The list of section names lives in one file. The script in `<head>` reads it, so `/#projects` is plain before the first paint and the browser scrolls there by itself.
- The start decision answers "offer" for such an address. A new action, `readHere()`, does the same later, for an address typed or followed while the universe is there: plain for now, universe off, nothing stored.

**Why**: it is how "continue in plain view" works already. After a failure or without JavaScript the sections show with no extra code.

**Looked at**: keeping the universe loaded behind the plain page, so that Back returns to a paused flight. It needs a third state between the two views; "Enter the universe" starts it again in a few seconds.

**To try first**: that the address already has its `#…` when the page changes to `/` by a link of the site. Next.js writes the address in an insertion effect, which runs before ours.

## R4: From the knob to the ship

**Decision**: the knob's direction on the screen, plus the camera's turn (none from above), is the heading the ship turns to. The numbers are those of a hold on the sky (`steer.gain`, `aim`, `wide`). How far it is pushed is the thrust **and the share of the top speed**, a new field `most` in the flight's input. The knob is moved directly in the pointer's events, without React.

**Why**: tried for eight directions from above, the ship heads within 15° after 1.6 s at most with a full push, and 1.9 s with a push of 30 % (SC-003 allows 2). Without the new field "a little" wouldn't be slow: thrust only sets how fast the ship speeds up, and after five seconds a push of 20 % flew at 13.8 units a second. With it, 2.6.

**Boost alone** flies straight ahead only from the button. With a keyboard Shift alone still does nothing, or Shift+Tab would push the ship and end an autopilot flight.

## R5: The bottom of a phone

**Decision**: the study's sizes. Joystick 124 px, 18 px from the corner; Boost and Land 76 px, 16 px from the right, Land 106 px up; the place's name in a pill above Land. What used to lie low in the middle (notes, "leaving the heliopause…", the box of Lost in space) goes above 160 px.

**Why**: upright, 124 + 76 px and the margins leave 86 px free at 320 px width. Sideways, at 568 × 320, Land ends 182 px up and the bar takes 68 px, so 70 px are free between them.

**Open until Diego's iPhone**: how close to the home bar 18 px really is in Safari. The rule is `max()` with the safe area, and the distance is a token.

## R6: Out of the black hole

**Decision**: a press of Boost calls `breakFree()` in the journey. It counts only while the ship falls, and only a press that begins then, so a Boost held from before does nothing by construction. The ship is then driven straight outward, faster and faster, and its nose turns after it. 2 units past the ring the visitor has it.

**Why**: tried with 294 presses over nine different falls, from the first moment to the last: all got out, the slowest in 1.4 s, with the nose at most 10° off. A fall lasts 3.6 s at most, so the press has to be that simple.

**Looked at**: weakening the pull while Boost is held. From deep inside it takes too long or looks as if nothing happens, and FR-019 asks for one press.

## R7: The wider way to Planet 404

**Decision**: the count starts within 20.5° and goes on within 30°. While it runs, the ship leans toward the lamp by at most 0.5 rad a second, unless the visitor turns the other way. A ship that the edge has turned back needs the old 5.7° again until the visitor steers.

**Why**: tried against the real flight code.

| | Today | 20° alone | 20° with the last rule |
|---|---|---|---|
| Course 20° off, 30 tries from different places | 0 | 30 | 30 |
| Course 25° off | 0 | 0 | 0 |
| Straight outward in 36 directions | the lamp's | the lamp's and its two neighbours | the same |
| The same, nobody steering for 40 s: how many get through, without and with Boost | 2 and 1 | 7 and 5 | 4 and 3 |

Without the last rule ships that bounce along the edge get through by chance. A knob held still up to 19° beside the lamp got through 18 of 18 times, on both sides. Steering away turns the ship 15° within 0.12 s.

## R8: What stands still

**Decision**: a second clock. Everything that moves by itself counts in `flow`, the seconds that pass unless the pause is on; everything the visitor causes keeps counting in real seconds. The choice is a small store in the universe's files, also on `<html>` for CSS.

**Why**: most parts use one `dt` for both. Stopping that would also stop craft from stepping aside at a landing. With a clock that only waits, everything goes on where it stood. Two parts need more:

- **The name and the typed line** have to be whole (FR-022), not frozen halfway. The name goes back to its beginning, which is the whole name; the typed line shows the phrase it was at.
- **The real sky** turns by a quarter of a degree a minute. It waits too, and comes up to date when the visitor turns it, where nobody sees it, or ends the pause.

**Looked at**: reusing reduced motion. It also stops the launch, landings and the ship's leaning, and it keeps the planets moving.

## R9: The engine's sound

**Decision**: one held sound in the sound file: deep noise through a low-pass filter, with the study's numbers. It goes into the same channel as the chords, which already steps back under the launch and the trap. The scene reports speed and Boost each frame through a small port of its own; the director decides when it may be heard.

**Why**: no new rules for loudness, and the scene knows nothing about sound. The port isn't in `src/state/sound.ts`, which plain pages load too, and which has 43 bytes left of its allowance.

**Open until Diego listens**: a phone's speaker hardly plays below 200 Hz, and the rumble's filter sits between 80 and 400. The study was picked that way; if it is too quiet on the site, the filter is one number.

## R10: The rocket on a phone

**Decision**: a tap on Launch hands over the middle of the button, pointing up, where a laptop hands over the pointer. The first moment is cut off at the button's upper edge, so the rocket comes out of it.

**Why**: the flight through the stars and the drawing are in the universe's files already, which phones load. Tried on 390 × 760, 360 × 640 and 844 × 390: it rises from the button, never leaves the screen, and ends at the ship.

## R11: The line of keys

**Decision**: a small component in the flight's files, plain text with the labels' ink edge. The keys it lights come from the key events the flight hears anyway. Closed is one word on the device.

**Why**: nothing here needs the scene.

## R12: Size

**Decision**: one limit for the hero's files, 280 KB, checked by `pnpm check:size`, instead of an allowance per feature. This feature may use 7 KB of the 11.5 that are free.

| | Today | Expected |
|---|---|---|
| Hero | 268.5 KB | about 274: menu and switches come over from the flight's files, pause, rocket |
| Flight | 77.3 KB | about 79: joystick and line of keys in, Settings out |
| Sound | 3.4 of 10 KB | about 3.8 |
| A plain page | 132.6 of 150 KB | about the same: two buttons less, one rule more |

**Why**: each feature had its own allowance, and the last one left 0.02 KB. One number that the build checks is easier to keep. 280 KB is what the plan of the whole site assumed, out of a budget of 1 MB.

## R13: Tests

**Decision**: the pure rules first, as unit tests: knob, break-out, way through, clock, section names. Browser tests get one helper that opens the menu and presses an entry, because about 15 files press Terminal, plain view or Camera directly today. Two fingers at once exist already (`support/touch.ts`).

**Looked at**: nothing new to install. No library is added, so there was no library documentation to look up.
