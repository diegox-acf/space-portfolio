# Concept and map

## Two layers, one site

| Layer | What it is | Who it serves |
|---|---|---|
| **Observatory** (landing) | A night hill with a small observatory dome. Above it hangs the **black hole**, eating the name **DIEGO✦**. A sign at the telescope leads to **tonight's sky**, a screen of its own with the visitor's real night sky, where Diego's skills form constellations ([D-138](../decisions.md)). The hill is a cartoon; the sky is right. | Everyone. Calm, readable, a strong first impression. |
| **Solar system** (playable) | After **▶ Launch**, the real solar system in the retro-poster style ([D-084](../decisions.md)). You fly a ship from Earth; Diego's work lives on real bodies, and his projects are space missions. Landing swoops the camera into orbit and opens a card. | Visitors who want to explore and play. |

Two more ways in, always available:

- **Terminal** (`>_`): a 70s front-panel console. Commands such as `ls`, `cat` and `open` list, read and visit the same destinations.
- **Plain view**: the same content as ordinary HTML pages, no 3D. It is also the fallback for devices without WebGL and what search engines index.

## The map, centre outward

```
 ☀  Sun ............................ About (Diego at the centre)
 ●  Mercury, Venus .................. project missions
 ◍  Earth (home, where the flight starts) ... Contact
      ⌂  Space station, low orbit ... Experience: 5 docked modules = 5 roles
      ·  Six satellites ............. Stack, one per category
      ◐  The Moon ................... a project mission (the newest goes nearest home)
 ●  Mars ............................ a project mission
 ∴  Main asteroid belt .............. 4 experiments (named asteroids)
 ●  Jupiter, Saturn ................. project missions
 ○  Uranus, Neptune ................. scenery (missions 7 and 8 if they come)
 ∴  Kuiper belt, Pluto .............. scenery (Pluto is a dwarf planet)
 ◇  4 probes leaving the system ..... extras (certifications, talks, open source…)
 ☄  A comet passing through ......... /now
 ?  Past the edge, never found ...... Planet 404, which is Planet Nine (easter egg)
 ◉  Far beyond, toward the galactic centre ... the black hole: /dev/null
```

## What each object holds

| Object | Content | URL | Notes |
|---|---|---|---|
| The Observatory's telescope | Tonight's real sky where the visitor is, and the stack as constellations | `/sky` | Not in the solar system: from the flight, the way there is the way back to the hill ([D-138](../decisions.md)). |
| Sun | About: full name, bio, the mission patch, links | `/about` | Fly into the light to read about Diego. |
| Earth | Contact: email, social links | `/contact` | Home: the flight starts beside it, so the most important action is never far. Clicking email plays a small "transmission" animation. |
| Space station | Experience as a mission log; each of the 5 roles is a docked module with a mission patch (company, dates, what shipped) | `/experience` | Low Earth orbit at 51.6°, like the ISS. One destination; the card steps through the modules. |
| Six satellites | Stack, one satellite per category; the card groups every tool by "star type" (core = bright giants, regular = main sequence, occasional = dwarfs) and category | `/stack` | Two in each of three planes at 55°, like Galileo's navigation satellites. A nod to Diego's infrastructure work. |
| Missions (6) | Featured projects | `/projects/<slug>` | The newest goes nearest home: the Moon, Venus, Mars, Mercury, Jupiter, Saturn. Scope sets the craft: S flyby, M and L orbiter (L on a gas giant: an orbiter with an entry probe) ([D-161](../decisions.md)). Sub-features are the craft's instruments. |
| Main asteroid belt | 4 experiments, each a named asteroid among plain rocks | `/experiments/<slug>` | Lets the work grow without new missions. |
| Probes | 4 extras (certifications, talks, open source…) | `/extras/<slug>` | Leaving the system past the Kuiper belt, like the Voyagers. Rewards exploring the outer system. |
| Comet | `/now`: the things Diego is learning or building right now | `/now` | The hero's asteroid, passing through on a long ellipse with its trail pointing away from the sun. It flies alone; the items are on its card ([D-123](../decisions.md), [D-125](../decisions.md)). |
| Black hole | `/dev/null`: 2–3 abandoned projects with lessons; feed the void; gravity trap | `/dev/null` | The same black hole as the hero. Drawn far beyond the system in the real direction of the galactic centre: a cartoon allowance ([D-086](../decisions.md)). |
| Planet 404 (Planet Nine) | A personal card with things not on the CV, a secret command, a collectible patch | none (see [11-easter-egg](../features/11-easter-egg.md)) | The planet astronomers predict but have never found. Not in the autopilot until it is found, and never in plain `ls`. Also the site's 404 page. |
| Uranus, Neptune, Pluto, the Kuiper belt | Scenery | – | A short note on click; not in the autopilot. Pluto's label says that it is a dwarf planet ([D-162](../decisions.md)). |

Free flight without a card is `/system`.

## Autopilot menu

Grouped so 20+ destinations never become one long list. Scenery is never listed, and Planet 404 only once it is found ([D-151](../decisions.md), [D-155](../decisions.md)).

```
About · Now · Projects ▸ 6 · Experiments ▸ 4 · Experience · Stack · Extras ▸ 4 · /dev/null · Contact · Tonight's sky
```

## Metaphor rules

- **Real astronomy first** ([D-084](../decisions.md)). Every body, orbit, moon and tilt is real. Distances, sizes and the clocks are bent only so the system can be flown, and the bends are stated in [design/world-3d.md](../design/world-3d.md). When something doesn't fit real astronomy, ask Diego before building it. The hero is a cartoon and exempt.
- **Every object maps to real content or a real action.** Decoration (plain asteroids, background stars, the scenery planets) only supports the poster look.
- **Newest nearest home, scope = craft, sub-features = instruments.** Missions are placed from content (dates, scope), not by hand, so adding a project re-arranges them by itself.
- **Positions are today's.** Planets start where they really are on the visit's date, and Earth's day and night follow the real time ([D-085](../decisions.md)).
- **The black hole appears twice:** the hero (eats the name) and `/dev/null` (eats abandoned work and visitors' text). It is the same object at a different scale.
- **The Observatory and the system show the same stack:** constellations from the ground, satellites in space.

## Layout sketch (top view, log scale, positions change with the date)

```
                                                        ◇ probes, leaving
                     ○ Neptune
        ∴ Kuiper belt ∴                    ☄ comet, falling in
                                ○ Uranus
             ● Saturn
                         ∴ ∴ main belt ∴ ∴
     ● Jupiter                 ● Mars
                      ● Venus          ◍ Earth · ◐ Moon · ⌂ · satellites
                           ☀ sun   ● Mercury
                                                              ? (past the edge)
   ◉ black hole, far beyond (toward the galactic centre)
```

The scale rules, the clocks and the budgets are in [design/world-3d.md](../design/world-3d.md); the reference render is [explorations/space-real-system-study.html](../explorations/space-real-system-study.html).
