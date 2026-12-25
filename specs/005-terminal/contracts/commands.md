# Contract: Project Commands

Changes to the `pnpm` commands of features [001](../../001-plain-view/contracts/commands.md) to [004](../../004-landing-and-cards/contracts/commands.md).

## `pnpm tokens`

Also reads `tokens/terminal.json` and writes `tokens/generated/terminal.css` and `terminal.ts`. The contrast check covers its pairs, with the scan line counted.

## `pnpm build`

No new step. The finalize step's policy already allows the site's own styles and fonts.

## `pnpm check:size`

One new line:

```text
Terminal: 41.2 KB (Brotli) of 60 KB · code 19.6 KB + styles 3.7 KB + font 17.9 KB
```

It fails when:
- the terminal is over 60 KB, or its files can't be found (marker `sp:terminal-entry`);
- any page loads the terminal's code, styles or font up front, or the universe's file list has them;
- the terminal's files hold 3D code or the site's Markdown library.

The other limits don't change. Expected first load: about 1.5 KB more on every page.

## `pnpm lint`

`src/terminal/` gets the import rules of the plain code: nothing from `src/universe/`, three.js, GSAP or `react-markdown`. Only `src/terminal/` may import `tokens/generated/terminal`.
