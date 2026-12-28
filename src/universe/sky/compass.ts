// The compass between the arrows (feature 009, D-140 › F1): a strip of the horizon with the way ahead in
// its middle. A picture only; the words are in look.ts.
import { palette } from '../../../tokens/generated/tokens.ts'

/** Px per degree. */
export const DEGREE = 0.9
const SIDES: Record<number, string> = {
  0: 'N',
  45: 'NE',
  90: 'E',
  135: 'SE',
  180: 'S',
  225: 'SW',
  270: 'W',
  315: 'NW',
}

export function drawCompass(
  g: CanvasRenderingContext2D,
  { width, height, dpr }: { width: number; height: number; dpr: number },
  az: number,
) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, width, height)
  g.textAlign = 'center'
  g.fillStyle = palette.cream
  for (let side = 0; side < 360; side += 15) {
    const away = ((((side - az + 180) % 360) + 360) % 360) - 180
    const x = width / 2 + away * DEGREE
    if (x < -14 || x > width + 14) continue
    const name = SIDES[side]
    if (name) {
      g.font = `800 ${name.length > 1 ? 12 : 15}px system-ui, "Segoe UI", sans-serif`
      g.fillText(name, x, height / 2 + 2)
    }
    const long = name ? 9 : 6
    g.fillRect(x - 0.75, height - long, 1.5, long)
  }
  g.fillStyle = palette.orange
  g.beginPath()
  g.moveTo(width / 2 - 5, 0)
  g.lineTo(width / 2 + 5, 0)
  g.lineTo(width / 2, 6)
  g.fill()
}
