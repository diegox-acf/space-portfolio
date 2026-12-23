// The nebula (Now): a placeholder of cut-paper shapes with three protostars until feature 07 draws
// it (the flight study). The shapes are one mesh, the protostars one mesh and one hull.
import {
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Euler,
  Vector3,
  Quaternion,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { shared, track } from '../materials/toon.ts'
import { bare, merged, seeded, solid, type Colour } from './build.ts'
import type { Body } from './body.ts'

const LAYERS: readonly [radius: number, colour: Colour, seed: number, y: number][] = [
  [7, 'tealInk', 3, 0],
  [5.5, 'teal', 9, 0.2],
  [4.2, 'red', 17, 0.4],
  [2.6, 'orange', 23, 0.6],
]
const PROTOSTARS: readonly [number, number, number][] = [
  [-2.5, 1.4, 1.2],
  [1.8, 1.8, -0.8],
  [0, 2.4, 1.9],
]

function blob(radius: number, seed: number): Shape {
  const random = seeded(seed)
  const shape = new Shape()
  for (let i = 0; i <= 24; i++) {
    const t = (i / 24) * Math.PI * 2
    const r = radius * (0.75 + random() * 0.35)
    const x = Math.cos(t) * r
    const y = Math.sin(t) * r * 0.7
    if (i) shape.lineTo(x, y)
    else shape.moveTo(x, y)
  }
  return shape
}

export function createNebula(): Body {
  const group = new Group()
  const m = new Matrix4()
  const shapes = LAYERS.map(([r, c, seed, y], i) => {
    const geometry = solid(new ShapeGeometry(blob(r, seed)), c)
    m.compose(
      new Vector3(i * 0.6 - 1, y, i * 0.4 - 0.6),
      new Quaternion().setFromEuler(new Euler(-Math.PI / 2 + 0.5, 0, 0)),
      new Vector3(1, 1, 1),
    )
    return geometry.applyMatrix4(m)
  })
  const paper = shared(
    'nebula:paper',
    () =>
      new MeshBasicMaterial({
        vertexColors: true,
        side: DoubleSide,
        transparent: true,
        opacity: 0.88,
      }),
  )
  group.add(new Mesh(track(mergeGeometries(shapes)), paper))
  for (const s of shapes) s.dispose()
  const stars = new Group()
  for (const [x, y, z] of PROTOSTARS) {
    const star = bare(new SphereGeometry(0.42, 16, 12), 'sun')
    star.position.set(x, y, z)
    stars.add(star)
  }
  group.add(merged(stars, 0.05))
  return { object: group }
}
