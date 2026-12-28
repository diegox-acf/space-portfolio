# Contract: The pointer

## When it exists

| Condition | Checked |
|---|---|
| `(hover: hover) and (pointer: fine)` | now and when it changes |
| not `(forced-colors: active)`, nor `(prefers-contrast: more)` (D-137) | now and when it changes |
| `sp:cursor` isn't `off` | before anything is fetched |

All three: `src/cursor/` is fetched after the first paint, when the browser is idle. One stops being true: the pointer stops at once, removes its layer and its listeners, and the system pointer is back. The fetch or the start fails: nothing happens, and no message shows.

## The layer

```html
<div class="ship-cursor" popover="manual" aria-hidden="true">…</div>
```

- Last in `<body>`; fills the window, takes no pointer events and no focus; contains no text.
- Above everything, dialogs included: shown again whenever a dialog opens.
- `<html data-cursor="rocket | mark | none">` while it stands in for the system pointer; the attribute is absent while the system pointer shows, also over a text field. `cursor.css` hides the system pointer by it and by nothing else.
- No inline `style` attributes: styles come from `cursor.css` or are set from code.
- Not printed.

## What it never does

- Call `preventDefault`, stop an event, capture the pointer, or move the focus.
- Measure the page for each movement of the mouse: only when it reaches another element.
- Run while nothing changes: no frame is asked for once it has settled.
- Read or keep what is typed or pressed.

## Behaviour

- The nose, or the mark's centre, is the event's `clientX, clientY`, written in the event.
- The look, its order of rules and all numbers: [data model](../data-model.md).
- A press on something it is docked to stamps one ring. A press on the sky or the page only makes the rocket duck.
- Leaving the window, losing its focus or a touch: everything goes at once, trail and stamps too.
- Reduced motion changes in the next frame, from the switch or the device.

## The footer's switch

```html
<label class="motion-switch cursor-switch">
  <input type="checkbox" role="switch" class="switch-input" checked />
  <span>Ship cursor</span>
</label>
```

After the reduced-motion switch, in the same style and touch size. Shown only with scripting and a fine pointer. With forced colours or more contrast it can still be used; the system pointer stays.

## Cost

Code, styles and shapes: at most 8 KB Brotli, fetched by no page up front and containing no three.js. `pnpm check:size` prints and checks it. What every page loads for it: under 1 KB. What the universe's files grow by: at most 3 KB. The drawing's paths (`shapes.ts`) are shared with the warp, so the check looks for the cursor's own entry file, not for them.

## Tests

- **Unit:** `cursor-look.test.ts`: every rule and their order; every phase. `cursor-motion.test.ts`: the short way round, same result at 60 and 120 Hz, settling, pull, reduced motion.
- **Component:** `cursor-switch.test.tsx`; `ship-cursor.test.tsx`: fetched or not in each condition, stops, failure.
- **Browser:** `cursor.spec.ts`: quickstart 1 to 14.
