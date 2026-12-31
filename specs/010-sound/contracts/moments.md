# Contract: Moments

Lengths are names in `tokens/motion.json`. "Early end" is what fades the sound within 100 ms.

| Moment | Starts when | Length | Early end |
|---|---|---|---|
| `press` | A click on a button, link or switch on the screen, or on something in the picture that answers it (a place the ship flies to, the observatory). Not inside the terminal, and not when it mutes | short | – |
| `launch` | A `warp` begins with `direction` `out` | `duration.warp`, loudest at the flash (`duration.warpFlash` before the end) | It is skipped, or the phase changes before the flash |
| `trip` | A `warp` begins with `back` (phase `returning`), `far` or `home` | `duration.warpReturn` for `back`, `duration.trip` for the others, loudest at the flash | The same |
| `turn` | `phase` becomes `turning`, or `turn` changes direction | `sky.turnIn`, `sky.turnOut` | The other direction starts, or the phase changes |
| `land` | `phase` becomes `landing`; the thump at `landing.shipGone` of `duration.land`, at once with reduced motion | short | `takingOff` before the thump: no thump |
| `cardOpen` | `phase` becomes `landed`, from `landing` or `printing`. Back from a page the card is simply there | short | – |
| `cardClose` | `phase` leaves `landed` for `takingOff` | short | – |
| `switch` | The terminal becomes `open`, and when it becomes `closing` | short | – |
| `hum` | The terminal becomes `open` | held | It becomes `closing` or `closed` |
| `key` | The console reports a key that isn't a repeat, or a press on one of its buttons, names and links. Not for Shift and the like alone, nor for a shortcut such as Ctrl+V. OFF and Esc are only their `switch` | short | – |
| `zip` | A letter enters the last part of its fall (its last colour step) during the sounding round, so the zip ends at the hole; a text fed to the void is eaten, in flight or in the terminal. One that a trip takes away isn't eaten | short | – |
| `asteroid` | The loop reaches the rock's start during the sounding round | short | The hero is left |
| `crack` | The rock hits, during the sounding round. A moment of its own: pointing near the black hole speeds the loop up | short | – |
| `trap` | `falling` becomes true | held; grows for 2.6 s, then stays. It waits while the terminal is open over it, for nothing moves then | `falling` becomes false without `trapped` |
| `collected` | The words stand on the closed picture (`named` in the void store) | short | – |

**Rules**

- A press that starts a movement is heard as both: the stamp, then the movement. The study's launch had the stamp built in; here it comes from `press`.
- **The flash** is where the store hears that a warp is over (`revealed`), `duration.warpFlash` before its end. A phase that changes then is no early end: the sound fades out by itself with the flash. While a warp waits for a slow scene, its stars flow on in silence.
- **A crossfade** (reduced motion, Continue flight) has no whoosh: `launch`, `trip` and, with reduced motion, `turn` become one soft breath of air of `duration.reduced`. The trap's rumble is 6 dB softer with reduced motion, and as long as the fall.
- Take-off without a card, and parking the flight for a plain page, are silent.
- **The first click:** besides buttons and links, a click on the flight's or the sky's picture counts as one on something pressable. It only stamps if something answers.
- **The port:** `hear(name)` from `src/state/sound.ts`, for what no store knows: `press` in the picture, `key`, `zip`, `asteroid`, `crack`, and two that aren't sounds: `skip`, a warp was skipped, and `arrived`, the landing page is here again. It does nothing until the director listens, and never throws.

**Loudness** (offline render, laptop, a second after the output starts; ± 3 dB in the tests). On a phone the whole is 3 dB quieter.

| Sound | Loudest 50 ms |
|---|---|
| Chords · `hum` | −29 · −23 on average |
| `launch` · `trip` · `trap` · `land` | −19 · −19 · −17 · −13 |
| `turn` · the breath of air | −27 · −28 |
| `press` · `switch` · `key` | −17 · −20 · −27 |
| `cardOpen` · `cardClose` | −25 · −25 |
| `zip` · `asteroid` · `crack` · `collected` | −22 · −26 · −21 · −21 |
| Everything at once | Peak below −1 |
