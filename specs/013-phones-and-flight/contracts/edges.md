# Contract: The black hole and the lamp

## Out of the pull

| # | When | Then |
|---|---|---|
| ED1 | The ship falls and a press of Boost begins: Shift down (not repeated) or a finger on the button | `breakFree()` |
| ED2 | Boost was down when the fall began | Nothing, until it is let go and pressed again |
| ED3 | Breaking | The ship goes straight outward, 60 units a second faster each second, 24 at most, and turns its nose outward. The controls count for nothing. The stretch goes as on an autopilot flight; with reduced motion there is none |
| ED4 | 2 units past the ring | `broke()`: the visitor has the ship, with its speed |
| ED5 | Every press from the first to the last moment of a fall | ED4 within 2 s |
| ED6 | The iris has begun | A press changes nothing |
| ED7 | Terminal, hidden tab | Falling and breaking stand still. A new press counts afterwards |
| ED8 | Autopilot during either | It has the ship, as today |
| ED9 | Back into the pull | A new fall: ED1 and ED2 from the start |

**Words**: the warning is "Too close! Press Boost to break free", shown and announced. It goes at ED1, and the trap's sound fades. After ED4: "Free again.", announced only. The note after the iris stays.

## The lamp

Replaces W1 and W2 of [feature 011's way through](../../011-easter-egg/contracts/way-through.md); everything else there stays.

| # | When | Then |
|---|---|---|
| ED10 | As W1, but heading within 20.5° of the lamp | The count starts |
| ED11 | It runs, and the ship is within 30° | It goes on |
| ED12 | It runs | The heading leans toward the lamp, at most 0.5 rad a second |
| ED13 | The visitor turns away from the lamp, by key, knob or hold | No leaning in that frame |
| ED14 | The edge has turned the ship, and nobody has steered since | ED10 with 5.7° |
| ED15 | The autopilot flies | None of this |
