# 13 · Phones and flight

**Tier:** must · **Depends on:** 03–11 · **Milestone:** M6 Polish + launch

## Goal

Make the three screens of the universe (landing page, flight, tonight's sky) calm and easy to use, above all on a phone. One menu takes the place of many buttons, a joystick flies the ship, and the two places where visitors got stuck, the black hole and the way to Planet 404, give them a fair chance. It comes from Diego's own test of the whole site on 2027-01-02.

The picked looks are in [space-phone-study.html](../explorations/space-phone-study.html): M1 H2 J1 T1 B1 A1 S1 N1 K2 L2.

## User stories

- As a visitor on a phone, I see the picture, not a row of buttons, and find everything else in one menu.
- As a visitor on a phone, I fly the ship with my left thumb and boost or land with my right.
- As a visitor on a laptop, I can look up the keys at any time, and put them away for good.
- As a visitor who flew too close to the black hole, I can fight my way out.
- As an explorer, I get through to Planet 404 when I fly at its lamp, without aiming like a marksman.
- As a visitor with sound on, I hear the ship's engine follow what I do.
- As a visitor who is bothered by things that move, I can make them stand still.

## Behaviour

**One menu** ([D-171](../decisions.md))
- A round burger button at the top right of all three screens, on a phone and on a laptop, beside the speaker. On a phone it opens a `cream` sheet from the bottom, like the autopilot's (M1); on a laptop a panel under the button (L2).
- What stays outside it:

| Screen | Stays in sight |
|---|---|
| Landing page | Launch and Continue flight, side by side on a phone (H2); the sign to tonight's sky; speaker; menu |
| Flight | The patch ("Diegox"), Autopilot, speaker, menu; Land near a place. On a phone also the joystick and Boost; on a laptop the line of keys |
| Tonight's sky | The patch ("Diegox"), speaker, menu; on the hill the caption, a location icon and the compass (S1) |

- What is in it:

| Entry | Landing page | Flight | Sky |
|---|---|---|---|
| Look around: four arrows | – | – | yes |
| Constellations, Skills (switches) | – | – | yes |
| Camera, with the name of the view | – | yes | – |
| Terminal, Plain view | yes | yes | yes |
| Contact | yes | – | – |
| Keyboard shortcuts (switch), where there is a mouse | – | yes | – |
| Always reduce motion, Pause moving details (switches) | yes | yes | yes |
| Ship cursor (switch), where there is a mouse | yes | yes | yes |
| Map, Colophon (small links) | yes | – | – |

- The `···` Settings menu and its sound switch go: the speaker is always beside the menu. Every key keeps working.
- With a card open the menu opens above the card, and the keyboard reaches it too: Tab goes on from the card to the menu button, and closing the menu leads back ([D-180](../decisions.md)). Its Camera is switched off there.

**The landing page is only the picture** ([D-172](../decisions.md))
- In the 3D view the text sections below the hero and the footer are gone. Plain view keeps all of it, and so do search engines and visitors without JavaScript.
- An address with a section (`/#projects`, and `/projects`, `/experiments` and `/extras`, which lead there) opens the plain home page at that section, without changing the remembered view. The universe is unloaded then, so a paused flight is over ([D-181](../decisions.md)).

**The joystick** ([D-173](../decisions.md))
- Where the main pointer is a finger: a ring with a round knob at the bottom left, always in the same place (J1). Boost is at the bottom right, held; Land appears above it near a place, with the place's name (B1). Autopilot stays at the top beside the patch (A1).
- **Push where you want to go** (T1): the ship turns to where the knob points on the screen and flies there. It means the same in all three camera views. The further it is pushed, the harder the engine works. Boost alone flies straight ahead.
- It replaces holding a finger on the sky. Tapping places works as before: the first tap says what it is, the second flies there.
- The autopilot's list no longer opens by itself on a phone's first flight, for it would cover the joystick. A short hint says "Steer with the joystick, or tap Autopilot". On a laptop the list still opens.

**The keys on a laptop** ([D-174](../decisions.md))
- One line of plain words at the bottom left, without a box: the keys in `sun`, what they do in `cream`, with the thin ink edge of the planets' names (K2). W A S D fly · Shift boost · F autopilot · E land · C camera · M sound, and a small ✕. A key that is pressed turns `orange`.
- It stays until the visitor closes it, and then stays closed on later visits. The menu brings it back. It replaces the first flight's hint on a laptop.

**Out of the black hole** ([D-175](../decisions.md))
- While the ship falls, **pressing Boost** turns it round and pulls it out, from anywhere, until the iris closes. One press is enough, nobody has to hold it. The red warning says "Press Boost to break free". Without it the ship falls as before.
- A Boost that was already held when the pull began doesn't count: let go and press again. So whoever rushes in still sees the fall.

**The way to Planet 404** ([D-176](../decisions.md))
- Flying within **20°** of the lamp now counts, and the ship is turned gently toward it, so the three seconds are easy to keep. Steering away always wins. After the edge has turned the ship back, it needs a closer aim until somebody steers, so nobody gets through by bouncing ([D-182](../decisions.md)).
- Everything else stays: the distance, the dark, the 4 · 0 · 4, the single hint.

**The engine** ([D-177](../decisions.md))
- A deep, soft rumble, as heard from inside the hull (N1). It follows the ship's speed and is stronger with Boost; at rest it is silent. The speaker button mutes it with everything else.

**Pause moving details** ([D-178](../decisions.md))
- Everything that moves by itself stands still: the name being eaten (it stands whole), the typed line (one whole phrase), the black hole's disk, planets and craft, the comet, the drifting words, the twinkling stars. What the visitor causes still moves: flying, landing, turning the sky, opening a card. Planet 404's lamp stays lit in its dotted ring, as with reduced motion, so it can still be found.
- The stars' real movement waits too, and catches up when the visitor turns the sky ([D-183](../decisions.md)).
- It is remembered on the device, and it can be switched with a card open too.

**The rocket on a phone** ([D-179](../decisions.md))
- A tap on Launch lets the rocket rise out of the button. It flies ahead through the stars and becomes the ship, as the visitor's own rocket does on a laptop.

## Acceptance criteria

- [ ] On a 360 × 640 phone each screen's bar takes one row, and everything that was in the bars is in the menu or in sight.
- [ ] The menu works by touch, mouse and keyboard, closes with Esc, and gives the focus back.
- [ ] In the 3D view nothing can be scrolled to below the hero; the section addresses show their section in plain text.
- [ ] The joystick, Boost and Land work at the same time with two thumbs, in all three camera views.
- [ ] The line of keys never covers the land prompt, and stays closed once closed.
- [ ] A fresh press of Boost frees the ship anywhere in the pull; without it the ship still falls.
- [ ] Every course within 20° of the lamp gets through; the rest of the edge turns the ship back.
- [ ] The engine follows the speed, is silent at rest and when muted, and never clips with the music.
- [ ] With the pause switch on, nothing on the three screens moves by itself.
- [ ] The budgets in [quality.md](../engineering/quality.md) hold.

## Mobile

This feature is mostly about it. Not there on a phone: the line of keys and the ship cursor's switch (no keyboard, no pointer).

## Reduced motion

The menu and its sheet appear without sliding. Launch is the crossfade, without the rocket. The joystick, the engine and the guidance to the lamp are the same. Breaking out of the black hole is the same movement without the stretch.

## Out of scope

The loading page, smooth planets, an icy comet and star names (feature 14). A joystick for left-handed visitors. Flying by tilting the phone. The sky that follows the phone ([later.md](../later.md)).

## Open questions

None left. Answered in [D-171](../decisions.md) to [D-184](../decisions.md).
