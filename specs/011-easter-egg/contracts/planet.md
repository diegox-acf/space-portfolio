# Contract: The planet, its card and the patch

## Landing

As at any place: prompt "Land on Planet 404", `E` or Land, the swoop, take-off, the sounds. The label "Planet 404" shows only outside the edge.

| # | Situation | What happens |
|---|---|---|
| P1 | Landed, address `/system` | Address, title and history stay |
| P2 | Landed by `open .planet-404` from another place's card | That card's address goes as after a take-off (feature 004, rules 4 and 5), then P1 |
| P3 | Back while landed | As from any card at `/system`'s entry: the card closes, then the way back plays |
| P4 | Reload while landed, or outside | Beside Earth |
| P5 | "Continue flight" later | The last real destination; the planet is never it |
| P6 | Plain view in the bar | The map page |
| P7 | An autopilot pick, the Observatory button, the sky | As from free flight |

## The card

| Part | Content |
|---|---|
| Kicker, title | "Planet 404", "Lost & found" |
| Lead | "Things nobody put on the CV." |
| Facts | Every off-CV fact as a list of label and text; with none, "Nobody has handed anything in yet." |
| The patch | The drawing, "Yours to keep", and two links: "SVG", "PNG", named "Download the patch as SVG" and "… as PNG" |
| The command | "One more thing: type `whoami --really` in the terminal." |
| Footer | Take off. No Next mission, no Share, no Plain view |

Opening it calls `find()`. The first time, after the card's title has been read: "Planet 404 found. Its patch is in the corner now."

## The patch in the corner

| Where | Found | Not found |
|---|---|---|
| The flight's bar, tonight's sky | "4 0 4" patch | Mission patch |
| Plain pages, loading screen, About, the link preview | Mission patch | Mission patch |

Only the picture changes. The button's name, place and action stay.

## The autopilot's list

Once found, "Planet 404" is the last entry, under "Off the map". Before that there is no trace of it in the DOM.

## The files

`/planet-404-patch.svg` and `/planet-404-patch.png` (960 px), static, not in the sitemap. The ring reads "PLANET 404 · LOST & FOUND · PLANET NINE ·".
