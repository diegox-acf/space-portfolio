/** A seeded generator, so every visit builds the same world (D-078). */
export function seeded(seed: number): () => number {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
