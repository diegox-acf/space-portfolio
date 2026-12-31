# Contract: In space, Settings and the launch

## In space

- **Sky:** the mark. **Bar, autopilot, Settings, land prompt, warning, card, terminal:** the rocket, docking on what can be pressed. **Destination, or the reticle pulled by the black hole:** only the reticle, unchanged.
- The pointer changes once when the ship goes out of sight or comes back.
- A hovering pen points like a mouse, so the reticle shows for it too. A pen that presses stays a finger.
- When the universe stops for any reason, the pointer is the rocket again on the plain page.
- Holding the button to steer keeps the mark and stamps nothing.
- In the hero and beside the open `/dev/null` card the rocket turns to the hole and stretches with nearness; not over a control, a text field, the card or the terminal.

## Settings

```html
<button class="flight-tool" aria-expanded="false" aria-controls="flight-settings" aria-label="Settings">···</button>
<section id="flight-settings" class="flight-settings" aria-labelledby="flight-settings-title">
  <h2 id="flight-settings-title">Settings</h2>
  <label>…Ship cursor…</label>
  <label>…Always reduce motion…</label>
</section>
```

- The button stands after "plain view", only with a fine pointer. The bar stays in one row from 768 px up, with wide fonts too.
- The panel has the autopilot's place, look and width. Opening moves the focus to its first switch; Esc, the button or choosing a destination closes it, and the focus goes where it goes after the autopilot. A press on the sky leaves it open, as with the autopilot.
- In a small window, as at 400 % zoom, it never covers the bar, so its button closes it (WCAG 1.4.10).
- One panel at a time. The terminal, a landing, a take-off and leaving space close it.
- The flight goes on behind it; the flight keys work again once the flight area has the focus.
- With a card open it follows the rest of the bar: a mouse can use it, the Tab order leaves it out. The panel then lies above the card, and presses on the button and in the panel leave the focus in the card. Esc closes the panel first; only the next Esc takes off.
- While it is open, feature 07's message waits, as for the autopilot.
- The two switches are the footer's: a change in one place shows in the other.

## The launch

**Starts** only when Launch is clicked with a mouse (`event.detail > 0`), the rocket is showing (also for a pen that hovers), and the launch isn't a crossfade. Otherwise the warp is drawn exactly as before this feature.

| Moment | What is on screen |
|---|---|
| Click | The pointer hides, and the warp draws the rocket at the same place and angle in the same frame |
| Warp | One rocket, ahead of the visitor; the stars run from 0.5, 0.2. No climbing rocket |
| The mouse moves | The aiming mark, as in flight |
| The warp holds | The rocket stays in its place, flame burning |
| Flash | The drawing goes under it; the ship is there |
| After | As today. Until the mouse moves, no pointer shows |
| Skip, a second click on Launch | Straight to the flash, as today |
| Back, or a failure | No rocket is left; the pointer is back at the mouse's place |

- The warp's length, its swap, its hold and what ends it don't change.
- When the flash has cleared, the front of the ship's hull is within 4 px of the drawing's nose and its axis within 3°, in all three views (SC-007).

## Tests

- **Unit:** `ship-pose.test.ts`: against the hull and side fins of the real ship model, projected by the real camera, three views, four headings, five window sizes, within 4 px and 3°. `lead.test.ts`: no jump in 500 steps, from the four corners and in every view; hold, skip and a late heading.
- **Component:** `flight-settings.test.tsx`: open, close, focus, one panel at a time, both switches, and with a card open: focus stays, Esc closes the panel first.
- **Browser:** `cursor-space.spec.ts`: quickstart 15 to 22; `cursor-launch.spec.ts`: 23 to 29.
