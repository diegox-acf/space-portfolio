# Research: /dev/null

Phase 0 of [plan.md](./plan.md). Each entry says what was decided, why, and what was turned down. "Study" is [space-dev-null-study.html](../../docs/explorations/space-dev-null-study.html). Values marked "study" were measured or picked there. "Not tried yet" is said where it applies.

## R1 · One scene, two areas

**Decision:** the black hole's surroundings are a second **area** of the System scene, not a scene of their own. The journey store holds `area: 'system' | 'void'`. Flight, cameras, ranges, the autopilot and the labels always work in the area's own coordinates: the sun at 0,0,0 in `system`, the black hole at 0,0,0 in `void`.

**How:** everything that belongs to the sky (sun with its light, planets, orbits, craft, belts, the black hole) hangs in one group. In `void` that group moves by minus the black hole's place, so the hole lands on the ship's plane and the solar system hangs 300 units away in its true direction. Ship, exhaust, autopilot path and stars stay outside the group.

**Why:** the ship, the cameras, the HUD, the card, the address rules and the frame driver are the same in both. A second scene would copy all of that, load again at every trip, and break "one scene at a time" (constitution IV). Small numbers near the hole also keep the picture steady, which 300 units with a tilted plane wouldn't.

**The hole's size:** 5.2 units (its radius) from the solar system, 4 beside it, both from the study. The two are never in one frame: the warp is between them.

**Turned down:** flying 300 units through the real coordinates (the hole is 28.7 units below the ship's plane, D-079 keeps the ship on it); a scene of its own.

## R2 · The trip uses the warp's own driver

**Decision:** two more directions for the launch warp: `far` (to the hole) and `home`. Same clock, painter, skip and reduced-motion crossfade. 2,000 ms in all: 1,550 + the usual 450 of the flash (study, W1). At the swap point the store changes `area`; no scene is unmounted, so there is nothing to wait for.

**A flight between areas:** the autopilot target stays set the whole way. The scene sees that the target is in the other area, turns the ship toward the way out for 0.9 s (study) with a low camera behind it, and asks for the warp. After the reveal the target is in the ship's area, and the normal autopilot flight and landing follow. One target change during the warp is enough to go somewhere else.

**Time from pick to card:** 0.9 turn + 1.55 streaks + 2.0 autopilot + 1.6 swoop = about 6 s, and about 4.6 s when the warp is skipped. SC-001 allows 8 and 5.

**Turned down:** a phase of its own for the trip (every rule that says "while warping" would need it too).

## R3 · What the address does

**Decision:** a trip changes no address by itself. It reuses feature 004's rule "the address waits while the ship is on its way to a place" (rules 3 and 12). What differs from the launch:

| During the trip's warp | Then |
|---|---|
| The Observatory button, or Back to `/` | The warp skips; the return to the hero plays after the reveal |
| Back or Forward to a place | The target changes; the ship goes there after the reveal, by another warp if needed |
| Back to `/system` | The target is dropped; free flight where the warp leads |
| Another page | Parked after the reveal (rule 16) |

The same table holds while S2 plays. The launch's own steps (`/system` pushed at the swap, parked when the address isn't `/system`) run only for the launch.

## R4 · Arriving, resting, and the autopilot

- **Out of the warp** the ship stands 42 units from the hole, on the solar system's side, 0.2 rad off the straight line, facing the hole (study: 34; 42 lets a hand-flown ship see the hole first and the prompt after).
- **For the ranges and the autopilot** the hole counts as a body of 18.4 units, so feature 003's formula (`radius × 1.5 + 1.6`) stops the ship at 29.2 (study: r ≈ 29). The prompt shows within 36.
- **The autopilot never enters the danger zone** without a new rule: its end is always on the ship's own side of the hole, so the whole curve stays at least as far out as the nearer of its two ends. A test flies 100 of them from every direction (SC-006). While it turns the ship toward the way home, the ship is kept outside the zone.
- **Way back:** beside Earth, at the usual start (D-097).

## R5 · The trap

**Decision:** pure logic with the study's numbers. The zone begins at 24 (the disk ends at 16.8). Inside, controls count for nothing; the ship brakes at once (`v × e^(−14t)`), and is pulled by `2.5 + 26 k^2.5` units a second (k: 0 at the zone's edge, 1 at the hole), a third of it sideways. Caught at 4.6. **Measured on the study page:** 3.1 to 3.6 s from any entry speed, also when fighting it.

- **Only thrust carries a ship in.** A ship that coasts, or was left alone, stops at the zone's edge.
- **The fall belongs to the store** (`falling`), so the HUD can warn, and the prompt can go; the numbers stay in the scene.
- **A pick ends it** because an autopilot flight replaces the ship's motion, as everywhere. In the zone too, it leaves on the ship's own side.
- **S2 is a phase** (`trapped`), drawn on the warp's canvas by a third user of that slot: 650 ms closing on the hole, 700 ms with the words, 700 ms opening on the ship beside Earth: 2.05 s, under SC-007's 3. Reduced motion: 125 ms fade, the words, 125 ms fade.
- **Nothing is written:** not the address, not `sp:last`.

## R6 · Words, meals and one ink canvas

**Decision:** the stream and the fed texts are drawn on `universe-ink`, the 2D canvas over the 3D that the hero already uses for its letters. It was hidden in the System; it shows while the ship is beside the hole. The fall into the disk (`planFall`, `alongFall`) moves out of the hero's file into a shared pure module, so both use the same path.

- **Order and timing are pure:** which line comes next, when, on which side, at which height; how a text is cut into the signs people read (`Intl.Segmenter`, with a plain split where a browser lacks it); the noodle's path and speed; whether there is room for a fourth.
- **Drawn text is never announced.** The card's own message is.
- **No canvas text is ever read back,** and texts are drawn with `fillText`, so nothing can be run as code.

**Turned down:** letters as 3D meshes (a font and a mesh per letter); DOM elements (up to 180 of them moving, over a canvas, with layout).

## R7 · The feed field and where its text lives

**Decision:** one client component for both places. The card hands the text to a small store in memory (`meals`, at most 3); the scene draws what is in it and removes each when it is gone. The plain page plays its own effect in the field and uses no store.

- **It is rendered after hydration only,** so without JavaScript there is no field (FR-014).
- **Never sent:** no `action`, no `name`, `autoComplete="off"`, `autoCorrect`, `autoCapitalize` and `spellCheck` off. Enhanced spell checkers send text to a server, so that one matters for privacy, not only for looks.
- **60 characters:** counted as signs people read, cut in the component; `maxLength` alone counts code units and would cut an emoji in half.
- **Enter held down:** key repeats are ignored.
- **Phones:** after a text the field is blurred, which closes the keyboard; on a laptop the focus stays (K1). "Phone" is the coarse pointer, as everywhere.
- **The keyboard and the sheet:** the browser's visible area (`visualViewport`) tells how much the keyboard covers; the sheet moves up by it, as the terminal does.

**Not tried yet:** a real phone's keyboard. SC-012 is Diego's check.

## R8 · The black hole model

**Decision:** one model, from the hero's file, used in both scenes. It gains `bend`: how far its far half stands up. Seen from the side it is the hero's; seen from above, the far half lies flat again (study). In the hero `bend` is always 1, so the hero doesn't change. In the System the disk lies on the flight plane, as in the study.

**Draw calls:** 3 objects, as the placeholder. Triangles: +4,800.

**Beside the hole** the small bodies nobody can see from 300 units away are hidden (craft, satellites, station, belts, the comet); the sun, the planets and their orbits stay.

## R9 · The terminal's effect

**Decision:** a new show next to `plot` and `panic`. The command prints its two lines as today; the drawing is a temporary block between them, 61 × 13 characters (39 × 11 on a narrow screen), 3.4 s and then it folds up (study, C2). A key, a tap, a command, closing or a hidden tab ends it at once, and `[ok] 0 bytes kept` is there.

The drawing is `aria-hidden`. The message line is printed once, after it.

## R10 · What must not grow

- **Bundle:** the world's chunk gains about 8 KB, the terminal under 2 KB (35.3 of 60 KB now), the plain `/dev/null` page its field, about 2 KB. No other plain page changes.
- **Memory:** the trip creates no GPU objects. The words reuse one array of letters per slot. The browser test counts geometries, textures and programs after one trip and after ten (SC-011).
