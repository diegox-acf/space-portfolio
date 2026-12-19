// Black hole E's lensed image (D-053), from the study: a camera-facing card that draws the far
// side of the disk bent over the hole (the hump), the underside below it, the shadow and its thin
// sun ring. `e` opens the hump as the disk turns edge-on to the camera.
import {
  Color,
  DoubleSide,
  Matrix4,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type Camera,
  type Object3D,
} from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import { track } from '../materials/toon.ts'
import { bandUniforms, flatVertex } from './bands.ts'

const fragmentShader = /* glsl */ `
  uniform float t, e, flare;
  uniform vec3 c0, c1, c2, c3, h0, h1, h2, h3, ink, hole, sun;
  varying vec2 vP;
  void main() {
    float r = length(vP), th = atan(vP.y, vP.x);
    bool top = vP.y >= 0.0;
    float a = min(abs(th), 3.14159265 - abs(th));
    float hump = 1.95 + .35 * cos(a) * cos(a) + 2.4 * exp(-a / .15);
    float rin = top ? 1.12 : 1.08;
    float k = e * e * e;
    float rout = top ? mix(1.4, hump, k) : mix(1.4, 1.62, k);
    if (r > rout) discard;
    vec3 c;
    if (r < rin) {
      c = (r > 1.0 && r < 1.045) ? sun : hole;
    } else {
      float span = rout - rin;
      float u = (r - rin) / span + .035 * sin(th * 5.0 - t * 1.1);
      int b = u < .3 ? 0 : (u < .56 ? 1 : (u < .8 ? 2 : 3));
      c = b == 0 ? c0 : (b == 1 ? c1 : (b == 2 ? c2 : c3));
      vec3 h = b == 0 ? h0 : (b == 1 ? h1 : (b == 2 ? h2 : h3));
      float lo = b == 0 ? 0.0 : (b == 1 ? .3 : (b == 2 ? .56 : .8));
      float hi = b == 0 ? .3 : (b == 1 ? .56 : (b == 2 ? .8 : 1.0));
      float f = (u - lo) / (hi - lo);
      if (abs(f - .5) < .11 && fract(th / 6.2831853 * 9.0 - t * .14 + float(b) * .37) < .42) c = h;
      if (flare > .5) c = h;
      float d = min(min(abs(u - .3), abs(u - .56)), abs(u - .8)) * span;
      if (d < .02 || r > rout - .05 || r < rin + .03) c = ink;
    }
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`

export function lensMaterial() {
  return track(
    new ShaderMaterial({
      uniforms: {
        t: { value: 0 },
        e: { value: 1 },
        flare: { value: 0 },
        ...bandUniforms(),
        hole: { value: new Color(palette.void) },
        sun: { value: new Color(palette.sun) },
      },
      vertexShader: flatVertex,
      fragmentShader,
      side: DoubleSide,
    }),
  )
}

// Scratch objects, reused every frame.
const _n = new Vector3()
const _v = new Vector3()
const _x = new Vector3()
const _y = new Vector3()
const _m = new Matrix4()
const _q = new Quaternion()
const _pq = new Quaternion()

/** Turns the lens card to the camera, its up along the disk's normal, and sets how open it is. */
export function orientLens(
  lens: Object3D,
  disk: Object3D,
  parent: Object3D,
  camera: Camera,
  material: ShaderMaterial,
) {
  disk.getWorldDirection(_n)
  parent.getWorldPosition(_v)
  _v.subVectors(camera.position, _v).normalize()
  const dot = _n.dot(_v)
  _y.copy(_n).addScaledVector(_v, -dot)
  if (_y.lengthSq() < 1e-6) _y.set(0, 1, 0).applyQuaternion(camera.quaternion)
  else _y.normalize().multiplyScalar(dot < 0 ? -1 : 1)
  _x.crossVectors(_y, _v).normalize()
  _y.crossVectors(_v, _x)
  _m.makeBasis(_x, _y, _v)
  _q.setFromRotationMatrix(_m)
  parent.getWorldQuaternion(_pq)
  lens.quaternion.copy(_pq).invert().multiply(_q)
  material.uniforms.e!.value = 1 - Math.pow(Math.min(1, Math.abs(dot)), 1.5)
}
