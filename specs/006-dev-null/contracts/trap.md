# Contract: The gravity trap

## In flight

- The pull begins 24 units from the hole's centre. Nothing is drawn there.
- Inside: the warning, once per fall. Steering, boost, touch and the camera's keys don't change the fall; the camera can still be changed. F, the Autopilot button and the terminal work.
- The land prompt is gone while falling.
- A ship nobody thrusts stops at 24. The autopilot, landings and take-offs stay outside.
- Paused by the terminal, a hidden tab or a page: it goes on afterwards from where it was.

## The warning

```html
<p class="void-warning">Too close! Only the autopilot gets you out</p>
```

Paper on red, 21 px bold: at the study's 15 px that pair misses AA (3.99:1), as large text it passes. It stands in the place of the hint, from the first pull to the pick or S2. Announced through the live region, not `role="alert"`. On a phone the Autopilot button stays in reach.

## S2 (`data-journey="trapped"`)

| Time | What |
|---|---|
| 0 to 650 ms | A circle closes on the hole; outside it the night colour, with a cream edge |
| to 1,350 ms | "garbage-collected", centred, on the closed picture. The area is `system` again and the ship at the usual start |
| to 2,050 ms | The circle opens on the ship; then the visitor has it |

- The HUD's controls are hidden; the words are text in the page.
- **After it:** the note "You were freed from memory. Try the autopilot." for 5 s; focus on the flight area.
- **Reduced motion:** the picture fades out in 125 ms, the words for 700 ms, it fades in in 125 ms. The ship never stretches.
- Can't be skipped: it is short, and a held key would skip it by accident.

## Announcements

"Too close! Only the autopilot gets you out." · "Garbage-collected. You were freed from memory. Back beside Earth. Try the autopilot."

## What it never does

No change of address, title, history or stored value; `last` stays. Taking off has already put the address back to `/system`, so Back during or after a fall leads to the hero, and is carried out once S2 has opened.

## Tests

Unit: `trap.ts` (no pull outside; no way out; 3 to 5 s from every speed and angle; the prompt before the pull; coasting stops), 100 autopilot flights. Component: warning, note, words. Browser: `void-trap.spec.ts`: quickstart 20 to 25.
