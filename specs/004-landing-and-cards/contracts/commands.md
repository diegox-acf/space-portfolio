# Contract: Commands

Changes to the commands from features [001](../../001-plain-view/contracts/commands.md), [002](../../002-loading-and-hero/contracts/commands.md) and [003](../../003-launch-and-flight/contracts/commands.md).

## `pnpm check:content`

- **V5** checks `instruments` instead of `moons`: 0 to 2 per project. A leftover `moons` field fails as an unknown field.
- **V13** (new): more than 8 projects fails: `projects.ts: 9 projects, but the solar system has room for 8 (V13)`.

## `pnpm check:size`

Same lines and limits. Two more failures:
- Markdown rendering code (`react-markdown`) in a page's first load or in the hero's files.
- The land map in either of them.

Expected after this feature: whole world about 310 KB of 4 MB, hero and first loads unchanged.

## `pnpm build`

No new step. The head script grows, and the finalize step already writes its hash into every page's policy.

## `node scripts/earth-land.ts <land-110m.json>`

Run by hand, only to rebuild the land map. Reads Natural Earth's 1:110m land outline (TopoJSON), writes `src/universe/system/earth-land.ts` and prints the grid size and the share of land. The source file isn't committed; the generated file names its source and version. Fails if the share of land isn't between 27 % and 31 %.
