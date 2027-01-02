# Visitor journey

The path from first paint to reading content, with timings. Each step names the feature that builds it.

## 1 · First paint (0–0.5 s) · feature 01, 02

- The server-rendered HTML paints immediately: the full name **Diego Adrian Charca Flores** (the real `h1`, small caps above the wordmark), the **DIEGO✦** wordmark, the tagline, and a "plain view" link ([D-050](../decisions.md)).
- Nothing waits for JavaScript or 3D. If the visitor's device cannot run the universe, this page simply stays as plain view.

## 2 · Loading (≈1–3 s) · feature 02

- The **mission patch** sits in the centre inside a **12-segment progress ring**. Segments light up with real download progress.
- A **T-minus countdown** (T–03, T–02, T–01) runs underneath. It follows progress; it never fakes time.
- If loading takes longer than ~8 s, a "continue in plain view" link appears. It lasts this visit only ([D-058](../decisions.md)).

## 3 · Observatory hero · feature 02

- The camera looks up at the **black hole** above the hill. The name sits beside it.
- The black hole eats the name (spaghettification, the ✦ first), then a small **asteroid** with a comet trail flies in from the upper left and cracks open into the letters ([D-055](../decisions.md)). The name is readable about half of the loop.
- Pointer movement shifts 6 depth layers (**parallax X1**). On phones, device tilt does the same.
- A printed sign at the telescope leads to **tonight's sky** (feature 09, below).
- Buttons: **▶ Launch**, and **Continue flight** for returning visitors. The speaker and the **menu** are at the top right; the menu has the terminal, plain view, contact and the switches ([D-171](../decisions.md)).
- The picture is the whole page. To read everything as text there is plain view ([D-172](../decisions.md)).

## 4 · Launch (≈3 s, skippable) · feature 03

- The click on Launch also unlocks sound (feature 10) and, on iPhone, asks for tilt permission.
- **S1 warp:** the camera tilts up, stars stretch into streaks, and you come out beside Earth with the ship ready ([D-086](../decisions.md), [D-160](../decisions.md)).
- Skip with a click, Space or Esc. Reduced motion: a 250 ms crossfade.

## 5 · First flight · feature 03

- On a laptop a line of keys at the bottom left, until the visitor closes it ([D-174](../decisions.md)). On a phone a joystick, with a short hint the first time ([D-173](../decisions.md)).
- Three camera views, switched in the menu or with `C`; the first flight starts in the high chase ([D-073](../decisions.md)).
- The **autopilot menu** is open the first time on a laptop, then folds into its button. On a phone it starts closed ([D-173](../decisions.md)).
- A dashed ring pulses around the newest mission so people know where to go.

## 6 · Landing and reading · feature 04

- Fly close: a prompt appears (**E** on desktop, **Land** button on phones). Or pick a destination in the autopilot.
- The camera swoops into orbit (2–3 s) and the card opens: **C1 iris** out of the planet on desktop, **C2 print-run bottom sheet** on phones.
- The URL changes to that destination (for example `/projects/[slug]`).
- **Take off** or **Esc** reverses the swoop and returns to flight.

## 7 · Getting back · feature 03

- The **Observatory** button in the HUD plays the warp in reverse, back to the hero.
- The browser **Back** button returns from flight (`/system`) to the hero ([D-075](../decisions.md)); with landing (feature 04) it also moves between destinations (it takes off from the current one and flies to the previous one).

## Shared links (deep links) · feature 04

- Opening `/projects/[slug]` directly skips the hero. The plain page is readable at once; when the scene is ready it prints in over it (**S4 halftone print-in**, a ~1 s intro), then straight into that destination's close-up with the card open.
- For the rest of that visit the Observatory button leads to the hero as "Start from the beginning" ("Start" on a phone) ([D-096](../decisions.md), [D-097](../decisions.md)).
- If the visitor has already scrolled or pressed something, the plain page stays and offers "Enter the universe" ([D-091](../decisions.md)).
- Links followed while reading plain content stay plain ([D-092](../decisions.md)).
- Without WebGL, the same URL simply shows the plain page.

## Returning visitors · feature 03

- The last destination is remembered locally. The hero offers **Continue flight**, which skips the warp and flies there.

## Tonight's sky · feature 09

- The sign says "Tonight's sky over [city]". Pointed at, the telescope breathes; pressed, the visitor turns round: the black hole slides away, the observatory stays beside them, and the real sky above them fills the screen, at `/sky` ([D-138](../decisions.md), [D-140](../decisions.md)).
- They look around in every direction, turn on Diego's skills as constellations, or give their exact location. "Diegox", Esc, the observatory or Back turns them back to the black hole.

## Terminal at any time · feature 05

- "Terminal" in the menu, `>_` in every plain page's header, or Ctrl + backtick opens the console: it rises, the world dims, the CRT powers on. `ls` and `cd` look around, `cat` reads a place as text, and `open` flies there and lands ([D-100](../decisions.md), [D-103](../decisions.md)). `exit`, Esc or Back powers it off, and everything behind it is as it was ([D-104](../decisions.md)).

## Fallbacks and preferences

| Situation | What happens |
|---|---|
| No WebGL, or a very weak device | Plain view only. Same URLs, same content. |
| WebGL context lost mid-flight | Switch to plain view with a short notice; the URL is kept. |
| `prefers-reduced-motion` | Camera swoops and transitions become 250 ms fades and cuts; no parallax; still hero name with a slow glow. |
| Visitor picks plain view | **S3 poster swap** to plain pages; the choice is remembered. A "back to the universe" link swaps back. |
| Sound | Never before the first click, or the key that turns it on ([D-150](../decisions.md)). Mute is always visible and remembered. |
| Slow network or Save-Data on | Lower device tier; the universe is offered, not forced. A visitor who already chose the universe gets it, one tier lower ([D-059](../decisions.md)). |

## Mobile summary

Nearly everything works on phones. Differences:

- Tilt instead of pointer parallax (permission asked at the first tap).
- A joystick, with Boost and Land buttons ([D-173](../decisions.md)); the autopilot is one tap away.
- Cards are bottom sheets (C2).
- Terminal is only the amber screen, full height, with the DATA lamps and quick-command chips; the phone's keyboard opens only on a tap on the command line ([D-101](../decisions.md), [D-107](../decisions.md)).
- No ship cursor (touch has no pointer) and no line of keys. The first tap on a destination shows its label, the second flies there and lands ([D-089](../decisions.md)).
- Lower device tier by default: fewer stars and asteroids, no bloom.

## Journey states

```
first paint ─► loading ─► hero ─┬─► warping ─► flying ⇄ landing ⇄ landed
                                │                 │
                                │      ◄── returning (reverse warp) ◄──┘
                                ├─► sky (and back)
                                ├─► terminal (overlay, from any state)
                                └─► plain view (from any state)
deep link ─► print-in ─► landed
```
