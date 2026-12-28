// Where the visitor looks (feature 009, data-model.md › View). Angles in degrees.

/** The side where the Moon and the planets cross the sky: south from the north, and the reverse. */
export const frontOf = (lat: number) => (lat >= 0 ? 180 : 0)

export type View = ReturnType<typeof createView>

export function createView() {
  const view = {
    front: 180,
    /** Added to `front`; it has no end. */
    turn: 0,
    /** Added to the opening height. */
    up: 0,
    /** Anew, each time the sky opens. */
    open(lat: number) {
      view.front = frontOf(lat)
      view.turn = 0
      view.up = 0
    },
    az: () => view.front + view.turn,
  }
  return view
}
