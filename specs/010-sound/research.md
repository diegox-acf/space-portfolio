# Research: Sound

Measured on 2026-12-29 in Chromium on Diego's laptop, with the study's code. Loudness is in decibels below the loudest possible signal.

## R1. What makes the sound

- **Decision:** Web Audio directly, with the study's two helpers: a tone that may slide, and filtered noise.
- **Rationale:** the picked background and effects are 2.3 KB (Brotli). One minute of the chords takes 0.4 s to compute, under 1 % of one processor core.
- **Alternatives:** Tone.js or Howler (larger than all our sounds; Howler plays files); rendered audio files (D-030 rules them out).

## R2. When the file is fetched

- **Decision:** its own file, fetched when the browser is idle after the universe shows, and only while the site isn't muted. A muted visitor gets it when they unmute.
- **Rationale:** the first press must be heard itself (FR-001), so the file has to be there before it. Fetching after the first view costs that view nothing.
- **Alternatives:** fetching on the first press (the press would be silent); inside the hero's files (slows the first view, also for muted visitors).
- **If the press comes first:** the output is created anyway, and sound begins when the file arrives. That one press stays silent.

## R3. The first press

- **Decision:** one listener for `click` on the document, before the button's own. If the click is on something pressable, it creates the audio output there and then.
- **Rationale:** browsers only allow it inside such an event, Safari strictly. Enter and Space on a button are clicks too. Flight keys alone don't start sound: the constitution says "first click".
- **Measured:** creating the output takes 5 to 31 ms and it runs 14 to 32 ms after the click. With the noise computed in the click, it was 70 ms, over the 50 ms allowed. So the noise is computed ahead, as plain numbers.
- **iPhone:** the output is asked to be "ambient" where the browser offers that: it mixes with the visitor's music and obeys silent mode.

## R4. Knowing what happens

- **Decision:** the director subscribes to the journey, terminal and void stores. Three things report through a port because no store knows them: a letter that is eaten, the asteroid, a key in the terminal.
- **Rationale:** features 03 to 09 already say what they do through their stores. A port that does nothing until sound is there costs a function call.
- **Alternatives:** calls in every component (many files, easy to forget one); DOM events (no types).
- **Movements:** a movement's sound is planned ahead to the length in `tokens/motion.json`. When the phase changes before that, its voice fades.

## R5. Where it can be heard

- **Decision:** only while the universe is on the screen: the hero, the flight, an open card, the sky, and the terminal over them. Scrolling down to the text below the hero counts as leaving.
- **Rationale:** the mute button is on those screens. Sound without its button in sight would break FR-003. On the landing page the button scrolls away before the picture does, so the button is what counts there, not the stage.
- **A warp** covers the button for up to 3 seconds. Esc or a click ends the warp and its sound together, and the button is there again.
- **The terminal** covers the button. `mute` as a command does the same there, and closing the terminal ends its hum.

## R6. Loudness

- **Decision:** the study's levels, one limiter at the end. On a phone (coarse pointer) the whole is 3 dB quieter.
- **Measured:** chords −28 on average, and −31 through a filter that imitates a phone's small speaker. Movement sounds −17 to −20 at their loudest, −19 to −22 on the phone. 36 sounds at once peak at −2.4: no distortion.
- **Tests:** a browser test loads the real source files and renders each sound without playing it. It holds the levels, SC-003's 6 dB and the limit. Tried: the site's own `.ts` files load in a test page without a build.
- **What this can't tell:** whether it sounds good. That is Diego's part.

## R7. Many sounds at once

- **Decision:** a shortest gap per kind (keys 45 ms, stamps 60 ms) and at most 24 effect voices; what exceeds that is left out. Held keys and pasted text clack once.
- **Rationale:** the limiter prevents distortion, but not a rattle.

## R8. Sounds the study didn't have

The study lacks the turn to the sky, and the shorter trips. The trips are the launch's whoosh shortened to 1.4 s. The turn is the card's sweep of air, slower and softer, 1.3 s in and 1 s out. Both follow E1, and Diego hears them for the first time on the preview after step 2.
