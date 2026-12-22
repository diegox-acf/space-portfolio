# Data Model: Loading + Observatory Hero

Feature 002 adds no content. This file covers the state the site keeps, the rules that decide it, and the new tokens. Names are illustrative; the code may differ.

## View choice (stored)

| Field | Values | Where |
|---|---|---|
| `sp:view` | `plain`, `universe`, or absent | `localStorage` |

**Rules**
- **Written only by a deliberate pick:**
  - the "plain view" link (on the loading screen or in the hero) writes `plain`;
  - "Enter the universe" writes `universe`.
- **Never written by:** a failure (FR-024), "continue in plain view" (D-058), or Launch and Terminal (D-056).
- **Blocked storage:** reading or writing throws. The choice then lives in memory for the visit, with no error (feature 01 does the same for `sp:motion`).
- **Read before first paint** by the head script, so plain-view visitors never see the loading screen and the layout doesn't shift (R4).
- **Together with `sp:motion`,** these are the only two things the site stores (FR-029).

## Visit state (memory only)

| Field | Meaning | Lasts until |
|---|---|---|
| `plainThisVisit` | The visitor picked "continue in plain view" | Reload or new tab (D-058) |
| `failedThisVisit` | The universe failed in this visit | Reload, or "try again" |

After a failure, the home page doesn't start the universe again by itself during the visit, so a crash can't loop. "Try again" clears `failedThisVisit` and starts it once.

## Capability (computed per page view)

| Field | From |
|---|---|
| `webgl2` | A WebGL2 context can be created without a major performance caveat (no software rendering) |
| `gpuTier` | detect-gpu, 0–3 (self-hosted benchmarks); 0 for a known software renderer |
| `isMobile` | detect-gpu |
| `saveData`, `slow` | `navigator.connection`: `saveData`, or `effectiveType` is `slow-2g` or `2g` (R4) |
| `reducedMotion` | The device setting or `sp:motion` = `reduce` |
| `coarsePointer` | `matchMedia('(pointer: coarse)')` |

## Device tier

`high`, `medium`, `low` or `none` ([world-3d.md](../../docs/design/world-3d.md); mapping in [research.md, R4](./research.md)).

**Rules**
- **`none`:** no WebGL2 or detect-gpu tier 0. The universe isn't offered.
- **Data saver or `slow`:** one step lower, never below `low` (D-059).
- **During the visit:** it can drop one step at a time (`PerformanceMonitor`), and never rises.

| Tier | DPR cap | Stars (hero) |
|---|---|---|
| `high` | 2 | All (≈1.6k) |
| `medium` | 1.5 | All |
| `low` | 1 | ≈800 |

Bloom and lensing distortion are not used in feature 02 (R3).

## Start decision

A pure function. It decides what the site does on a page view.

| Route | Tier | Remembered | Visit | Data saver or slow | Result |
|---|---|---|---|---|---|
| any | `none` | any | any | any | **unavailable**: plain, no "Enter the universe" |
| any | not checked | `plain` | any | any | **offer** if the head script's quick WebGL2 check passes, otherwise **unavailable**. The device check doesn't run, so no universe file is fetched (FR-021) |
| not `/` | ≥ `low` | not `plain` | any | any | **offer** (until feature 04, FR-003) |
| `/` | ≥ `low` | not `plain` | `plainThisVisit` or `failedThisVisit` | any | **offer** |
| `/` | ≥ `low` | `universe` | neither | any | **start** (one tier lower when data saver or slow, D-059) |
| `/` | ≥ `low` | absent | neither | no | **start** |
| `/` | ≥ `low` | absent | neither | yes | **offer** |

"Enter the universe" always starts it, whatever the table says, as long as the tier isn't `none`. It runs the full device check first when it hasn't run yet (plain view remembered); if the tier is `none`, the visitor stays plain and the control disappears. It also writes `sp:view = universe`.

## Universe status

On `<html data-universe>`; CSS and tests read it.

**The T–00 moment (D-072):** at the first frame the countdown shows T–00 and the loading screen stamps and fades out over `duration.open`, still in `loading`; `ready` follows when it has gone, and only `ready` shows the hero (the scene, the hero's buttons and the tagline fade in together over `duration.open`). With reduced motion, or when the loading screen wasn't showing, `ready` follows the first frame at once.

```text
off ──(start)──► checking ──(tier ok)──► loading ──(first frame, then the stamp)──► ready
 ▲                  │                       │                         │
 │             (tier none)        (fail / abort / plain pick)  (fail / context lost)
 │                  ▼                       ▼                         ▼
 └──────────────── off ◄──── (plain pick) ─ failed ◄──────────────────┘
                                  │
                             (try again) ──► checking
```

- `checking` also goes to `failed` when the device-check file fails to download (a failed download, FR-024). When that happens before anything started (the start decision), the page stays plain and offers "Enter the universe" where WebGL2 exists, which checks again.
- `failed` shows the notice and "try again". The page underneath is the plain page for the same address.
- A plain-view pick from any status goes to `off`, writes `sp:view = plain`, aborts downloads and frees the scene.

## Loading progress

| Field | Meaning |
|---|---|
| `manifest` | `universe/files.json` is still being read, listed, or missing (`pnpm dev`) |
| `bytesRead`, `bytesTotal` | Streaming reads of the files in `universe/files.json` (R5) |
| `firstFrame` | The scene rendered its first frame |
| `segments` | `min(11, floor(11 × bytesRead ÷ bytesTotal))`, plus 1 when `firstFrame` → 0–12 |
| `countdown` | T–03 below ⅓, T–02 below ⅔, T–01 until `firstFrame`, then T–00 |
| `offerShown` | `plainOffer` (8 s) passed since loading began |

While the manifest is being read, nothing is lit. Without a manifest (`pnpm dev`), `segments` steps through milestones: check done = 1, code loaded = 11, first frame = 12. The ring never goes backwards.

## Name loop

| Field | Meaning |
|---|---|
| `t` | 0 – 12 s, wraps; advanced by `delta × timeScale` |
| `phase` | `whole` (0–5 s), `pull` (5–8.5 s), `gone` (8.5–9.5 s), `return` (9.5–12 s, whole again by 10.8 s) |
| per letter | State (`home`, `pulled`, `gone`, `returning`), progress 0–1, colour step (cream → sun → orange → red) |
| `timeScale` | 1 – 1.6, from the pointer's distance to the black hole inside the pull zone; smoothed |

**Rules (from the feature doc, D-055 and the study)**
- The pull order is the ✦ first, then the letters nearest the hole.
- The return pops the letters from the middle outward.
- Whole for ≥ ⅓ of each loop (about half as designed).
- The HTML letters are hidden (`visibility`) only while their drawn copy moves. The wordmark's accessible name "Diegox" never changes.

## Parallax

| Input | Range |
|---|---|
| Pointer | x, y in −1…1 across the window; 0 when it leaves |
| Tilt (phones, after permission) | gamma ÷ 25, (beta − 40) ÷ 25, clamped to −1…1 ([motion.md](../../docs/design/motion.md)) |
| Idle drift (phones without a tilt reading, and in landscape) | A slow, small loop inside the same range: 0.3 of it, 14 s across and 9 s up and down (`parallax.drift`) |

Offset per layer = −input × depth factor × max (28 px horizontal, 16 px vertical). The factors are sky 0, far stars 0.08, near stars 0.22, black hole 0.40, name 0.60, hill 1.00. The name layer is DOM; the others drive the camera nudge. Under reduced motion, every offset is 0. The drag turns the camera at most `parallax.dragYaw` (0.06 rad) each way. It starts only on open sky (the canvas or the hero's own box, never on text or a control), and not while the page is pinch-zoomed, so a zoomed page pans as usual. On iOS the tilt permission is asked on the first tap on the sky, and not under reduced motion.

## Tagline (content, D-065)

| Field | Rule |
|---|---|
| `Profile.tagline.lead` | One line, not empty (`Software developer`) |
| `Profile.tagline.phrases` | 1 to 6 items; each one line, not empty, at most 36 characters. **V12** in the content check |

- **Still line:** `lead · phrases[0]`. The plain hero, page descriptions and link previews use it.
- **Full line:** `lead · phrase · phrase · …`, every phrase. The About section shows it, on the home page and on `/about` (D-066).
- **Spoken line:** `lead: phrase, phrase, ….` Screen readers hear it in the universe hero instead of the board.

## Typed line (universe hero, D-065, D-070)

- **Place:** on its own line under the lead, which shows without the "·" (D-067): left-aligned on a laptop, centred on a phone. As wide as the longest phrase in the monospace font, so the line doesn't change width while typing; the letters shrink on narrow screens until it fits one line.
- **Turning:** a phrase stays whole for `taglineType.hold` ms; then its letters are erased from the end, `taglineType.erase` ms each; after `taglineType.pause` ms the next phrase (wrapping after the last) is typed, `taglineType.type` ms a letter plus a random 0 to `taglineType.jitter` ms. Then the next hold starts.
- **Cursor:** a `sun` block after the last letter, blinking every `taglineType.blink` ms (on, then off, no fade).
- **Paused** with the scene (hidden tab, hero off screen); it resumes where it stopped.
- **Reduced motion:** the first phrase, whole, and no cursor. A change applies at once.
- **One box:** in universe mode the tagline is sized to the lead's line plus the typed line from first paint, so the still line (while it shows) and the typed line take the same height, and the swap at `ready` moves nothing (quality.md: layout shift under 0.05).

## New tokens (`tokens/motion.json`)

| Group | Values |
|---|---|
| `heroLoop` | total 12000, readable 5000, pullEnd 8500, goneEnd 9500, rockRun 600, wholeBy 10800, plus the study's per-letter step and duration (ms) |
| `parallax` | factors sky 0, farStars 0.08, nearStars 0.22, blackHole 0.40, name 0.60, hill 1.00; maxX 28, maxY 16; tilt divisor 25, beta offset 40 |
| `plainOffer` | 8000 |
| `pull` | maxScale 1.6 and the zone size per layout (laptop 0.3, phone 0.5 of the stage width) |
| `taglineType` | hold 3000, erase 28, pause 180, type 42, jitter 30, blink 1000 (ms) (D-070; replaces `taglineFlap` of D-065) |

`pnpm tokens` regenerates the CSS and TypeScript. The existing test that fails on stale generated files covers them.
