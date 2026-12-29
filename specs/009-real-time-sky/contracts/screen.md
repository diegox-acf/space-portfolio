# Contract: The way in and the sky's screen

## The sign on the landing page

```html
<div class="sky-sign-slot">                        <!-- in the page's HTML, empty -->
  <a class="sky-sign" href="/sky">Tonight's sky <span>over Madrid →</span></a>
  <svg class="sky-sign-line" aria-hidden="true">…</svg>
  <span class="sky-dome" aria-hidden="true"></span>  <!-- the observatory's area, for mouse and touch -->
</div>
```

- It shows once the universe is ready, as Launch does, and not in plain view. In the Tab order it comes after the hero's buttons.
- **Pointed at or focused** (the sign, or the observatory with a mouse): the observatory lights up, the sign gets brighter, the tube breathes, and the sky's files start to load. Leaving settles the tube. Focus counts only while it is visible, so coming back with the mouse or a finger leaves the tube at rest.
- **The line** ends at the telescope and follows it when the depth effect moves the hill.
- **On a short phone** the hero's text reaches down to the telescope. The sign then stands just under the text, or, where the buttons leave no room for it, above the name and without its line (FR-004). The observatory can still be pressed. Zoomed in, in a very low window, the text comes first too, and the sign may lie over the black hole.
- **Pressed:** the turn. While the files load, the sign reads "Loading the sky", which is also announced, and has `aria-busy="true"`; a second press changes nothing.
- **After "use my location"** it reads "over your location →".
- A click with Ctrl, Cmd, Shift or the middle button is the browser's.

## The turn

| Moment | On screen |
|---|---|
| Start | The page goes to its top and stops scrolling. Nothing jumps sideways when the scrollbar goes |
| While it runs | The black hole, the made-up sky, the name, the tagline and the buttons slide left; the real sky comes from the right; the hill, the dome, the mast and the dish stand still, and the depth effect fades out (D-145). The bar is there from the start; the strip isn't yet |
| End, going in | The strip shows, the focus is on the sky (or stays in the bar, if the visitor already went there), "Tonight's sky from Madrid" is announced |
| End, going back | The name's loop goes on, the focus is on the sign, "Observatory" is announced |

- Esc or "Diegox" in the middle turns back from there.
- Reduced motion: a 250 ms fade, nothing slides.
- The terminal can't be opened while it runs, as during a warp.

## The screen

```html
<div class="sky-hud">
  <header class="flight-bar">Diegox · >_ Terminal · plain view</header>
  <div id="sky-area" class="sky-area" tabindex="0" role="group" aria-label="Tonight's sky" aria-describedby="sky-help"></div>
  <span class="sky-dome" aria-hidden="true"></span>      <!-- the observatory, for mouse and touch -->
  <section class="sky-strip" aria-label="Sky controls">
    <p class="sky-caption">Tonight's sky from Madrid <small>The sun is up; showing tonight at 22:00</small></p>
    <button>use my location</button>
    <div role="group" aria-label="Look around">← [compass] → ↑ ↓</div>
    <label>…Constellations…</label> <label>…Skills…</label>
    <ul class="sr-only" aria-label="Skills in the sky">…</ul>  <!-- while Skills is on -->
  </section>
  <div class="sr-only">what is up tonight, as on the plain page</div>
</div>
```

| Input | Does |
|---|---|
| Drag, swipe | Turns and looks up; the sky follows the hand, and glides on a little when it is let go |
| Arrow keys on the sky, arrow buttons | One step: 30° sideways, 20° up or down |
| Esc, "Diegox", the observatory | Back to the hill. A press on the observatory that moves is a drag |
| Ctrl + backtick, `>_` | The terminal; the sky holds still behind it |
| Two fingers | The browser's own zoom |

- **After a button or a key** the new direction is announced: "Facing south-east, looking halfway up". Dragging announces it once, when it rests.
- **At the top** the up button stays pressable and announces "This is the top of the sky".
- **Compass:** a drawing, `aria-hidden`; the direction is in the announcement and in the group's description.
- **The switches** are two checkboxes. Turning one on turns the other off, and both states are read.
- **The strip** is one row on a laptop and three on a phone, each control at least 44 px on touch. It lies on the hill's colour, so its contrast doesn't depend on the sky.
- **Looking up:** the hill sinks, the strip gets an `orange` edge once the hill is behind it, and nothing in it moves. On the way back to the hill the view looks down again during the turn.
- **Names on arrival:** they show after the turn and fade. With reduced motion there is no turn, so none show until the visitor looks around (SC-010).
- **At 400 % zoom** the strip may take several rows; the sky keeps at least a third of the window, and the strip never reaches the top bar. What doesn't fit scrolls inside the strip. In a window that low there is no room for names in the picture; "plain view" has them all as text.
- **The pointer** is the rocket. A mouse resting on a figure shows that figure's name.

## What is drawn, from back to front

1. The sky's gradient, as on the landing page.
2. Figure lines, stars, planets, the Moon, skill figures, names (2D canvas).
3. The hill with the observatory (3D canvas).
4. The bar and the strip (HTML).

- **Names** keep clear of each other, the observatory, the bar and the strip. The brightest things get their place first; a name without room is left out until the view turns.
- **The Moon's lit side** points to the sun along the sky, so it is right from every place on Earth.
- **Nothing below the horizon** is drawn.
- **Held still:** with the terminal open, the tab hidden, or reduced motion and no change. Reduced motion shows the sky of the moment it was opened and moves on only when the visitor does something.

## "use my location"

| Answer | Caption | Message |
|---|---|---|
| Allowed | "Tonight's sky from your location" | –. Another press asks for the position again |
| Refused | unchanged | "No location, so this stays the sky over Madrid" |
| Blocked earlier | unchanged | "Your browser blocks the location for this site" |
| Not found, or 15 s without a position | unchanged | "Your location couldn't be found" |
| Not answered yet | unchanged | The button reads "waiting for your browser" (`aria-busy`). After 15 s a press asks again |

The view keeps its direction when the place changes, unless the visitor's half of the world changes: then it opens anew.

The button is an underlined text button: under the caption on a laptop, beside it on a phone. The message shows below it and is a live region; when the location was allowed, a screen reader hears the new caption there. A message is gone the next time the strip or the page opens.

## When something fails

- **The sky's files:** the address becomes `/sky` and its plain page shows, with "The sky couldn't be drawn" and "try again". The landing page keeps working; the rest of the universe isn't stopped.
- **An error while drawing:** as any error in the universe (feature 02): plain view, with the notice.
