# Contract: The address `/sky`

Adds to [feature 04's rules](../../004-landing-and-cards/contracts/routes.md); their numbers go on here with K. Everything not named here stays as it is.

| # | Situation | What happens | History |
|---|---|---|---|
| K1 | **The sign or the observatory** on the landing page | The turn; `/sky` is added when it ends | +1 |
| K2 | **Esc or "Diegox"** during that turn | It turns back; the address was never changed | 0 |
| K3 | **"Diegox", the observatory or Esc** in the sky | `back()` when the entry behind `/sky` is the hero, else `push('/')`. The turn plays once the address is `/` | −1 or +1 |
| K4 | **Back to `/`** | As K3, by the browser | – |
| K5 | **Forward from the landing page** to `/sky` | The plain page, with "Enter the universe" on offer (rule 29) | – |
| K6 | **`/sky` opened directly**, may start | Its page at once; then S4 prints the sky over it. The page wins as in rules 21 and 22 | – |
| K7 | **`/sky` opened directly**, may not start | Its page; nothing 3D is downloaded | – |
| K8 | **"Enter the universe"** on `/sky` | As rule 25, ending in the sky | – |
| K9 | **Plain view** in the sky's bar | S3 to the page at `/sky`; `sp:view=plain` | 0 |
| K10 | **A link to `/sky`** on a plain page | The plain page (rule 28) | +1 |
| K11 | **"Tonight's sky" in the autopilot** | `push('/sky')`, then the usual return, which ends in the sky | +1 |
| K12 | **Back from there** | `/system`, as going back there from the landing page today | – |
| K13 | **Another page opened from the sky** | S3 to that page; the sky ends. Back shows the plain page at `/sky` (K5) | +1 |
| K14 | **The sky's files fail** | `/sky` is added if it isn't the address, and its page shows with the message | +1 or 0 |
| K15 | **Several quick presses** | Only the last address counts (rule 11). A page opened in the middle of a turn ends it | – |
| K20 | **Back or Forward to `/sky`** while the flight shows | As K11 without a new entry: a card closes first, a trip between the areas ends first, then the usual return, which ends in the sky. With a page showing (the flight is paused): the plain page at `/sky` | – |

**`open` in the terminal** ([overlay.md](../../005-terminal/contracts/overlay.md)), for `/sky`:

| # | Over | Prints | Then |
|---|---|---|---|
| K16 | The hero | `› OPENING /sky` | K1 |
| K17 | The flight, or an open card | `› AUTOPILOT ENGAGED` | K11; a card closes first |
| K18 | The sky | `› YOU ARE HERE` | Closes |
| K19 | A plain page | `› OPENING /sky` | The plain page |

And from the sky to another place: `open /about` does what it does over the hero (O13). `/system` is then added after `/sky`, so the Observatory button in the flight pushes `/`, and Back is K20.

**Page:** title "Tonight's sky", canonical `/sky`, in `sitemap.xml` and on the map page. It has the same header, footer and "Enter the universe" as a destination's page. `/sky` isn't a destination: it isn't in "Continue flight", the missions or the land prompt.

**Never in the address:** the place, the time or the direction.

## Tests

`tests/unit/address.test.ts` and `tests/unit/journey-store.test.ts` (K1 to K4, K11, K15, K20 as tables), `tests/e2e/sky-routes.spec.ts` (K1 to K20, at laptop and phone size).
