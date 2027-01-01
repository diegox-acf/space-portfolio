# Contract: The way through

Numbers are tokens ([data-model.md](../data-model.md) › Tokens). "Lamp" is its place on the flight plane, the planet's centre.

## The count

| # | When | Then |
|---|---|---|
| W1 | In free flight in the solar system, no autopilot, between 88 and 100 units from the sun, at most 40 aside of the line from the sun to the lamp, thrust on and moving forward, heading within 0.1 rad of the lamp | The count starts |
| W2 | It runs, and the ship is past 88 units, under power, within 0.3 rad | It goes on, also past 100 |
| W3 | It leaves the course (0.3 rad, or back within 88 units) | The count is 0 again, the words go, the usual edge applies from there |
| W3a | Only the thrust stops | The count stands still and the edge keeps holding for 1 s; with thrust again it goes on, after that W3 (D-157) |
| W4 | The flight is paused (terminal, hidden tab, card, parked) | The time stands still. A pause lets go of the held keys, so W3a follows it. Turning a phone pauses nothing: it can end the finger's hold, which is W3a too |
| W5 | It reaches 3 s and the ship is past 100 units | `passed()`: the edge lets go |

A ship that the edge is already turning (past 100 units without a count) can't start one.

## The ship

| While | Edge | Top speed |
|---|---|---|
| Counting | Doesn't turn or stop it | Falls from its own maximum at 96 units to 1.5 at 103 |
| The 2.4 s after | The lane | 4 |
| Outside | A lane from the edge to the planet: soft from 46 units aside at the edge and 22 around the planet, hard 5 further; no edge moves the ship (D-159) | As always |
| Within 100 units of the sun again | The usual one | As always; `inside()` |

The visitor steers all the time. An autopilot flight to the planet, or home from it, ignores the edges as every autopilot flight does; it calls `passed()` and `inside()` where it crosses 100 units.

## What shows

| | Usual | Reduced motion |
|---|---|---|
| The lamp | 4 · 0 · 4, 7.5 px (9 px on a phone), from 70 units on, whole at 85 | Lit, in a thin dotted ring |
| The lamp outside the picture (any camera; the usual one looks down) | From 70 units out, while it lies ahead: at the picture's border, in its direction (D-154) | The same, lit, in its ring |
| Counting | "leaving the heliopause…" after 0.3 s, with nine dots that fill (four, one ring, four); the stars stretch more and more | The words and the dots |
| Through | The lines fall back over 2.4 s, only the lamp leads on; the planet comes out of the dark between 80 and 60 units from it (D-159) | The picture fades to the night colour and back, 250 ms in all (motion.md) |
| By autopilot | The same 2.4 s and the words, without the count | The fade |

- **Announced**: "Leaving the heliopause", once each time the ship gets through. The dots are `aria-hidden`.
- **Never**: a label, a prompt, a cursor change or an announcement for the lamp itself (FR-001).
- **Sound**: none of its own.

## Phone

Holding a finger on the lamp steers at it with thrust, as a hold on any point of the sky does today. W1 to W5 then apply unchanged.
