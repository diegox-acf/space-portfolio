# Explorations

Interactive study pages from the ideation phase (2026-12-16), and the mocks made for features. **The options Diego picked are the design base** ([D-048](../decisions.md)): build from their exact values. [../decisions.md](../decisions.md) and `../design/` describe them in words; the options he didn't pick stay for the record.

Open any page directly in a browser. Some load fonts (Google Fonts) or GSAP from a public CDN, so they need an internet connection. The real site self-hosts everything.

| Page | What it explored | What was picked |
|---|---|---|
| [space-mood-study.html](space-mood-study.html) | The same tiny planet in four art directions: A toy world, B cinematic, C retro poster, D neon wireframe | **C retro poster**, everywhere (D-011) |
| [space-design-drafts.html](space-design-drafts.html) | 10 annotated flat screens: loading, hero, launch, flight, planet close-up, /dev/null, /now, terminal, mobile, plain view | The journey and layout (D-010); terminal updated to T4 + VT323 |
| [space-type-and-color.html](space-type-and-color.html) | 5 font pairings × 4 palettes on hero, card and terminal; extra ideas | **Font A + palette P1**, paper grain, spark X, mission patch, riso misregistration (D-013) |
| [space-terminal-study.html](space-terminal-study.html) | Four live 70s terminals: T1 amber CRT, T2 teal phosphor, T3 teletype, T4 front-panel console | **T4** with **VT323** (D-014) |
| [space-motion-study.html](space-motion-study.html) | Buttons, links, cards, scene transitions, world hover, terminal power-on, parallax, ship cursor | B4 buttons, C1/C2 cards, S1–S4 transitions, X1 parallax, **V2 retro rocket** cursor (D-020 to D-022) |
| [site-mock.html](site-mock.html) | 2026-12-17: screens 01–08 of the drafts joined into one clickable mock of the whole site (loading → hero → launch → flight → planet, /dev/null, /now, terminal), updated with the decisions made since the drafts, with notes per screen | Draft v1, Diego refines it (D-049). Mobile (09) and plain view (10) come next |
| [ui-kit.html](ui-kit.html) | 2026-12-17: every DOM component in every state on navy and cream (buttons, links, chips, labels, keys, text field, switches, icons, cards, sheet, panels, toast), built from the drafts and the picked studies, with 13 choices (K1–K13) drawn side by side | **All recommended options + the proposals** (D-051); the base for every DOM component |
| [space-model-samples.html](space-model-samples.html) | 2026-12-17: five models from `design/world-3d.md` rendered in three.js (planet, ship, space station, black hole, observatory) with the 3-step toon ramp, ink outlines and grain; drag to turn, live triangle and draw-call counts | First pass for Diego to react to; the full model sheet comes with feature 03 |
| [space-blackhole-study.html](space-blackhole-study.html) | 2026-12-18: black holes with a clearly visible accretion disk, seen from the side, above and below (hero). **E** follows the shape of Diego's reference (NASA GSFC / J. Schnittman's edge-on visualisation: wide disk, lensed hump over the hole, smaller arc below) in the P1 bands; A–D are earlier options | **E** (D-053) |
| [space-hero-study.html](space-hero-study.html) | 2026-12-19: the feature 02 Observatory hero as one three.js scene (sky, stars, black hole E, hill and observatory, HTML name and buttons on top) with the 12 s name loop from `features/02-loading-and-hero.md` (spaghettification, flare), parallax X1, the pull zone, reduced motion, laptop and phone, and live triangle and draw-call counts. Hill **H1** silhouette with H3's door and windows (Diego's pick). Three ways the name comes back, replacing the Hawking re-form Diego didn't like: **R1** slide in, **R2** fade in (print), **R3** asteroid, all from the left | **H1** with H3's door and windows, **R3** asteroid (D-055) |

Their look is the base, not their code: the real site rebuilds the look with tokens and components.
