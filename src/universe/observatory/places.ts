// Where the hill's things stand on the screen: numbers only. The sky's files use them too, and without
// three.js here the build keeps that in one file (SC-006).

export type LayoutName = 'laptop' | 'phone'

export interface Layout {
  /** The black hole's centre, as fractions of the stage width and height. */
  blackHole: readonly [number, number]
  /** The disk's width as a fraction of the stage width. */
  disk: number
  /** The observatory's x, as a fraction of the stage width. */
  observatory: number
  /** The ridge's height, as a fraction of the stage height from the top. */
  ridge: number
  /** The dome's width, as a fraction of the stage width. */
  dome: number
}

export const LAYOUT: Record<LayoutName, Layout> = {
  laptop: { blackHole: [0.73, 0.27], disk: 0.41, observatory: 0.86, ridge: 0.86, dome: 0.075 },
  phone: { blackHole: [0.5, 0.2], disk: 0.94, observatory: 0.8, ridge: 0.73, dome: 0.15 },
}
