// Planet 404 (feature 011, D-151): a dark ice world with a flag that says 404, and the lamp on its
// pole. From the solar system only the lamp is there: 4 · 0 · 4 (research R3, R4, R10).
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Points,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { planet404Motion } from '../../../tokens/generated/planet-404.ts'
import { palette } from '../../../tokens/generated/tokens.ts'
import { PLANET_404 } from '../../lib/planet-404.ts'
import { planetColour } from '../../lib/planet-404-ground.ts'
import { lampLit, lampShows, PLANET } from '../logic/heliopause.ts'
import { hullOf, outlineMaterial } from '../materials/outline.ts'
import { shared, toonOver, track } from '../materials/toon.ts'
import type { Body } from './body.ts'
import { LAYOUT } from './layout.ts'
import { paintGrid } from './paint.ts'

const { radius: RADIUS } = LAYOUT.planet404
/** The ball's outline, and the thinner one of the flag. */
const INK = 0.055
const THIN = 0.02
/** Where the flag stands on it, how it leans, and its size (the study's P3). */
const FLAG = { x: 0.42, y: 1.42, z: 0.3, turn: -0.42, scale: 0.95 }
const POLE = { radius: 0.028, height: 0.95, middle: 0.45, lamp: 0.97 }
const CLOTH = { width: 0.52, height: 0.34, thick: 0.012, x: 0.28, y: 0.76 }
/** On the way to it only the lamp shows; the planet comes out of the dark between these (D-159). */
const { dawnFrom, dawnTo } = planet404Motion

/** "404" in cells, five by seven a numeral. */
const FOUR = ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.']
const ZERO = ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.']
const COLUMNS = 23
const ROWS = 15
const written = (column: number, row: number): boolean => {
  const x = column - 3
  const y = row - 4
  if (x < 0 || x > 16 || y < 0 || y > 6 || x % 6 === 5) return false
  return (x >= 6 && x < 12 ? ZERO : FOUR)[y]![x % 6] === '#'
}

function flagGrid() {
  return paintGrid('planet-404-flag', COLUMNS, ROWS, (latitude, longitude) => {
    const column = Math.floor(((longitude + 180) / 360) * COLUMNS)
    const row = ROWS - 1 - Math.floor(((latitude + 90) / 180) * ROWS)
    return written(column, row) ? 'cream' : 'red'
  })
}

/** The cloth hangs a little and waves, as if in a wind that isn't there. */
function cloth(): BufferGeometry {
  const { width, height, thick, x: middle, y } = CLOTH
  const geometry = new BoxGeometry(width, height, thick, 10, 1, 1)
  const at = geometry.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const along = at.getX(i) + width / 2
    at.setXYZ(
      i,
      at.getX(i) + middle,
      at.getY(i) + y - along * along * 0.55,
      at.getZ(i) + Math.sin(along * 9) * 0.035,
    )
  }
  geometry.computeVertexNormals()
  return geometry
}

function pole(): BufferGeometry {
  const geometry = new CylinderGeometry(POLE.radius, POLE.radius, POLE.height, 10)
  geometry.translate(0, POLE.middle, 0)
  // One cream cell of the flag's own grid, so both take one draw call.
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 6.5 / COLUMNS, 1 - 4.5 / ROWS)
  return geometry
}

const vertexShader = /* glsl */ `
  uniform float size;
  uniform float unit;
  uniform float room;
  uniform vec2 inset;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // The same size from afar, and its own size close by.
    gl_PointSize = max(size, unit * ${((0.055 * FLAG.scale + THIN) * 2).toFixed(4)} / -mv.z) * room;
    gl_Position = projectionMatrix * mv;
    if (inset.x > 0.0) {
      // Outside the picture: at its border, in its direction (D-154).
      vec2 at = gl_Position.xy / max(gl_Position.w, 0.001);
      vec2 over = abs(at) / inset;
      float most = max(over.x, over.y);
      if (most > 1.0) gl_Position = vec4(at / most, -0.99, 1.0);
    }
  }
`
const fragmentShader = /* glsl */ `
  uniform vec3 colour;
  uniform vec3 ink;
  uniform float shows;
  uniform float room;
  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0 * room;
    float d = length(p);
    vec3 c = d > 0.78 ? ink : colour;
    if (d > 1.0) {
      // With reduced motion it doesn't blink: a dotted ring says that it is no star.
      float turn = fract(atan(p.y, p.x) / 6.2831853 * 12.0);
      if (d < 1.9 || d > 2.25 || turn > 0.5) discard;
      c = colour;
    }
    gl_FragColor = vec4(c, shows);
    #include <colorspace_fragment>
  }
`
/** How much wider the point is with its ring. */
const RING = 2.3

export interface Planet404 extends Body {
  /** Where the lamp is, in the world. */
  lamp: Vector3
  /** Device pixels per CSS pixel, CSS pixels per world unit at one unit away, and the screen. */
  setScale: (dpr: number, pixelsPerUnit: number, screen: Screen404) => void
}

export interface Screen404 {
  width: number
  height: number
  phone: boolean
}

/** At the border the lamp stays this far inside, in CSS pixels: clear of the bar, two rows on a phone. */
const BORDER = { aside: 72, laptop: 72, phone: 128 }
/** In a tiny window it still goes this far from the middle (1 is the screen's edge). */
const LEAST = 0.4

export function createPlanet404(): Planet404 {
  const object = new Group()
  object.name = 'planet-404'
  object.position.set(PLANET.x, 0, PLANET.z)
  // The flag faces whoever comes from the sun.
  object.rotation.y = Math.atan2(-PLANET.x, -PLANET.z)
  const ground = new Group()
  ground.name = 'body:planet-404'
  object.add(ground)

  const skin = toonOver('planet-404', paintGrid('planet-404', 144, 72, planetColour))
  ground.add(new Mesh(track(new SphereGeometry(RADIUS, 32, 18)), skin))

  const stand = new Group()
  stand.position.set(FLAG.x, FLAG.y, FLAG.z)
  stand.rotation.z = FLAG.turn
  ground.add(stand)
  /** Turns on the pole, so that its 404 can be read from every side. */
  const banner = new Group()
  banner.name = 'flag-404'
  stand.add(banner)
  const parts = [cloth(), pole()]
  const flag = track(mergeGeometries(parts))
  for (const part of parts) part.dispose()
  flag.scale(FLAG.scale, FLAG.scale, FLAG.scale)
  const paint = shared('planet-404:flag', () => new MeshBasicMaterial({ map: flagGrid() }))
  banner.add(new Mesh(flag, paint), new Mesh(track(hullOf(flag)), outlineMaterial(THIN)))

  ground.add(new Mesh(track(new SphereGeometry(RADIUS, 28, 16)), outlineMaterial(INK)))

  const point = track(new BufferGeometry())
  point.setAttribute('position', new BufferAttribute(new Float32Array(3), 3))
  const light = shared(
    'planet-404:lamp',
    () =>
      new ShaderMaterial({
        uniforms: {
          colour: { value: new Color(palette.orange) },
          ink: { value: new Color(palette.ink) },
          size: { value: planet404Motion.lamp.laptop },
          unit: { value: 1 },
          room: { value: 1 },
          shows: { value: 0 },
          inset: { value: new Vector2() },
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
      }),
  )
  const lamp = new Points(point, light)
  lamp.name = 'lamp-404'
  stand.updateMatrix()
  lamp.position.set(0, POLE.lamp * FLAG.scale, 0).applyMatrix4(stand.matrix)
  lamp.frustumCulled = false
  object.add(lamp)

  object.updateMatrixWorld()
  const lampAt = lamp.getWorldPosition(new Vector3())
  const lit = new Color(palette.orange)
  const out = new Color(palette.ink)
  const inset = new Vector2()
  const eye = new Vector3()
  const pin = new Vector2()
  const u = light.uniforms as Record<
    'colour' | 'shows' | 'room' | 'size' | 'unit' | 'inset',
    { value: unknown }
  >

  return {
    object,
    lamp: lampAt,
    setScale: (dpr, pixelsPerUnit, { width, height, phone }) => {
      u.size.value = planet404Motion.lamp[phone ? 'phone' : 'laptop'] * dpr
      u.unit.value = pixelsPerUnit * dpr
      inset.set(
        Math.max(LEAST, 1 - (BORDER.aside * 2) / width),
        Math.max(LEAST, 1 - (BORDER[phone ? 'phone' : 'laptop'] * 2) / height),
      )
    },
    tick: ({ time, reduced, camera, outside, lampFrom, swell }) => {
      // 0 in the dark, 1 in daylight.
      const day = outside ? daylight(lampFrom.toPlanet) : 0
      ground.visible = day > 0
      if (day > 0) {
        object.worldToLocal(eye.copy(camera.position))
        banner.rotation.y = Math.atan2(eye.x - FLAG.x, eye.z - FLAG.z)
      }
      skin.color.setScalar(day)
      paint.color.setScalar(day)
      object.scale.setScalar(swell.get(PLANET_404) ?? 1)

      const on = reduced || lampLit(time)
      const shows = outside ? 1 : lampShows(lampFrom.distance)
      // Beside the planet it is an object, dark when it is out; from afar, only a light.
      lamp.visible = shows > 0 && (on || day > 0)
      u.colour.value = on ? lit : out
      u.shows.value = shows
      u.room.value = reduced && day === 0 ? RING : 1
      // As the planet comes, the lamp moves out to the picture's very edge, where its pole then enters.
      u.inset.value = lampFrom.border ? pin.copy(inset).lerp(EDGE, day) : NO_BORDER
    },
  }
}
const NO_BORDER = new Vector2()
const EDGE = new Vector2(1, 1)
const daylight = (away: number) => Math.min(1, Math.max(0, (dawnFrom - away) / (dawnFrom - dawnTo)))
