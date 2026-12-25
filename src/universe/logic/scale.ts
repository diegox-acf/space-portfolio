// The two scale rules every body follows (data-model.md › Body, world-3d.md › Layout, FR-002).

/** World units from the sun, for a real distance in AU: a log scale, so the order stays real. */
export const distanceFromSun = (au: number) => 7 + 14.5 * Math.log(au / 0.2)

/** World radius for a real radius in Earth radii: the ranking stays real. */
export const bodySize = (earthRadii: number) => Math.pow(earthRadii, 0.4)

/** The Moon is drawn 30 % under the rule, so Earth stays the centre of home (D-084). */
export const MOON_SIZE = 0.7
export const moonSize = bodySize(0.273) * MOON_SIZE

/** An ecliptic direction on the flight plane: counter-clockwise seen from above. */
export function onPlane<T extends { x: number; z: number }>(
  longitude: number,
  radius: number,
  out: T,
): T {
  out.x = Math.cos(longitude) * radius
  out.z = -Math.sin(longitude) * radius
  return out
}
