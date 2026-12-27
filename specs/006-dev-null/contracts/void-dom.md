# Contract: The hole, its card, the words and the field

## The black hole

- One model for the hero and the System. Its disk lies on the flight plane; `bend` follows how steeply the camera looks down (1 up to 0.22, 0 from 0.62 on, of the view's cosine with the disk's normal).
- From the solar system: hole radius 5.2, in the direction of D-086. Beside it: 4. It never moves, and grows by the usual share when pointed at (FR-012 of feature 004).
- Landed: the hole's centre at 33.5 % of the width and 53 % of the height on a laptop; at 50 % and 20.5 % on a phone; seen from 0.155 rad above its disk. The usual slow orbit.

## The card

`Card` with kicker `/dev/null` and title "Things that fell in" (`h2`, `#land-title`). Then every project as on the plain page, with `h3` titles and without the repeated kicker. Then the field. No projects: "Nothing has fallen in yet." and the field.

The plain page keeps its title and lead; the field comes after the projects.

## The field

```html
<form class="void-feed">
  <label for="void-text">Feed the void</label>
  <div class="void-field">
    <input id="void-text" type="text" placeholder="type anything; the void will take it"
           autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
           enterkeyhint="send" aria-describedby="void-note" />
  </div>
  <p id="void-note">nothing is sent anywhere · 60 characters at most</p>
  <button type="submit">Feed the void</button>
  <p role="status">Eaten. 0 bytes kept.</p>
</form>
```

- No `name`, no `action`. Rendered once React runs, so never without JavaScript.
- At most 60 signs as people read them, typed or pasted; more is cut, and the status says "60 characters at most. The rest was left out.", once while it shows.
- Empty or only spaces: nothing happens. A held Enter sends once.
- Three texts are being eaten: the text stays in the field, and the status says "Still chewing. One moment."
- The status empties itself after 4 s. The same message is said again, also while it still shows.
- Laptop: the focus stays in the field. Phone: it goes to the button, so the keyboard closes and the focus stays in view.
- With a phone's keyboard open, the sheet sits above it and the field and its button are in view; where there isn't room for both, the field.
- Esc takes off, unless an input method is composing. Every other key is typed.

## The words

- Canvas `universe-ink`, shown only in the area `void`; `aria-hidden`; never over the card (it lies under the HUD), and not on the card's side: on a laptop the words stay left of it. Only letters that already ride the disk pass behind it, with the disk.
- **Stream (V2):** level, 18 px (phone 13), cream with an ink edge; drifts 4.6 s, then breaks into letters that fall along the hero's path in 1.3 s each.
- **Meal (E2):** 32 px (phone 20) above the hole, holds 0.5 s, then goes in as one line from its first letter's end, within 4 s of Enter. The second and third text start one line lower each.
- **Plain page (P2):** a hole 26 px across opens at the field's end in 260 ms; the letters go in, nearest first, at most 70 ms apart; it closes in 200 ms. All within 4 s.
- **Reduced motion:** the stream's words stand still around the disk; a meal shows for 1.1 s and fades in 250 ms; on the plain page the letters fade.

## Privacy checks (SC-004)

While feeding: no request, nothing in `localStorage`, `sessionStorage`, cookies, the address or the history, no `console` output with the text.

## Tests

Unit: signs, cutting, room for three, the lines' order, the noodle's length and end. Component: the field (all rules above), the card against the plain page. Browser: `void-feed.spec.ts`: quickstart 11 to 19.
