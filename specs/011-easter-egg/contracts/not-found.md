# Contract: A wrong address

Replaces "unknown addresses" in rule 24 of [feature 004's routes.md](../../004-landing-and-cards/contracts/routes.md).

## The page

| | |
|---|---|
| Answer | Status 404, `noindex`, not in the sitemap, for every unknown address at any depth |
| Look (N1) | The words on one side, the planet large and cut off by the page. The whole flag shows under the header |
| Words | "404 · lost in space", "This address drifted out of the solar system.", links "Back to the home page" and "The map of every page" |
| Drawing | SVG in the HTML, `aria-hidden` |
| Mark | `data-lost` on the page's frame: how the gate knows |

## Opening it

| # | Situation | What happens |
|---|---|---|
| N1 | The universe may start (feature 004's rules) | Page first, then the print-in. The page wins as in rules 21 and 22: touched, or 8 s |
| N2 | It may not (plain view remembered, no WebGL2, data saver, no scripting) | The page; nothing 3D is asked for |
| N3 | Reached from a page of this site (`document.referrer`) | The page, with "Enter the universe" |
| N4 | "Enter the universe" there | Counts up on the page, then the same scene. Also when a flight is paused behind the page (N12): the ship is put beside the planet |
| N5 | The 3D fails | The page, with the usual notice |

## The scene

The ship beside the planet, facing it, in free flight. The bar as in any flight. Below, a box: "404 · lost in space", the sentence, **Autopilot home** (first in the Tab order after the flight's area) and **Plain view**. Announced once: "404, lost in space. Autopilot home, or Escape, flies back."

| # | Situation | What happens | History |
|---|---|---|---|
| N6 | **Autopilot home**, or Esc with nothing open (a menu or a printed label goes first) | The ship flies to the usual spot beside Earth and stays in free flight. On a first visit the autopilot's list and the flight's hint show there, as after a launch | Replaced by `/system` as it starts |
| N7 | The visitor steers during that flight | The ship is theirs; outside the edge the box is back | – |
| N8 | They steer back inside the edge themselves | The box goes | Replaced by `/system` |
| N9 | **Plain view** | S3 to the page at the same address; `sp:view=plain` | 0 |
| N10 | They fly up to the planet | No prompt, no card, not found (FR-021) | – |
| N11 | A pick in the autopilot, or `open` in the terminal | The ship goes there and lands; the address follows as a landing's does | +1 |
| N12 | Back to the wrong address later | The flight parks, the page shows (rule 28) | – |
| N13 | The Observatory, tonight's sky, or the terminal notice's "Open the map" | As from any flight; the ship stays where it is, so the box is there on coming back | Replaced by `/system` first, then as in any flight |

After N6 and N8 no landing or link reloads the document (research R8).

## The export

`app/lost/page.tsx` → `out/404.html`. No `lost.html`, `lost.txt` or `lost/` is left in `out/`; the build stops if `lost.html` is missing. `/lost` answers 404 like any unknown address. `/404` itself is the file's own address: the host answers it with 200, still `noindex`, as before this feature.
