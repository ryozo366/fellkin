// Towns, hamlets, ruins and bridges. First half: the building kit (shared with interiors.js). Second half: the places themselves.
// Every place is composed from GLB props and a few procedural pieces, then baked: one mesh per surface texture per district.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { G } from '../core/game.js';
import { clamp, damp, lerp, smooth, makeRng } from '../core/math.js';
import { toon, glow, toonGlobals } from '../gfx/toon.js';
import { addService, Beacons } from './services.js';

const optional = import.meta.glob(['./props.js', '../gfx/textures.js']);
const mods = {};
/** Loads the sibling modules this file can use; safe to call more than once. */
export async function loadKit() { await Promise.all(Object.entries(optional).map(async ([k, f]) => { mods[k.split('/').pop().replace('.js', '')] ??= await f(); })); return mods; }

// ───────────────────────── surfaces ─────────────────────────
const FLAT = { brick: '#B4553D', brick_dark: '#8A4034', stone: '#B9AE9C', drystone: '#ADA596', cobble: '#A79F97', thatch: '#D3B06A', slate_roof: '#56657A', tile_roof: '#B65A41', timber: '#7A5538', plaster: '#F0E4CC', planks: '#A97F55', grass: '#7CBF45', path: '#E3C08E', sand: '#EBD3A0', rock: '#9C968F', moss: '#7D9B4A', metal: '#8794A3' };
/** Night level 0..1 shared by every lit window and lamp. */
export const night = { value: 0 };
const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); lampMat.name = 'lamp';     // dims by day
const shared = new Map([['lamp', { mat: lampMat, avg: null }]]), tints = new Map();
function average(map) { // mean linear colour, so a tint lands on the colour it names
  try { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(map.image, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data, a = new THREE.Color(0, 0, 0), t = new THREE.Color(); for (let i = 0; i < d.length; i += 4) a.add(t.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace)); return a.multiplyScalar(1 / 64); } catch { return null; }
}
function shade(base) {
  if (shared.has(base)) { const e = shared.get(base); if (e.avg === undefined) e.avg = e.mat.map ? average(e.mat.map) : null; return e; }
  let e; if (base === 'plain') e = { mat: toon({ vertexColors: true }), avg: null }; else if (base === 'glow') e = { mat: glow({ vertexColors: true, strength: 1.5 }), avg: null };
  else { let map = null; try { map = mods.textures?.tex?.(base) ?? null; } catch { map = null; } e = map ? { mat: toon({ map, vertexColors: true }), avg: average(map) } : { mat: shade('plain').mat, avg: null, flat: new THREE.Color(FLAT[base] ?? '#ccc') }; }
  if (!e.flat) e.mat.name = base; shared.set(base, e); return e;
}
/** 'brick#B4553D' | 'plain#C04030' | 'glow#FFD98A' (always lit) | 'lamp#FFD98A' (lit at night) | Material → { mat, color }. Colours are baked into vertices, so one material serves every tint. */
function surface(m, indoors) {
  if (typeof m !== 'string') return { mat: m.name === 'glow' && !indoors ? lampMat : m, color: WHITE };
  if (tints.has(m)) return tints.get(m); const [base, hex] = m.split('#'), e = shade(base); const color = hex ? new THREE.Color('#' + hex) : e.flat?.clone() ?? new THREE.Color('#fff');
  if (hex && e.avg) { color.r /= Math.max(0.02, e.avg.r); color.g /= Math.max(0.02, e.avg.g); color.b /= Math.max(0.02, e.avg.b); } const r = { mat: e.mat, color }; tints.set(m, r); return r;
}
const WHITE = new THREE.Color('#fff');
/** Props and hand-made pieces share materials by name wherever they can. */
const adopt = (mat) => { if (mat.name && mat.name !== 'glow' && !/leafcard/.test(mat.name) && !shared.has(mat.name)) shared.set(mat.name, { mat }); };

// ───────────────────────── geometry baking ─────────────────────────
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _nm = new THREE.Matrix3();
export const compose = (x, y, z, yaw = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, yaw, rz, 'YXZ')), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s));
/** parts: [{geo, matrix, color, foot}] → one indexed geometry with position, normal, uv, color. foot = ground height used for a soft darkening toward the base. */
function bake(parts) {
  let nv = 0, ni = 0; for (const p of parts) { const c = p.geo.attributes.position.count; nv += c; ni += p.geo.index ? p.geo.index.count : c; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0;
  for (const p of parts) {
    const { position: gp, normal: gn, uv: gu, color: gc } = p.geo.attributes, idx = p.geo.index, n = gp.count, flip = p.matrix.determinant() < 0; _nm.getNormalMatrix(p.matrix);
    for (let k = 0; k < n; k++) {
      _v.fromBufferAttribute(gp, k).applyMatrix4(p.matrix); const o = (v + k) * 3; P[o] = _v.x; P[o + 1] = _v.y; P[o + 2] = _v.z;
      let sh = 1; if (p.foot != null) { const h = clamp((_v.y - p.foot) / 2.6); sh = 0.80 + 0.20 * h; }
      if (gn) { _w.fromBufferAttribute(gn, k).applyMatrix3(_nm).normalize(); N[o] = _w.x; N[o + 1] = _w.y; N[o + 2] = _w.z; } else N[o + 1] = 1;
      if (gu) { U[(v + k) * 2] = gu.getX(k); U[(v + k) * 2 + 1] = gu.getY(k); }
      C[o] = p.color.r * sh * (gc ? gc.getX(k) : 1); C[o + 1] = p.color.g * sh * (gc ? gc.getY(k) : 1); C[o + 2] = p.color.b * Math.min(1, sh * 1.03) * (gc ? gc.getZ(k) : 1);
    }
    const c = idx ? idx.count : n; for (let k = 0; k < c; k += 3) { const a = idx ? idx.getX(k) : k, b = idx ? idx.getX(k + 1) : k + 1, d = idx ? idx.getX(k + 2) : k + 2; I[i++] = v + a; I[i++] = v + (flip ? d : b); I[i++] = v + (flip ? b : d); } v += n;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
const tally = (parts) => parts.reduce((a, p) => a + (p.geo.index?.count ?? p.geo.attributes.position.count), 0);
/** A part as it needs to be from far away: gone, melted, or as it was. */
function plainer(p, cell) { const g = p.geo; g.boundingSphere ?? g.computeBoundingSphere(); const k = p.matrix.getMaxScaleOnAxis(); if (g.boundingSphere.radius * k < cell * 0.8) return null; const n = (g.index?.count ?? g.attributes.position.count) / 3; return n < 40 || !mods.props?.coarse ? p : { ...p, geo: mods.props.coarse(g, +(cell / k).toFixed(3)) }; }
/** Box-projected UVs in metres, so a brick is the same size on every wall. */
function metreUV(g, flatN = false) {
  if (g.index) g = g.toNonIndexed(); if (flatN) g.computeVertexNormals(); const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); const x = Math.abs(b.x), y = Math.abs(b.y), z = Math.abs(b.z);
    for (let k = i; k < i + 3; k++) { const X = p.getX(k), Y = p.getY(k), Z = p.getZ(k); uv[k * 2] = x > y && x > z ? (b.x > 0 ? -Z : Z) : X * (z >= y && b.z < 0 ? -1 : 1); uv[k * 2 + 1] = y >= x && y >= z ? -Z : Y; } }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
/** Collects parts by surface; build() bakes them. Boxes and cylinders stand on y (their base); a cylinder laid on its side is centred on y. Metres. */
export class Builder {
  /** cell > 0 splits the result by a grid of that many metres so a town can be frustum-culled. */
  constructor(cell = 0) { this.sets = new Map(); this.M = new THREE.Matrix4(); this.foot = null; this.cell = cell; this.indoors = false; }
  add(mat, geo, matrix, { tint = null, foot = this.foot } = {}) { const s = surface(mat, this.indoors); const color = tint ? s.color.clone().multiply(tint) : s.color; const m = this.M.clone().multiply(matrix), e = m.elements, k = this.cell ? Math.floor(e[12] / this.cell) * 512 + Math.floor(e[14] / this.cell) : 0;
    let by = this.sets.get(s.mat); if (!by) this.sets.set(s.mat, (by = new Map())); let list = by.get(k); if (!list) by.set(k, (list = [])); list.push({ geo, matrix: m, color, foot }); return this; }
  at(x, y, z, yaw, fn, s = 1) { const old = this.M; this.M = old.clone().multiply(compose(x, y, z, yaw, s)); fn(this); this.M = old; return this; }
  box(mat, x, y, z, w, h, d, { r = 0, ry = 0, rx = 0, rz = 0, ...o } = {}) { const g = r ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d); return this.add(mat, metreUV(g), compose(x, y + h / 2, z, ry, 1, rx, rz), o); }
  cyl(mat, x, y, z, r0, r1, h, { seg = 14, rx = 0, ry = 0, rz = 0, open = false, ...o } = {}) { const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, open); const u = g.attributes.uv, c = Math.max(r0, r1) * 6.283; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * c, u.getY(i) * h); return this.add(mat, g, compose(x, Math.max(Math.abs(rx), Math.abs(rz)) > 0.9 ? y : y + h / 2, z, ry, 1, rx, rz), o); }
  lathe(mat, x, y, z, prof, { seg = 20, ...o } = {}) { return this.add(mat, new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), seg), compose(x, y, z), o); }
  ball(mat, x, y, z, r, { sx = 1, sy = 1, sz = 1, seg = 14, ry = 0, ...o } = {}) { return this.add(mat, new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.65 | 0)), compose(x, y, z, ry, [sx, sy, sz]), o); }
  tube(mat, pts, r, { seg = 6, n = pts.length * 4, closed = false, ...o } = {}) { return this.add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), n, r, seg, closed), compose(0, 0, 0), o); }
  /** Flat outline [[x,y]…] extruded along z by d, centred on z. */
  slab(mat, x, y, z, outline, d, { ry = 0, rx = 0, rz = 0, holes = [], ...o } = {}) { const s = new THREE.Shape(outline.map((p) => new THREE.Vector2(...p))); for (const h of holes) s.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(...p)))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -d / 2); return this.add(mat, metreUV(g), compose(x, y, z, ry, 1, rx, rz), o); }
  geo(mat, g, x = 0, y = 0, z = 0, yaw = 0, o = {}) { return this.add(mat, g, compose(x, y, z, yaw, o.s ?? 1, o.rx ?? 0, o.rz ?? 0), o); }
  /** melt > 0 also bakes a twin for the distance with everything finer than that many metres gone; District.show() swaps them. */
  build({ cast = true, receive = true, name = '', melt = 0 } = {}) {
    const out = []; for (const [mat, by] of this.sets) for (const parts of by.values()) { const m = new THREE.Mesh(bake(parts), mat); if (melt) { const few = parts.map((p) => plainer(p, melt)).filter(Boolean); if (few.length && tally(few) < tally(parts) * 0.75) m.userData.lod = [m.geometry, bake(few)]; } const lit = !!mat.isMeshBasicMaterial; m.castShadow = cast && !lit; m.receiveShadow = receive && !lit; m.name = `${name}:${mat.name}`; m.matrixAutoUpdate = false; if (mat.userData.depthMaterial) m.customDepthMaterial = mat.userData.depthMaterial; out.push(m); }
    this.sets.clear(); return out;
  }
}

// ───────────────────────── prop templates ─────────────────────────
const templates = new Map(), loading = new Map(); export const missing = new Set();
/** Loads a prop once and measures it: parts per surface, moving nodes, bounds and the solid footprint at walking height. */
export function loadProp(name) {
  if (!loading.has(name)) loading.set(name, (async () => {
    let src = null; try { src = await mods.props?.prop?.(name); } catch (e) { console.info('[settlements] prop unavailable:', name, e?.message); }
    if (!src?.isObject3D || src.userData.missing) { missing.add(name); return null; }
    src.updateMatrixWorld(true); const parts = [], movers = new Map(), box = new THREE.Box3(); let leaf = 0;
    src.traverse((o) => { if (!o.isMesh) return; const mv = o.parent?.userData.node ? o.parent : null, mat = o.material; adopt(mat); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(_b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
      if (/leafcard/.test(mat.name)) leaf += o.geometry.index.count / 3; if (mv) { if (!movers.has(mv.name)) movers.set(mv.name, { pivot: mv.matrixWorld.clone(), parts: [] }); movers.get(mv.name).parts.push({ geo: o.geometry, mat, matrix: o.matrix.clone() }); } else parts.push({ geo: o.geometry, mat, matrix: o.matrixWorld.clone() }); });
    const tris = parts.reduce((a, p) => a + p.geo.index.count / 3, 0), t = { name, parts, movers, leafy: leaf > tris * 0.35, box, size: box.getSize(new THREE.Vector3()), tris }; t.foot = footprint(t); templates.set(name, t); return t;
  })());
  return loading.get(name);
}
const _b = new THREE.Box3();
export const T = (name) => templates.get(name) ?? null;
/**
 * Solid plan of a prop between knee and head height: rasterised, holes filled from outside, then cut into as few boxes as it takes.
 * Works for any model, so arches stay walkable and shut buildings are solid.
 */
function footprint(t, y0 = 0.3, y1 = 1.55) {
  const long = Math.max(t.size.x, t.size.z), cell = clamp(long / 60, 0.08, 0.3), x0 = t.box.min.x - cell * 2, z0 = t.box.min.z - cell * 2, nx = Math.ceil(t.size.x / cell) + 4, nz = Math.ceil(t.size.z / cell) + 4; if (nx * nz > 90000 || !t.parts.length) return { boxes: [], area: 0 };
  const g = new Uint8Array(nx * nz), a = new THREE.Vector3(), mark = (x, z) => { g[Math.floor((z - z0) / cell) * nx + Math.floor((x - x0) / cell)] = 1; };
  const line = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2]) / (cell * 0.5)) + 1; for (let i = 0; i <= n; i++) mark(lerp(p[0], q[0], i / n), lerp(p[2], q[2], i / n)); };
  const clip = (poly, y, up) => { const out = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], r = poly[(i + 1) % poly.length], pi = up ? p[1] >= y : p[1] <= y, ri = up ? r[1] >= y : r[1] <= y; if (pi) out.push(p); if (pi !== ri) { const k = (y - p[1]) / (r[1] - p[1]); out.push([lerp(p[0], r[0], k), y, lerp(p[2], r[2], k)]); } } return out; };
  for (const p of t.parts) { if (/leafcard/.test(p.mat.name)) continue; const pos = p.geo.attributes.position, idx = p.geo.index, n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i += 3) { let tri = []; for (let k = 0; k < 3; k++) { a.fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(p.matrix); tri.push([a.x, a.y, a.z]); } if (Math.max(tri[0][1], tri[1][1], tri[2][1]) < y0 || Math.min(tri[0][1], tri[1][1], tri[2][1]) > y1) continue; tri = clip(clip(tri, y0, true), y1, false); for (let k = 0; k < tri.length; k++) line(tri[k], tri[(k + 1) % tri.length]); } }
  const stack = [0]; g[0] = 2; while (stack.length) { const c = stack.pop(), x = c % nx, z = (c / nx) | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Z = z + j; if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue; const k = Z * nx + X; if (!g[k]) { g[k] = 2; stack.push(k); } } }
  let area = 0, ax = 1e9, bx = -1, az = 1e9, bz = -1; for (let k = 0; k < g.length; k++) { g[k] = g[k] === 2 ? 0 : 1; if (g[k]) { area++; const x = k % nx, z = (k / nx) | 0; ax = Math.min(ax, x); bx = Math.max(bx, x); az = Math.min(az, z); bz = Math.max(bz, z); } }
  if (!area) return { boxes: [], area: 0 };
  const mk = (i, j, w, h) => ({ x: x0 + (i + w / 2) * cell, z: z0 + (j + h / 2) * cell, hx: Math.max(0.05, w * cell / 2 - cell * 0.35), hz: Math.max(0.05, h * cell / 2 - cell * 0.35) });
  const whole = mk(ax, az, bx - ax + 1, bz - az + 1);
  const boxes = []; for (let guard = 0; guard < 24 && boxes.length < 12; guard++) { // largest rectangle first
    let best = null; const h = new Int32Array(nx); for (let z = az; z <= bz; z++) { for (let x = ax; x <= bx; x++) h[x] = g[z * nx + x] ? h[x] + 1 : 0; for (let x = ax; x <= bx; x++) { let m = h[x]; for (let w = 1; x - w + 1 >= ax && h[x - w + 1]; w++) { m = Math.min(m, h[x - w + 1]); if (!best || m * w > best.a) best = { a: m * w, i: x - w + 1, j: z - m + 1, w, h: m }; } } }
    if (!best || best.a * cell * cell < 0.05) break; if (boxes.length && (Math.min(best.w, best.h) * cell < 0.16 && Math.max(best.w, best.h) * cell < 1.6 || best.a * cell * cell < 0.1)) { for (let z = best.j; z < best.j + best.h; z++) for (let x = best.i; x < best.i + best.w; x++) g[z * nx + x] = 0; continue; } { const q = mk(best.i, best.j, best.w, best.h), m = boxes[0]; if (!m || !(Math.min(q.hx, q.hz) < 0.09 && Math.abs(q.x - m.x) < m.hx + q.hx + 0.3 && Math.abs(q.z - m.z) < m.hz + q.hz + 0.3)) boxes.push(q); } for (let z = best.j; z < best.j + best.h; z++) for (let x = best.i; x < best.i + best.w; x++) g[z * nx + x] = 0; }
  return { boxes, bounds: whole, main: boxes[0] ?? whole, area: area * cell * cell };
}

// ───────────────────────── cloth: bunting, banners, flags ─────────────────────────
const CLOTH_W = 2048, CLOTH_H = 1536; let clothTex = null;
const CLUB = { mossgate: ['#2F7D46', '#FBF6E8', '#1E5B32'], gullhaven: ['#F6BE2C', '#22365F', '#FFF6DC'], cup: ['#B3264A', '#FFB627', '#FBF8F0'], town: ['#C8593C', '#FBF6E8', '#3B4C6B'] };
/** Atlas: four hanging banners (512 x 768), eight sign boards (512 x 128) and four painted gable adverts (512 x 512). */
function clothAtlas() {
  if (clothTex) return clothTex; const c = document.createElement('canvas'); c.width = CLOTH_W; c.height = CLOTH_H; const x = c.getContext('2d'), F = '"Bahnschrift","Avenir Next Condensed","Arial Narrow",sans-serif';
  const star = (cx, cy, r, n = 5, k = 0.45) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fill(); };
  const crest = (cx, cy, r, fill, line) => { x.beginPath(); x.moveTo(cx - r, cy - r); x.lineTo(cx + r, cy - r); x.lineTo(cx + r, cy + r * 0.15); x.quadraticCurveTo(cx + r * 0.9, cy + r * 0.95, cx, cy + r * 1.35); x.quadraticCurveTo(cx - r * 0.9, cy + r * 0.95, cx - r, cy + r * 0.15); x.closePath(); x.fillStyle = fill; x.fill(); x.lineWidth = 12; x.strokeStyle = line; x.stroke(); };
  const text = (s, cx, cy, size, col, max) => { x.font = `700 ${size}px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, cx, cy, max); };
  const H = 768, B = [['mossgate', (o) => { const [a, b, d] = CLUB.mossgate; for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(o, i * 128, 512, 128); } crest(o + 256, 330, 128, a, b); x.strokeStyle = b; x.lineWidth = 14; x.beginPath(); x.moveTo(o + 256, 440); x.lineTo(o + 256, 262); x.stroke(); x.fillStyle = b; for (const [dx, dy, r] of [[-44, 330, -0.7], [44, 330, 0.7], [-40, 384, -0.7], [40, 384, 0.7], [0, 262, 0]]) { x.beginPath(); x.ellipse(o + 256 + dx, dy, 20, 44, r, 0, 7); x.fill(); } x.fillStyle = d; x.fillRect(o, 560, 512, 104); text('MOSSGATE', o + 256, 616, 84, b, 450); }],
    ['gullhaven', (o) => { const [a, b, d] = CLUB.gullhaven; x.fillStyle = a; x.fillRect(o, 0, 512, H); x.fillStyle = b; x.beginPath(); x.moveTo(o, 0); x.lineTo(o + 512, 0); x.lineTo(o + 512, 150); x.lineTo(o, 420); x.closePath(); x.fill(); crest(o + 256, 330, 128, d, b); x.strokeStyle = b; x.lineWidth = 16; x.lineCap = 'round'; for (let k = 0; k < 3; k++) { x.beginPath(); for (let i = 0; i <= 24; i++) x.lineTo(o + 176 + i * 6.7, 310 + k * 46 + Math.sin(i / 24 * 12.5) * 14); x.stroke(); } x.fillStyle = b; x.fillRect(o, 560, 512, 104); text('GULLHAVEN', o + 256, 616, 84, a, 450); }],
    ['cup', (o) => { const [a, b, d] = CLUB.cup; x.fillStyle = a; x.fillRect(o, 0, 512, H); x.fillStyle = b; x.fillRect(o, 0, 512, 36); x.fillRect(o, 540, 512, 14); x.fillRect(o, 672, 512, 14); x.beginPath(); x.moveTo(o + 156, 200); x.lineTo(o + 356, 200); x.quadraticCurveTo(o + 350, 380, o + 282, 400); x.lineTo(o + 282, 440); x.lineTo(o + 330, 470); x.lineTo(o + 182, 470); x.lineTo(o + 230, 440); x.lineTo(o + 230, 400); x.quadraticCurveTo(o + 162, 380, o + 156, 200); x.fill(); x.strokeStyle = b; x.lineWidth = 16; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(o + 256 + s * 106, 262, 38, 50, 0, 0, 7); x.stroke(); } x.fillStyle = a; star(o + 256, 285, 46); text('ALBARROW CUP', o + 256, 614, 72, d, 470); }],
    ['town', (o) => { const [a, b, d] = CLUB.town; x.fillStyle = d; x.fillRect(o, 0, 512, H); x.fillStyle = a; x.fillRect(o, 0, 512, 90); x.fillRect(o, 678, 512, 90); x.strokeStyle = b; x.lineWidth = 18; x.beginPath(); x.arc(o + 256, 320, 120, 0, 7); x.stroke(); for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; x.beginPath(); x.moveTo(o + 256 + Math.cos(t) * 92, 320 + Math.sin(t) * 92); x.lineTo(o + 256 + Math.cos(t) * 108, 320 + Math.sin(t) * 108); x.stroke(); } x.beginPath(); x.moveTo(o + 256, 320); x.lineTo(o + 256, 246); x.moveTo(o + 256, 320); x.lineTo(o + 312, 348); x.stroke(); text('BRASSWICK', o + 256, 560, 84, b, 450); }]];
  B.forEach(([, f], i) => { x.save(); x.beginPath(); x.rect(i * 512, 0, 512, H); x.clip(); f(i * 512); x.restore(); });
  SIGNS.forEach(([label, bg, fg, sub], i) => { const px = (i % 4) * 512, py = H + ((i / 4) | 0) * 128; x.fillStyle = bg; x.fillRect(px, py, 512, 128); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(px + 11, py + 11, 490, 106); text(label, px + 256, py + (sub ? 54 : 68), sub ? 62 : 78, fg, 452); if (sub) text(sub, px + 256, py + 97, 27, fg, 440); });
  // old adverts painted straight on to brick: ragged edges, sun-bleached colours
  const rng = makeRng(31), mural = (i, bg, f) => { const o = i * 512; x.save(); x.translate(o, 1024); x.fillStyle = bg; x.beginPath(); for (let k = 0; k <= 60; k++) { const t = k / 60 * 4, e = Math.floor(t), q = (t - e) * 460 + 26, j = rng() * 9; x.lineTo(...[[q, 24 + j], [488 - j, q], [512 - q, 488 - j], [24 + j, 512 - q]][Math.min(3, e)]); } x.closePath(); x.fill(); f(); x.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 70; k++) { x.globalAlpha = 1; x.beginPath(); const a = rng() * 512, b = rng() * 512; x.ellipse(a, b, 1.5 + rng() * 7, 1 + rng() * 2.6, 0, 0, 7); x.fill(); } x.restore(); };
  mural(0, '#1F6F63', () => { text('PICKLE & DAUGHTERS', 256, 92, 50, '#FFF3DC', 430); x.fillStyle = '#CFE3B0'; x.beginPath(); x.roundRect(186, 150, 140, 200, 26); x.fill(); x.fillStyle = '#E9C46A'; x.fillRect(180, 138, 152, 34); x.fillStyle = '#6FA84A'; for (const [a, b, r] of [[226, 240, 0.3], [282, 230, -0.2], [254, 304, 0.1]]) { x.beginPath(); x.ellipse(a, b, 17, 46, r, 0, 7); x.fill(); } text('PICKLES', 256, 404, 82, '#F2B431', 430); text('OF NOTE', 256, 458, 40, '#FFF3DC', 430); });
  mural(1, '#2F7D46', () => { x.fillStyle = '#FBF6E8'; x.fillRect(30, 196, 452, 60); x.fillRect(30, 316, 452, 60); crest(256, 256, 104, '#1E5B32', '#FBF6E8'); x.fillStyle = '#FBF6E8'; for (const [dx, dy, r] of [[-34, 262, -0.7], [34, 262, 0.7], [0, 214, 0], [-32, 312, -0.7], [32, 312, 0.7]]) { x.beginPath(); x.ellipse(256 + dx, dy, 15, 34, r, 0, 7); x.fill(); } text('UP THE MOSS', 256, 92, 82, '#FBF6E8', 430); text('SINCE 1888', 256, 448, 52, '#F2B431', 430); });
  mural(2, '#B3483A', () => { text('FELLSIDE TEA', 256, 96, 76, '#FFF1D2', 430); x.fillStyle = '#FFF1D2'; x.beginPath(); x.moveTo(140, 190); x.lineTo(350, 190); x.quadraticCurveTo(346, 340, 290, 352); x.lineTo(200, 352); x.quadraticCurveTo(144, 340, 140, 190); x.fill(); x.strokeStyle = '#FFF1D2'; x.lineWidth = 20; x.beginPath(); x.arc(356, 250, 40, -1.4, 1.6); x.stroke(); x.fillStyle = '#8A4A2C'; x.beginPath(); x.ellipse(245, 192, 100, 15, 0, 0, 7); x.fill(); x.fillStyle = '#FFF1D2'; x.fillRect(262, 122, 13, 92); text('A SPOON WILL STAND UP IN IT', 256, 420, 36, '#F2C14E', 430); });
  mural(3, '#34507E', () => { text('WELCOME TO', 256, 100, 50, '#FFF1D2', 430); text('BRASSWICK', 256, 168, 90, '#F2B431', 440); x.strokeStyle = '#FFF1D2'; x.lineWidth = 13; x.beginPath(); x.arc(256, 306, 74, 0, 7); x.stroke(); x.fillStyle = '#F2B431'; for (let i = 0; i < 12; i++) { const t = i * PI2 / 12; x.beginPath(); x.arc(256 + Math.cos(t) * 74, 306 + Math.sin(t) * 74, 12, 0, 7); x.fill(); } x.beginPath(); x.moveTo(256, 306); x.lineTo(256, 256); x.moveTo(256, 306); x.lineTo(294, 324); x.stroke(); text('WIPE YOUR BOOTS', 256, 438, 48, '#FFF1D2', 430); });
  clothTex = new THREE.CanvasTexture(c); clothTex.colorSpace = THREE.SRGBColorSpace; clothTex.anisotropy = 8; clothTex.name = 'town-cloth'; return clothTex;
}
const PI2 = Math.PI * 2;
const SIGNS = [['WAYSIDE', '#B3264A', '#FFF3DC', 'HEALS YOUR FELLKIN FOR FREE'], ['PROVISIONS', '#1A8F90', '#FFF3DC', 'THE SHOP: ORBS · TONICS · OATCAKES'], ['GULL & GRIDDLE', '#F6BE2C', '#22365F', 'CHIPS · CURRY SAUCE · TEA'], ['THE COPPER HARE', '#8E3B2B', '#FFE7B8', 'PIES AND PINTS OF SQUASH'], ['MOSSGATE GROUND', '#1E5B32', '#FBF6E8', 'HOME OF THE MOSS'], ['GULLHAVEN GROUND', '#22365F', '#F6BE2C', 'COME HELL OR HIGH TIDE'], ['PENHALLOW OBSERVATORY', '#3B4C6B', '#FFE7B8', 'MIND THE TELESCOPE'], ['LIFEBOAT STATION', '#C9402F', '#FFF6DC', 'GULLHAVEN VOLUNTEERS']];
const swayPatch = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uWind; attribute vec2 aSway;').replace('#include <begin_vertex>', `#include <begin_vertex>
  { float gust = 0.65 + 0.35 * sin(uTime * 0.7 + aSway.y); float a = uTime * 3.1 + aSway.y + position.y * 0.8; vec2 w = normalize(uWind.xz + vec2(1e-4)); float k = aSway.x * (0.35 + min(length(uWind.xz), 2.0) * 0.5) * gust;
    transformed.xz += w * k * (0.55 + 0.45 * sin(a)) + vec2(-w.y, w.x) * k * 0.35 * sin(a * 1.31 + position.x + position.z); transformed.y += aSway.x * 0.18 * sin(a * 0.9); }`); };
let clothPlain = null, clothPrinted = null;
const clothMats = () => { clothPlain ??= toon({ vertexColors: true, side: THREE.DoubleSide, rim: 0.3, key: 'cloth', patch: swayPatch }); clothPrinted ??= toon({ map: clothAtlas(), alphaTest: 0.5, side: THREE.DoubleSide, rim: 0.3, key: 'print', patch: (s) => { swayPatch(s);
  s.vertexShader = s.vertexShader.replace('attribute vec2 aSway;', 'attribute vec2 aSway; attribute float aMid; varying float vMid;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vMid = aMid;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMid;').replace('#include <map_fragment>', 'vec2 fkUv = vMapUv; if (!gl_FrontFacing) fkUv.x = vMid - fkUv.x; diffuseColor *= texture2D(map, fkUv);'); } }); };
/** Everything that flaps in the wind, one or two draw calls per place. */
export class Cloth {
  constructor() { this.a = { P: [], N: [], C: [], S: [], I: [] }; this.b = { P: [], N: [], U: [], S: [], M: [], I: [] }; }
  /** Pennant string hanging between two points. colours cycle; sag in metres. */
  string(a, b, colours, { sag = null, step = 0.62, size = 0.42, phase = 0 } = {}) {
    const { P, N, C, S, I } = this.a, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(3, Math.round(L / step)), dip = sag ?? L * 0.07, dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, cols = colours.map((c) => new THREE.Color(c)), rope = new THREE.Color('#F3E6C8');
    const at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - dip * 4 * t * (1 - t), lerp(a[2], b[2], t)], w = (t) => 0.22 * 4 * t * (1 - t);
    const v = (p, c, sway) => { P.push(p[0], p[1], p[2]); N.push(nx, 0, nz); C.push(c.r, c.g, c.b); S.push(sway, phase); return P.length / 3 - 1; };
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, p = at(t0), q = at(t1), r0 = v(p, rope, w(t0)), r1 = v([p[0], p[1] + 0.03, p[2]], rope, w(t0)), r2 = v(q, rope, w(t1)), r3 = v([q[0], q[1] + 0.03, q[2]], rope, w(t1)); I.push(r0, r2, r1, r2, r3, r1);
      const c = cols[i % cols.length], k0 = at(t0 + 0.12 / n), k1 = at(t1 - 0.12 / n), m = at((t0 + t1) / 2); I.push(v(k0, c, w(t0)), v([m[0], m[1] - size, m[2]], c, w(t0) + 0.13), v(k1, c, w(t1))); }
    return this;
  }
  /** Printed cloth. kind: banner name or 'sign:n'. (x,y,z) top centre; faces yaw; h downwards. fly=true streams sideways from its left edge like a flag. */
  sheet(kind, x, y, z, yaw, w, h, { sway = 0.25, fly = false, phase = x * 0.7 + z } = {}) {
    const { P, N, U, S, M, I } = this.b, i = ['mossgate', 'gullhaven', 'cup', 'town'].indexOf(kind), [what, num] = kind.split(':'), k = +num, u0 = (i >= 0 ? i : k % 4) / 4, top = i >= 0 ? 0 : what === 'mural' ? 1024 : 768 + ((k / 4) | 0) * 128, v1 = 1 - top / CLOTH_H, v0 = v1 - (i >= 0 ? 768 : what === 'mural' ? 512 : 128) / CLOTH_H;
    const nx = fly ? 6 : 2, ny = fly ? 2 : 5, c = Math.cos(yaw), s = Math.sin(yaw), base = P.length / 3; for (let j = 0; j <= ny; j++) for (let a = 0; a <= nx; a++) { const fx = a / nx, fy = j / ny, lx = fly ? fx * w : (fx - 0.5) * w; P.push(x + lx * c, y - fy * h, z - lx * s); N.push(s, 0, c); U.push(u0 + (0.002 + fx * 0.996) / 4, v1 - fy * (v1 - v0)); S.push(sway * (fly ? fx ** 1.3 : fy ** 1.5), phase); M.push(u0 * 2 + 0.25); }
    for (let j = 0; j < ny; j++) for (let a = 0; a < nx; a++) { const o = base + j * (nx + 1) + a; I.push(o, o + nx + 1, o + 1, o + 1, o + nx + 1, o + nx + 2); } return this;
  }
  build() {
    clothMats(); const out = []; for (const [d, mat] of [[this.a, clothPlain], [this.b, clothPrinted]]) { if (!d.I.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.N, 3)); if (d.C) g.setAttribute('color', new THREE.Float32BufferAttribute(d.C, 3)); if (d.U) { g.setAttribute('uv', new THREE.Float32BufferAttribute(d.U, 2)); g.setAttribute('aMid', new THREE.Float32BufferAttribute(d.M, 1)); } g.setAttribute('aSway', new THREE.Float32BufferAttribute(d.S, 2)); g.setIndex(d.I); g.computeBoundingSphere(); g.boundingSphere.radius += 1; const m = new THREE.Mesh(g, mat); m.castShadow = false; m.receiveShadow = false; m.name = 'cloth'; m.matrixAutoUpdate = false; out.push(m); }
    return out;
  }
}

// ───────────────────────── smoke, gulls, lamp light ─────────────────────────
const spriteMat = (vs, fs, uniforms = {}, o = {}) => { const m = new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...uniforms }, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, fog: true, ...o }); return m; };
const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
let smokeMat = null, gullMat = null, haloMat = null, poolMat = null;
/** Lazy chimney smoke, animated entirely on the GPU. pts: [{x,y,z,s}] */
export function smokePlumes(pts, { puffs = 9 } = {}) {
  smokeMat ??= spriteMat(/* glsl */`uniform float uTime; uniform vec3 uWind; attribute vec4 aPos; attribute float aSeed; varying vec2 vP; varying float vA; varying float vR;
    #include <common>
    #include <fog_pars_vertex>
    void main(){ float life = fract(uTime * 0.085 + aSeed); float r = aPos.w * mix(0.22, 1.25, pow(life, 0.75)); vec3 p = aPos.xyz; p.y += aPos.w * (life * 5.2 - life * life * 1.2);
      p.xz += uWind.xz * (life * life * 2.6) * aPos.w + vec2(sin(life * 9.0 + aSeed * 40.0), cos(life * 7.0 + aSeed * 60.0)) * 0.22 * life; vP = position.xy; vR = aSeed * 6.283; vA = smoothstep(0.0, 0.10, life) * (1.0 - smoothstep(0.45, 1.0, life));
      vec4 mvPosition = viewMatrix * vec4(p, 1.0); mvPosition.xy += position.xy * r; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`, /* glsl */`uniform float uNight; varying vec2 vP; varying float vA; varying float vR;
    #include <common>
    #include <fog_pars_fragment>
    void main(){ float a = atan(vP.y, vP.x); float d = length(vP) * (1.0 + 0.10 * sin(a * 3.0 + vR) + 0.06 * sin(a * 5.0 - vR * 2.0)); float m = 1.0 - smoothstep(0.62, 0.95, d); if (m * vA < 0.01) discard;
      float l = smoothstep(-0.25, 0.35, vP.y * 0.8 - vP.x * 0.45); vec3 c = mix(vec3(0.52, 0.50, 0.64), vec3(0.96, 0.92, 0.88), l) * mix(1.0, 0.22, uNight); gl_FragColor = vec4(c, m * vA * 0.62);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`, { uTime: toonGlobals.uTime, uWind: toonGlobals.uWind, uNight: night });
  const g = quad(), P = [], S = []; pts.forEach((p, k) => { for (let i = 0; i < puffs; i++) { P.push(p.x, p.y, p.z, p.s ?? 1); S.push((i / puffs + k * 0.37) % 1); } }); g.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(S), 1)); g.instanceCount = S.length;
  g.boundingSphere = new THREE.Box3().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, p.y + 3, p.z))).getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 8; const m = new THREE.Mesh(g, smokeMat); m.renderOrder = 4; m.name = 'smoke'; return m;
}
/** A flock wheeling round a point: glide, flap, bank. {x,y,z,r,n,dark,scale} */
export function flock({ x, y, z, r = 22, n = 9, size = 1, tones = ['#FBFAF5', '#9FB0C2', '#3A4252'], seed = 5 }) {
  gullMat ??= new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: toonGlobals.uTime, uNight: night }, vertexShader: /* glsl */`uniform float uTime; attribute vec4 aOrb; attribute vec4 aVar; attribute vec2 aWing; attribute vec3 color; varying vec3 vC; varying float vL;
    #include <common>
    #include <fog_pars_vertex>
    void main(){ float dir = aVar.w; float a = uTime * aVar.x * dir + aVar.y; float rad = aOrb.w * (1.0 + 0.22 * sin(uTime * 0.13 + aVar.y * 3.0)); float glide = smoothstep(-0.1, 0.5, sin(uTime * 0.45 + aVar.y * 5.0)); float fl = mix(sin(uTime * 8.5 + aVar.y * 9.0) * 0.62, 0.16 + 0.05 * sin(uTime * 1.7 + aVar.y), glide);
      vec3 p = position * aVar.z; float s = abs(aWing.x); float side = sign(aWing.x); float bend = fl * s + fl * 0.5 * max(s - 0.5, 0.0) * 2.0 - glide * 0.12 * max(s - 0.55, 0.0) * 2.0; p.y += bend * 0.62 * aVar.z; p.x *= 1.0 - 0.18 * abs(fl) * s;
      float bank = -0.42 * dir; p = vec3(p.x * cos(bank) - p.y * sin(bank), p.x * sin(bank) + p.y * cos(bank), p.z); float yaw = -a + (dir > 0.0 ? 0.0 : 3.14159); float c = cos(yaw), q = sin(yaw); p = vec3(p.x * c + p.z * q, p.y, -p.x * q + p.z * c);
      vec3 o = aOrb.xyz + vec3(cos(a) * rad, sin(uTime * 0.37 + aVar.y * 7.0) * 2.2 + aWing.y * 0.0, sin(a) * rad); vC = color; vL = 0.86 + 0.14 * sin(a + 1.2); vec4 mvPosition = viewMatrix * vec4(o + p, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`, fragmentShader: /* glsl */`uniform float uNight; varying vec3 vC; varying float vL;
    #include <common>
    #include <fog_pars_fragment>
    void main(){ gl_FragColor = vec4(vC * vL * (gl_FrontFacing ? 1.0 : 0.86) * mix(1.0, 0.25, uNight), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }` });
  const g = new THREE.InstancedBufferGeometry(), [w, gr, dk] = tones.map((c) => new THREE.Color(c)), P = [], C = [], A = []; const tri = (a, b, c, col, wa, wb, wc) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) C.push(col.r, col.g, col.b); A.push(wa, 0, wb, 0, wc, 0); };
  const nose = [0, 0.02, 0.36], tail = [0, 0.03, -0.42], top = [0, 0.11, 0.02], bot = [0, -0.07, 0.03]; for (const s of [-1, 1]) { const f = [s * 0.075, 0.02, 0.05]; tri(nose, top, f, w, 0, 0, 0); tri(nose, f, bot, w, 0, 0, 0); tri(tail, f, top, w, 0, 0, 0); tri(tail, bot, f, w, 0, 0, 0); tri([0, 0.03, -0.36], [s * 0.10, 0.03, -0.54], [0, 0.03, -0.50], w, 0, 0, 0); tri([0, 0.035, 0.42], [s * 0.022, 0.02, 0.34], [0, 0.0, 0.34], new THREE.Color('#F2A93B'), 0, 0, 0);
    const r0 = [s * 0.05, 0.06, 0.13], r1 = [s * 0.05, 0.06, -0.10], e0 = [s * 0.42, 0.06, 0.17], e1 = [s * 0.42, 0.06, -0.05], t0 = [s * 0.74, 0.06, 0.05], tt = [s * 0.93, 0.06, -0.10], t1 = [s * 0.68, 0.06, -0.09]; tri(r0, r1, e0, gr, 0, 0, s * 0.5); tri(r1, e1, e0, gr, 0, s * 0.5, s * 0.5); tri(e0, e1, t0, gr, s * 0.5, s * 0.5, s * 0.85); tri(e1, t1, t0, gr, s * 0.5, s * 0.8, s * 0.85); tri(t0, t1, tt, dk, s * 0.85, s * 0.8, s); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aWing', new THREE.Float32BufferAttribute(A, 2));
  const rng = makeRng(seed), O = [], V = []; for (let i = 0; i < n; i++) { const rr = r * rng.range(0.35, 1.1); O.push(x + rng.range(-1, 1) * r * 0.3, y + rng.range(-3, 5), z + rng.range(-1, 1) * r * 0.3, rr); V.push(rng.range(3.4, 5.2) / rr, rng() * 6.283, size * rng.range(0.85, 1.15), rng() < 0.3 ? -1 : 1); }
  g.setAttribute('aOrb', new THREE.InstancedBufferAttribute(new Float32Array(O), 4)); g.setAttribute('aVar', new THREE.InstancedBufferAttribute(new Float32Array(V), 4)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r * 1.8 + 6); const m = new THREE.Mesh(g, gullMat); m.name = 'flock'; return m;
}
/** Soft halo round every lamp and a warm pool on the ground beneath it, both only at night. lamps: [{x,y,z,g,r}] g = ground height */
function lampGlow(lamps) {
  const VS = (body) => /* glsl */`uniform float uNight; attribute vec4 aPos; varying vec2 vP;
    #include <common>
    #include <fog_pars_vertex>
    void main(){ vP = position.xy; ${body} gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`, FS = (k) => /* glsl */`uniform float uNight; varying vec2 vP;
    #include <common>
    #include <fog_pars_fragment>
    void main(){ float d = length(vP); float a = ${k}; gl_FragColor = vec4(vec3(1.0, 0.62, 0.25) * a * uNight, 1.0);
      #ifdef USE_FOG
        gl_FragColor.rgb *= 1.0 - smoothstep(60.0, 260.0, vFogDepth) * 0.6;
      #endif
      #include <colorspace_fragment>
    }`;
  const add = { blending: THREE.AdditiveBlending }; haloMat ??= spriteMat(VS('vec4 mvPosition = viewMatrix * vec4(aPos.xyz, 1.0); float s = 0.9 + 0.010 * max(-mvPosition.z, 0.0); mvPosition.xy += position.xy * s; mvPosition.z += 0.35; '), FS('pow(max(1.0 - d, 0.0), 2.6) * 0.75'), { uNight: night }, add);
  poolMat ??= spriteMat(VS('vec4 mvPosition = viewMatrix * vec4(aPos.x + position.x * aPos.w, aPos.y, aPos.z + position.y * aPos.w, 1.0);'), FS('pow(max(1.0 - d, 0.0), 1.6) * 0.34'), { uNight: night }, { ...add, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide });
  const mk = (mat, f, name) => { const g = quad(); g.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(lamps.flatMap(f)), 4)); g.instanceCount = lamps.length; g.boundingSphere = new THREE.Box3().setFromPoints(lamps.map((l) => new THREE.Vector3(l.x, l.y, l.z))).getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 6; const m = new THREE.Mesh(g, mat); m.name = name; m.renderOrder = 3; return m; };
  const out = [mk(haloMat, (l) => [l.x, l.y, l.z, 1], 'lamp-halo')]; const ground = lamps.filter((l) => l.r !== 0); if (ground.length) out.push(mk(poolMat, (l) => (l.r === 0 ? [0, -999, 0, 0.01] : [l.x, l.g + 0.07, l.z, l.r ?? 4.6]), 'lamp-pool')); return out;
}
/** Six reusable point lights that hop to the nearest lamps. Interiors borrow the same six. */
export const lightPool = {
  lights: [], extra: null, _near: [], _t: 0,
  init(scene) { if (this.lights.length) return; const n = { low: 2, medium: 4 }[G.settings?.quality] ?? 6; for (let i = 0; i < n; i++) { const l = new THREE.PointLight('#FFB765', 0, 13, 1.6); l.position.set(0, -500, 0); l.userData = { src: null }; scene.add(l); this.lights.push(l); } },
  /** sources: [{x,y,z,color?,power?,range?}] ; level 0..1 */
  update(dt, sources, pos, level) {
    const L = this.lights; if (!L.length) return; this._t -= dt;
    if (this._t <= 0) { this._t = 0.2; const near = this._near; near.length = 0; if (level > 0.02) for (let i = 0; i < sources.length; i++) { const s = sources[i]; s.d = (s.x - pos.x) ** 2 + (s.z - pos.z) ** 2; if (s.d > 1600) continue; let k = near.length; while (k > 0 && near[k - 1].d > s.d) k--; near.splice(k, 0, s); if (near.length > L.length) near.pop(); }
      for (const l of L) l.userData.keep = near.includes(l.userData.src); for (const s of near) { let taken = false; for (const l of L) if (l.userData.src === s) taken = true; if (taken) continue; for (const l of L) if (!l.userData.keep) { l.userData.next = s; l.userData.keep = true; break; } } for (const l of L) if (!near.includes(l.userData.src) && !l.userData.next) l.userData.src && (l.userData.fade = true); }
    for (const l of L) { const u = l.userData; if (u.next || u.fade) { l.intensity = damp(l.intensity, 0, 14, dt); if (l.intensity < 0.4) { u.src = u.next ?? null; u.next = null; u.fade = false; if (u.src) { l.position.set(u.src.x, u.src.y, u.src.z); l.color.set(u.src.color ?? '#FFB765'); l.distance = u.src.range ?? 13; } } } else l.intensity = damp(l.intensity, u.src ? (u.src.power ?? 26) * level * (1 + 0.03 * Math.sin(toonGlobals.uTime.value * 9 + l.id)) : 0, 7, dt); }
  },
};

// ───────────────────────── districts ─────────────────────────
const ROUND = { lamppost: 0.16, signpost: 0.14, barrel: 0.42, maypole: 0.3, oak_a: 0.62, birch: 0.26, hawthorn: 0.4, buoy: 0.45, corner_flag: 0, telescope: 0.8, bush_flower: 0.7, flowerbed: 0, bunting: 0, trophy: 0.3, stadium_ext: 43.2, log: 0.55, mushroom: 0, crab_pot: 0.42 };
const BIG = /^(cottage|mill|observatory|terrace|clock|wayside|provisions|town_gate|lighthouse|lifeboat|chip|stadium|abbey|tram)/;
/** One place: collects props and hand-made parts in three layers (landmark, main, dressing), then bakes them. */
export class District {
  constructor(world, id, x, z, r, { space = 'overworld', cell = 0 } = {}) {
    Object.assign(this, { world, id, x, z, r, space, lamps: [], smoke: [], movers: [], ticks: [], planted: new Map(), handles: [] }); this.group = new THREE.Group(); this.group.name = 'district:' + id;
    this.main = new Builder(cell); this.small = new Builder(cell); this.far = new Builder(); this.ground = new Builder(cell); this.back = new Builder(cell); this.proxy = new Builder(cell); this.skirt = { P: [], C: [], I: [] }; this.cloth = new Cloth(); this.rng = makeRng([...id].reduce((a, c) => a * 33 + c.charCodeAt(0) | 0, 7) >>> 0);
  }
  h(x, z) { return this.world.heightAt?.(x, z) ?? 0; }
  solid(c) { this.world.addCollider?.(c, this.space); }
  wall(x0, z0, x1, z1, t = 0.25, h = 1.3) { const l = Math.hypot(x1 - x0, z1 - z0); this.solid({ type: 'box', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: l / 2, hz: t, yaw: -Math.atan2(z1 - z0, x1 - x0), h, camera: h > 1.8 }); }
  /**
   * Stand a prop on the ground facing yaw (0 = south). Returns { x,y,z,yaw,t, to(lx,lz) → [x,z] } or null when the model does not exist.
   * o: y absolute height, dy offset, s scale, flip mirror left to right, tint colour, collide=true, layer 'main'|'small'|'far', plinth stone skirt under buildings on a slope.
   */
  put(name, x, z, yaw = 0, o = {}) {
    const t = T(name); if (!t) return null; const s = o.s ?? 1, fl = o.flip ? -1 : 1, c = Math.cos(yaw), n = Math.sin(yaw), to = (lx, lz) => [x + (lx * fl * c + lz * n) * s, z + (-lx * fl * n + lz * c) * s], big = BIG.test(name), fb = t.foot.bounds;
    let y = o.y; if (y == null) { y = this.h(x, z); if (fb && (fb.hx > 0.8 || fb.hz > 0.8)) { let lo = y, hi = y, sum = y; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [px, pz] = to(fb.x + i * fb.hx, fb.z + j * fb.hz), v = this.h(px, pz); lo = Math.min(lo, v); hi = Math.max(hi, v); sum += v; } y = big ? lerp(sum / 5, hi, 0.6) : sum / 5;
      if (big && y - lo > 0.12 && o.plinth !== false) this.main.at(x, lo - 0.7, z, yaw, (b) => b.box('stone#A89D8C', fb.x * s, 0, fb.z * s, fb.hx * 2 * s + 0.5, y - lo + 0.72, fb.hz * 2 * s + 0.5, { r: 0.06 })); } }
    y += o.dy ?? 0; const M = compose(x, y, z, yaw, o.sx || o.flip ? [s * (o.sx ?? 1) * fl, s, s] : s, o.rx ?? 0, o.rz ?? 0), layer = this[o.layer ?? (big ? 'main' : 'small')], tint = o.tint ? new THREE.Color(o.tint) : null;
    if (t.leafy) { if (!this.planted.has(name)) this.planted.set(name, []); this.planted.get(name).push({ x, y, z, yaw, s, roll: o.rz ?? 0, pitch: o.rx ?? 0 }); } else for (const p of t.parts) (o.proxy ? this.back : layer).add(p.mat, p.geo, M.clone().multiply(p.matrix), { tint, foot: null });
    if (o.proxy) { const m = t.foot.main, H = t.box.max.y - 1.1, e = H - 3.1; this.proxy.at(x, y, z, yaw, (b) => b.slab('plain', m.x, 0, m.z, [[-m.hz, 0], [m.hz, 0], [m.hz, e], [0, H], [-m.hz, e]], m.hx * 2, { ry: PI / 2, foot: null })); }
    const hd = { x, y, z, yaw, s, t, to, movers: {}, front: fb ? to(fb.x, t.foot.boxes.reduce((m, b) => (Math.abs(b.x - fb.x) < b.hx + 0.5 ? Math.max(m, b.z + b.hz) : m), 0) + 0.75 / s) : [x, z] };
    for (const [k, mv] of t.movers) { const g = new THREE.Group(); g.applyMatrix4(M.clone().multiply(mv.pivot)); g.name = `${name}:${k}`; for (const p of mv.parts) { const m = new THREE.Mesh(p.geo, p.mat.name === 'glow' ? lampMat : p.mat); m.applyMatrix4(p.matrix); m.castShadow = !p.mat.isMeshBasicMaterial; m.receiveShadow = true; g.add(m); } this.group.add(g); hd.movers[k] = g; }
    if (o.collide !== false) { const rr = ROUND[name]; if (rr != null) { if (rr) this.solid({ type: 'circle', x, z, r: rr * s, h: t.box.max.y * s, ...(rr > 3 ? { camera: true, h: 13 * s } : {}) }); if (name === 'stadium_ext') for (const q of [-1, 1]) { const [px, pz] = to(q * 8.4, 43.7); this.solid({ type: 'box', x: px, z: pz, hx: 2.5 * s, hz: 2.4 * s, yaw, h: 16 * s }); } } else for (const b of t.foot.boxes) { const [px, pz] = to(b.x, b.z), tall = b === t.foot.main ? t.box.max.y * 0.8 * s : Math.min(2.2, t.box.max.y * s); this.solid({ type: 'box', x: px, z: pz, hx: b.hx * s, hz: b.hz * s, yaw, h: tall, y, camera: tall > 1.5 }); } }
    if (big && fb && o.skirt !== false) this.contact(to, fb, s); if (o.lamp) this.lamp(...to(o.lamp[0], o.lamp[2]), y + o.lamp[1] * s, o.lamp[3]); this.handles.push(hd); return hd;
  }
  /** Soft cool shadow where a building meets the ground. */
  contact(to, b, s = 1, w = 1.5, k = 0.42) {
    const { P, C, I } = this.skirt, n = P.length / 3, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], seg = 4; let i = 0;
    for (let e = 0; e < 4; e++) { const [a, d] = [c[e], c[(e + 1) % 4]]; for (let q = 0; q < seg; q++) { const f = q / seg, sx = lerp(a[0], d[0], f), sz = lerp(a[1], d[1], f); for (const [g, al] of [[-0.12, k], [w / s, 0]]) { const lx = b.x + sx * (b.hx + g), lz = b.z + sz * (b.hz + g), [x, z] = to(lx, lz); P.push(x, this.h(x, z) + 0.06, z); C.push(0.16, 0.13, 0.30, al); } i++; } }
    for (let e = 0; e < i; e++) { const a = n + e * 2, d = n + ((e + 1) % i) * 2; I.push(a, a + 1, d, d, a + 1, d + 1); }
  }
  lamp(x, z, y, r = 4.6, o = {}) { this.lamps.push({ x, y, z, g: this.h(x, z), r, ...o }); }
  /** Street lamp prop with its light. */
  lamppost(x, z, yaw = 0, o = {}) { const p = this.put('lamppost', x, z, yaw, o), t = T('lamppost'), top = t ? t.box.max.y : 3.6; if (p) this.lamp(x, z, p.y + top * 0.86); return p; }
  /**
   * Terrace: packs buildings wall to wall along a → b with their front walls on that line. face 'R' looks to the right of travel, 'L' to the left.
   * Spacing is nudged a few per cent so a run never leaves a slit. Every third roof smokes.
   */
  row(names, a, b, face = 'R', { walk = 2.7, ...o } = {}) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, q = face === 'R' ? 1 : -1, nx = -uz * q, nz = ux * q, yaw = Math.atan2(nx, nz), list = []; let sum = 0;
    for (let i = 0; i < 40; i++) { const n = names[i % names.length], t = T(n); if (!t) return []; const w = t.foot.main.hx * 2 - 0.03; if (sum + w * 0.5 > L) break; list.push([n, t, w]); sum += w; } const k = L / sum, out = []; let at = 0;
    list.forEach(([n, t, w], i) => { const m = t.foot.main, along = at + w * k / 2, f = m.z + m.hz, x = a[0] + ux * along - nx * f - (nz * m.x), z = a[1] + uz * along - nz * f + (nx * m.x); const c = new THREE.Color().setHSL(0.05 + this.rng() * 0.07, 0.10 + this.rng() * 0.16, 0.86 + this.rng() * 0.11); const h = this.put(n, x, z, yaw, { tint: c, sx: Math.abs(k - 1) < 0.08 ? k : 1, ...o }); if (h) { out.push(h); if ((i + (this.nRow ?? 0)) % 3 === 1) { const [sx, sz] = h.to(-2.6, 0); this.smoke.push({ x: sx, y: h.y + 13.2, z: sz, s: 0.85 }); } } at += w * k; }); this.nRow = (this.nRow ?? 0) + 1; if (walk && out.length) this.flags(a, b, nx, nz, walk); return out;
  }
  /** Flagstone pavement and kerb in front of a → b, reaching w metres along the normal. */
  flags(a, b, nx, nz, w, { mat = 'stone#D2C6B2', kerb = true } = {}) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nu = Math.max(1, Math.round(L / 2)), P = [], U = [], I = [], lift = 0.10; for (let i = 0; i <= nu; i++) for (const q of [-0.4, w * 0.5, w]) { const x = a[0] + dx * i / nu + nx * q, z = a[1] + dz * i / nu + nz * q; P.push(x, this.h(x, z) + lift, z); U.push(L * i / nu, q); }
    const up = dx * nz - dz * nx < 0; for (let i = 0; i < nu; i++) for (let j = 0; j < 2; j++) { const k = i * 3 + j; up ? I.push(k, k + 3, k + 1, k + 1, k + 3, k + 4) : I.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); this.ground.add(mat, g, new THREE.Matrix4(), { foot: null });
    this.bare((a[0] + b[0]) / 2 + nx * w / 2, (a[1] + b[1]) / 2 + nz * w / 2, L / 2, w / 2 + 0.3, -Math.atan2(dz, dx)); if (kerb) { const k = (p) => [p[0] + nx * w, p[1] + nz * w]; this.kerb([k(a), k(b)], { h: 0.13 }); }
  }
  /** No turf through paving. */
  bare(x, z, hx, hz, yaw = 0) { try { this.world.terrain?.bare?.(x, z, hx, hz, yaw); } catch { /* optional */ } }
  /** Draped ribbon along a line of points (paths, wheel ruts, quay edge). Edges wobble a little when rough > 0. */
  strip(mat, pts, width, { lift = 0.04, rough = 0, tint = null, closed = false } = {}) {
    const cv = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed), n = Math.ceil(cv.getLength() / 1.2), nw = Math.max(2, Math.ceil(width / 1.1)), P = [], U = [], I = [], p = new THREE.Vector3(), t = new THREE.Vector3(); let run = 0; const last = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { cv.getPointAt(i / n, p); cv.getTangentAt(i / n, t); if (i) run += p.distanceTo(last); last.copy(p); for (let j = 0; j <= nw; j++) { const f = j / nw - 0.5, e = Math.abs(f) === 0.5 ? rough * Math.sin(run * 0.9 + f * 5) * 0.5 + rough * Math.sin(run * 0.37 + f * 9) * 0.5 : 0, q = f * width + Math.sign(f) * e, x = p.x + t.z * q, z = p.z - t.x * q; P.push(x, this.h(x, z) + lift, z); U.push(x, -z); } }
    const w = nw + 1; for (let i = 0; i < n; i++) for (let j = 0; j < nw; j++) { const a = i * w + j; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); this.ground.add(mat, g, new THREE.Matrix4(), { tint: tint && new THREE.Color(tint), foot: null }); return this;
  }
  /** Line of kerb or coping stones on the ground. */
  kerb(pts, { mat = 'stone#CFC6B6', w = 0.28, h = 0.16, step = 1.6, closed = false } = {}) {
    const P = closed ? [...pts, pts[0]] : pts; for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]); for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, x = lerp(a[0], b[0], f), z = lerp(a[1], b[1], f); this.small.box(mat, x, this.h(x, z) - 0.1, z, L / n - 0.03, h + 0.1, w, { ry: yaw, r: 0.03 }); } } return this;
  }
  /** Repeats a long prop (hedge, wall, fence) end to end along a polyline. */
  run(name, pts, o = {}) {
    const t = T(name); if (!t) return this; const along = t.size.x >= t.size.z, len = o.len ?? ({ hedge: 1.96, drystone_wall: 2, fence: 2 }[name] ?? (along ? t.size.x : t.size.z) * 0.985); for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / len)), k = L / n / len, yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]) + (along ? 0 : Math.PI / 2); for (let j = 0; j < n; j++) { const f = (j + 0.5) / n; this.put(name, lerp(a[0], b[0], f), lerp(a[1], b[1], f), yaw + (this.rng() < 0.5 && !o.oneWay ? Math.PI : 0), { s: k > 0.85 && k < 1.2 ? k : 1, ...o, collide: false }); } if (o.collide !== false) this.wall(a[0], a[1], b[0], b[1], o.t ?? Math.min(t.size.x, t.size.z) * 0.36); } return this;
  }
  /** Interactable at a world point. */
  door(x, z, label, fn, { radius = 1.7, enabled } = {}) { const y = this.h(x, z); this.world.addInteractable?.({ pos: new THREE.Vector3(x, y + 1, z), radius, label, onInteract: fn, ...(enabled ? { enabled } : {}) }, this.space); }
  async bake() {
    const add = (g, ms) => ms.forEach((m) => g.add(m)); this.gMain = new THREE.Group(); this.gSmall = new THREE.Group(); this.gFar = new THREE.Group(); this.group.add(this.gMain, this.gSmall); add(this.gMain, this.main.build({ name: this.id, melt: 0.22 })); add(this.gMain, this.back.build({ name: this.id + '-back', cast: false, melt: 0.22 })); for (const m of this.proxy.build({ receive: false, name: this.id + '-shadow' })) { m.material = proxyMat; this.gMain.add(m); } add(this.gMain, this.ground.build({ name: this.id + '-ground', cast: false })); add(this.gSmall, this.small.build({ name: this.id + '-small' })); add(this.gFar, this.far.build({ name: this.id + '-far', melt: 0.3 })); add(this.gMain, this.cloth.build());
    for (const [name, list] of this.planted) { const g = await mods.props.propInstances(name, list); (list.some((l) => l.s > 1.2) || /oak|birch|hawthorn/.test(name) ? this.gMain : this.gSmall).add(g); }
    if (this.skirt.I.length) { contactMat ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.skirt.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.skirt.C, 4)); g.setIndex(this.skirt.I); const m = new THREE.Mesh(g, contactMat); m.renderOrder = 1; m.name = 'contact'; this.gMain.add(m); }
    if (this.smoke.length) this.gMain.add(smokePlumes(this.smoke)); if (this.lamps.length) { this.gGlow = new THREE.Group(); lampGlow(this.lamps).forEach((m) => this.gGlow.add(m)); this.gMain.add(this.gGlow); }
    this.group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.parent?.name.includes(':')) o.updateMatrix(); }); this.melts = [...this.gMain.children, ...this.gFar.children].filter((m) => m.userData.lod); return this;
  }
  /** d = distance from the viewer to the edge of the district. Landmarks stay on the skyline a good deal longer. */
  show(d, cam) {
    this.group.visible = d < 260; this.gFar.visible = d < 400; this.gSmall.visible = d < 95;
    for (const m of this.melts) { const [near, far] = m.userData.lod, s = near.boundingSphere, off = Math.hypot(s.center.x - cam.x, s.center.z - cam.z) - s.radius > (m.geometry === far ? 70 : 78) ? far : near; if (m.geometry !== off) m.geometry = off; }
    if (!this.gSmall.visible || !this.main.cell) return;
    for (const m of this.gSmall.children) { const s = m.geometry?.boundingSphere; if (s) m.visible = Math.hypot(s.center.x - cam.x, s.center.z - cam.z) - s.radius < 34; }
  }
}
let contactMat = null;
const proxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); proxyMat.name = 'shadow-proxy';

/** Eases `night` toward the hour (0 by day, 1 after dusk) and lights windows and lamps with it. */
let nightStamp = -1;
export function trackNight(dt) {
  const t = toonGlobals.uTime.value; if (t === nightStamp) return; nightStamp = t; const h = G.env?.hour; const want = Number.isFinite(h) ? Math.max(smooth(18.6, 20.0, h), 1 - smooth(5.4, 6.8, h)) : 0, dark = { rain: 0.35, storm: 0.6, fog: 0.4, snow: 0.25 }[G.env?.weather] ?? 0; night.value = damp(night.value, Math.max(want, dark), Math.abs(want - night.value) > 0.6 ? 6 : 1.5, dt);
  lampMat.color.setScalar(lerp(0.80, 2.1, night.value));
}

// ───────────────────────── the places ─────────────────────────
const PI = Math.PI, PASTEL = ['#F2A93B', '#1F8F90', '#C8453B', '#FBF3DC', '#5FA46A', '#7FA6E8'], MOSS = ['#2F7D46', '#FBF6E8'], GALE = ['#F6BE2C', '#22365F'];
const say = (...lines) => () => G.ui?.say?.(lines, {});
/** Low dressing clusters: [name, x, z, yaw, opts] */
const scatterIn = (d, list) => { for (const [n, x, z, yaw = 0, o = {}] of list) d.put(n, x, z, yaw, o); };

function thistlecombe(world) {
  const d = new District(world, 'thistlecombe', 0, 330, 60), f = (x, z) => Math.atan2(-x, 330 - z); // f: face the green
  // houses: every front door looks at the green, the two northern gables frame the lane
  const homes = [
    ['cottage_timber', 24, 352.6, PI, '', null], ['cottage_thatch', 2.5, 359, PI, 'Knock', ['"Who is it? Never mind. Have a scone."']], ['cottage_stone', -23, 351.5, f(-23, 351.5), 'Knock', ['Someone inside is practising the tuba. Badly, but bravely.']],
    ['cottage_timber', -34.5, 336.5, PI / 2 - 0.08, 'Knock', ['A note on the door: "Gone to look at the hare. Back when hungry."']], ['cottage_thatch', 32.5, 332.5, -PI / 2 + 0.06, 'Knock', ['"Come in! Oh. You\'re not the vicar. Come in anyway!"']], ['cottage_stone', 20.5, 302.5, -0.62, 'Knock', ['A very small dog barks a very large bark.']], ['cottage_thatch', -19.5, 301.5, 0.58, 'Knock', ['"If it\'s about the geese, I don\'t want to talk about it."']],
  ];
  homes.forEach(([n, x, z, yaw, label, lines], i) => { const h = d.put(n, x, z, yaw); if (!h) return; const t = h.t.box.max; const ch = { cottage_thatch: [-3.65, 7.15, 0.3], cottage_stone: [-4.3, 7.0, -0.3], cottage_timber: [3.7, 9.2, -1.3] }[n]; const [cx, cz] = h.to(ch[0], ch[2]); d.smoke.push({ x: cx, y: h.y + ch[1], z: cz, s: 0.9 }); const [lx, lz] = h.to(1.0, 3.0); d.lamp(lx, lz, h.y + 2.1, 3.4);
    if (lines) d.door(h.front[0], h.front[1], label, say(...lines)); else d.door(h.front[0], h.front[1], 'Try your front door', say('Home. It smells of toast and wet boots.', 'Aunt Bea has left the kettle on.')); });
  addService(world, { id: 'home', kind: 'heal', name: 'Aunt Bea, at home', x: 26.6, z: 346.6, y: d.h(26.6, 346.6), low: 2.5, high: 3.6, when: () => (G.story?.stage ?? 0) >= 1 });
  const barn = d.put('observatory_barn', -36, 313.2, 0); if (barn) { d.dome = barn.movers.dome; const [x, z] = barn.to(-2.2, 4.6); const back = { x, z: z + 1.6, yaw: 0 }; world.spots && Object.assign(world.spots.barn ??= {}, { space: 'overworld', x, z: z + 1.8, yaw: PI, label: 'Observatory Barn' }); d.door(x, z, 'Enter the observatory', () => rooms().then((m) => m.enterRoom('barn', back)), { radius: 2 }); d.smoke.push({ x: barn.to(-5.2, -1.3)[0], y: barn.y + 8.6, z: barn.to(-5.2, -1.3)[1], s: 0.8 }); d.lamp(x + 2.4, z - 0.6, barn.y + 2.6, 4); }
  // the mill stands across the brook, wheel to the village; a plank footbridge leads to its door
  const mill = d.put('mill', 52.1, 314.4, 0, { flip: true, y: 1.72 }); if (mill) { d.wheel = mill.movers.wheel; d.smoke.push({ x: mill.to(-2.4, -1.5)[0], y: mill.y + 9.2, z: mill.to(-2.4, -1.5)[1], s: 0.5 }); const [x, z] = mill.to(-0.2, 4.2); d.door(x, z, 'Listen at the mill door', say('Rumble, clunk, rumble, clunk.', 'The whole building is humming a waltz.')); d.lamp(x + 1.3, z - 0.8, mill.y + 2.2, 3.6); }
  { const bx = 47.2, bz = 322.4, L = 8.4, H = 0.34, at = (t) => 1.70 + H * (1 - t * t), n = 21; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 - 1; d.main.box(i % 3 ? 'planks#B08A62' : 'planks#A07A54', bx + t * L / 2, at(t) - 0.07, bz, L / n - 0.03, 0.08, 1.9 + (i % 2) * 0.06, { rz: -Math.atan(4 * H * t / L) }); } for (const q of [-1, 1]) { for (const t of [-1, -0.5, 0, 0.5, 1]) { d.main.cyl('timber#7A5638', bx + t * L / 2, at(t) - (Math.abs(t) < 0.9 ? 2.4 : 0.6), bz + q * 0.95, 0.075, 0.07, Math.abs(t) < 0.9 ? 3.35 : 1.55, { seg: 7 }); } d.main.tube('timber#8E6A48', [-1, -0.5, 0, 0.5, 1].map((t) => [bx + t * L / 2, at(t) + 0.86, bz + q * 0.95]), 0.045, { n: 16, seg: 6 }); d.main.tube('plain#D8BC85', [-1, -0.5, 0, 0.5, 1].map((t) => [bx + t * L / 2, at(t) + 0.48, bz + q * 0.95]), 0.022, { n: 16, seg: 5 }); }
    world.addDeck?.({ x: bx, z: bz, yaw: PI / 2, length: L, width: 1.9, y: 1.71, rise: H, surface: 'wood' }); d.strip('path', [[40.2, 318.6], [41.4, 321.4], [43.4, 322.4]], 1.7, { rough: 0.35 }); d.strip('path', [[51.0, 322.4], [52.6, 321.6], [52.4, 318.8]], 1.7, { rough: 0.35 }); d.bare(41.6, 320.8, 1.6, 1.6); d.bare(52, 321, 1.4, 1.8); }
  // the green: maypole, bunting on eight posts, benches turned to the dancing
  d.put('maypole', 0.5, 330.5, 0.2); const top = T('maypole')?.box.max.y ?? 7, gx = 0.5, gz = 330.5, posts = []; for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8, x = gx + Math.sin(a) * 13.2, z = gz + Math.cos(a) * 12.4, y = d.h(x, z); posts.push([x, y + 4.95, z]); d.small.cyl('plain#FBF3DC', x, y - 0.3, z, 0.065, 0.05, 5.3, { seg: 8 }); for (let k = 0; k < 6; k++) d.small.cyl(k % 2 ? 'plain#1F8F90' : 'plain#C8453B', x, y + 0.5 + k * 0.72, z, 0.066, 0.066, 0.18, { seg: 8 }); d.small.ball('plain#E2AE45', x, y + 5.05, z, 0.1, { seg: 10 }); d.solid({ type: 'circle', x, z, r: 0.1 }); }
  posts.forEach((p, i) => { const q = posts[(i + 1) % 8]; d.cloth.string(p, q, PASTEL, { sag: 0.7, phase: i }); d.cloth.string([gx, d.h(gx, gz) + top * 0.9, gz], p, PASTEL, { sag: 0.9, phase: i * 1.7 }); });
  scatterIn(d, [['bench', 12.4, 336.4, f(12.4, 336.4)], ['bench', -8.8, 338.2, f(-8.8, 338.2)], ['bench', 12.2, 323, f(12.2, 323)], ['bench', -26.2, 324.5, 1.4],
    ['flowerbed', 6.6, 340.2, 0], ['flowerbed', -5.8, 340.6, 0], ['flowerbed', 27.3, 326.5, PI / 2], ['flowerbed', 12.3, 353.6, 0.2],
    ['hay_cart', -44.6, 323.6, 0.5], ['hay_bale', -44.4, 316.4, 0.2], ['hay_bale', -44.5, 317.9, 1.4], ['hay_bale', -29.4, 308.6, 1.2], ['barrel', -41.8, 318.8, 0], ['crate', -42.9, 319.2, 0.3], ['crate', -28.2, 316.6, -0.2],
    ['barrel', 56.6, 318.4, 0], ['barrel', 57.2, 317.7, 0], ['crate', 55.6, 318.9, 0.4], ['crate', 57.4, 319.2, 0.1], ['hay_bale', 37.4, 309.6, 0.1], ['hay_bale', 37.5, 308.2, 0.05], ['bench', 41.8, 316.2, PI / 2], ['flowerbed', 41.6, 313.4, PI / 2],
    ['barrel', 28.6, 354.6, 0], ['crate', 19.3, 354.8, 0.2]]);
  for (const [x, z] of [[3.4, 312.5], [20.6, 319.6], [29.4, 342.6], [7.6, 353.6], [-10.6, 352.4], [-22.6, 337.6], [-20.8, 319.6], [-3.2, 298.5], [3.8, 284]]) d.lamppost(x, z, 0);
  // hedged gardens and drystone corners tie the houses together; lanes and hidden corners stay open
  d.run('hedge', [[4.4, 299.5], [4.8, 291], [6.8, 283]]); d.run('hedge', [[-3.6, 294.5], [-4.2, 286], [-6.6, 279]]); d.run('drystone_wall', [[26.4, 305.8], [31.5, 309.5]]); d.run('drystone_wall', [[-13.6, 305.6], [-9, 303.2], [-4.6, 302.4]]); d.run('hedge', [[8.2, 356.4], [13.2, 355.6], [18.6, 356.2]]); d.run('hedge', [[-3.4, 356.6], [-9.4, 356], [-15.4, 356.4]]); d.run('hedge', [[35.4, 350.2], [36.8, 344.4]]); d.run('drystone_wall', [[36.3, 336], [39.5, 341.5], [43.6, 344.5]]); d.run('drystone_wall', [[-29.4, 347.4], [-35, 344.6], [-38.5, 341.2]]); d.run('hedge', [[-38.6, 331.6], [-41.4, 327.6]]);
  for (const [n, x, z, s] of [['bush_flower', 29.2, 337.6, 1], ['bush_flower', -14.6, 308, 0.9], ['bush_flower', 14.9, 308.3, 0.9], ['bush_flower', -28.4, 341.6, 1], ['bush_flower', 7.6, 357.2, 0.8], ['bush_flower', -30.2, 330.6, 0.9], ['bush_flower', 28.6, 347.6, 0.9], ['hawthorn', 38.4, 326, 1], ['hawthorn', -44, 333, 1.1], ['hawthorn', -30.6, 296.6, 1.05], ['birch', 32.8, 297.4, 1.05], ['birch', 35.2, 299.6, 0.9], ['bush', -33.4, 298.2, 1], ['oak_a', 39.6, 352.6, 1.15], ['oak_b', -41, 349.6, 1.1]]) d.put(n, x, z, d.rng() * 6.28, { s });
  d.birds = flock({ x: 8, y: d.h(8, 320) + 20, z: 318, r: 20, n: 8, size: 0.55, tones: ['#3E4A63', '#4E5B78', '#2A3247'], seed: 3 }); d.group.add(d.birds);
  d.ticks.push((dt) => { if (d.wheel) d.wheel.rotation.x += dt * 0.55; if (d.dome) d.dome.rotation.y = Math.sin(toonGlobals.uTime.value * 0.05) * 0.9;
    const c = G.engine.camera.position, close = d.wheel && (c.x - 47.3) ** 2 + (c.z - 314.4) ** 2 < 2000; if (close && !d.spray) d.spray = G.fx?.emitter?.('splash', new THREE.Vector3(47.3, 0.25, 315.2), { rate: 5 }) ?? null; else if (!close && d.spray) { d.spray.stop?.(); d.spray = null; } });
  return d;
}

/** Tall brick boundary with buttresses and stone coping. */
function cityWall(d, pts, { h = 3.6, t = 0.42, mat = 'brick', solid = true } = {}) {
  for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 4)), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, x = lerp(a[0], b[0], f), z = lerp(a[1], b[1], f), y = Math.min(d.h(x, z), d.h(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n))); d.main.box(mat, x, y - 0.6, z, L / n + 0.02, h + 0.6, t, { ry: yaw, foot: y }); d.main.box('stone#D9CDB6', x, y + h, z, L / n + 0.02, 0.16, t + 0.22, { ry: yaw, r: 0.03 }); d.main.box('stone#B3A58F', x, y - 0.4, z, L / n + 0.02, 0.75, t + 0.14, { ry: yaw }); }
    for (let k = 0; k <= n; k++) { const f = k / n, x = lerp(a[0], b[0], f), z = lerp(a[1], b[1], f), y = d.h(x, z); d.main.box(mat, x, y - 0.6, z, 0.62, h + 0.86, t + 0.36, { ry: yaw, foot: y }); d.main.box('stone#E0D2B8', x, y + h + 0.26, z, 0.78, 0.18, t + 0.52, { ry: yaw, r: 0.03 }); } if (solid) d.wall(a[0], a[1], b[0], b[1], t * 0.6 + 0.1, h); }
}
/** Iron quayside rail: posts with ball tops and two bars. gaps = [[from, to]…] in metres along x. */
function railing(d, x0, x1, z, gaps = []) {
  { let from = x0; for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0]).concat([[x1, x1]])) { if (a - from > 0.5) d.solid({ type: 'box', x: (from + a) / 2, z, hx: (a - from) / 2, hz: 0.12, yaw: 0, h: 1, camera: false }); from = b; } }      // nobody walks through the rail into the cut
  const n = Math.round(Math.abs(x1 - x0) / 2), step = (x1 - x0) / n, open = (x) => gaps.some(([a, b]) => x > a && x < b); for (let i = 0; i <= n; i++) { const x = x0 + i * step, y = d.h(x, z); if (open(x)) continue; d.small.box('plain#2F4A4A', x, y, z, 0.09, 1.0, 0.09); d.small.ball('plain#E2AE45', x, y + 1.05, z, 0.075, { seg: 7 }); if (i < n && !open(x + step) && !open(x + step / 2)) for (const h of [0.42, 0.86]) d.small.box('plain#3B5B59', x + step / 2, y + h, z, Math.abs(step), 0.055, 0.045); }
}
/** Painted canal boat lying along x; roses-and-diamonds sides, brass-ringed chimney, plants on the roof. */
function narrowboat(d, x, z, { L = 14, hull = '#22365F', cabin = '#B3264A', trim = '#F2B431', yaw = 0, smoke = true } = {}) {
  const b = d.main, W = 2.0; b.at(x, 0, z, yaw, () => {
    const plan = (k, y0, h, m) => { const pts = [[-L / 2, -W * 0.36 * k], [-L / 2 + 1.0, -W / 2 * k], [L / 2 - 2.2, -W / 2 * k], [L / 2 - 0.7, -W * 0.30 * k], [L / 2, 0], [L / 2 - 0.7, W * 0.30 * k], [L / 2 - 2.2, W / 2 * k], [-L / 2 + 1.0, W / 2 * k], [-L / 2, W * 0.36 * k]]; const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([p, q]) => new THREE.Vector2(p, q))), { depth: h, bevelEnabled: false }).rotateX(-PI / 2); b.add(m, metreUV(g), compose(0, y0, 0)); };
    plan(1, -0.35, 0.88, 'plain' + hull); plan(1.05, 0.44, 0.11, 'plain' + trim); plan(0.95, 0.54, 0.04, 'planks#8F6844');
    const c0 = -L / 2 + 2.2, c1 = L / 2 - 3.0, cl = c1 - c0, cm = (c0 + c1) / 2; b.box('plain' + cabin, cm, 0.55, 0, cl, 0.98, W * 0.80, { r: 0.05 }); b.box('plain#FBF3DC', cm, 1.50, 0, cl + 0.24, 0.08, W * 0.90, { r: 0.03 }); b.box('plain' + hull, cm, 1.57, 0, cl + 0.05, 0.05, W * 0.74, { r: 0.02 });
    for (const s of [-1, 1]) { const zz = s * (W * 0.40 + 0.012), n = Math.floor(cl / 1.7); for (let i = 0; i < n; i++) { const wx = c0 + (i + 0.5) * cl / n; b.cyl('plain#E2AE45', wx, 0.98, zz - s * 0.01, 0.235, 0.235, 0.03, { rx: PI / 2, seg: 18 }); b.cyl('lamp#FFD98A', wx, 0.99, zz + s * 0.012, 0.17, 0.17, 0.02, { rx: PI / 2, seg: 16 }); if (i < n - 1) { const px = wx + cl / n / 2; b.box('plain' + trim, px, 0.80, zz, 0.30, 0.30, 0.022, { rz: PI / 4 }); b.box('plain#2F7D46', px, 0.87, zz + s * 0.008, 0.17, 0.17, 0.02, { rz: PI / 4 }); } } b.box('plain' + trim, cm, 1.36, zz, cl - 0.2, 0.045, 0.02); b.box('plain' + trim, cm, 0.62, zz, cl - 0.2, 0.045, 0.02); }
    b.cyl('plain#2B3040', c0 + 1.1, 1.6, 0.35, 0.11, 0.10, 0.62, { seg: 12 }); for (const h of [1.72, 1.98]) b.cyl('plain#E2AE45', c0 + 1.1, h, 0.35, 0.118, 0.118, 0.05, { seg: 12 }); for (let i = 0; i < 4; i++) { const px = cm + (i - 1) * 1.25; b.box(['plain#C8453B', 'plain#2F7D46', 'plain#F2B431', 'plain#1F8F90'][i], px, 1.61, -0.2 + (i % 2) * 0.4, 0.62, 0.2, 0.24, { r: 0.03 }); for (let k = 0; k < 5; k++) b.ball(k % 2 ? 'plain#5FA46A' : ['plain#E8688A', 'plain#FFD24A', 'plain#F7F0DF', 'plain#E8735A'][i], px - 0.24 + k * 0.12, 1.86 + (k % 2) * 0.05, -0.2 + (i % 2) * 0.4, 0.085, { seg: 7 }); }
    b.box('plain#C8453B', -L / 2 + 0.9, 0.58, 0, 0.7, 0.42, W * 0.6, { r: 0.05 }); b.tube('plain#E2AE45', [[-L / 2 + 1.5, 1.05, 0], [-L / 2 + 0.7, 1.28, 0], [-L / 2 - 0.1, 1.0, 0]], 0.035, { n: 8 }); b.cyl('plain#D8BC85', L / 2 - 1.8, 0.58, 0, 0.26, 0.24, 0.13, { seg: 12 }); });
  if (smoke) { const c = Math.cos(yaw), s = Math.sin(yaw), lx = -L / 2 + 3.3; d.smoke.push({ x: x + lx * c + 0.35 * s, y: 2.2, z: z - lx * s + 0.35 * c, s: 0.42 }); }
}
/** Club banner on a lamp post: bracket plus cloth, facing yaw. */
function lampBanner(d, x, z, yaw, kind, h = 2.95) { const c = Math.cos(yaw), s = Math.sin(yaw), y = d.h(x, z); d.small.box('plain#2F4A4A', x + 0.42 * c, y + h, z - 0.42 * s, 0.86, 0.05, 0.05, { ry: yaw }); d.cloth.sheet(kind, x + 0.47 * c, y + h, z - 0.47 * s, yaw, 0.72, 1.08, { sway: 0.13 }); }
function flagpole(d, x, z, kind, h = 8) { const y = d.h(x, z); d.main.cyl('plain#F7F0DF', x, y - 0.3, z, 0.07, 0.05, h + 0.3, { seg: 8 }); d.main.ball('plain#E2AE45', x, y + h + 0.05, z, 0.13, { seg: 9 }); d.main.cyl('stone#CFC3AC', x, y - 0.1, z, 0.42, 0.36, 0.34, { seg: 12 }); d.cloth.sheet(kind, x, y + h - 0.15, z, -0.35, 2.2, 1.5, { fly: true, sway: 0.55 }); d.solid({ type: 'circle', x, z, r: 0.34, h: 1 }); }
/** The bronze hare at the heart of the market place, mid-leap on a banded plinth. */
function hareStatue(d, x, z) {
  const y = d.h(x, z), b = d.main; b.cyl('stone#CFC3AC', x, y - 0.2, z, 2.5, 2.45, 0.42, { seg: 32 }); b.cyl('stone#DDD0B8', x, y + 0.2, z, 1.95, 1.9, 0.28, { seg: 32 }); b.lathe('stone#E5D9C2', x, y + 0.45, z, [[1.0, 0], [1.05, 0.10], [0.78, 0.26], [0.72, 1.45], [0.92, 1.62], [0.96, 1.78], [0, 1.78]], { seg: 24 }); b.cyl('plain#E2AE45', x, y + 1.0, z, 0.785, 0.77, 0.12, { seg: 24 });
  b.at(x, y + 3.12, z, PI / 2 + 0.55, () => { const B = 'plain#C98A45', B2 = 'plain#DDA25A', leg = (pts, r) => { for (let i = 0; i < pts.length - 1; i++) { const [p, q] = [pts[i], pts[i + 1]], v = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = v.length(), m = new THREE.Matrix4().compose(new THREE.Vector3((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()), new THREE.Vector3(1, 1, 1)); b.add(B, new THREE.CapsuleGeometry(r * (1 - i * 0.18), l * 0.92, 4, 9), m); } };
    b.ball(B, -0.55, 0.12, 0, 0.52, { sx: 1.15, sy: 0.95, sz: 0.78, seg: 18 }); b.ball(B2, 0.12, 0.22, 0, 0.46, { sx: 1.45, sy: 0.82, sz: 0.74, seg: 18 }); b.ball(B, 0.70, 0.36, 0, 0.36, { sx: 1.1, sy: 0.95, sz: 0.78, seg: 16 }); b.ball(B2, 1.16, 0.74, 0, 0.27, { sx: 1.25, sy: 0.92, sz: 0.82, seg: 16 }); b.ball(B, 1.42, 0.67, 0, 0.13, { seg: 10 }); b.ball('plain#F7F0DF', -1.12, 0.30, 0, 0.17, { seg: 10 }); leg([[0.72, 0.4, 0], [1.05, 0.68, 0]], 0.2);
    for (const s of [-1, 1]) { b.ball('plain#3A2A22', 1.27, 0.80, s * 0.185, 0.045, { seg: 7 }); b.add(B, new THREE.SphereGeometry(1, 14, 10), compose(0.74, 1.30, s * 0.17, 0, [0.62, 0.115, 0.07], 0, -0.86)); b.add('plain#F0C080', new THREE.SphereGeometry(1, 12, 8), compose(0.75, 1.33, s * 0.205, 0, [0.48, 0.07, 0.055], 0, -0.86)); b.ball(B2, -0.72, 0.02, s * 0.30, 0.36, { sx: 1.25, sy: 1.0, sz: 0.55, seg: 14 }); leg([[0.72, 0.2, s * 0.2], [1.18, 0.02, s * 0.2], [1.62, 0.16, s * 0.2]], 0.10); leg([[-0.62, 0.0, s * 0.3], [-1.02, -0.38, s * 0.3], [-1.62, -0.44, s * 0.3], [-1.98, -0.62, s * 0.3]], 0.15); }
    b.cyl('plain#8A5A2E', 0.05, -1.05, 0, 0.13, 0.10, 1.05, { seg: 10 }); }); d.solid({ type: 'circle', x, z, r: 2.5, h: 3.4, camera: true });
  for (let i = 0; i < 12; i++) { const a = i * PI / 6, r = 2.18; for (let k = 0; k < 3; k++) b.ball(k ? ['plain#E8688A', 'plain#FFD24A', 'plain#F7F0DF', 'plain#9C86C4'][(i + k) % 4] : 'plain#5E9E3E', x + Math.sin(a + k * 0.12) * r, y + 0.30 + (k ? 0.10 : 0), z + Math.cos(a + k * 0.12) * r, k ? 0.09 : 0.2, { seg: 7, sy: 0.8 }); }
}

/** Octagonal bandstand: brick plinth, iron columns, verdigris ogee roof. */
function bandstand(d, x, z) {
  const y = d.h(x, z), b = d.main, R = 3.1, at = (i, r) => [x + Math.sin(i * PI / 4 + PI / 8) * r, z + Math.cos(i * PI / 4 + PI / 8) * r]; b.cyl('brick', x, y - 0.3, z, R, R, 0.86, { seg: 8, ry: PI / 8 }); b.cyl('stone#E0D2B8', x, y + 0.52, z, R + 0.12, R + 0.12, 0.13, { seg: 8, ry: PI / 8 }); b.cyl('planks#B08A62', x, y + 0.63, z, R - 0.1, R - 0.1, 0.05, { seg: 8, ry: PI / 8 });
  for (let i = 0; i < 8; i++) { const [px, pz] = at(i, R - 0.22), [qx, qz] = at(i + 1, R - 0.22); b.cyl('plain#2F4A4A', px, y + 0.66, pz, 0.07, 0.06, 2.75, { seg: 8 }); b.cyl('plain#E2AE45', px, y + 1.5, pz, 0.10, 0.10, 0.07, { seg: 8 }); b.cyl('plain#E2AE45', px, y + 3.2, pz, 0.08, 0.15, 0.2, { seg: 8 }); const mx = (px + qx) / 2, mz = (pz + qz) / 2, L = Math.hypot(qx - px, qz - pz), yaw = -Math.atan2(qz - pz, qx - px); b.box('plain#FBF3DC', mx, y + 3.2, mz, L, 0.24, 0.1, { ry: yaw }); for (let k = 0; k < 6; k++) b.cyl(k % 2 ? 'plain#2F7D46' : 'plain#FBF3DC', lerp(px, qx, (k + 0.5) / 6), y + 2.98, lerp(pz, qz, (k + 0.5) / 6), L / 12, L / 12, 0.05, { rx: PI / 2, ry: yaw, seg: 10 }); if (i !== 7) { b.box('plain#2F4A4A', mx, y + 1.42, mz, L, 0.06, 0.06, { ry: yaw }); for (let k = 1; k < 7; k++) b.box('plain#2F4A4A', lerp(px, qx, k / 7), y + 0.68, lerp(pz, qz, k / 7), 0.035, 0.76, 0.035); } }
  b.lathe('metal#5FAE98', x, y + 3.4, z, [[R + 0.45, 0], [R + 0.42, 0.10], [2.5, 0.42], [1.35, 1.25], [0.72, 1.62], [0.5, 1.75]], { seg: 8 }); b.lathe('metal#4A9482', x, y + 5.1, z, [[0.55, 0], [0.62, 0.08], [0.35, 0.6], [0.12, 0.95], [0.05, 1.1]], { seg: 8 }); b.ball('plain#E2AE45', x, y + 6.3, z, 0.15, { seg: 10 }); b.cyl('plain#FBF3DC', x, y + 3.36, z, R + 0.3, R + 0.3, 0.04, { seg: 8, ry: PI / 8 }); for (let i = 0; i < 3; i++) b.box('stone#CFC3AC', x, y - 0.1, z + R + 0.66 - i * 0.3, 1.9, 0.26 + i * 0.2, 0.34, { r: 0.02 });
  for (const [ox, oz, yw] of [[-1.1, -0.6, 0.5], [0.1, -1.2, 0], [1.2, -0.5, -0.5]]) { b.cyl('plain#3A4350', x + ox, y + 0.68, z + oz, 0.02, 0.02, 1.05, { seg: 5 }); b.box('plain#FBF3DC', x + ox, y + 1.66, z + oz, 0.42, 0.3, 0.02, { ry: yw, rx: -0.4 }); } b.lathe('plain#E2AE45', x - 0.4, y + 0.68, z + 0.5, [[0.34, 0], [0.36, 0.04], [0.36, 0.4], [0.34, 0.44]], { seg: 18 }); b.cyl('plain#F7F0DF', x - 0.4, y + 0.7, z + 0.5, 0.335, 0.335, 0.4, { seg: 18 }); d.lamp(x, z, y + 3.05, 5.5); b.cyl('lamp#FFD98A', x, y + 2.95, z, 0.14, 0.16, 0.26, { seg: 10 }); d.solid({ type: 'circle', x, z, r: R + 0.1, h: 3.6, camera: true }); d.bare(x, z, R, R);
}
function brasswick(world) {
  const d = new District(world, 'brasswick', 0, -250, 104, { cell: 86 }), A = 'terrace_a', B = 'terrace_b', C = 'terrace_corner', far = { layer: 'far' }, P = { proxy: true };
  // south gate and town wall
  d.put('town_gate', 0, -138, 0, far); for (const s of [-1, 1]) cityWall(d, [[s * 8.6, -138.3], [s * 20, -142.5], [s * 33, -149.5], [s * 45, -158], [s * 54, -165.5]]); d.lamp(-2.2, -136.4, 6, 4); d.lamp(2.2, -140.6, 6, 4);
  // High Street: two brick cliffs that frame the hare, the footbridge and the stadium beyond
  d.row([B, A, C], [-8.6, -155.4], [-8.6, -173.3], 'R', { walk: 3.9 }); d.row([C, A, B], [8.6, -155.4], [8.6, -173.3], 'L', { walk: 3.9 }); for (const s of [-1, 1]) { cityWall(d, [[s * 8.9, -152.8], [s * 17, -152.8], [s * 17, -163.8]], { h: 2.2 }); d.put('oak_a', s * 13, -149.6, s, { s: 0.85 }); }
  d.row([A, B, B, A, C], [-17.8, -172.4], [-47.4, -172.4], 'R', P); d.row([B, A, A, B, C], [17.8, -172.4], [47.4, -172.4], 'L', P);
  // outer streets
  d.row([B, A, B, A, B], [-63.4, -176.8], [-66.8, -206.4], 'R', P); d.row([A, B, A, A, B], [63.4, -176.8], [66.8, -206.4], 'L', P); d.row([A, B, A, B, C], [-67.2, -217.6], [-67.2, -247.6], 'R', P); d.row([C, B, A, A, B], [67.2, -217.6], [67.2, -247.6], 'L', P); d.row([A, B], [-83.5, -206.2], [-83.5, -218], 'R', P); d.row([B, A], [83.5, -206.2], [83.5, -218], 'L', P);
  // canal fronts
  d.row([C, A, B, A, B], [-27, -250.2], [-56.8, -250.2], 'R', P); d.row([B, A, B, A, C], [27, -250.2], [56.8, -250.2], 'L', P); d.row([A, B, A, B], [28.4, -219.8], [52.2, -219.8], 'R', P); d.row([B, A, B, A, B], [-20.6, -274.2], [-50.4, -274.2], 'L', P); d.row([A, B, A, A, B], [20.6, -274.2], [50.4, -274.2], 'R', P); d.row([A, B, A, B], [-56.5, -274.2], [-80.2, -274.2], 'L', P); d.row([B, A, B, A], [56.5, -274.2], [80.2, -274.2], 'R', P);
  const paint = (n, x, z, yaw, w = 5.8, y = 8.9) => d.cloth.sheet('mural:' + n, x + Math.sin(yaw) * 0.035, d.h(x, z) + y, z + Math.cos(yaw) * 0.035, yaw, w, w, { sway: 0 }); paint(3, -12.55, -155.36, 0); paint(2, 12.55, -155.36, 0); paint(0, -26.98, -246.2, PI / 2); paint(1, 28.36, -223.8, -PI / 2); paint(1, -20.56, -278.2, PI / 2); paint(2, 20.56, -278.2, -PI / 2); paint(0, 67.2 + 4, -217.56, PI);
  for (const s of [-1, 1]) d.flags([s * 8.6, -146.6], [s * 8.6, -155.6], -s, 0, 3.9);
  cityWall(d, [[28.4, -228.2], [28.4, -241.8]], { h: 2.5 }); cityWall(d, [[52.4, -228], [56.9, -228], [56.9, -241.8]], { h: 2.5 }); cityWall(d, [[-51.4, -274.6], [-55.6, -274.6]], { h: 2.5 }); cityWall(d, [[51.4, -274.6], [55.6, -274.6]], { h: 2.5 }); cityWall(d, [[-55, -183.6], [-57.2, -205.8], [-40, -206.4]], { h: 2.3 }); cityWall(d, [[55, -183.6], [57.2, -205.8], [40, -206.4]], { h: 2.3 }); cityWall(d, [[-80.8, -274.6], [-90, -272.4]], { h: 2.5 }); cityWall(d, [[80.8, -274.6], [90, -272.4]], { h: 2.5 }); cityWall(d, [[-72, -250.6], [-92, -250.8]], { h: 2.5 }); cityWall(d, [[72, -250.6], [92, -250.8]], { h: 2.5 });
  // the square: rest-house and shop face one another across the green, clock tower beyond
  const ws = d.put('wayside', 30, -204, -PI / 2), pv = d.put('provisions', -30, -200, PI / 2), into = (h, id, spot, label) => { if (!h) return; const [x, z] = h.front, back = { x: x + Math.sin(h.yaw) * 1.2, z: z + Math.cos(h.yaw) * 1.2, yaw: h.yaw }; d.door(x, z, id === 'wayside' ? 'Enter the Wayside (healing)' : 'Enter Provisions (shop)', () => rooms().then((m) => m.enterRoom(id, back)), { radius: 1.9 }); world.spots && (world.spots[spot] = { space: 'overworld', x: back.x, z: back.z, yaw: h.yaw + PI, label }); addService(world, { id: spot, kind: id === 'wayside' ? 'heal' : 'shop', name: label, x, z, y: h.y, low: 4.6, high: h.t.box.max.y + 0.6 }); };
  into(ws, 'wayside', 'wayside_brasswick', 'Brasswick Wayside'); into(pv, 'provisions', 'provisions', 'Provisions'); placeSign(d, 0, 23.2, -198.4, -PI / 2); placeSign(d, 1, -23.4, -205.6, PI / 2); fingerpost(d, 4.8, -201); const ct = d.put('clock_tower', -40, -235, 0, far); d.door(-40, -230.6, 'Read the plaque', say('Brasswick Clock. Right twice a day by order of the council.', 'The rest of the time it is "approximately tea".')); hareStatue(d, 0, -212);
  d.put('tram_shelter', 46, -209.4, PI); d.door(43.2, -211.4, 'Read the timetable', say('Tram 9: "soon".', 'Tram 9 (Sundays): "sooner or later".'), { radius: 1.3 });
  const stall = (x, z, yaw) => { const h = d.put('market_stall', x, z, yaw); if (h) d.lamp(x, z, h.y + 2.3, 3.2); return h; }; stall(17.1, -225.5, -PI / 3); stall(-15.5, -224.5, PI / 3); stall(19.8, -219, -1.45); stall(-12.5, -214.42, PI / 3); stall(13.2, -232.2, -0.7); stall(-10.8, -233.4, 0.55);
  bandstand(d, 15.8, -243.4);
  const around = (list) => scatterIn(d, list); around([['crate', 19.6, -223.2, 0.3], ['crate', 20.3, -222.6, 0.1], ['barrel', 15.6, -229.4], ['crate', -17.6, -227.8, 0.5], ['barrel', -18.2, -221.4], ['barrel', -18.9, -220.9], ['crate', 15.6, -233.8, 0.2], ['crate', -13.2, -234.6, 0.4], ['barrel', -8.2, -235.2],
    ['bench', 7.6, -200.5, -1.2], ['bench', -7.6, -200.5, 1.2], ['bench', 7.2, -223, -2.2], ['bench', -7.2, -223, 2.2], ['bench', -33.4, -223.4, 2.6], ['bench', -46.6, -223.4, -2.6], ['bench', -12, -253, PI], ['bench', 12, -253, PI], ['bench', 13.4, -272.6, 0], ['bench', -13.4, -272.6, 0],
    ['flowerbed', 12.4, -191.4, 0], ['flowerbed', -12.4, -191.4, 0], ['flowerbed', 12.4, -186.4, 0], ['flowerbed', -12.4, -186.4, 0], ['flowerbed', 18.8, -188.8, PI / 2], ['flowerbed', -18.8, -188.8, PI / 2], ['flowerbed', -40, -225.4, 0], ['crate', -23.2, -207.4, 0.2], ['crate', -22.6, -193.4, -0.3], ['barrel', -23.6, -192.5], ['barrel', 23.6, -211.4], ['crate', 62.6, -258.6, 0.2], ['crate', 63.6, -258.8, 0.5], ['barrel', 64.4, -256.6], ['crate', -68.2, -256.2, 0.2], ['barrel', -69.2, -256.7]]);
  for (const [n, x, z, s] of [['birch', 16.4, -183.6, 1], ['birch', 21.8, -184.4, 0.9], ['birch', -16.4, -183.6, 0.95], ['birch', -21.8, -184.8, 1.05], ['oak_a', 35.5, -188.2, 1.1], ['oak_b', -37, -187.6, 1.05], ['oak_a', -53.2, -222.4, 1.05], ['oak_b', -53.4, -238.4, 1], ['birch', -28.4, -241.6, 1.1], ['oak_b', 24, -243.4, 0.95], ['oak_a', -21.6, -243.8, 0.9], ['birch', 45, -194, 1.1], ['birch', -46.8, -194.6, 1], ['oak_a', 41, -234.4, 1.0], ['oak_b', 86.4, -230, 1.1], ['oak_a', -87, -232, 1.1], ['oak_a', 88.4, -194.6, 1], ['oak_b', -88.6, -196, 1]]) d.put(n, x, z, d.rng() * 6.28, { s });
  for (const s of [-1, 1]) { d.run('hedge', [[s * 9.4, -182.6], [s * 25, -182.6]]); d.run('hedge', [[s * 9.4, -195], [s * 18.6, -195]]); }
  // lamps down every street; club colours thicken toward the ground
  const lp = []; for (const z of [-148.6, -160, -170]) for (const s of [-1, 1]) lp.push([s * 5.7, z]); for (const [x, z] of [[-26, -175.6], [26, -175.6], [-44, -175.6], [44, -175.6], [7.6, -184.2], [-7.6, -184.2], [10.4, -205.4], [-10.4, -205.4], [10.4, -218.6], [-10.4, -218.6], [23.6, -199.4], [-24, -195.4], [-46.4, -231], [-33.4, -231], [9.6, -238], [-9.6, -238], [58.4, -190], [-58.4, -190], [64.8, -226], [-64.8, -226], [64.8, -242], [-64.8, -242], [30.6, -208.2], [48, -216.2], [-26, -208.6], [75, -208.8], [-75, -208.8]]) lp.push([x, z]); for (const x of [-88, -70, -52, -36, -20, 20, 36, 52, 70, 88]) { lp.push([x, -253.2]); lp.push([x, -271]); }
  for (const [x, z] of lp) d.lamppost(x, z, 0); for (const z of [-160, -170]) for (const s of [-1, 1]) lampBanner(d, s * 5.7, z, s > 0 ? PI : 0, z === -160 ? 'town' : 'mossgate'); for (const [x, z] of [[7.6, -184.2], [-7.6, -184.2], [9.6, -238], [-9.6, -238], [20, -271], [-20, -271]]) lampBanner(d, x, z, x > 0 ? PI : 0, 'mossgate');
  [-158, -163, -168].forEach((z, i) => d.cloth.string([-8.3, d.h(0, z) + 7.4, z - 0.6], [8.3, d.h(0, z) + 7.4, z + 0.6], i === 1 ? PASTEL : MOSS, { sag: 1.3, phase: i * 2, size: 0.5 })); const Y = d.h(0, -212); for (const [x, z] of [[10.4, -205.4], [-10.4, -205.4], [10.4, -218.6], [-10.4, -218.6]]) d.cloth.string([Math.sign(x) * 0.4, Y + 4.4, -212], [x, Y + 3.5, z], PASTEL, { sag: 0.8, phase: x + z }); d.cloth.string([-10.4, Y + 3.5, -218.6], [-9.6, Y + 3.5, -238], MOSS, { sag: 1, phase: 3 }); d.cloth.string([10.4, Y + 3.5, -218.6], [9.6, Y + 3.5, -238], MOSS, { sag: 1, phase: 5 });
  // the cut: masonry edges, rails, painted boats, a barge you can board
  for (const s of [-1, 1]) { const z = -262 + s * 4.25; for (let i = 0; i < 50; i++) { const x = -100 + i * 4; const q = z + (s > 0 ? -0.2 : 0.35 * s); d.back.box('stone#A89D8C', x, -2.0, q, 4.0, 3.62, 0.9, { foot: -0.4 }); d.back.box('stone#D5C9B2', x, 1.62, q + s * 0.12, 3.96, 0.17, 1.2, { r: 0.03 }); } railing(d, -98, 98, -262 + s * 5.0, s > 0 ? [[-3, 3], [-60, -45], [18, 34]] : [[-3, 3], [40, 56]]); for (const x of [-58.6, -46, 19, 33]) if (s > 0) d.small.lathe('plain#2B3040', x, d.h(x, -256.9), -256.9, [[0, 0], [0.2, 0], [0.13, 0.12], [0.13, 0.36], [0.22, 0.44], [0.2, 0.52], [0, 0.56]], { seg: 12 }); }
  narrowboat(d, 26, -259.6, { hull: '#1E5B4A', cabin: '#C8453B' }); narrowboat(d, 48, -264.3, { hull: '#22365F', cabin: '#1F8F90', yaw: PI }); narrowboat(d, 78, -259.6, { hull: '#5B2A4A', cabin: '#E0A23A', trim: '#FBF3DC', L: 12 });
  { const x = -52, z = -261.0, b = d.main; b.box('plain#2F4A6B', x, -0.4, z, 12.5, 1.15, 4.6, { r: 0.16 }); b.box('plain#F2B431', x, 0.62, z, 12.66, 0.12, 4.76, { r: 0.04 }); b.box('planks#A97F55', x, 0.76, z, 12.1, 0.05, 4.2); b.box('plain#C8453B', x - 3.9, 0.8, z, 3.4, 1.75, 3.0, { r: 0.08 }); b.box('plain#FBF3DC', x - 3.9, 2.53, z, 3.8, 0.12, 3.4, { r: 0.04 }); for (const s of [-1, 1]) b.cyl('lamp#FFD98A', x - 3.9, 1.55, z + s * 1.51, 0.24, 0.24, 0.03, { rx: PI / 2, seg: 16 }); b.cyl('plain#2B3040', x - 4.8, 2.6, z + 0.7, 0.13, 0.12, 0.7, { seg: 12 }); d.smoke.push({ x: x - 4.8, y: 3.35, z: z + 0.7, s: 0.5 });
    b.box('planks#C79C6B', x + 1.4, 1.74, -257.9, 1.4, 0.09, 1.7, { r: 0.02 }); b.box('planks#A97F55', x + 1.4, 0.8, -259.15, 1.4, 0.52, 0.9, { r: 0.03 }); world.addDeck?.({ x: x + 1.4, z: -257.7, yaw: 0, length: 2.2, width: 1.4, y: 1.83, rails: false, surface: 'wood' }); world.addDeck?.({ x: x + 1.4, z: -259.1, yaw: 0, length: 1.0, width: 1.4, y: 1.32, rails: false, surface: 'wood' }); world.addDeck?.({ x: x + 1.9, z, yaw: PI / 2, length: 8.0, width: 4.2, y: 0.81, rails: false, surface: 'wood' });
    const edge = (cx, cz, hx, hz) => d.solid({ type: 'box', x: cx, z: cz, hx, hz, yaw: 0, h: 1.1, camera: false }); edge(x + 1.9, z - 2.15, 4.2, 0.12); edge(x + 5.9, z, 0.14, 2.2); edge(x - 0.9, z + 2.15, 1.55, 0.12); edge(x + 4.0, z + 2.15, 1.9, 0.12); edge(x - 3.9, z, 1.9, 1.7); edge(x + 0.62, -258.2, 0.08, 1.0); edge(x + 2.18, -258.2, 0.08, 1.0); for (let i = 0; i < 7; i++) { b.cyl('plain#FBF3DC', x - 1.7 + i * 1.2, 0.8, z - 2.12, 0.03, 0.03, 0.8, { seg: 6 }); } b.box('plain#FBF3DC', x + 1.9, 1.56, z - 2.12, 7.3, 0.05, 0.05); around([]); d.put('barrel', x + 4.6, z + 1.3, 0, { y: 0.81 }); d.put('crate', x + 4.9, z - 1.2, 0.2, { y: 0.81 }); }
  d.put('iron_footbridge', 0, -262, 0, { y: 1.72, collide: false, skirt: false, layer: 'main' });
  // forecourt of Mossgate Ground
  { const h = d.put('stadium_ext', 0, -330, 0, { ...far, skirt: false }); if (h) d.cloth.sheet('sign:4', 0, h.y + 13.3, -330 + 45.72, 0, 9.6, 2.4, { sway: 0 }); } for (const [x, z] of [[-16.2, -279.4], [-13.6, -277.0], [13.6, -277.0], [16.2, -279.4]]) flagpole(d, x, z, Math.abs(x) > 14 ? 'mossgate' : 'cup'); around([['tv_camera', 9.6, -279.4, -2.4], ['tv_camera', -12, -281.4, 2.5], ['flowerbed', 7.2, -283.4, 0], ['flowerbed', -7.2, -283.4, 0], ['corner_flag', 10.8, -274.8, 0.3], ['corner_flag', -10.8, -274.8, -0.3]]); for (const s of [-1, 1]) { d.cloth.string([s * 13.6, Y + 7.4, -277], [s * 16.2, Y + 7.4, -279.4], MOSS, { sag: 0.3, phase: s }); d.cloth.string([s * 13.6, Y + 6.8, -277], [s * 5.7, Y + 6.2, -284], MOSS, { sag: 0.9, phase: s * 2 }); }
  for (const a of [0.55, 0.95, 1.35, 1.8, 2.3, 2.8]) for (const s of [-1, 1]) { const x = Math.sin(a) * 55.5 * s, z = -330 + Math.cos(a) * 53.5; d.lamppost(x, z, 0); lampBanner(d, x, z, Math.atan2(x, z + 330), 'mossgate'); }
  d.birds = flock({ x: -36, y: d.h(-40, -226) + 23, z: -232, r: 13, n: 9, size: 0.6, tones: ['#8E96A8', '#767F95', '#4B5265'], seed: 9 }); d.group.add(d.birds); return d;
}

/** Marks for people who belong to a piece of furniture; yaw 0 faces south. */
export const TOWN_SPOTS = { pickle_stall: { x: -13.5, z: -215, yaw: PI / 3 }, east_stall: { x: 18, z: -226, yaw: -PI / 3 }, tram_bench: { x: 46, z: -209, yaw: PI }, chip_hatch: { x: 230.4, z: 72.9, yaw: 1.05 }, barge_deck: { x: -48.4, z: -261, yaw: 0 }, bandstand: { x: 15.8, z: -238.6, yaw: 0 }, jetty_end: { x: 263.4, z: 90.6, yaw: PI / 2 }, oak_bench: { x: -73.1, z: 46.0, yaw: 0.35 }, altar: { x: -209.6, z: 85, yaw: -PI / 2 } };
// ───────── bridges, the Wold gate, rest huts, the Mast Oak ─────────
function crossings(world, spans) {
  const d = new District(world, 'crossings', 0, -40, 130); for (const b of spans) { if (b.id === 'iron_footbridge') continue; d.put(b.prop, b.x, b.z, b.yaw, { y: b.y, collide: false, skirt: false, layer: 'main' }); const c = Math.cos(b.yaw), n = Math.sin(b.yaw); if (b.id === 'stone_bridge') for (const [i, j] of [[-1, -1], [1, 1]]) { const lx = i * (b.width / 2 + 0.7), lz = j * (b.length / 2 + 1.4), x = b.x + lx * c + lz * n, z = b.z - lx * n + lz * c; d.lamppost(x, z, b.yaw); } }
  scatterIn(d, [['boat_row', 21, -27.4, 1.9, { y: 0, collide: false }], ['barrel', 41.6, -36.2], ['crate', 42.4, -35.4, 0.3], ['log', -112.4, -50.4, 0.7]]); return d;
}
/** Two swinging leaves between stone piers. Shut until the steward waves you through (flag wold_open). */
function woldGate(world) {
  const d = new District(world, 'wold_gate', 0, 151, 24), y = d.h(0, 151), W = 3.35; for (const s of [-1, 1]) { const x = s * 3.55; d.main.box('stone#BDB19C', x, y - 0.5, 151, 0.78, 2.55, 0.78, { r: 0.05, foot: y }); d.main.box('stone#DDD0B8', x, y + 2.05, 151, 1.0, 0.18, 1.0, { r: 0.04 }); d.main.ball('stone#CFC3AC', x, y + 2.52, 151, 0.31, { seg: 14 }); d.main.cyl('stone#CFC3AC', x, y + 2.2, 151, 0.2, 0.14, 0.12, { seg: 12 }); d.solid({ type: 'box', x, z: 151, hx: 0.42, hz: 0.42, yaw: 0, h: 2.6 }); d.small.box('plain#2F4A4A', x - s * 0.42, y + 1.5, 151.44, 0.2, 0.32, 0.2, { r: 0.02 }); d.small.box('lamp#FFD98A', x - s * 0.42, y + 1.55, 151.44, 0.14, 0.2, 0.22); d.lamp(x - s * 0.42, 151.5, y + 1.65, 3.4); }
  // arched sign over the way through
  d.main.slab('timber#7A5638', 0, y + 3.15, 151, [[-3.7, 0], [-2, 0.42], [0, 0.56], [2, 0.42], [3.7, 0], [3.7, 0.26], [2, 0.68], [0, 0.82], [-2, 0.68], [-3.7, 0.26]], 0.16); for (const s of [-1, 1]) d.main.box('timber#7A5638', s * 3.55, y + 2.1, 151, 0.2, 1.32, 0.2, { r: 0.03 }); d.cloth.sheet('cup', 0, y + 3.72, 151, 0, 0.8, 1.05, { sway: 0.1 });
  const t = T('field_gate'), leaves = []; if (t) for (const s of [-1, 1]) { const g = new THREE.Group(), k = W / t.size.x, b = new Builder(); for (const p of t.parts) b.add(p.mat, p.geo, compose(-s * W / 2, -0.02, 0, 0, [k * 0.98, 0.95, 1]).multiply(p.matrix), { foot: null }); b.build({ name: 'gate' }).forEach((m) => g.add(m)); g.position.set(s * 3.2, y, 151); d.group.add(g); leaves.push([g, s]); }
  let off = null, k = 0, was = null; const open = () => !!G.state?.flags?.wold_open; const shut = () => { off ??= world.addCollider?.({ type: 'box', x: 0, z: 151, hx: 3.4, hz: 0.25, yaw: 0, h: 1.4, camera: false }); };
  d.ticks.push((dt) => { const o = open(); if (o !== was) { if (was === null) k = o ? 1 : 0; if (o) { off?.(); off = null; } else shut(); was = o; } if (k !== (o ? 1 : 0)) k = clamp(k + (o ? dt : -dt) / 1.5); const e = k * k * (3 - 2 * k) + Math.sin(k * PI) * 0.06; for (const [g, s] of leaves) g.rotation.y = -s * e * 1.75; });
  restHut(d, 9.6, 158.6, -2.1, 'hut_gate', 'Wold Gate hut'); scatterIn(d, [['bench', -7.4, 157.2, 2.2], ['barrel', 5.6, 153.2], ['crate', 6.6, 153.4, 0.3], ['hay_bale', -8.6, 153.6, 0.4]]); d.lamppost(-4.6, 158, 0); d.lamppost(4.4, 143.6, 0); return d;
}
/** Wayside hut: open-fronted shelter with a stove, a bench and a small mending shelf. Rest here to patch everyone up and to wake here after a loss. */
function restHut(d, x, z, yaw, id, name) {
  const y = Math.min(d.h(x, z), d.h(x + 1.4, z), d.h(x - 1.4, z), d.h(x, z + 1.2), d.h(x, z - 1.2)) + 0.12, b = d.main, plum = 'plain#7A4468', wood = 'planks#B08A62', dark = 'timber#6B4A38'; const w = 3.6, dp = 2.4, c = Math.cos(yaw), s = Math.sin(yaw), to = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  b.at(x, y, z, yaw, () => { b.box('stone#B3A58F', 0, -0.9, 0, w + 0.5, 1.0, dp + 0.5, { r: 0.05 }); b.box('planks#A97F55', 0, 0.08, 0, w + 0.1, 0.06, dp + 0.1); b.box(wood, 0, 0.1, -dp / 2, w, 2.2, 0.12); for (const q of [-1, 1]) { b.box(wood, q * w / 2, 0.1, -0.3, 0.12, 2.1, dp - 0.6); b.box(dark, q * w / 2, 0.1, dp / 2 - 0.05, 0.16, 2.0, 0.16, { r: 0.02 }); b.box(dark, q * w / 2, 0.1, -dp / 2, 0.18, 2.25, 0.18, { r: 0.02 }); b.box(dark, q * (w / 2 - 0.32), 1.72, dp / 2 - 0.05, 0.1, 0.7, 0.1, { rz: q * 0.8 }); }
    b.box(dark, 0, 2.05, dp / 2 - 0.05, w + 0.3, 0.16, 0.16, { r: 0.02 }); const L = 1.95, a = 0.52; for (const q of [-1, 1]) for (let r = 0; r < 5; r++) b.box(r % 2 ? 'slate_roof#80527C' : 'slate_roof#8E6189', 0, 2.92 - r * 0.205, q * (0.16 + r * 0.345), w + 0.9, 0.055, 0.44, { rx: q * a }); b.box('stone#CFC3AC', 0, 3.0, 0, w + 0.96, 0.12, 0.22, { r: 0.04 }); for (const q of [-1, 1]) b.slab(wood, q * (w / 2), 2.2, 0, [[-dp / 2, 0], [dp / 2, 0], [0, 0.72]], 0.1, { ry: PI / 2 });
    b.box(dark, -0.5, 0.52, -0.72, 2.1, 0.09, 0.5, { r: 0.02 }); for (const q of [-1.4, 0.4]) b.box(dark, q, 0.1, -0.72, 0.1, 0.42, 0.44); b.box(plum, -0.95, 0.61, -0.72, 0.8, 0.09, 0.44, { r: 0.03 }); b.box('plain#D9A441', -0.05, 0.61, -0.72, 0.8, 0.09, 0.44, { r: 0.03 }); b.cyl('plain#2B3040', 1.25, 0.1, -0.75, 0.26, 0.24, 0.72, { seg: 14 }); b.box('glow#FF9A4A', 1.25, 0.32, -0.50, 0.24, 0.2, 0.03, { r: 0.01 }); b.cyl('plain#2B3040', 1.25, 0.82, -0.75, 0.06, 0.06, 2.4, { seg: 8 }); b.lathe('plain#D9774F', 1.25, 0.83, -0.75, [[0, 0], [0.11, 0], [0.13, 0.08], [0.05, 0.15], [0, 0.16]], { seg: 12 });
    b.box(OAKY, 0, 1.45, -dp / 2 + 0.18, 2.4, 0.05, 0.24); for (let i = 0; i < 5; i++) b.cyl(['plain#C8453B', 'plain#F2B431', 'plain#4F9E6A', 'plain#3E7FB5', 'plain#FBF3DC'][i], -0.9 + i * 0.24, 1.5, -dp / 2 + 0.18, 0.05, 0.05, 0.12 + (i % 2) * 0.05, { seg: 9 }); b.ball('glow#8FF0D8', 0.72, 1.60, -dp / 2 + 0.2, 0.085, { seg: 12 }); b.geo('plain#E2AE45', new THREE.TorusGeometry(0.105, 0.012, 6, 20), 0.72, 1.60, -dp / 2 + 0.2); b.box('plain#2F4A4A', w / 2 - 0.2, 1.62, dp / 2 + 0.05, 0.2, 0.3, 0.2, { r: 0.02 }); b.box('lamp#FFD98A', w / 2 - 0.2, 1.66, dp / 2 + 0.05, 0.13, 0.2, 0.22); });
  d.cloth.sheet('sign:0', ...((p) => [p[0], y + 2.44, p[1]])(to(0, dp / 2 + 0.06)), yaw, 1.7, 0.42, { sway: 0 }); d.smoke.push(((p) => ({ x: p[0], y: y + 3.2, z: p[1], s: 0.45 }))(to(1.25, -0.75))); { const p = to(w / 2 - 0.2, dp / 2 + 0.1); d.lamp(p[0], p[1], y + 1.76, 4); }
  const wl = (x0, z0, x1, z1) => { const p = to(x0, z0), q = to(x1, z1); d.wall(p[0], p[1], q[0], q[1], 0.12, 2.6); }; wl(-w / 2, -dp / 2, w / 2, -dp / 2); wl(-w / 2, -dp / 2, -w / 2, dp / 2); wl(w / 2, -dp / 2, w / 2, dp / 2); { const p = to(-0.5, -0.72); d.solid({ type: 'box', x: p[0], z: p[1], hx: 1.05, hz: 0.26, yaw, h: 0.6, camera: false }); const q = to(1.25, -0.75); d.solid({ type: 'circle', x: q[0], z: q[1], r: 0.3, h: 1 }); } d.bare(x, z, w / 2 + 0.4, dp / 2 + 0.4, yaw);
  const f = to(0, dp / 2 + 0.5), back = { x: to(0, dp / 2 + 1.6)[0], z: to(0, dp / 2 + 1.6)[1], yaw }; d.door(f[0], f[1], 'Rest at the wayside hut (healing)', () => rooms().then((m) => m.restAt(back)), { radius: 1.9 }); d.hut = back; addService(d.world, { id, kind: 'heal', name, x: f[0], z: f[1], y, low: 3.1, high: 4.1 });
}
/** Painted board on two posts beside a door, readable from both sides. n: which of SIGNS. */
function placeSign(d, n, x, z, yaw) {
  const y = d.h(x, z), w = 3.4, h = 0.85, b = d.main, c = Math.cos(yaw), s = Math.sin(yaw), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  b.at(x, y, z, yaw, () => { for (const q of [-1, 1]) { b.box('timber#6B4A38', q * (w / 2 + 0.1), -0.3, 0, 0.16, 3.1, 0.16, { r: 0.02 }); b.ball('plain#E2AE45', q * (w / 2 + 0.1), 2.88, 0, 0.12, { seg: 10 }); } b.box('timber#6B4A38', 0, 1.72, 0, w + 0.1, h + 0.12, 0.08, { r: 0.02 }); });
  for (const [q, t] of [[0.055, 0], [-0.055, PI]]) d.cloth.sheet('sign:' + n, ...((p) => [p[0], y + 2.63, p[1]])(at(0, q)), yaw + t, w, h, { sway: 0 }); for (const q of [-1, 1]) { const p = at(q * (w / 2 + 0.1), 0); d.solid({ type: 'circle', x: p[0], z: p[1], r: 0.12, h: 2.8 }); }
}
/** At the south end of the square: shop to the left, healing to the right. */
function fingerpost(d, x, z) {
  const y = d.h(x, z), b = d.main; b.cyl('plain#2F4A4A', x, y - 0.2, z, 0.09, 0.075, 4.1, { seg: 10 }); b.ball('plain#E2AE45', x, y + 3.98, z, 0.14, { seg: 12 }); d.solid({ type: 'circle', x, z, r: 0.14, h: 3.8 });
  for (const [n, q, top, hex] of [[1, -1, 3.6, '#1A8F90'], [0, 1, 2.75, '#B3264A']]) { const w = 2.7, h = 0.675, cx = x + q * (w / 2 + 0.06), e = q * w / 2; b.slab('plain' + hex, cx, y + top - h, z, q > 0 ? [[-e, 0], [e, 0], [e + 0.42, h / 2], [e, h], [-e, h]] : [[-e, 0], [-e, h], [e, h], [e - 0.42, h / 2], [e, 0]], 0.07); for (const [dz, t] of [[0.045, 0], [-0.045, PI]]) d.cloth.sheet('sign:' + n, cx, y + top, z + dz, t, w, h, { sway: 0 }); }
}
const OAKY = 'timber#6B4A32';
function huts(world) { const d = new District(world, 'huts', -40, 40, 175); restHut(d, 84.4, 90.6, 2.6, 'hut_mere', 'Merewater hut'); restHut(d, -172.6, 94.2, -1.9, 'hut_abbey', 'Abbey hut'); restHut(d, 24.6, -44.6, 1.75, 'hut_north', 'North road hut'); return d; }

/** Hettie's workshop between the oak's roots: awning, wheels, tools, a fire, lanterns on the low boughs. */
function oakClearing(world) {
  const d = new District(world, 'mast_oak', -80, 30, 24), b = d.main, Y = (x, z) => d.h(x, z); const wheel = (x, z, r, yaw, o = {}) => { const y = Y(x, z) + (o.y ?? 0) + r; b.geo('plain#3A4350', new THREE.TorusGeometry(r, r * 0.09, 7, 28), x, y, z, yaw, { rx: o.rx ?? -0.16 }); b.geo('plain#E2AE45', new THREE.TorusGeometry(r * 0.12, r * 0.06, 6, 12), x, y, z, yaw, { rx: o.rx ?? -0.16 }); for (let i = 0; i < 6; i++) b.at(x, y, z, yaw, () => b.at(0, 0, 0, 0, () => b.add('plain#C9D2DC', new THREE.CylinderGeometry(0.008, 0.008, r * 1.9, 4), compose(0, 0, 0, 0, 1, o.rx ?? -0.16, i * PI / 6), {}))); };
  // canvas awning on poles over a bench of tools
  const cx = -73.4, cz = 47.6, y = Y(cx, cz), yaw = 0.35, c = Math.cos(yaw), s = Math.sin(yaw), to = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c]; b.at(cx, y, cz, yaw, () => { for (const [i, j, h] of [[-1, -1, 2.7], [1, -1, 2.7], [-1, 1, 2.15], [1, 1, 2.15]]) b.cyl('timber#7A5638', i * 1.9, -0.2, j * 1.25, 0.055, 0.05, h + 0.2, { seg: 7 }); for (let i = 0; i < 8; i++) b.box(i % 2 ? 'plain#FBF3DC' : 'plain#C8694A', (i - 3.5) * 0.52, 2.42, 0.02, 0.52, 0.04, 2.95, { rx: 0.205 }); for (let i = 0; i < 8; i++) b.box(i % 2 ? 'plain#FBF3DC' : 'plain#C8694A', (i - 3.5) * 0.52, 1.93, 1.47, 0.52, 0.22, 0.035); b.box('planks#A97F55', 0, 0.82, -0.75, 3.1, 0.09, 0.8, { r: 0.02 }); for (const q of [-1.4, 1.4]) b.box('timber#7A5638', q, 0, -0.75, 0.12, 0.82, 0.7);
    b.box('plain#C8453B', -1.05, 0.91, -0.8, 0.46, 0.24, 0.26, { r: 0.03 }); b.box('plain#3A4350', -1.05, 1.15, -0.8, 0.22, 0.05, 0.04); for (let i = 0; i < 5; i++) b.box('plain#8794A3', -0.4 + i * 0.13, 0.915, -0.75, 0.035, 0.025, 0.3 - i * 0.03, { ry: 0.1 * i }); b.cyl('plain#1F8F90', 0.62, 0.91, -0.85, 0.09, 0.09, 0.2, { seg: 10 }); b.cyl('plain#F2B431', 0.86, 0.91, -0.72, 0.07, 0.07, 0.15, { seg: 10 }); b.lathe('plain#5F7F9A', 1.2, 0.91, -0.8, [[0, 0], [0.12, 0], [0.15, 0.1], [0.05, 0.2], [0, 0.2]], { seg: 12 }); });
  { const p = to(0, -0.75); d.solid({ type: 'box', x: p[0], z: p[1], hx: 1.6, hz: 0.45, yaw, h: 1, camera: false }); const l = to(0, 0.2); d.lamp(l[0], l[1], y + 2.1, 4.5); b.cyl('lamp#FFCF86', l[0], y + 1.92, l[1], 0.09, 0.10, 0.2, { seg: 10 }); b.cyl('plain#E2AE45', l[0], y + 2.12, l[1], 0.13, 0.04, 0.09, { seg: 10 }); }
  const w1 = to(-2.3, 0.4), w2 = to(-2.55, 0.9), w3 = to(2.35, 0.3); wheel(w1[0], w1[1], 0.42, yaw + PI / 2); wheel(w2[0], w2[1], 0.36, yaw + PI / 2 + 0.3); wheel(w3[0], w3[1], 0.42, yaw - PI / 2); { const p = to(1.4, 1.8); wheel(p[0], p[1], 0.34, yaw, { y: -0.30, rx: -1.35 }); }
  // tea fire with log seats
  const fx = -67.4, fz = 50.0, fy = Y(fx, fz); for (let i = 0; i < 9; i++) b.ball('stone#A89D8C', fx + Math.sin(i * 0.7) * 0.52, fy + 0.05, fz + Math.cos(i * 0.7) * 0.52, 0.15, { seg: 7, sy: 0.7 }); for (let i = 0; i < 3; i++) b.cyl('timber#5B4030', fx, fy + 0.2, fz, 0.055, 0.05, 0.78, { rz: 1.15, ry: i * 2.1, seg: 6 }); for (let i = 0; i < 5; i++) b.ball('glow#FF7A2A', fx + Math.sin(i * 1.3) * 0.2, fy + 0.12, fz + Math.cos(i * 1.3) * 0.2, 0.07, { seg: 6 }); for (const q of [-1, 1]) b.cyl('plain#3A4350', fx + q * 0.55, fy, fz, 0.02, 0.02, 1.15, { rz: -q * 0.08, seg: 5 }); b.cyl('plain#3A4350', fx, fy + 1.12, fz, 0.02, 0.02, 1.15, { rz: PI / 2, seg: 5 }); b.cyl('plain#3A4350', fx, fy + 0.84, fz, 0.008, 0.008, 0.28, { seg: 4 }); b.lathe('plain#D9774F', fx, fy + 0.62, fz, [[0, 0], [0.14, 0], [0.17, 0.1], [0.1, 0.2], [0.02, 0.25], [0, 0.25]], { seg: 14 }); d.smoke.push({ x: fx, y: fy + 0.9, z: fz, s: 0.5 }); d.solid({ type: 'circle', x: fx, z: fz, r: 0.6, h: 0.6 }); d.lamp(fx, fz, fy + 0.7, 4.8, { color: '#FF9A4A' });
  scatterIn(d, [['log', -65.5, 51.0, 1.15], ['log', -68.2, 52.3, 2.9], ['crate', -75.9, 46.4, 0.4], ['crate', -76.6, 47.3, 0.1], ['barrel', -70.6, 48.9], ['bench', -88.6, 45.4, 2.7], ['bench', -96.2, 24.8, 1.5], ['mushroom', -86.8, 40.8, 0], ['mushroom', -90.2, 23.6, 1], ['mushroom', -70.8, 22.6, 2]]);
  // lanterns strung from the lowest boughs down to four posts
  const post = [[-60.4, 50.6], [-79.4, 52.4], [-94.4, 50.2], [-57.6, 33.4]], tops = post.map(([x, z]) => { const h = Y(x, z); b.cyl('timber#7A5638', x, h - 0.3, z, 0.09, 0.06, 5.0, { seg: 7 }); b.box('timber#7A5638', x + 0.2, h + 3.7, z, 0.5, 0.06, 0.06); b.cyl('lamp#FFCF86', x + 0.4, h + 3.36, z, 0.11, 0.12, 0.24, { seg: 10 }); b.cyl('plain#E2AE45', x + 0.4, h + 3.6, z, 0.16, 0.05, 0.1, { seg: 10 }); d.lamp(x + 0.4, z, h + 3.45, 5); d.solid({ type: 'circle', x, z, r: 0.12, h: 3 }); return [x, h + 4.6, z]; }); for (let i = 0; i < 3; i++) i < 2 && d.cloth.string(tops[i], tops[i + 1], PASTEL, { sag: 1.0, phase: i });
  d.birds = flock({ x: -80, y: Y(-80, 30) + 46, z: 30, r: 30, n: 11, size: 0.75, tones: ['#2F3446', '#3B4258', '#232737'], seed: 12 }); d.group.add(d.birds); return d;
}

/** Low ruined wall: ragged courses along a line. */
function stub(d, x0, z0, x1, z1, hMax = 1.1) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.15), yaw = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, x = lerp(x0, x1, f), z = lerp(z0, z1, f), h = Math.max(0.18, hMax * (0.55 + 0.5 * Math.sin(i * 1.7 + x0) * Math.sin(i * 0.6 + z0))), y = d.h(x, z); d.main.box(i % 2 ? 'stone#C2B7A2' : 'stone#B5AA95', x, y - 0.4, z, L / n + 0.03, h + 0.4, 0.74, { ry: yaw + (d.rng() - 0.5) * 0.05, r: 0.05, foot: y }); if (i % 3 === 1) d.main.box('moss#8FAE55', x, y + h - 0.02, z, L / n * 0.8, 0.07, 0.66, { ry: yaw, r: 0.03 }); } d.wall(x0, z0, x1, z1, 0.42, 1); d.bare((x0 + x1) / 2, (z0 + z1) / 2, L / 2, 0.45, yaw); }
/** Cairnwatch: nave open to the sky, axis east to west. You meet it end on: great arch, broken lancets, lesser arch, tower. */
function abbey(world) {
  if (world.spots) world.spots.abbey = { space: 'overworld', x: -178.5, z: 85.4, yaw: -PI / 2, label: 'Cairnwatch Abbey' };
  const d = new District(world, 'abbey', -205, 85, 32), z0 = 85, y = d.h(-205, 85), far = { layer: 'far' }; d.put('abbey_tower', -225.5, z0, PI / 2, far); d.put('abbey_arch', -190.6, z0, PI / 2, far); d.put('abbey_arch', -217.2, z0 + 0.4, -PI / 2, { s: 0.74 });
  d.put('abbey_wall', -198.6, 75.8, 0); d.put('abbey_wall', -209.4, 75.6, PI + 0.02); d.put('abbey_wall', -210.6, 94.4, PI); stub(d, -199, 94.6, -204, 94.6, 1.0); stub(d, -194, 100.6, -194, 109.4, 0.8); stub(d, -194, 109.6, -207.4, 109.6, 0.9); stub(d, -213.6, 99.4, -213.6, 109, 0.85); stub(d, -190.8, 72.4, -190.8, 77.4, 1.3);
  // worn paving down the nave, fallen drums, an altar with offerings, candles that never quite go out
  const r = d.rng; for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { if (r() < 0.22) continue; const x = -192.6 - i * 2.0 + (r() - 0.5) * 0.3, z = z0 + (j - 2) * 1.85 + (r() - 0.5) * 0.3; d.small.box(['stone#C6BBA6', 'stone#B9AE9C', 'stone#D2C8B4'][(i + j) % 3], x, d.h(x, z) - 0.09, z, 1.85, 0.15, 1.7, { ry: (r() - 0.5) * 0.12, r: 0.03 }); d.bare(x, z, 0.9, 0.85); }
  for (const [x, z, h, q] of [[-198.4, 79.8, 1.5, 0], [-198.4, 90.4, 0.8, 0], [-204.4, 79.6, 2.6, 0], [-204.4, 90.6, 1.9, 0], [-210.4, 80, 1.1, 0], [-201.6, 91.8, 0.5, 1.45]]) { if (q > 1) d.main.cyl('stone#C6BBA6', x, y + 0.38, z, 0.46, 0.46, 1.9, { rx: PI / 2, ry: 0.6, seg: 14 }); else { d.main.cyl('stone#CDC2AD', x, y - 0.1, z, 0.5, 0.46, h + 0.1, { seg: 14 }); d.main.box('stone#B3A58F', x, y - 0.1, z, 1.35, 0.34, 1.35, { r: 0.05 }); d.main.cyl('moss#8FAE55', x, y + h - 0.03, z, 0.47, 0.40, 0.07, { seg: 12 }); } d.solid({ type: 'circle', x, z, r: 0.62, h: 1.2 }); }
  const ax = -211.8; d.main.box('stone#D2C8B4', ax, y - 0.05, z0, 1.2, 0.95, 2.7, { r: 0.05 }); d.main.box('stone#E2D8C4', ax, y + 0.88, z0, 1.5, 0.16, 3.0, { r: 0.04 }); d.main.box('plain#6B3A63', ax + 0.01, y + 1.035, z0, 1.52, 0.02, 1.0); d.main.box('plain#6B3A63', ax + 0.755, y + 0.35, z0, 0.02, 0.7, 1.0); d.solid({ type: 'box', x: ax, z: z0, hx: 0.75, hz: 1.45, yaw: 0, h: 1.1, camera: false }); for (let i = 0; i < 7; i++) { const z = z0 - 1.25 + i * 0.42, h = 0.14 + (i * 7 % 4) * 0.06, x = ax + 0.1 + (i % 2) * 0.26; d.small.cyl('plain#FBF3DC', x, y + 1.05, z, 0.045, 0.045, h, { seg: 7 }); d.small.ball('glow#FFC36A', x, y + 1.09 + h, z, 0.034, { seg: 6, sy: 1.8 }); } d.lamp(ax + 0.6, z0, y + 1.7, 5, { color: '#FFB25C' });
  d.door(ax + 1.4, z0, 'Read the altar stone', say('"HERE THE CHALK SLEEPS LIGHTLY."', 'Underneath, scratched much later: "so do I, bring a cushion".'), { radius: 1.6 }); scatterIn(d, [['standing_stone_a', -203.6, 102.4, 0.4], ['standing_stone_b', -199.4, 104.6, 1.2], ['standing_stone_a', -203.2, 106.6, 2.2], ['bush', -192.8, 79.0, 0], ['bush_flower', -214.8, 79.4, 1], ['hawthorn', -219.4, 74.6, 0], ['bush', -206.2, 97.6, 2], ['birch', -186.6, 74.6, 1, { s: 0.9 }], ['bush_flower', -192.0, 98.8, 0.4], ['bush', -230.6, 80.4, 1.4]]); d.birds = flock({ x: -222, y: y + 23, z: 85, r: 15, n: 13, size: 0.8, tones: ['#2B3044', '#363D54', '#1F2333'], seed: 21 }); d.group.add(d.birds); return d;
}

function gullhaven(world) {
  const d = new District(world, 'gullhaven', 234, 94, 52), Y = 1.7, far = { layer: 'far' };
  // the hamlet looks south-east over its basin
  const ws = d.put('wayside', 212.5, 73.2, 0); if (ws) { const [x, z] = ws.front, back = { x, z: z + 1.2, yaw: 0 }; d.door(x, z, 'Enter the Wayside (healing)', () => rooms().then((m) => m.enterRoom('wayside', back)), { radius: 1.9 }); if (world.spots) world.spots.wayside_gullhaven = { space: 'overworld', x: back.x, z: back.z, yaw: PI, label: 'Gullhaven Wayside' }; addService(world, { id: 'wayside_gullhaven', kind: 'heal', name: 'Gullhaven Wayside', x, z, y: ws.y, low: 4.6, high: ws.t.box.max.y + 0.6 }); placeSign(d, 0, x - 4.4, z + 2.6, 0); }
  const hut = d.put('chip_hut', 227.0, 72.3, 1.05); if (hut) { const p = hut.to(-1.7, -0.6); d.smoke.push({ x: p[0], y: hut.y + 4.3, z: p[1], s: 0.6 }); const l = hut.to(0, 2.0); d.lamp(l[0], l[1], hut.y + 2.6, 4); }
  for (const [n, x, z, yaw, lines] of [['cottage_stone', 200.2, 73.8, 0.12, ['A boot by the door is full of geraniums. The other boot is full of rain.']], ['cottage_thatch', 199.6, 98.2, PI - 0.1, ['"Tide\'s at four! Oh, you\'re not the milkman."']], ['cottage_timber', 239.4, 69.6, -0.22, ['Somebody inside is singing about a herring. It is not a short song.']]]) { const h = d.put(n, x, z, yaw); if (!h) continue; d.door(h.front[0], h.front[1], 'Knock', say(...lines)); const ch = { cottage_thatch: [-3.65, 7.15, 0.3], cottage_stone: [-4.3, 7.0, -0.3], cottage_timber: [3.7, 9.2, -1.3] }[n], p = h.to(ch[0], ch[2]); d.smoke.push({ x: p[0], y: h.y + ch[1], z: p[1], s: 0.85 }); const l = h.to(1, 3); d.lamp(l[0], l[1], h.y + 2.1, 3.4); }
  // quay wall with coping, bollards and steps
  for (let z = 80.6; z < 107; z += 2.4) { d.main.box('stone#9F9586', 250.2, -3.1, z + 1.2, 1.7, 4.7, 2.42, { foot: -0.6 }); d.main.box('stone#D5C9B2', 250.2, 1.62, z + 1.2, 1.9, 0.2, 2.36, { r: 0.04 }); } d.flags([242.4, 80.8], [242.4, 107.4], 1, 0, 7.0, { mat: 'stone#CBBFAA', kerb: false }); for (const z of [82.6, 87.4, 93, 98.4, 103.6]) { d.small.lathe('plain#2B3040', 249.9, 1.8, z, [[0, 0], [0.24, 0], [0.16, 0.14], [0.16, 0.42], [0.27, 0.52], [0.24, 0.62], [0, 0.66]], { seg: 12 }); d.solid({ type: 'circle', x: 249.9, z, r: 0.26, h: 0.7 }); }
  // lifeboat house on stilts, jetty beside it
  const sh = d.put('lifeboat_shed', 259.4, 84.6, PI / 2, { y: 1.5, plinth: false, skirt: false }); for (const x of [254.6, 257.8, 261, 264.2]) for (const z of [81.4, 84.6, 87.8]) { d.main.cyl('timber#5B4A3E', x, -3.4, z, 0.22, 0.2, 5.4, { seg: 8 }); } d.main.box('planks#8F6844', 258, 1.26, 84.6, 13.4, 0.24, 8.0); d.main.box('planks#8F6844', 271.6, -0.62, 84.6, 5.2, 0.2, 5.0, { rz: -0.24 }); for (const z of [81.4, 87.8]) d.main.box('timber#5B4A3E', 259.4, 0.5, z, 10.4, 0.2, 0.2, { rz: 0.12 }); if (sh) d.cloth.sheet('sign:7', 253.92, 5.7, 84.6, -PI / 2, 3.4, 0.85, { sway: 0 });
  world.addDeck?.({ x: 257.6, z: 90.6, yaw: PI / 2, length: 15.4, width: 2.6, y: 1.84, rails: false, surface: 'wood' }); d.main.box('planks#A97F55', 257.8, 1.68, 90.6, 15, 0.14, 2.6); for (let i = 0; i < 6; i++) for (const q of [-1.2, 1.2]) { d.main.cyl('timber#6B5444', 251.6 + i * 2.7, -3.4, 90.6 + q, 0.13, 0.12, 6.1, { seg: 7 }); d.main.cyl('plain#FBF3DC', 251.6 + i * 2.7, 2.62, 90.6 + q, 0.135, 0.135, 0.12, { seg: 7 }); } for (const q of [-1.2, 1.2]) d.main.tube('plain#D8BC85', Array.from({ length: 11 }, (_, i) => [251.6 + i * 1.35, i % 2 ? 2.2 : 2.55, 90.6 + q]), 0.028, { n: 50, seg: 5 }); const edge = (x, z, hx, hz) => d.solid({ type: 'box', x, z, hx, hz, yaw: 0, h: 1, camera: false }); edge(258, 91.85, 7.4, 0.12); edge(258.4, 89.35, 7.0, 0.12); edge(265.2, 90.6, 0.14, 1.4); d.lamp(264.6, 90.6, 3.3, 4); d.main.cyl('plain#2F4A4A', 264.7, 1.8, 91.5, 0.06, 0.05, 2.0, { seg: 7 }); d.main.box('lamp#FFD98A', 264.7, 3.2, 91.5, 0.2, 0.26, 0.2, { r: 0.02 }); d.main.box('plain#2F4A4A', 264.7, 3.46, 91.5, 0.28, 0.07, 0.28, { r: 0.02 });
  // boats that ride the swell
  const afloat = []; const float = (n, x, z, yaw, amp = 1) => { const t = T(n); if (!t) return; const g = new THREE.Group(), b = new Builder(); for (const p of t.parts) b.add(p.mat, p.geo, p.matrix, { foot: null }); b.build({ name: n }).forEach((m) => g.add(m)); g.position.set(x, 0, z); g.rotation.set(0, yaw, 0, 'YXZ'); d.group.add(g); afloat.push([g, x * 1.7 + z, amp]); }; float('boat_life', 255.2, 97.6, PI - 0.08, 0.7); float('boat_row', 253.2, 104.4, 0.2, 1.2); float('boat_row', 268.6, 93.6, -1.2, 1.2); float('buoy', 281, 96, 0, 1.6); float('buoy', 290, 84, 1, 1.6); float('buoy', 276, 106, 2, 1.6);
  scatterIn(d, [['crab_pot', 247.8, 84.2, 0.3], ['crab_pot', 248.4, 84.9, 1.2], ['crab_pot', 247.7, 85.3, 2], ['crab_pot', 248.0, 84.6, 0.7, { dy: 0.42, collide: false }], ['crab_pot', 263, 91.3, 0.2, { y: 1.84 }], ['crab_pot', 262.2, 91.2, 1.4, { y: 1.84 }], ['barrel', 247.6, 95.6], ['barrel', 248.3, 96.2], ['crate', 247.2, 97, 0.3], ['crate', 248.2, 97.6, 0.1], ['crate', 247.8, 97.2, 0.5, { dy: 0.72, collide: false }], ['boat_row', 247.4, 101.6, 1.3, { dy: 0.14 }], ['bench', 243.6, 87.6, PI / 2], ['bench', 243.6, 99.4, PI / 2], ['bench', 233.8, 74.6, -0.7], ['bench', 234.8, 77.6, -1.5], ['barrel', 224.4, 71.2], ['crate', 223.8, 72.2, 0.4], ['flowerbed', 206.8, 80, 0], ['flowerbed', 218, 80, 0], ['bush_flower', 194.4, 78, 0], ['bush_flower', 233.6, 68.4, 1], ['tv_camera', 230.4, 92.8, -2.6], ['tv_camera', 216.4, 91.6, 2.4], ['buoy', 245.4, 78.8, 0, { s: 0.8, rz: 0.24 }]]);
  d.run('drystone_wall', [[193.6, 77.4], [190.4, 72.6]]); d.run('drystone_wall', [[194.6, 94.2], [192, 98.4]]); d.run('fence', [[243.6, 66.2], [250.4, 66.6], [256.4, 62]], { t: 0.12 });
  for (const [x, z] of [[205, 82.6], [219.4, 82.8], [231.6, 81.6], [241.2, 91.4], [246.6, 105.2], [241.8, 80.2], [211.6, 92.6], [237.6, 95.4], [248.6, 76.4], [262.4, 66.4]]) d.lamppost(x, z, 0); for (const [x, z] of [[219.4, 82.8], [231.6, 81.6], [241.2, 91.4], [211.6, 92.6], [237.6, 95.4], [246.6, 105.2]]) lampBanner(d, x, z, x > 230 ? PI : 0, 'gullhaven'); d.cloth.string([219.4, Y + 3.5, 82.8], [231.6, Y + 3.5, 81.6], GALE, { sag: 0.8 }); d.cloth.string([231.6, Y + 3.5, 81.6], [241.2, Y + 3.5, 91.4], GALE, { sag: 0.9, phase: 3 }); d.cloth.string([205, Y + 3.5, 82.6], [219.4, Y + 3.5, 82.8], GALE, { sag: 0.9, phase: 5 }); for (const [x, z] of [[214.4, 94.6], [235.4, 95.8]]) flagpole(d, x, z, 'gullhaven', 9);
  { const h = d.put('stadium_ext', 225, 129, PI, { ...far, s: 0.74, skirt: false, tint: '#E6EEFF' }); if (h) d.cloth.sheet('sign:5', 225, h.y + 13.3 * 0.74, 129 - 45.72 * 0.74, PI, 9.6 * 0.74, 2.4 * 0.74, { sway: 0 }); } const lh = d.put('lighthouse', 275, 60, -1.0, far); if (lh) { const top = lh.t.box.max.y - 3.2; d.beam = lightBeam(275, lh.y + top, 60); d.gBeam = d.beam; d.door(...lh.to(0, 5.4), 'Knock at the light', say('Two hundred steps up. You can hear someone counting them.', '"...a hundred and twelve, a hundred and... oh, bother."')); }
  d.birds = flock({ x: 256, y: 15, z: 92, r: 24, n: 16, size: 1, seed: 5 }); d.group.add(d.birds); d.group.add(flock({ x: 274, y: 27, z: 62, r: 13, n: 6, size: 1, seed: 8 })); for (const [x, y, z, yw] of [[249.9, 2.46, 93, 1.2], [251.6, 2.74, 91.8, 2.0], [259.7, 2.74, 89.4, 0.4], [249.9, 2.46, 103.6, -0.6], [262.4, 2.74, 91.8, -1.2]]) perched(d.small, x, y, z, yw);
  d.ticks.push(() => { const t = toonGlobals.uTime.value; for (const [g, p, a] of afloat) { g.position.y = Math.sin(t * 1.1 + p) * 0.07 * a; g.rotation.x = Math.sin(t * 0.9 + p * 1.3) * 0.028 * a; g.rotation.z = Math.sin(t * 0.75 + p * 0.7) * 0.045 * a; } }); return d;
}
/** A gull having a sit-down. */
function perched(b, x, y, z, yaw) { b.at(x, y, z, yaw, () => { b.ball('plain#FBFAF5', 0, 0.17, 0, 0.13, { sx: 0.85, sy: 0.85, sz: 1.5, seg: 9 }); b.ball('plain#FBFAF5', 0, 0.33, 0.14, 0.085, { seg: 8 }); b.box('plain#F2A93B', 0, 0.305, 0.245, 0.03, 0.035, 0.1, { r: 0.01 }); for (const s of [-1, 1]) { b.ball('plain#9FB0C2', s * 0.085, 0.19, -0.04, 0.10, { sx: 0.45, sy: 0.75, sz: 1.7, seg: 8 }); b.ball('plain#2B3040', s * 0.062, 0.35, 0.185, 0.016, { seg: 5 }); b.cyl('plain#F2A93B', s * 0.045, 0, 0.02, 0.012, 0.012, 0.08, { seg: 4 }); } b.box('plain#3A4252', 0, 0.19, -0.25, 0.10, 0.03, 0.14, { rx: 0.2 }); }); }
/** Two slow sweeps of light over the sea, after dark. */
function lightBeam(x, y, z) {
  const L = 95, g = new THREE.CylinderGeometry(5.2, 0.35, L, 20, 1, true).translate(0, L / 2, 0).rotateX(PI / 2), m = new THREE.ShaderMaterial({ uniforms: { uNight: night }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, vertexShader: 'varying float vK; varying vec3 vN; varying vec3 vV; void main(){ vK = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }', fragmentShader: `uniform float uNight; varying float vK; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float a = pow(max(1.0 - vK, 0.0), 1.5) * e * uNight * 0.42; gl_FragColor = vec4(vec3(1.0, 0.86, 0.56) * a, 1.0);
    #include <colorspace_fragment>
  }` }), r = new THREE.Group(); for (const q of [0, PI]) { const b = new THREE.Mesh(g, m); b.rotation.y = q; b.frustumCulled = false; b.renderOrder = 8; r.add(b); } r.position.set(x, y, z); r.rotation.x = 0.02; return r;
}

const lazyRooms = import.meta.glob('./interiors.js'); const rooms = () => lazyRooms['./interiors.js']();
export const PROPS = ['abbey_arch', 'abbey_tower', 'abbey_wall', 'barrel', 'bench', 'birch', 'boat_life', 'boat_row', 'buoy', 'bush', 'bush_flower', 'chip_hut', 'clock_tower', 'corner_flag', 'cottage_stone', 'cottage_thatch', 'cottage_timber', 'crab_pot', 'crate', 'drystone_wall', 'fence', 'field_gate', 'flowerbed', 'hawthorn', 'hay_bale', 'hay_cart', 'hedge', 'iron_footbridge', 'lamppost', 'lifeboat_shed', 'lighthouse', 'log', 'market_stall', 'maypole', 'mill', 'mushroom', 'oak_a', 'oak_b', 'observatory_barn', 'plank_bridge', 'provisions', 'stadium_ext', 'standing_stone_a', 'standing_stone_b', 'stone_bridge', 'terrace_a', 'terrace_b', 'terrace_corner', 'town_gate', 'tram_shelter', 'tv_camera', 'wayside'];
const near = new THREE.Vector3(), layoutLib = import.meta.glob('./layout.js'), layout = async () => { try { return await layoutLib['./layout.js'](); } catch { return null; } };
export async function build(world) {
  await loadKit(); await Promise.all(PROPS.map(loadProp)); lightPool.init(G.engine?.scene ?? world.root);
  const group = new THREE.Group(); group.name = 'settlements'; const list = []; const only = G.params?.get?.('district');
  const lay = await layout(); const crossingsOf = (w) => crossings(w, lay?.BRIDGES ?? []); for (const make of [thistlecombe, brasswick, gullhaven, abbey, oakClearing, woldGate, huts, crossingsOf]) { if (only && make.name !== only) continue; let d = null; try { d = make(world); } catch (e) { console.error('[settlements]', make.name, e); continue; } await d.bake(); list.push(d); group.add(d.group); if (d.gFar.children.length) group.add(d.gFar); if (d.gBeam) group.add(d.gBeam); }
  const beacons = new Beacons(world); group.add(beacons.group); const lamps = list.flatMap((d) => d.lamps), v = near, beam = list.find((d) => d.gBeam)?.gBeam;
  return { group, districts: list, lamps,
    update(dt) {
      trackNight(dt); beacons.update(dt); const cam = G.engine.camera.position, inside = (world.space ?? 'overworld') !== 'overworld'; if (mods.props?.setWindowLight) mods.props.setWindowLight(night.value);
      if (!inside) for (const d of list) { d.show(Math.hypot(cam.x - d.x, cam.z - d.z) - d.r, cam); if (d.group.visible) { for (const t of d.ticks) t(dt); if (d.gGlow) d.gGlow.visible = night.value > 0.02; } }
      if (beam) { beam.visible = !inside && night.value > 0.03; beam.rotation.y += dt * 0.42; } const P = G.player?.pos?.isVector3 ? G.player.pos : cam; v.copy(P); lightPool.update(dt, lightPool.extra ?? lamps, v, lightPool.extra ? 1 : inside ? 0 : night.value);
    } };
}
