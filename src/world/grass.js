// Living turf. Short grass, encounter grass and flowers are placed by the vertex shader from the same baked fields that paint the ground, so blades
// always stand on the land, match its colour at the root, and never grow on a path. The CPU only picks which 2.5 m cells are in view.
import * as THREE from 'three';
import { makeRng } from '../core/math.js';
import { toon } from '../gfx/toon.js';
import { TURF_PARS, glsl } from './terrain.js';
import { GRID, FLOWERS, TALL } from './layout.js';

const S = 2.5, CW = Math.floor((GRID.w - 1) / S), CH = Math.floor((GRID.h - 1) / S), PUSH = 12;
const QUALITY = { low: { n: 110, tall: 70, r: 42, rt: 90 }, medium: { n: 210, tall: 100, r: 60, rt: 130 }, high: { n: 340, tall: 130, r: 78, rt: 170 }, ultra: { n: 460, tall: 160, r: 95, rt: 200 } };

const PARS = /* glsl */`
attribute vec4 aBlade; attribute vec4 aRand; attribute vec3 aCell;
uniform vec4 uPush[${PUSH}]; uniform int uPushN; uniform float uR; uniform vec3 uEye; varying vec3 vCol; varying float vT;
vec3 fkPos; vec3 fkGN;
vec3 fkWindAt(vec2 p){ // slow gust fronts roll across the field; z = gust strength for the sheen
  float s = length(uWind.xz); vec2 d = uWind.xz / max(s, 0.05); float g = textureLod(uNoise, p * 0.0105 - d * uTime * 0.045, 0.0).r, f = textureLod(uNoise, p * 0.041 - d * uTime * 0.10, 0.0).a;
  g = smoothstep(0.38, 0.78, g); return vec3(d * min(s, 2.6) * (0.10 + 0.42 * g + 0.30 * (f - 0.5)), g * min(s, 1.6)); }
/** Bend at height k (0..1) of a stalk h metres tall. */
void fkBend(vec2 root, float h, float k, vec3 wind, inout vec3 q){
  vec2 off = wind.xy * h * pow(k, 1.6); float squash = 1.0;
  for (int i = 0; i < ${PUSH}; i++) { if (i >= uPushN) break; vec4 a = uPush[i]; vec2 d = root - a.xy; float l = length(d), w = 1.0 - smoothstep(a.z * 0.30, a.z, l); off += d / max(l, 0.05) * w * h * 0.85 * k; squash *= 1.0 - 0.55 * w; }
  float o2 = dot(off, off) / max(h * h, 1e-4); q.xz += off; q.y *= squash * (1.0 - 0.32 * min(o2, 1.4)); }
`;
const BLADE = (tall) => /* glsl */`
{
  float ca = cos(aCell.z), sa = sin(aCell.z); vec2 b = aBlade.xy; vec2 p = aCell.xy + vec2(b.x * ca - b.y * sa, b.x * sa + b.y * ca) * ${S.toFixed(2)}; vec2 uv = fkGridUV(p);
  vec4 hn = textureLod(uHN, uv, 0.0), a = textureLod(uMA, uv, 0.0), m = textureLod(uMB, uv, 0.0), c = textureLod(uMC, uv, 0.0); fkGN = vec3(hn.y, sqrt(max(0.0, 1.0 - hn.y * hn.y - hn.z * hn.z)), hn.z);
  vec4 n1 = textureLod(uNoise, p * 0.0125, 0.0), n2 = textureLod(uNoise, p * 0.055, 0.0), n3 = textureLod(uNoise, vec2(p.x - p.y, p.x + p.y) * 0.21, 0.0); float wob = (n2.a - 0.5) * 0.9 + (n3.a - 0.5) * 0.32, wide = textureLod(uNoise, p * 0.0037, 0.0).a, clover = fkClover(n1, n2), wear = c.a, fresh = fkSettle(n1.a, n2.r, n2.a, hn.w) * (1.0 - 0.45 * m.b);
  vec3 turf = fkTurf(n1.r * 0.6 + n1.g * 0.4, n2.g, c.g, m.b, wide, clover, wear); turf *= 1.0 + clamp(hn.w, -0.6, 0.6) * 0.26;
  float dist = distance(uEye, vec3(p.x, hn.x, p.y)); float r1 = aBlade.z, t = position.y;
  ${tall ? /* glsl */`
  float sd = (a.b - 0.5) * 8.0 + wob * 0.7; float grow = smoothstep(1.15, -1.7, sd + (aRand.w - 0.5) * 0.9); float keep = min(1.0, pow(26.0 / max(dist, 1.0), 1.15)); float fade = 1.0 - smoothstep(uR * 0.80, uR, dist + aRand.x * 6.0);
  float h = (0.62 + 0.42 * aRand.y + 0.22 * (n2.r - 0.5)) * mix(0.30, 1.0, smoothstep(0.0, 0.9, grow)) * step(r1 * 0.85 + 0.04, grow * 1.5) * fade * smoothstep(0.0, 0.10, keep * 1.10 - aBlade.w); float w = 0.058 * (0.8 + 0.5 * aRand.z) / sqrt(max(keep, 0.05)); float reed = step(0.35, c.r) * step(c.r, 0.55); h *= (1.0 + 0.45 * reed) * (1.0 - 0.20 * fresh) * (1.0 - 0.6 * wear); w *= 1.0 - 0.25 * reed;`
  : /* glsl */`
  float pd = (a.r - 0.5) * 8.0 + wob * 0.75; float dens = m.a * smoothstep(0.0, 0.22, pd); float keep = min(1.0, pow(13.0 / max(dist, 1.0), 1.25)); float fade = 1.0 - smoothstep(uR * 0.70, uR, dist + aRand.x * 8.0);
  float h = mix(0.15, 0.34, aRand.y * aRand.y * 0.6 + 0.4 * n2.r) * smoothstep(r1 * 0.8, r1 * 0.8 + 0.2, dens) * fade * smoothstep(0.0, 0.10, keep * 1.10 - aBlade.w); h *= 1.0 + 0.5 * c.g; float tuft = smoothstep(0.60, 0.72, n3.a * 0.65 + n2.b * 0.35 + (wide - 0.5) * 0.25) * (1.0 - clover); h *= (1.0 + 0.85 * tuft) * (1.0 - 0.45 * clover) * (1.0 - 0.62 * wear) * (1.0 - 0.38 * fresh); float w = 0.034 * (0.8 + 0.5 * aRand.z) * min(3.4, 1.0 / sqrt(max(keep, 0.03)));`}
  float ring = 1.0 - uClear.w * (1.0 - smoothstep(uClear.z - 1.2, uClear.z + 0.4, distance(p, uClear.xy) + wob)); h *= ring;
  vec2 to = p - uEye.xz; to /= max(length(to), 0.01); float ang = (aRand.x - 0.5) * 1.7; vec2 side = vec2(-to.y, to.x); side = vec2(side.x * cos(ang) - side.y * sin(ang), side.x * sin(ang) + side.y * cos(ang));
  float la = aRand.x * 43.0; vec2 lean = vec2(cos(la), sin(la)) * (0.12 + 0.30 * aRand.w) * h * t * t; vec3 wind = fkWindAt(p); vec3 q = vec3(0.0, h * t, 0.0); q.xz += side * position.x * w * step(0.001, h) + lean; fkBend(p, h, t, wind, q);
  fkPos = vec3(p.x, hn.x - 0.03, p.y) + q; vT = t;
  ${tall ? /* glsl */`
  float into = smoothstep(0.10, 0.75, grow); vec3 root = mix(turf * 0.86, fkTallTone(c.r) * 0.80, into); vec3 tip = mix(turf * vec3(1.18, 1.14, 1.0), fkTallTip(c.r), into);
  tip *= 0.88 + 0.24 * aRand.w + 0.16 * wind.z; vCol = mix(root, tip, smoothstep(0.05, 0.95, t) * (0.80 + 0.2 * n2.g));`
  : /* glsl */`
  vec3 tip = turf * vec3(1.24, 1.18, 1.04) * (0.93 + 0.15 * aRand.w + 0.10 * wind.z); tip = mix(tip, vec3(0.86, 0.92, 0.98), m.r * 0.75); vCol = mix(turf * 0.90, tip, t);`}
  vCol = mix(vCol, vec3(0.70, 0.79, 0.91) * (0.94 + 0.10 * aRand.w), smoothstep(0.0, 0.30, fresh * 1.12 - aRand.z * aRand.z * 0.95) * mix(0.94, 0.86, t));      // whole blades go white, one in six keeps its green vCol *= 1.0 - 0.15 * uWet * (1.0 - fresh);
}
vec3 objectNormal = fkGN;
`;
/** One cell of stalks: aBlade = offset, chance, order (so distant detail levels are prefixes of the near one); aRand = four dice. */
function cell(count, total, rows, seed) {
  const r = makeRng(seed), widths = { 4: [[0, 0.75], [0.36, 1], [0.70, 0.72]], 3: [[0, 0.85], [0.5, 1]], 2: [[0, 1]] }[rows], nv = widths.length * 2 + 1, P = new Float32Array(count * nv * 3), B = new Float32Array(count * nv * 4), R = new Float32Array(count * nv * 4), I = [];
  for (let i = 0; i < count; i++) { const g = Math.ceil(Math.sqrt(total)), k = (i * 0.754877666 % 1), l = (i * 0.569840291 % 1), b = [k - 0.5 + (r() - 0.5) / g, l - 0.5 + (r() - 0.5) / g, r(), i / total], d = [r(), r(), r(), r()], o = i * nv; let v = o; const put = (x, y) => { P.set([x, y, 0], v * 3); B.set(b, v * 4); R.set(d, v * 4); v++; };
    for (const [t, w] of widths) { put(-w, t); put(w, t); } put(0, 1); for (let q = 0; q < widths.length - 1; q++) { const a = o + q * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const e = o + widths.length * 2 - 2; I.push(e, e + 1, e + 2); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aBlade', new THREE.BufferAttribute(B, 4)); g.setAttribute('aRand', new THREE.BufferAttribute(R, 4)); g.setIndex(I); return g;
}
class Layer {
  constructor(geo, mat, cap, name) { this.attr = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aCell', this.attr); geo.instanceCount = 0; this.cap = cap; this.n = 0; this.mesh = new THREE.Mesh(geo, mat); this.mesh.name = name; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false; }
  push(x, z, a) { if (this.n >= this.cap) return; const o = this.n++ * 3, d = this.attr.array; d[o] = x; d[o + 1] = z; d[o + 2] = a; }
  flush() { this.mesh.geometry.instanceCount = this.n; this.mesh.visible = this.n > 0; if (!this.n) return; this.attr.clearUpdateRanges(); this.attr.addUpdateRange(0, this.n * 3); this.attr.needsUpdate = true; }
}
export class Grass {
  constructor(terrain) {
    this.terrain = terrain; this.group = new THREE.Group(); this.group.name = 'grass'; this.quality = null; this.layers = []; this.u = { uPush: { value: Array.from({ length: PUSH }, () => new THREE.Vector4()) }, uPushN: { value: 0 }, uEye: { value: new THREE.Vector3() } };
    this.frustum = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.planes = new Float32Array(24); this.counts = { cells: 0 };
  }
  /** Bend blades round actors: [{x,z,r}] or [{pos:{x,z},radius}], nearest first; up to 12. */
  setPush(list, n = list?.length ?? 0) { const v = this.u.uPush.value; n = Math.min(n, PUSH); for (let i = 0; i < n; i++) { const a = list[i], p = a.pos ?? a; v[i].set(p.x, p.z, a.r ?? a.radius ?? 0.8, 0); } this.u.uPushN.value = n; }
  material(tall, R) {
    const own = { uR: { value: R } }; return toon({ color: '#ffffff', side: THREE.DoubleSide, rim: 0, bands: 0.82, key: tall ? 'grass-tall' : 'grass-short', patch: (s) => {
      Object.assign(s.uniforms, this.terrain.uniforms, this.u, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uWind;\n' + TURF_PARS + PARS).replace('#include <beginnormal_vertex>', BLADE(tall)).replace('#include <begin_vertex>', 'vec3 transformed = fkPos;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol; varying float vT;').replace('#include <color_fragment>', 'diffuseColor.rgb = vCol;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); } });
  }
  build(quality = 'high') {
    const Q = QUALITY[quality] ?? QUALITY.high; this.clearLayers(); this.quality = quality; this.Q = Q; this.terrain.uniforms.uGrassR.value = Q.r; this.terrain.uniforms.uTallR.value = Q.rt; this.index();
    const short = this.material(false, Q.r), long = this.material(true, Q.rt); this.mats = [short, long]; const n = Q.n, t = Q.tall;
    this.near = new Layer(cell(n, n, 4, 1), short, 260, 'grass_near'); this.mid = new Layer(cell(Math.ceil(n * 0.80), n, 3, 1), short, 900, 'grass_mid'); this.far = new Layer(cell(Math.ceil(n * 0.27), n, 2, 1), short, 3600, 'grass_far');
    this.tNear = new Layer(cell(t, t, 4, 2), long, 420, 'tall_near'); this.tFar = new Layer(cell(Math.ceil(t * 0.62), t, 3, 2), long, 1500, 'tall_far'); this.layers = [this.near, this.mid, this.far, this.tNear, this.tFar]; for (const l of this.layers) this.group.add(l.mesh); this.flowers(Q);
  }
  /** Which cells can grow anything, and how high they sit. */
  index() {
    const T = this.terrain, W = GRID.w; this.flag = new Uint8Array(CW * CH); this.cy = new Float32Array(CW * CH); this.tall = [];
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const c = j * CW + i, x0 = Math.floor(i * S), z0 = Math.floor(j * S); let d = 0, t = 9, y = 0; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const o = Math.min(GRID.h - 1, z0 + b) * W + Math.min(W - 1, x0 + a); if (T.dens[o] > d) d = T.dens[o]; if (T.sdTall[o] < t) t = T.sdTall[o]; y += T.h[o]; } this.flag[c] = (d > 0.06 ? 1 : 0) | (t < 1.4 ? 2 : 0); this.cy[c] = y / 16; if (t < 1.4) this.tall.push(i, j); }
  }
  /** Drifts of flowers and specks in the long grass: fixed positions, culled in 20 m blocks. */
  flowers(Q) {
    const r = makeRng(77), T = this.terrain, list = [], C = { daisy: ['#FFFDF6', '#FFFDF6', 1.0], buttercup: ['#FFD63B', '#FFE26B', 0.8], poppy: ['#E8452F', '#F0603E', 1.45], bluebell: ['#6F7BE0', '#8E8AF0', 1], heather: ['#C274C4', '#D893CE', 1], campion: ['#F083B4', '#F7A3C8', 1.0] }, INNER = { daisy: '#FFC22E', buttercup: '#F2A900', poppy: '#3A2430', campion: '#FFF3F7' }, c = new THREE.Color(), e = new THREE.Color();
    const add = (x, z, kind, lift) => { if (T.sample(T.dens, x, z) < 0.3 || Math.min(T.sample(T.sdPath, x, z), T.sample(T.sdCob, x, z)) < 0.35) return; const y = T.ground(x, z); if (y < 0.15) return; const k = C[kind]; c.set(r.chance(0.5) ? k[0] : k[1]); e.set(INNER[kind] ?? k[1]); list.push({ x, y, z, h: (lift || (kind === 'bluebell' || kind === 'heather' ? 0.30 : 0.24)) * (0.75 + r() * 0.5), s: k[2] * (0.8 + r() * 0.4), c: [c.r, c.g, c.b], e: [e.r, e.g, e.b], spike: kind === 'bluebell' || kind === 'heather', a: r() * 6.28, seed: r() }); };
    for (const [x, z, rx, rz, kind] of FLOWERS) { const knots = Array.from({ length: Math.ceil(rx * rz / 14) }, () => { const a = r() * 6.28, q = Math.sqrt(r()); return [x + Math.cos(a) * rx * q, z + Math.sin(a) * rz * q, 1 + r() * 1.7]; }); const n = Math.round(rx * rz * 1.15); for (let i = 0; i < n; i++) { const k = r.pick(knots), a = r() * 6.28, q = Math.pow(r(), 0.7) * k[2]; add(k[0] + Math.cos(a) * q, k[1] + Math.sin(a) * q, kind, 0); } }
    const speck = { meadow: ['daisy', 'buttercup', 'campion'], wood: ['bluebell', 'campion'], heath: ['heather', 'buttercup'], frost: ['daisy'], reed: ['buttercup'] }; for (const t of TALL) { const [x, z, rx, rz, a] = t.e, kinds = speck[t.kind], n = Math.round(rx * rz * 1.3); for (let i = 0; i < n; i++) { const q = Math.sqrt(r()) * 0.95, b = r() * 6.28, u = Math.cos(b) * q * rx, v = Math.sin(b) * q * rz, px = x + u * Math.cos(a) - v * Math.sin(a), pz = z + u * Math.sin(a) + v * Math.cos(a); if (T.sample(T.sdTall, px, pz) < -0.3) add(px, pz, kinds[Math.floor(r() * r() * kinds.length)], 0.78); } }
    const mat = toon({ color: '#ffffff', side: THREE.DoubleSide, rim: 0, bands: 0.4, key: 'grass-flower', patch: (s) => { Object.assign(s.uniforms, this.terrain.uniforms, this.u, { uR: { value: Math.min(Q.r, 80) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uWind;\nattribute vec4 aF0; attribute vec3 aF1; attribute vec3 aF2; attribute vec4 aF3; attribute float aPart;\n' + TURF_PARS + PARS.replace('attribute vec4 aBlade; attribute vec4 aRand; attribute vec3 aCell;', ''))
        .replace('#include <beginnormal_vertex>', /* glsl */`{ vec2 p = aF0.xz; vec2 uv = fkGridUV(p); vec4 hn = textureLod(uHN, uv, 0.0); fkGN = normalize(vec3(hn.y, sqrt(max(0.0, 1.0 - hn.y * hn.y - hn.z * hn.z)), hn.z)); float d = distance(uEye, aF0.xyz); float f = (1.0 - smoothstep(uR * 0.7, uR, d + aF3.w * 6.0)) * (1.0 - uClear.w * (1.0 - smoothstep(uClear.z - 1.0, uClear.z + 0.5, distance(p, uClear.xy)))); float big = 1.0 + smoothstep(14.0, 60.0, d) * 0.9;
          float h = aF0.w * f, ca = cos(aF3.y), sa = sin(aF3.y); vec3 v = position; float k = aPart < 0.5 ? v.y : 1.0; vec3 q = vec3(v.x, 0.0, v.z) * aF3.x * f * (aPart < 0.5 ? 1.0 : big); q.xz = vec2(q.x * ca - q.z * sa, q.x * sa + q.z * ca); float head = aPart < 0.5 ? 0.0 : v.y * aF3.x * f * big; vec3 b = vec3(0.0, h * k, 0.0); fkBend(p, h, k, fkWindAt(p), b); fkPos = aF0.xyz + b + q + vec3(0.0, head, 0.0);
          vCol = aPart < 0.5 ? ${glsl('#5E9E3E')} : aPart < 1.5 ? aF1 : aF2; vT = 1.0; } vec3 objectNormal = fkGN;`).replace('#include <begin_vertex>', 'vec3 transformed = fkPos;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol; varying float vT;').replace('#include <color_fragment>', 'diffuseColor.rgb = vCol;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); } }); this.mats.push(mat);
    this.beds = [false, true].map((spike) => new Bed(spike ? spikeHead() : discHead(), mat, list.filter((f) => f.spike === spike), spike ? 'flowers_spike' : 'flowers')); for (const b of this.beds) this.group.add(b.mesh);
  }
  update(dt, cam) {
    if (!this.near) return; const e = cam.position; this.u.uEye.value.copy(e); this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const P = this.planes; for (let i = 0; i < 6; i++) { const p = this.frustum.planes[i]; P[i * 4] = p.normal.x; P[i * 4 + 1] = p.normal.y; P[i * 4 + 2] = p.normal.z; P[i * 4 + 3] = p.constant; }
    for (const l of this.layers) l.n = 0; const R = this.Q.r + 2, x0 = GRID.x0, z0 = GRID.z0, i0 = Math.max(0, Math.floor((e.x - R - x0) / S)), i1 = Math.min(CW - 1, Math.floor((e.x + R - x0) / S)), j0 = Math.max(0, Math.floor((e.z - R - z0) / S)), j1 = Math.min(CH - 1, Math.floor((e.z + R - z0) / S)), R2 = R * R;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * CW + i; if (!(this.flag[c] & 1)) continue; const x = x0 + (i + 0.5) * S, z = z0 + (j + 0.5) * S, dx = x - e.x, dz = z - e.z, dy = this.cy[c] - e.y, d2 = dx * dx + dz * dz + dy * dy; if (d2 > R2 || !this.sees(x, this.cy[c], z, 2.3)) continue; (d2 < 196 ? this.near : d2 < 1296 ? this.mid : this.far).push(x, z, ((i * 7 + j * 13) & 3) * 1.5707963); }
    const T = this.tall, RT = this.Q.rt * this.Q.rt; for (let k = 0; k < T.length; k += 2) { const i = T[k], j = T[k + 1], c = j * CW + i, x = x0 + (i + 0.5) * S, z = z0 + (j + 0.5) * S, dx = x - e.x, dz = z - e.z, dy = this.cy[c] - e.y, d2 = dx * dx + dz * dz + dy * dy; if (d2 > RT || !this.sees(x, this.cy[c] + 0.5, z, 2.6)) continue; (d2 < 900 ? this.tNear : this.tFar).push(x, z, ((i * 5 + j * 11) & 3) * 1.5707963); }
    for (const l of this.layers) l.flush(); for (const b of this.beds) b.update(this, e, Math.min(this.Q.r, 80));
  }
  sees(x, y, z, r) { const P = this.planes; for (let i = 0; i < 24; i += 4) if (P[i] * x + P[i + 1] * y + P[i + 2] * z + P[i + 3] < -r) return false; return true; }
  clearLayers() { for (const l of [...this.layers, ...(this.beds ?? [])]) { l.mesh.removeFromParent(); l.mesh.geometry.dispose(); } for (const m of this.mats ?? []) m.dispose(); this.layers = []; this.beds = []; }
  dispose() { this.clearLayers(); }
}
/** Flowers grouped in blocks; visible blocks are packed to the front of the instance buffer when the set changes. */
class Bed {
  constructor(geo, mat, list, name) {
    const B = 20, by = new Map(); for (const f of list) { const k = Math.floor(f.x / B) * 1000 + Math.floor(f.z / B); (by.get(k) ?? by.set(k, []).get(k)).push(f); } const n = list.length; this.src = new Float32Array(n * 14); this.blocks = []; let o = 0;
    for (const l of by.values()) { let x = 0, y = 0, z = 0; for (const f of l) { x += f.x; y += f.y; z += f.z; this.src.set([f.x, f.y - 0.02, f.z, f.h, ...f.c, ...f.e, f.s, f.a, f.seed, f.seed], o * 14); o++; } this.blocks.push({ x: x / l.length, y: y / l.length, z: z / l.length, at: o - l.length, n: l.length }); }
    this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(Math.max(1, n) * 14), 14, 1).setUsage(THREE.DynamicDrawUsage); const A = (s, k) => new THREE.InterleavedBufferAttribute(this.buf, s, k); geo.setAttribute('aF0', A(4, 0)); geo.setAttribute('aF1', A(3, 4)); geo.setAttribute('aF2', A(3, 7)); geo.setAttribute('aF3', A(4, 10)); geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(geo, mat); this.mesh.name = name; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false; this.key = -1;
  }
  update(g, e, R) { let key = 0, n = 0; for (let i = 0; i < this.blocks.length; i++) { const b = this.blocks[i], d = Math.hypot(b.x - e.x, b.z - e.z); b.on = d < R + 14 && g.sees(b.x, b.y, b.z, 15); if (b.on) { key = (Math.imul(key, 31) + i + 1) | 0; n += b.n; } } if (key === this.key) return; this.key = key; let o = 0; for (const b of this.blocks) if (b.on) { this.buf.array.set(this.src.subarray(b.at * 14, (b.at + b.n) * 14), o * 14); o += b.n; } this.mesh.geometry.instanceCount = n; this.mesh.visible = n > 0; if (n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, n * 14); this.buf.needsUpdate = true; } }
}
function pack(P, K, I) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g; }
/** Stem, five cupped petals and an eye. */
function discHead() { const P = [-0.008, 0, 0, 0.008, 0, 0, 0, 1, 0], K = [0, 0, 0], I = [0, 1, 2], v = (x, y, z, k) => { P.push(x, y, z); K.push(k); return K.length - 1; }; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832, b = 0.52, c = v(0, 0, 0, 1), l = v(Math.cos(a - b) * 0.052, 0.012, Math.sin(a - b) * 0.052, 1), t = v(Math.cos(a) * 0.075, 0.022, Math.sin(a) * 0.075, 1), r = v(Math.cos(a + b) * 0.052, 0.012, Math.sin(a + b) * 0.052, 1); I.push(c, l, t, c, t, r); } const m = v(0, 0.026, 0, 2), ring = [0, 1, 2, 3, 4].map((i) => v(Math.cos(i * 1.2566) * 0.022, 0.012, Math.sin(i * 1.2566) * 0.022, 2)); ring.forEach((q, i) => I.push(m, q, ring[(i + 1) % 5])); return pack(P, K, I); }
/** Bells or heather: little florets stepping down one stem. */
function spikeHead() { const P = [-0.008, 0, 0, 0.008, 0, 0, 0, 1, 0], K = [0, 0, 0], I = [0, 1, 2]; for (let i = 0; i < 6; i++) { const a = i * 2.4, y = 0.02 - i * 0.026, r = 0.018 + i * 0.004, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.026 + i * 0.002, o = K.length, k = i % 2 ? 1 : 2; P.push(x, y + s, z, x - s, y - s * 0.6, z - s * 0.5, x + s, y - s * 0.6, z - s * 0.5, x, y - s * 0.6, z + s); K.push(k, k, k, k); I.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 3, o + 1); } return pack(P, K, I); }
