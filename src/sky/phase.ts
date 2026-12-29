// The Moon's eight names (data-model.md › Tonight).
export type MoonPhase =
  | 'new moon'
  | 'waxing crescent'
  | 'first quarter'
  | 'waxing gibbous'
  | 'full moon'
  | 'waning gibbous'
  | 'last quarter'
  | 'waning crescent'

const NAMES: readonly MoonPhase[] = [
  'new moon',
  'waxing crescent',
  'first quarter',
  'waxing gibbous',
  'full moon',
  'waning gibbous',
  'last quarter',
  'waning crescent',
]
/** The four turning points have a name of their own this many degrees around them. */
const AROUND = 6

/** `age`: how far east of the sun the Moon stands, 0 to 360 degrees. */
export function phaseName(age: number): MoonPhase {
  const quarter = Math.round(age / 90)
  const at = Math.abs(age - quarter * 90) <= AROUND ? quarter * 2 : Math.floor(age / 90) * 2 + 1
  return NAMES[at % 8]!
}
