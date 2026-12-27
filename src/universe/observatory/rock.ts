// The asteroid in the hero (D-055): the shared rock, toon-shaded cream with a thick ink outline.
// It lives in the name's layer (parallax 0.6) and shows only during the return.
import { Mesh } from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import { ROCK_OUTLINE, rockGeometry } from '../materials/asteroid.ts'
import { hullOf, outlineMaterial } from '../materials/outline.ts'
import { toon } from '../materials/toon.ts'

export function createRock(): Mesh {
  const geometry = rockGeometry()
  const rock = new Mesh(geometry, toon(palette.cream))
  rock.add(new Mesh(hullOf(geometry), outlineMaterial(ROCK_OUTLINE)))
  rock.visible = false
  return rock
}
