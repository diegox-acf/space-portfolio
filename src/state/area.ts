// The two parts of space the ship can be in (D-119): the solar system, and the black hole's
// surroundings. On its own, so the plain page's code can ask without loading the universe.

export type Area = 'system' | 'void'

/** Everything is in the solar system but the black hole. */
export const areaOf = (id: string): Area => (id === '/dev/null' ? 'void' : 'system')
