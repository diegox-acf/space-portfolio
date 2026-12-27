// Black hole E's accretion disk (D-053), from the study: four swirling bands with flowing streaks,
// ink edges, and a flare switch for the moment the name falls in. The half away from the camera
// bends up over the hole and narrows to E's thin arc (D-064, J1 on the review page), so the arc
// is the disk itself and its bands never break.
import { DoubleSide, ShaderMaterial, Vector2, Vector3 } from 'three'
import { track } from '../materials/toon.ts'
import { bandUniforms } from './bands.ts'

const vertexShader = /* glsl */ `
  uniform float inner, outer, bend;
  uniform vec2 far;
  varying vec2 vP;
  varying float vK;
  void main() {
    // The bands are drawn from the flat position, so the bend adds no seam.
    vP = position.xy;
    vK = 1.0;
    vec3 p = position;
    float r = length(p.xy);
    vec2 d = p.xy / max(r, 1e-4), side = vec2(-far.y, far.x);
    // fa > 0: the half away from the camera.
    float fa = dot(d, far);
    if (fa > 0.0) {
      // Its angle above the side once it stands up, and E's arc as seen there: 1.86 on top,
      // meeting the disk's outer edge at the sides (D-069).
      float a = asin(min(fa, 1.0));
      float edgeR = 1.86 + .35 * cos(a) * cos(a) + (outer - 2.21) * exp(-a / .15);
      vK = mix(1.0, clamp((edgeR - inner) / (outer - inner), 0.0, 1.0), bend);
      float rc = inner + (r - inner) * vK;
      float ang = 1.5707963 * smoothstep(0.0, .3, fa) * bend;
      p = vec3(side * (dot(d, side) * rc) + far * (fa * rc * cos(ang)), fa * rc * sin(ang));
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform float t, flare, inner, outer, swirl, speed;
  uniform vec3 edges, c0, c1, c2, c3, h0, h1, h2, h3, ink;
  varying vec2 vP;
  varying float vK;
  void main() {
    float r = length(vP), a = atan(vP.y, vP.x);
    float w = r + swirl * sin(a * 3.0 - t * speed + r * 3.5);
    int b = w < edges.x ? 0 : (w < edges.y ? 1 : (w < edges.z ? 2 : 3));
    vec3 c = b == 0 ? c0 : (b == 1 ? c1 : (b == 2 ? c2 : c3));
    vec3 h = b == 0 ? h0 : (b == 1 ? h1 : (b == 2 ? h2 : h3));
    float lo = b == 0 ? inner : (b == 1 ? edges.x : (b == 2 ? edges.y : edges.z));
    float hi = b == 0 ? edges.x : (b == 1 ? edges.y : (b == 2 ? edges.z : outer));
    float f = (w - lo) / (hi - lo);
    if (abs(f - .5) < .1 && fract(a / 6.2831853 * 11.0 - t * .14 + float(b) * .37) < .42) c = h;
    if (flare > .5) c = h;
    float e = min(min(abs(w - edges.x), abs(w - edges.y)), abs(w - edges.z));
    // Divided by vK: the ink lines keep their width where the arc is narrowed.
    if (e < .024 / vK || r < inner + .035 / vK || r > outer - .045 / vK) c = ink;
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`

export interface DiskOptions {
  inner: number
  outer: number
  edges: [number, number, number]
  swirl?: number
  speed?: number
}

export function diskMaterial({ inner, outer, edges, swirl = 0.06, speed = 0.9 }: DiskOptions) {
  return track(
    new ShaderMaterial({
      uniforms: {
        t: { value: 0 },
        flare: { value: 0 },
        // How far the half behind the hole stands up: all the way for the hero, which is always seen
        // from the side; it lies flat again seen from above (feature 006, research R8).
        bend: { value: 1 },
        inner: { value: inner },
        outer: { value: outer },
        edges: { value: new Vector3(...edges) },
        swirl: { value: swirl },
        speed: { value: speed },
        // The direction away from the camera, in the disk's plane (aimDisk, every frame).
        far: { value: new Vector2(0, 1) },
        ...bandUniforms(),
      },
      vertexShader,
      fragmentShader,
      side: DoubleSide,
    }),
  )
}
