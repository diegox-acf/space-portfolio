# Contract: Moments

Lengths are names in `tokens/motion.json`. "Early end" is what fades the sound within 100 ms.

| Moment | Starts when | Length | Early end |
|---|---|---|---|
| `press` | A click on a button, link, switch or anything else pressable on the screen | short | – |
| `launch` | `phase` becomes `warping`, `direction` `out` | `duration.warp`, loudest at `warp.flash` | The phase changes before that |
| `trip` | The same with `back`, `far` or `home` | `duration.warpReturn` | The same |
| `turn` | `phase` becomes `turning`, or `turn` changes direction | `sky.turnIn`, `sky.turnOut` | The other direction starts, or the phase changes |
| `land` | `phase` becomes `landing`; the thump at `landing.shipGone` of `duration.land` | short | `takingOff` before the thump: no thump |
| `cardOpen` | `phase` becomes `landed` | short | – |
| `cardClose` | `phase` leaves `landed` for `takingOff` | short | – |
| `switch` | The terminal becomes `open`, and when it becomes `closing` | short | – |
| `hum` | The terminal becomes `open` | held | It becomes `closing` or `closed` |
| `key` | The console reports a key that isn't a repeat | short | – |
| `zip` | A letter enters the last part of its fall (its last colour step) during the sounding round, so the zip ends at the hole; a text fed to the void is eaten | short | – |
| `asteroid` | The loop reaches the rock's start during the sounding round; the crack at the impact | short | The hero is left |
| `trap` | `falling` becomes true | held; grows for 2.6 s, then stays | `falling` becomes false without `trapped` |
| `collected` | `phase` becomes `trapped`; heard when the picture has closed (`trap.close`) | short | – |

**Rules**

- A press that starts a movement is heard as both: the stamp, then the movement. The study's launch had the stamp built in; here it comes from `press`.
- A crossfade (reduced motion, Continue flight, arriving by address) has no whoosh: `launch`, `trip` and `turn` become a breath of air of `duration.reduced`, 6 dB softer. The trap's rumble is 6 dB softer too.
- Take-off without a card, and parking the flight for a plain page, are silent.
- The port: `hear(name)` from `src/state/sound.ts`. It does nothing until the director listens, and never throws.

**Loudness** (offline render, laptop; ± 3 dB in the tests)

| Sound | Loudest 50 ms |
|---|---|
| Chords | −28 on average |
| `launch` · `trap` · `land` | −19 · −18 · −17 |
| `press` · `cardOpen` · `cardClose` · `zip` · `switch` | −25 · −25 · −28 · −29 · −28 |
| `asteroid` | −22 |
| `key` | −37 |
| Everything at once | Peak below −1 |
