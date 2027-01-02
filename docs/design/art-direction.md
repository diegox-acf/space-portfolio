# Art direction

## The look in one line

**A 1970s screen-printed space poster you can fly through:** flat colour, cel shading, ink outlines, paper grain and a little misregistration. One style everywhere: hero, world, cards, terminal, plain view.

References: `explorations/space-mood-study.html` (mood C), `space-type-and-color.html` (font A + P1), `space-design-drafts.html`.

## Rules

1. **Limited palette.** Only P1 tokens (15 colours, [D-051](../decisions.md)). No gradients except the sky (navy → horizon) and the black hole disk bands.
2. **Flat shading in 3 steps.** Shadow, mid, light: no smooth gradients on objects.
3. **Ink outlines** on every object and card (ink colour, consistent weight).
4. **Paper, not glass.** No blur, no glassmorphism, no glossy highlights, no neon glow (the terminal's screen is the one exception, [D-109](../decisions.md)). Bloom only on the high tier and only on the sun and black-hole disk.
5. **Print texture** over everything: paper grain always; halftone dots for shading, haze and exhaust.
6. **Misregistration is an accent,** not a default: hover states and the black-hole tug only.

## Palette P1 · Poster night

Source of truth: `tokens/palette.json` (feature 01). These values come from the type-and-colour study.

| Token | Hex | Use |
|---|---|---|
| `sky` | `#141c38` | Space background: hero, universe, terminal surroundings, and the plain view pages ([D-052](../decisions.md)) |
| `horizon` | `#2f3f6e` | Sky gradient bottom, secondary panels |
| `hill` | `#0a0e1f` | Observatory hill, deepest shadows |
| `cream` | `#f3e6c8` | Paper: plain view pages, cards, wordmark on navy, stars, text on dark |
| `ink` | `#141a2e` | Outlines, text on paper |
| `void` | `#05060c` | Black hole, terminal bezel shadow |
| `orange` | `#f08a3c` | Primary accent: Launch, autopilot path, skill constellation lines |
| `sun` | `#ffd27a` | Secondary accent: kicker, focus ring, highlights, sun, protostars |
| `red` | `#d9483b` | Hot accent: wordmark offset shadow, fins, alerts, riso layer |
| `teal` | `#3fb8b0` | Cool accent: windows, riso layer, info mark |
| `orangeInk` | `#9a4310` | Orange for text on cream |
| `redInk` | `#a3301f` | Red for text on cream |
| `tealInk` | `#1d6f69` | Teal for text on cream |
| `paper` | `#fff7e6` | Lighter paper on cream: chips, text fields, tab panels ([D-051](../decisions.md)) |
| `muted` | `#57545f` | Secondary text on cream and paper: dates, meta, help (6.0:1 on cream, 6.9:1 on paper) |

**Contrast:** text pairs used in the study pass WCAG AA (cream on sky, ink on cream, the `*Ink` colours on cream, sun on sky). Use the plain accents (`orange`, `red`, `teal`) for text only on dark backgrounds at large sizes; use the `*Ink` variants on cream. A token test checks every text pair in CI (see [engineering/quality.md](../engineering/quality.md)).

## Typography

**Font A, the system UI stack** (zero download):

| Role | Stack | Style |
|---|---|---|
| Display (wordmark, headings) | `system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` | Weight 800–900, uppercase for the wordmark, tight tracking; wordmark has a 4 px × 4 px `red` offset shadow |
| Body | same stack | 400 / 600, comfortable line height (1.5) |
| UI mono (labels, chips, code, HUD) | `ui-monospace, Consolas, "SF Mono", Menlo, monospace` | 400 / 600, small caps feel via letter spacing |
| Terminal screen | **VT323** (self-hosted, SIL Open Font License) | Loaded only when the terminal opens |

Note: on Mac the system stack becomes SF Pro and on Android Roboto. Accepted for now; a look-alike web font (e.g. Selawik) is in [later.md](../later.md).

**Text sizes** ([D-051](../decisions.md), from `explorations/ui-kit.html`):

| Role | Size | Style |
|---|---|---|
| Wordmark DIEGO✦ | 116 px laptop, 64 px phone | 800, cream, 4 px red offset |
| Full name (hero `h1`) | 15 px | 600, small caps, `sun`, letter spacing .26em |
| Page title | 32 px | 800, tight tracking |
| Card title | 26 px (22 px in the phone sheet) | 800 |
| Tagline | 21 px | 400 |
| Body | 16 px | 400 / 700, line height 1.5 |
| Card body | 15 px | 400 |
| Small (meta, help, dates) | 14 px | 400, `muted` on paper |
| Chip | 13 px | 700 |
| Label caps (kickers, section labels) | 12 px | 800, uppercase, letter spacing .12em, `orangeInk` on paper |
| Text field | 16 px mono | Never below 16 px, so iPhones don't zoom |

## Signature elements

**Spark X (✦).** The X of "Diegox" is a four-point star. It is the letter the black hole eats first; it appears as a bullet, a loading tick, the Launch button's orbiting moon, and in the favicon.

**Mission patch.** A round embroidered-style badge: the ring reads **"DIEGO ADRIAN CHARCA FLORES"** over the top and **"EST. [YEAR]"** below, with a spark on each side; the centre has the black hole, a few stars and a banner with **DIEGOX** ([D-166](../decisions.md)). Uses:
- centre of the loading screen (inside the 12-segment ring);
- favicon (simplified) and Open Graph / link-preview image;
- header of the About (sun) card and plain view header;
- the terminal `patch` command (ASCII);
- a "Planet 404 · Lost & Found" variant as the easter-egg collectible: "4 0 4" with the planet as the zero ([D-151](../decisions.md)).

**Paper grain.** A fine noise overlay on every screen (DOM: an SVG/PNG noise layer with `mix-blend-mode`; 3D: the same page overlay covers the canvas until a feature adds the post-processing pass, [D-060](../decisions.md)). Subtle: it should be felt, not seen.

**Halftone.** Dots for 3D shading transitions, the ship exhaust, the S4 print-in transition.

**Riso misregistration.** Two ink layers (`red` and `teal`) offset by 2–3 px: B4 button hover, link hover, and the letter at the moment the black hole tugs it.

## 3D look (summary)

Toon material with a 3-step ramp from palette colours, inverted-hull ink outlines, flat lighting from the sun, paper grain over everything (the page overlay in feature 02; one grain + halftone post pass once a feature needs halftone). Details in [world-3d.md](world-3d.md).

## Don'ts

- No neon wireframe (dropped with mood D), no photoreal textures, no glass, no drop-shadow blur (use hard offset shadows).
- No colours outside P1; no extra fonts beyond VT323 in the terminal. **One exception:** the terminal's screen and lamps have their own ambers, a soft glow and scan lines ([D-109](../decisions.md)). They live in `tokens/terminal.json` and are used nowhere else.
- No decorative motion that carries no meaning (see [motion.md](motion.md)).
