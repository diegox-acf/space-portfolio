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
