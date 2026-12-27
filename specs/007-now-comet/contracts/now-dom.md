# Contract: Card, stamp and message

## The card's first line

```html
<p class="kicker" id="land-now-updated">Comet · now · updated <time datetime="2026-12-17">2026-12-17</time></p>
<h2 class="card-title" aria-describedby="land-now-updated">Passing through</h2>
```

The title takes the focus, so it is described by the first line: the date is still heard. A placeholder date is plain text, as everywhere. No separate date line. The plain page keeps "Updated [date]" in its lead, the terminal in its heading. With no items: feature 01's empty note on the card and the page.

## The stamp

```html
<div class="card-head">
  <div>…title and meta…</div>
  <p class="card-stamp">From /now <time datetime="2025-06">2025-06</time></p>
</div>
```

- After the title and the meta line in the reading order; no `aria-hidden`, no label of its own.
- Letters `orangeInk`, frame `red`, capitals by style only, turned by −7°, with room around it for the turn. It stands beside the title or, without room, under it.
- `card-head` exists only on a project with a stamp. Every other card keeps its markup.
- **Terminal:** the dim line `From /now 2025-06` under the heading.
- Forced colours: frame and letters take the system's colours.

## The message

```html
<p class="news-note" aria-hidden="true">New mission: … was on /now last time you were here.</p>
```

- Ink on cream with a 3 px ink frame and a hard shadow, at the top under the bar, at most 88 % of the width; it wraps. It takes no pointer events and no focus.
- Announced once through the live region.
- Slides in from 14 px above with the arrive easing; with reduced motion it is just there.
- **Shows when** the ship flies freely and nothing else speaks or covers it, for 2 s without a break: no target, card, prompt, menu, terminal, hint, note or warning, and the tab is visible.
- **Stays** 8 s of visible time. Covered earlier, it steps back and shows the rest afterwards, also after a trip back to the hero. Covered after 6 s, it is over: a rest of a moment would only flash.
- **Never** stops the flight, changes the address or moves the focus.

## What is stored

`sp:now`: a JSON list of slugs from `content/now.ts`. Written when `/now` is read, when the project is read and when the message appears, by the rules in the [data model](../data-model.md). An empty list removes the key. Nothing is sent. Home page names don't count as read.

## Tests

- **Unit:** `news()` for every mix of seen, shipped, removed and told items; broken and blocked storage; `shippedFrom()` with none, one and two items.
- **Component:** first line; stamp present and absent; plain pages' calls; the message's wait, stay, step back and single announcement.
- **Browser:** `now-comet.spec.ts`: quickstart 10 to 20.
