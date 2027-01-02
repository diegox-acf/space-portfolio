/**
 * Each letter of a patch's ring text with its place and turn, clockwise from the top: the picture files
 * are made without SVG text on a path. `half` is half the picture's size, `box` a letter's square.
 */
export function ringLetters(text: string, half: number, radius: number, box: number) {
  const letters = [...text]
  return letters.map((char, i) => {
    const turn = (i / letters.length) * 360
    const angle = (turn * Math.PI) / 180
    return {
      char,
      turn,
      left: half + radius * Math.sin(angle) - box / 2,
      top: half - radius * Math.cos(angle) - box / 2,
    }
  })
}

/**
 * The same for words on an arc, in the middle of the top or the right way up at the bottom. `step` is the
 * room of one letter along the ring.
 */
export function arcLetters(
  text: string,
  {
    half,
    radius,
    box,
    step,
    side,
  }: Record<'half' | 'radius' | 'box' | 'step', number> & {
    side: 'top' | 'bottom'
  },
) {
  const letters = [...text]
  const up = side === 'top' ? 1 : -1
  return letters.map((char, i) => {
    // From the middle of the words, clockwise at the top and the other way at the bottom.
    const angle = (up * (i - (letters.length - 1) / 2) * step) / radius
    return {
      char,
      turn: (angle * 180) / Math.PI,
      left: half + up * radius * Math.sin(angle) - box / 2,
      top: half - up * radius * Math.cos(angle) - box / 2,
    }
  })
}
