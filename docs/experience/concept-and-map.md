# Concept and map

## Two layers, one site

| Layer | What it is | Who it serves |
|---|---|---|
| **Observatory** (landing) | A night hill with a small observatory dome. Above it hangs the **black hole**, eating the name **DIEGO✦**. Drag to look around the visitor's real night sky, where Diego's skills form constellations. | Everyone. Calm, readable, a strong first impression. |
| **Solar system** (playable) | After **▶ Launch**, a small retro-poster solar system. You fly a ship; every object holds content. Landing swoops the camera into orbit and opens a card. | Visitors who want to explore and play. |

Two more ways in, always available:

- **Terminal** (`>_`): a 70s front-panel console. Commands such as `ls`, `cd` and `open` navigate the same destinations.
- **Plain view**: the same content as ordinary HTML pages, no 3D. It is also the fallback for devices without WebGL and what search engines index.

## The map, centre outward

```
 ☀  Sun ............................ About (Diego at the centre)
 ·  Satellite ring .................. Stack
 ⌂  Space station ................... Experience: 4 docked modules = 4 roles
 ⟟  Relay beacon (beside station) ... Contact (also always in the HUD)
 ●  Planets 1–3 ..................... featured projects, newest
 ∴  Asteroid belt ................... 4 experiments (small projects)
 ●  Planets 4–6 ..................... featured projects, older
 ☁  Nebula .......................... /now: ~3 protostars, things in progress
 ◇  4 deep-space probes ............. extras (certifications, talks, open source…)
 ◉  Black hole ...................... /dev/null: abandoned projects + lessons, feed the void
 ?  Past the edge, unlisted ......... Planet 404 (easter egg)
```

## What each object holds

| Object | Content | URL | Notes |
|---|---|---|---|
| Sun | About: full name, bio, the mission patch, links | `/about` | Fly into the light to read about Diego. |
| Satellite ring | Stack, grouped by "star type": core = bright giants, regular = main sequence, occasional = dwarfs | `/stack` | A nod to Diego's infrastructure work: satellites in formation. |
| Space station | Experience as a mission log; each of the 4 roles is a docked module with a mission patch (company, dates, what shipped) | `/experience` | One destination; the card lets you step through the modules. |
| Relay beacon | Contact: email, social links | `/contact` | Clicking email plays a small "transmission" animation. Placed near the start on purpose: the most important action is never far. |
| Planets 1–6 | Featured projects | `/projects/<slug>` | Size = scope, orbit order = recency (newest closest to the sun), 0–2 moons = sub-features. |
| Asteroid belt | 4 experiments, each a named rock among plain decorative rocks | `/experiments/<slug>` | Lets the world grow without new planets. |
| Nebula | `/now`: ~3 protostars, things Diego is learning or building | `/now` | A protostar becomes a planet when shipped. |
| Deep-space probes | 4 extras (certifications, talks, open source…) | `/extras/<slug>` | Rewards exploring the outer system. |
| Black hole | `/dev/null`: 2–3 abandoned projects with lessons; feed the void; gravity trap | `/dev/null` | The same black hole as the hero, seen up close. |
| Planet 404 | A personal card with things not on the CV, a secret command, a collectible patch | none (see [11-easter-egg](../features/11-easter-egg.md)) | Not in the autopilot or `ls`. Also the site's 404 page. |

Free flight without a card is `/system`.

## Autopilot menu

Grouped so 20+ destinations never become one long list. Planet 404 is never listed.

```
About · Now · Projects ▸ 6 · Experiments ▸ 4 · Experience · Stack · Extras ▸ 4 · /dev/null · Contact
```

## Metaphor rules

- **Every object maps to real content or a real action.** Decoration (plain asteroids, background stars) only supports the poster look.
- **Size = scope, distance = recency, moons = sub-features.** Positions are derived from content (dates, scope), not placed by hand, so adding a project re-arranges the system by itself.
- **The black hole appears twice:** the hero (eats the name) and `/dev/null` (eats abandoned work and visitors' text). It is the same object at a different scale.
- **The Observatory and the system show the same stack:** constellations from the ground, satellites in space.

## Layout sketch (top view, not to scale)

```
                                   · probe
        ☁ nebula                                        · probe
                  ○ planet 6
     ○ planet 5          ∴ ∴ ∴ asteroid belt ∴ ∴
                ○ planet 3      ○ planet 2
   · probe            ⌂ station  ⟟ beacon               ◉ black hole
                 ·  · ☀ sun ·  ·    ○ planet 1
                  satellite ring
              ○ planet 4                          · probe
                                                                    ? (edge)
```

Final positions and scale are tuned in [features/03-launch-and-flight.md](../features/03-launch-and-flight.md) and [design/world-3d.md](../design/world-3d.md).
