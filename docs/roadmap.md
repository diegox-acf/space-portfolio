# Roadmap

Build order, milestones and scope tiers. Each feature file in `features/` becomes one Spec Kit spec, numbered the same way (`features/03-launch-and-flight.md` → `specs/003-launch-and-flight/`).

## Tiers

| Tier | Meaning |
|---|---|
| **must** | v1 is not v1 without it |
| **should** | planned for v1; first to cut if time runs out |
| **could** | only if time allows |

## Features in build order

| # | Feature | Tier | Depends on | Why this position |
|---|---|---|---|---|
| 01 | [Plain view + foundation](features/01-plain-view.md) | must | – | Sets up the app, tokens, content and deploy. Every later feature enhances these pages. A readable site ships on day one. |
| 02 | [Loading + Observatory hero](features/02-loading-and-hero.md) | must | 01 | The first impression and the first 3D scene. Proves the style pipeline (toon, outlines, grain). |
| 03 | [Launch + flight](features/03-launch-and-flight.md) | must | 02 | The playable layer: warp, solar system, ship, autopilot, HUD. |
| 04 | [Real solar system, landing + cards](features/04-landing-and-cards.md) | must | 03 | Replaces the made-up system with the real one (D-084, D-088), then turns it into a portfolio: every destination opens its content and has a URL. |
| 05 | [Terminal](features/05-terminal.md) | must | 04 | One of the three memorable moments; also a second way to navigate. |
| 06 | [/dev/null](features/06-dev-null.md) | should | 03, 04 | Reuses the hero black hole; adds graveyard, feed the void, gravity trap. |
| 07 | [/now comet](features/07-now-comet.md) | should | 03, 04 | Small, self-contained destination. |
| 08 | [Ship cursor](features/08-ship-cursor.md) | should | 02 (hero), 04 (reticle hand-off) | DOM-only; can be built any time after 04. |
| 09 | [Real-time sky](features/09-real-time-sky.md) | should | 02, 04 (addresses), 05 (terminal) | A second screen at the Observatory: the visitor's real sky at `/sky` ([D-138](decisions.md)). |
| 10 | [Sound](features/10-sound.md) | could | 02–05 | Adds sounds to moments that already exist. |
| 11 | [Easter egg: Planet 404](features/11-easter-egg.md) | should | 03, 04, 05 | Needs the world edge, landing and the terminal. |
| 13 | [Phones and flight](features/13-phones-and-flight.md) | must | 03–11 | From Diego's own test of the whole site: one menu instead of many buttons on a phone, a joystick, a wider way to Planet 404, a way out of the black hole. |
| 14 | First impression and space (feature file to come) | should | 02, 04, 07, 09 | From the same test: a loading page of its own, smooth planets, an icy comet, star names. |
| 12 | [Real content + launch](features/12-launch.md) | must | 01–05, plus the 06–11 that are in v1 | Always last, so it is built after 13 and 14 and keeps its number: older specs point to it. Real content, final checks, domain, README. |

## Milestones

| Milestone | Features | Result | Rough estimate |
|---|---|---|---|
| **M1 Readable** | 01 | A complete, fast, accessible content site on Vercel | 2–3 days |
| **M2 First impression** | 02 | The Observatory hero with the black hole eating the name | 3–4 days |
| **M3 Flyable** | 03, 04 | Launch, fly the real solar system, land, read; URLs per destination | 6–8 days |
| **M4 Dev toys** | 05, 06, 08 | Terminal, /dev/null, ship cursor | 4–6 days |
| **M5 Living sky** | 07, 09 | /now comet, the real night sky | 3–4 days |
| **M6 Polish + launch** | 10, 11, 13, 14, 12 | Sound, Planet 404, Diego's polish round, real content, final checks, public launch | 3–5 days, plus the polish round |

Estimates are guesses for a solo developer working with Claude; total roughly 4–6 weeks. Re-estimate after M2, when the 3D style pipeline is proven.

## Cut lines

- **If behind after M3:** ship M1–M3 + 05 (terminal) + 12 (launch) as v1. Move 06–11 to v1.1 in that order.
- **Never cut:** plain view, reduced-motion paths, keyboard access, the budgets in [engineering/quality.md](engineering/quality.md).
- **Cut inside features first:** each feature file marks its own optional parts.

## Before public launch

Everything needed to go public is [feature 12](features/12-launch.md). Diego can collect the real content at any time before it.
