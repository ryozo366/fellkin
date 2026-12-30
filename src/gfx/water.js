// Stylised water. makeWater({ size | geometry, kind: 'lake'|'sea'|'river' }) → Mesh lying in XZ at its own y (world water level is 0).
//   size: number or [w, d]; geometry: any flat shape in world or local metres. Optional: flow [x, z] for rivers (or a vec2 `flow` vertex attribute),
//   heightAt(x, z) (defaults to G.world.heightAt, read once on first draw into a small texture for depth tint and shore foam), waves (metres of swell).
//   mesh.userData.rebake() re-reads the terrain.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { toon } from './toon.js';
import { skyU, SKY_GLSL } from './sky.js';
import { noiseTexture, waveTexture } from './textures.js';
import { clamp } from '../core/math.js';
/** Written by gfx/environment.js. */
export const waterU = { uRain: { value: 0 }, uSunCol: { value: new THREE.Color('#FFE2B0') }, uWindV: { value: new THREE.Vector2(1, 0.3) }, uChop: { value: 0.3 } };
const KIND = {
  lake: { shallow: '#7FD9C4', mid: '#2FA3B4', deep: '#1E63A6', scale: [0.092, 0.043], speed: 0.028, bump: 0.62, foam: 0.34, reach: 3.2, clarity: 0.85, wave: 0.03 },
  sea: { shallow: '#7ADCCB', mid: '#2596BC', deep: '#1B4F9C', scale: [0.075, 0.031], speed: 0.042, bump: 0.85, foam: 0.7, reach: 6.5, clarity: 0.55, wave: 0.16 },
  river: { shallow: '#86D8C2', mid: '#3BA7B2', deep: '#23719F', scale: [0.16, 0.075], speed: 0.10, bump: 0.75, foam: 0.24, reach: 1.5, clarity: 1.0, wave: 0 },
};
const FRAG_PARS = /* glsl */`
varying vec3 vWp; ${SKY_GLSL.replace('uniform vec3 uZenith, uMid, uHorizon, uHazeSun, uKeyDir; uniform float uHazeSunAmt;', 'uniform vec3 uZenith, uMid, uHorizon, uKeyDir; uniform float uHazeSunAmt;')}
uniform sampler2D uNoise, uWaves, uDepth; uniform vec4 uBounds, uW1, uW2; uniform vec3 uShallow, uMidC, uDeep, uSunCol; uniform vec2 uScale, uFlow, uWindV; uniform float uRain, uChop, uHasDepth, uTexel;
#ifdef FK_FLOW
  varying vec2 vFlow;
#endif
vec3 fkWn; float fkFoam, fkDepth, fkCrest;
float fkRings(vec2 p, float t){ vec2 i = floor(p), f = fract(p) - 0.5; float h = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), k = fract(t * 1.1 + h); vec2 o = vec2(fract(h * 71.3), fract(h * 37.9)) * 0.5 - 0.25; float r = length(f - o); return smoothstep(0.05, 0.0, abs(r - k * 0.36)) * (1.0 - k) * step(h, 0.72); }
void fkWater(){
  vec2 P = vWp.xz; float t = uTime;
  #ifdef FK_FLOW
    vec2 fl = vFlow;
  #else
    vec2 fl = uFlow;
  #endif
  vec4 a, b;
  if (dot(fl, fl) > 0.0001) { float c = t * 0.35, p0 = fract(c), p1 = fract(c + 0.5), k = abs(p0 * 2.0 - 1.0); vec2 q = P * uScale.x; vec2 d = fl * uW1.z * 2.9; a = mix(texture2D(uWaves, q - d * p0), texture2D(uWaves, q - d * p1 + 0.37), k); b = mix(texture2D(uWaves, P.yx * uScale.y - d.yx * p0 * 0.7), texture2D(uWaves, P.yx * uScale.y - d.yx * p1 * 0.7 + 0.61), k); }
  else { a = texture2D(uWaves, P * uScale.x + uW1.xy * t * uW1.z); b = texture2D(uWaves, vec2(P.x * 0.8 - P.y * 0.6, P.x * 0.6 + P.y * 0.8) * uScale.y + uW2.xy * t * uW1.z * 0.8); }
  vec2 n = (a.xy + b.xy - 1.0) * 1.4; fkCrest = a.a * b.a;
  if (uRain > 0.01) { float d = length(vWp - cameraPosition); float rr = (fkRings(P * 1.9, t) + fkRings(P * 2.7 + 5.3, t + 0.4)) * uRain * (1.0 - smoothstep(12.0, 34.0, d)); fkCrest += rr * 1.2; n += rr * 0.6; }
  fkWn = normalize(vec3(n.x * uW1.w, 1.0, n.y * uW1.w));
  fkDepth = 5.0; float sd = 50.0;
  if (uHasDepth > 0.5) { vec2 uvd = (P - uBounds.xy) / uBounds.zw; vec2 e = vec2(uTexel) / uBounds.zw; float d0 = texture2D(uDepth, uvd).r; vec2 g = vec2(texture2D(uDepth, uvd + vec2(e.x, 0.0)).r - texture2D(uDepth, uvd - vec2(e.x, 0.0)).r, texture2D(uDepth, uvd + vec2(0.0, e.y)).r - texture2D(uDepth, uvd - vec2(0.0, e.y)).r) / (2.0 * uTexel);
    vec2 inb = step(abs(uvd - 0.5), vec2(0.5)); float k = inb.x * inb.y; fkDepth = mix(8.0, d0, k); sd = mix(50.0, d0 / clamp(length(g), 0.10, 1.2), k); }
  float w1 = texture2D(uNoise, P * 0.09 + t * 0.006).r - 0.5, w2 = texture2D(uNoise, P * 0.42 - t * 0.012).b, w3 = texture2D(uNoise, P * 0.021).a; float wob = w1 * 1.1 + (w2 - 0.5) * 0.5; float lap = 0.5 + 0.5 * sin(t * 0.9 + w3 * 14.0);
  float s = sd + wob * uW2.z * 1.3; float w = uW2.z * (0.75 + 0.5 * lap); float aa = max(fwidth(s), 0.03); float edge = 1.0 - smoothstep(w - aa, w + aa, s); float lines = 0.0;
  for (int i = 0; i < 2; i++) { float ph = fract(t * 0.085 + float(i) * 0.5 + w3 * 1.7); float at = uW2.w * (1.0 - ph) + w * 0.6; float th = uW2.z * 0.42 * ph + 0.02; float l = smoothstep(th + aa, th - aa * 0.2, abs(s - at)); lines = max(lines, l * smoothstep(0.30, 0.62, w2 + ph * 0.32) * smoothstep(0.0, 0.25, ph)); }
  fkFoam = max(edge, lines * 0.85); fkFoam *= 1.0 - smoothstep(0.62, 0.40, w2 + 0.30) * 0.65 * (1.0 - edge * 0.4);
  float cap = smoothstep(0.55, 0.9, fkCrest + (w2 - 0.5) * 0.6) * smoothstep(0.35, 0.9, uChop) * smoothstep(1.0, 3.0, fkDepth); fkFoam = max(fkFoam, cap * 0.55);
}
`;
export function makeWater(o = {}) {
  const kind = KIND[o.kind] ? o.kind : 'lake', K = KIND[kind]; let g = o.geometry; const own = !g;
  if (!g) { const [w, d] = Array.isArray(o.size) ? o.size : [o.size ?? 60, o.size ?? 60]; const s = (v) => clamp(Math.round(v / 9), 1, 96); g = new THREE.PlaneGeometry(w, d, s(w), s(d)); g.rotateX(-Math.PI / 2); }
  if (!g.attributes.normal) g.computeVertexNormals(); const flowA = !!g.attributes.flow; const f = o.flow ?? (kind === 'river' ? [0.86, 0.5] : [0, 0]); const wave = o.waves ?? (own ? K.wave : 0); const c = (h) => ({ value: new THREE.Color(h) });
  const u = { ...waterU, uZenith: skyU.uZenith, uMid: skyU.uMid, uHorizon: skyU.uHorizon, uKeyDir: skyU.uKeyDir, uHazeSunAmt: skyU.uHazeSunAmt, uNoise: { value: noiseTexture() }, uWaves: { value: waveTexture() }, uDepth: { value: null }, uHasDepth: { value: 0 }, uTexel: { value: 1 }, uBounds: { value: new THREE.Vector4(0, 0, 1, 1) },
    uShallow: c(o.shallow ?? K.shallow), uMidC: c(o.mid ?? K.mid), uDeep: c(o.deep ?? K.deep), uScale: { value: new THREE.Vector2(...K.scale) }, uFlow: { value: new THREE.Vector2(f[0], f[1]) }, uW1: { value: new THREE.Vector4(0.8, 0.45, K.speed, K.bump) }, uW2: { value: new THREE.Vector4(-0.55, 0.7, K.foam, K.reach) }, uSwell: { value: wave }, uClear: { value: K.clarity } };
  const m = toon({ color: '#ffffff', transparent: true, rim: 0, key: 'water-1' + (flowA ? 'f' : ''), patch: (s) => {
    Object.assign(s.uniforms, u); if (flowA) { s.vertexShader = '#define FK_FLOW\n' + s.vertexShader; s.fragmentShader = '#define FK_FLOW\n' + s.fragmentShader; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uTime, uSwell;\n#ifdef FK_FLOW\n attribute vec2 flow; varying vec2 vFlow;\n#endif')
      .replace('#include <project_vertex>', 'vec4 fkW0 = modelMatrix * vec4(transformed, 1.0); transformed.y += uSwell * (sin(fkW0.x * 0.16 + uTime * 0.9) + sin(fkW0.z * 0.21 - uTime * 0.7 + fkW0.x * 0.05)) * 0.5; vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#ifdef FK_FLOW\n vFlow = flow;\n#endif\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader.replace('void main() {', FRAG_PARS + 'uniform float uClear;\nvoid main() {')
      .replace('#include <map_fragment>', /* glsl */`fkWater(); { float d = max(fkDepth, 0.0), k1 = 1.0 - exp(-d * 1.15), k2 = 1.0 - exp(-d * 0.30); vec3 wc = mix(uShallow, uMidC, k1); wc = mix(wc, uDeep, k2 * 0.92); wc *= 1.0 + (fkCrest - 0.12) * 0.55;
          float fkA = mix(1.0 - uClear * 0.62, 0.97, 1.0 - exp(-d * 1.5)); diffuseColor = vec4(mix(wc, vec3(0.97, 0.99, 1.0), fkFoam), max(fkA, fkFoam * 0.96)); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(normalize(vec3(fkWn.x * 0.22, 1.0, fkWn.z * 0.22)), 0.0)).xyz);')
      .replace('vec3 fkV = normalize(vViewPosition);', /* glsl */`{ vec3 V = normalize(cameraPosition - vWp); float far = 1.0 / (1.0 + length(vWp - cameraPosition) * 0.03); vec3 N = normalize(vec3(fkWn.x * (0.10 + 0.34 * far), 1.0, fkWn.z * (0.10 + 0.34 * far))); float cz = clamp(dot(V, N), 0.0, 1.0); float fr = 0.05 + 0.80 * pow(1.0 - cz, 4.0); vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02; vec3 sk = fkGrad(normalize(R)); vec2 cq = R.xz / (R.y + 0.25); float cl = smoothstep(0.50, 0.66, texture2D(uNoise, cq * 0.16 + 0.1).g); sk = mix(sk, mix(sk, vec3(1.0), 0.5), cl * 0.5);
          outgoingLight = mix(outgoingLight, sk, fr * (1.0 - fkFoam)); vec3 Rs = reflect(-V, normalize(vec3(fkWn.x * 1.15, 1.0, fkWn.z * 1.15))); float sp = max(dot(Rs, uKeyDir), 0.0); float gl = smoothstep(0.962, 0.985, sp) * 0.55 + smoothstep(0.988, 0.996, sp) * 1.5; float sheen = pow(sp, 18.0) * 0.16; outgoingLight += uSunCol * (gl + sheen) * (1.0 - fkFoam) * (1.0 - uRain * 0.5); }
        vec3 fkV = normalize(vViewPosition);`);
  } });
  m.userData.water = u; const mesh = new THREE.Mesh(g, m); mesh.name = 'water:' + kind; mesh.receiveShadow = true; mesh.renderOrder = -10; mesh.userData.kind = kind;
  let tex = null, tries = 0; const heightFn = () => o.heightAt ?? (typeof G.world?.heightAt === 'function' ? (x, z) => G.world.heightAt(x, z) : null);
  /** Depth is only mapped inside the land (|x|,|z| < 470); open sea beyond it is simply deep. */
  const bake = () => { const h = heightFn(); if (!h || !Number.isFinite(h(0, 0))) return false; mesh.updateWorldMatrix(true, false); g.computeBoundingBox(); const b = g.boundingBox.clone().applyMatrix4(mesh.matrixWorld), pad = 2, R = 470, x0 = Math.max(b.min.x - pad, -R), z0 = Math.max(b.min.z - pad, -R), w = Math.max(1, Math.min(b.max.x + pad, R) - x0), d = Math.max(1, Math.min(b.max.z + pad, R) - z0), y = (b.min.y + b.max.y) / 2; const nx = clamp(Math.ceil(w / 0.8), 32, 640), nz = clamp(Math.ceil(d / 0.8), 32, 640), a = new Uint16Array(nx * nz); const half = THREE.DataUtils.toHalfFloat;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const v = h(x0 + (i + 0.5) / nx * w, z0 + (j + 0.5) / nz * d); a[j * nx + i] = half(clamp(Number.isFinite(v) ? y - v : 6, -8, 40)); }
    tex?.dispose(); tex = new THREE.DataTexture(a, nx, nz, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; u.uDepth.value = tex; u.uHasDepth.value = 1; u.uTexel.value = Math.max(w / nx, d / nz); u.uBounds.value.set(x0, z0, w, d); return true; };
  if (!u.uDepth.value) { tex = new THREE.DataTexture(new Uint16Array([THREE.DataUtils.toHalfFloat(6)]), 1, 1, THREE.RedFormat, THREE.HalfFloatType); tex.needsUpdate = true; u.uDepth.value = tex; }
  mesh.onBeforeRender = () => { if (tries < 0) return; if (o.heightAt === null || bake() || ++tries > 600) tries = -1; }; mesh.userData.rebake = bake; const md = m.dispose.bind(m); m.dispose = () => { tex?.dispose(); md(); };
  return mesh;
}
