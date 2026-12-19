// Black hole E's accretion disk (D-053), from the study: four swirling bands with flowing streaks,
// ink edges, and a flare switch for the moment the name falls in.
import { DoubleSide, ShaderMaterial, Vector3 } from 'three'
import { track } from '../materials/toon.ts'
import { bandUniforms, flatVertex } from './bands.ts'

const fragmentShader = /* glsl */ `
  uniform float t, flare, inner, outer, swirl, speed;
  uniform vec3 edges, c0, c1, c2, c3, h0, h1, h2, h3, ink;
  varying vec2 vP;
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
    if (e < .024 || r < inner + .035 || r > outer - .045) c = ink;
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
        inner: { value: inner },
        outer: { value: outer },
        edges: { value: new Vector3(...edges) },
        swirl: { value: swirl },
        speed: { value: speed },
        ...bandUniforms(),
      },
      vertexShader: flatVertex,
      fragmentShader,
      side: DoubleSide,
    }),
  )
}
