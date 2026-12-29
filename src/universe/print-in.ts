// S4, the halftone print-in (motion.md; research R9, D-096): the scene prints over the page as
// growing dots, which show the 3D canvas; between them the page stays readable. Drawn on the
// warp's 2D canvas, from the scene's own frame, so what is copied has just been drawn.
import { motion, palette } from '../../tokens/generated/tokens.ts'

/** A dot at full size, as a share of its cell: enough for neighbours to join with no gap. */
const FULL = 0.78
/** How much of the time the dots' starts are spread over. */
const SPREAD = 0.5
/** Where the night sky's gradient starts, as in `.universe-scene`. */
const HORIZON_FROM = 0.38

/** A dot's radius at `p` (0 to 1) of the print, as a share of its cell; each has its own start. */
export function dotSize(p: number, column: number, row: number): number {
  const late = Math.abs((Math.sin(column * 12.9898 + row * 78.233) * 43758.5453) % 1) * SPREAD
  return Math.max(0, Math.min(1, p * (1 + SPREAD) - late)) * FULL
}

/** The grid of dots over an area, in its own pixels; odd rows sit half a cell to the right. */
export function printGrid(width: number, height: number) {
  const cell = Math.max(1, Math.round(Math.min(width, height) / motion.print.cells))
  return { cell, columns: Math.ceil(width / cell) + 1, rows: Math.ceil(height / cell) + 1 }
}

/**
 * Draws the scene through the dots at `p`; with `fade` (reduced motion) it only fades in. `behind` is
 * what lies under the 3D: tonight's sky (feature 009).
 */
export function drawPrintIn(
  canvas: HTMLCanvasElement,
  scene: HTMLCanvasElement,
  behind: HTMLCanvasElement | null,
  p: number,
  fade: boolean,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, width, height)
  if (fade) ctx.globalAlpha = p
  else {
    const { cell, columns, rows } = printGrid(width, height)
    ctx.beginPath()
    for (let row = 0; row < rows; row++)
      for (let column = 0; column < columns; column++) {
        const radius = dotSize(p, column, row) * cell
        if (radius <= 0) continue
        const x = column * cell + (row % 2 ? cell / 2 : 0)
        ctx.moveTo(x + radius, row * cell)
        ctx.arc(x, row * cell, radius, 0, Math.PI * 2)
      }
    ctx.clip()
  }
  // The 3D canvas is clear where the sky is: its background belongs to the page's styles.
  const sky = ctx.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, palette.sky)
  sky.addColorStop(HORIZON_FROM, palette.sky)
  sky.addColorStop(1, palette.horizon)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
  // An empty canvas can't be copied: on the hill the sky's has no size.
  for (const layer of [behind, scene])
    if (layer && layer.width > 0) ctx.drawImage(layer, 0, 0, width, height)
  ctx.restore()
}

export function clearPrintIn(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.restore()
}
