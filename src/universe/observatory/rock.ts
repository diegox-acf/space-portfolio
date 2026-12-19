// The asteroid (D-055): a small noise-displaced rock, toon-shaded cream with a thick ink outline.
// It lives in the name's layer (parallax 0.6) and shows only during the return.
import { IcosahedronGeometry, Mesh, Vector3 } from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import { hullOf, outlineMaterial } from '../materials/outline.ts'
import { toon, track } from '../materials/toon.ts'

export function createRock(): Mesh {
  const geometry = track(new IcosahedronGeometry(1, 1))
  const position = geometry.getAttribute('position')
  const v = new Vector3()
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize()
    const n =
      1 +
      0.2 * Math.sin(v.x * 4.1 + 1.3) * Math.cos(v.y * 3.7) +
      0.12 * Math.sin(v.z * 5.3 + v.x * 2.1)
    position.setXYZ(i, v.x * n * 1.15, v.y * n * 0.9, v.z * n)
  }
  geometry.computeVertexNormals()
  const rock = new Mesh(geometry, toon(palette.cream))
  rock.add(new Mesh(hullOf(geometry), outlineMaterial(0.09)))
  rock.visible = false
  return rock
}
