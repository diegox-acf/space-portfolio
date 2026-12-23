# Contract: Hero and Loading Screen DOM

What the hero, the loading screen and the notice expose. CSS, tests and screen readers rely on it. Class names may differ; the attributes, roles, names and order may not.

## State attributes on `<html>`

| Attribute | Values | Set by |
|---|---|---|
| `data-js` | present | Head script (feature 01) |
| `data-motion` | `reduce` or absent | Head script and the motion switch (feature 01) |
| `data-view` | `plain` or `universe` | Head script (provisional, before paint), then the mode store |
| `data-universe` | `off`, `checking`, `loading`, `ready`, `failed` | The mode store ([data-model.md](../data-model.md)) |

## Home page, universe mode

```text
<a href="#main">Skip to content</a>          first focusable, as in feature 01
<header>                                      hidden while data-view=universe on "/" (D-057)
<main id="main">
  <section class="hero" data-phase="whole|pull|gone|return" aria-labelledby="hero-name">
    <h1 id="hero-name">Diego Adrian Charca Flores</h1>       small caps, above the wordmark
    <p role="img" aria-label="Diegox">DIEGO✦</p>             letters aria-hidden
    <p class="tagline">…</p>                    still line, spoken line and typed line (below, D-065, D-070)
    <div class="hero-actions">
      <button>▶ Launch</button>                 scrolls to #projects, focus to its heading (D-057)
      <button>Continue flight</button>          feature 003, FR-032: only when a remembered destination still exists
      <a href="/system">&gt;_ Terminal</a>      S3 to the map page (D-056)
      <button>plain view</button>               writes sp:view=plain, S3
    </div>
    loading screen (below)
  </section>
  …the same sections as plain view, starting with #about…   (D-057)
</main>
<footer>                                      as in feature 01, with the motion switch
universe layer (root layout): canvases, all aria-hidden="true"
live region (root layout): role="status"
```

- **One `h1`:** the full name, the same element plain view uses. The wordmark's accessible name is "Diegox"; its letters are `aria-hidden`.
- **Tab order inside the hero:** Launch, Continue flight (when shown, feature 003), Terminal, plain view. Every control is at least 44 px, and the focus ring is the feature 01 ring.
- **On phones,** the actions are full width at the bottom of the stage. With Continue flight they are four rows, so on screens up to 43rem tall they sit in the page flow under the tagline instead. The black hole sits above the name.
- **On short screens** (under 37.5 rem tall: a laptop at 200 % zoom, a phone on its side), the actions and the loading screen's links follow the tagline in the page flow instead of sitting at a fixed height, so nothing covers the name (WCAG 1.4.4, 1.4.10). The hero grows past the screen if it must.

## Tagline (D-065, D-070)

```text
<p class="tagline">
  <span class="tagline-still">Software developer · [first phrase]</span>
  <span class="tagline-spoken">Software developer: [phrase], [phrase], ….</span>
  <span class="tagline-type" aria-hidden="true"></span>       filled by the universe
</p>
```

| State | Still line | Spoken line | Typed line |
|---|---|---|---|
| Plain view, or the universe not ready yet | Shown | `display: none` | `display: none` |
| Universe ready (`data-universe="ready"`) | `display: none` | Visually hidden, read by screen readers | Shown: the lead, then the typed phrase and cursor on its own line |

- **The typed line** is drawn by the universe chunk into the empty container, so plain pages get no new script. It shows the lead "Software developer" (no "·") on one line and the typed phrase with its cursor on the next, left-aligned on a laptop and centred on a phone (D-067, D-070). The phrase is in `.tagline-type-text`, the cursor in `.tagline-type-cursor`.
- **On a 320 px phone** the typed line stays one line inside the screen: its letters shrink to fit.
- **Tests read** `.tagline-type-text` to check the current phrase.
- **One box:** in universe mode `.tagline` keeps the height of the lead's line plus the typed line from first paint, whichever part shows, so the swap at `ready` moves nothing.

## About line (D-066)

```text
<p class="about-tagline"><span class="about-tagline-lead">Software developer</span> · [phrase] · [phrase] · …</p>
```

- Under the bio in the About section: the home page's short form and the `/about` page's full form.
- Page text in every mode, with JavaScript off too; screen readers read it as written.

## Layers (z order, lowest first)

| z | Layer | Notes |
|---|---|---|
| 0 | WebGL canvas | Sky, stars, black hole, hill and observatory, rock. `aria-hidden` |
| 1 | Trail canvas | The asteroid's comet trail, behind the name. `aria-hidden` |
| 2 | Name block | The HTML `h1`, wordmark and tagline. Moves with parallax depth 0.60 |
| 3 | Ink canvas | Letters while they move (pull, return) and the impact ring and shards. `aria-hidden`, `pointer-events: none` |
| 4 | Actions | Launch, Terminal, plain view |

The hero section creates no stacking context, so these interleave (R9). The page grain overlay (feature 01) stays above everything.

## `data-phase` and the HTML letters

| `data-phase` | HTML letters |
|---|---|
| `whole` | All visible |
| `pull` | A letter is hidden (`visibility: hidden`) from the moment its drawn copy starts to move |
| `gone` | All hidden |
| `return` | Each letter shows again when its drawn copy lands |

The accessible name stays "Diegox" throughout. Screen readers never hear the animation. Under reduced motion, `data-phase` stays `whole`.

## Loading screen

Inside the hero stage, around the name. It never covers it.

```text
<div class="loading" data-countdown="T–03|T–02|T–01|T–00">
  mission patch (feature 01 component, aria-hidden)
  <div role="progressbar" aria-label="Loading the universe"
       aria-valuemin="0" aria-valuemax="12" aria-valuenow="0…12"
       aria-valuetext="T–02, 5 of 12 stages">        12 segments
  <p aria-hidden="true">T–02</p>                    countdown, poster type
  <button>plain view</button>                        from the start; remembered
  <button hidden>continue in plain view</button>     shown after plainOffer (8 s); this visit only (D-058)
</div>
```

- It shows while `data-universe` is `checking` or `loading`.
- At T–00 the patch stamps (`arrive`, `open`) and the loading screen fades out over 550 ms, while `data-universe` is still `loading`. Then `data-universe` becomes `ready` and the scene, the hero's buttons and the tagline fade in together over 550 ms (D-072). Neither shows over the other. Under reduced motion there's no stamp: `ready` follows the first frame and the hero arrives with the 250 ms fade.

## Plain pages (every route, including the home page in plain mode)

- The header gains **Enter the universe** (a button) when the start decision is not "unavailable". It appears at phone and laptop size.
- It writes `sp:view=universe`, plays S3 and opens the hero on `/`.
- While the capability check runs, the control is absent. It never appears and then disappears for a device that can't run the universe.

## Failure notice

```text
<div role="alert">
  <p>The universe stopped. You're in plain view.</p>      wording may change; meaning may not
  <button>try again</button>
</div>
```

- It shows when `data-universe=failed`. The address stays the same, and the plain page for that address is underneath.
- "Try again" sets `data-universe=checking` and runs the loading screen again. The loading screen lives in the home page's hero, so on another page "try again" opens `/` first. Focus moves to the hero `h1`.
- It is drawn as a toast (components.md › Toast) but sits in the page flow at the top, before the header, so it never covers a control (WCAG 2.4.11).

## Live region announcements

| Event | Message (meaning) | Focus moves to |
|---|---|---|
| Switch to plain view | "Plain view on" | The page's `h1` |
| Switch to the universe | "Universe on" | The hero `h1` |
| Launch (stand-in) | none | The Projects section heading |
| Failure | (the notice itself is an alert) | stays |
| "Try again" | none (the loading screen's progressbar takes over) | The hero `h1` |
| The 8 s offer appears | "Still loading. You can continue in plain view." (polite status) | stays |
| The loading screen's buttons leave with focus on one (T–00 or a plain pick) | none | The hero `h1` |
