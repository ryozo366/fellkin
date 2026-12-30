// Static props: loads public/models/props/<name>.glb, swaps in house materials by name and merges by material.
// Tints, flat colours and baked occlusion all live in vertex colours, so a whole village shares one material per texture.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G } from '../core/game.js';
import { smooth } from '../core/math.js';
import { Assets } from '../core/assets.js';
import { toon, glow } from '../gfx/toon.js';

const optional = { ...import.meta.glob('../gfx/textures.js'), ...import.meta.glob('../gfx/foliage.js') };
/** Average albedo per material name: used when gfx/textures.js has no such texture. */
const FLAT = {
  brick: '#B4553D', brick_dark: '#8A4336', stone: '#B9AE9C', drystone: '#A79F90', cobble: '#A29A8E', thatch: '#D3A857', slate_roof: '#56657A', tile_roof: '#C06A48', timber: '#7A5638',
  plaster: '#F2E7CF', planks: '#A87B50', grass: '#7CBF45', path: '#E3C08E', sand: '#EBD5A0', rock: '#8F8A86', snow: '#F2F7FF', moss: '#7C9A45', pitch: '#5FAE3F', metal: '#8794A3', crowd: '#8A7C8E', bark: '#7A5A3E',
};
/** 0 by day … 1 at night: window panes light up from inside. Follows G.env.hour by itself; setWindowLight(0..1) takes over, setWindowLight(null) hands it back. */
export const windowLight = { value: 0 }; let windowsManual = false;
export const setWindowLight = (v) => { windowsManual = v != null; if (windowsManual) windowLight.value = v; };
const followClock = () => { if (windowsManual) return; const h = G.env?.hour; if (typeof h === 'number') windowLight.value = Math.max(smooth(18.6, 20, h), 1 - smooth(5.2, 6.6, h)); };

const mats = new Map(), templates = new Map(); let texLib = null, foliage = null, ready = null, own = null;
const libs = () => (ready ??= (async () => {
  const get = async (k) => { try { return optional[k] ? await optional[k]() : null; } catch (e) { console.warn('[props]', k, e.message); return null; } };
  [texLib, foliage] = await Promise.all([get('../gfx/textures.js'), get('../gfx/foliage.js')]);
})());
const assets = () => (G.assets?.get ? G.assets : (own ??= new Assets()));

/** 'brick#B4553D' → { key:'brick', tint:Color }. key is what decides the shared material. */
function parse(name) {
  const n = name.replace(/\.\d{3}$/, ''); let m;
  if ((m = /^plain_([0-9a-f]{6})/i.exec(n))) return { key: 'plain', tint: new THREE.Color('#' + m[1]) };
  if ((m = /^glow_([0-9a-f]{6})/i.exec(n))) return { key: 'glow', tint: new THREE.Color('#' + m[1]) };
  if (n.startsWith('leafcard')) return { key: n, tint: null };
  const [base, hex] = n.split('#'); return { key: base, tint: hex ? new THREE.Color('#' + hex) : null };
}
/** Mean linear colour of a canvas texture, so a tint lands on the colour it names whatever the texture's own hue. */
function average(map) {
  try { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(map.image, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; const a = new THREE.Color(0, 0, 0), t = new THREE.Color();
    for (let i = 0; i < d.length; i += 4) a.add(t.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace)); return a.multiplyScalar(1 / 64); } catch { return null; }
}
const GLASS = (s) => {
  s.uniforms.uWin = windowLight;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWin;').replace('#include <opaque_fragment>', /* glsl */`
    { float d = vObj.x + vObj.z + vObj.y * 0.75; float st = smoothstep(0.0, 0.04, fract(d * 0.62) - 0.42) * smoothstep(0.0, 0.04, 0.66 - fract(d * 0.62)) + smoothstep(0.0, 0.03, fract(d * 0.62) - 0.72) * smoothstep(0.0, 0.03, 0.78 - fract(d * 0.62));
      outgoingLight = mix(outgoingLight + vec3(0.16, 0.22, 0.26) * st * (1.0 - uWin), vec3(1.28, 0.74, 0.27) * (0.82 + 0.18 * smoothstep(-0.4, 0.8, sin(vObj.x * 2.1 + vObj.y * 1.3 + vObj.z * 1.7))), uWin * 0.94); }
    #include <opaque_fragment>`);
};
/** Shared material for a key, plus the colour its vertex tints are relative to. */
function material(key) {
  if (mats.has(key)) return mats.get(key); let mat, avg = null, flat = null;
  if (key === 'plain') mat = toon({ vertexColors: true });
  else if (key === 'glow') mat = glow({ vertexColors: true, strength: 1.5 });
  else if (key === 'glass') { flat = new THREE.Color('#4E7391'); mat = toon({ vertexColors: true, rim: 0, patch: GLASS, key: 'glass' }); mat.onBeforeRender = followClock; }
  else if (key.startsWith('leafcard')) { const c = '#' + (key.split('#')[1] ?? '6FB24A'); try { mat = foliage?.leafCardMaterial?.({ color: c }); } catch (e) { console.warn('[props] leafCardMaterial', e.message); } mat ??= toon({ color: c, side: THREE.DoubleSide }); }
  else {
    let map = null; try { map = texLib?.tex?.(key) ?? null; } catch { map = null; }
    if (map) avg = average(map); else flat = new THREE.Color(FLAT[key] ?? '#B9AE9C'); mat = toon({ map, vertexColors: true });
  }
  if (!key.startsWith('leafcard') || !mat.name) mat.name = key; const e = { mat, avg, flat }; mats.set(key, e); return e;
}
/** Copy a GLB primitive into the lean layout every prop shares: position, normal, uv, colour (tint × baked occlusion). */
function convert(mesh, toNode) {
  const g = mesh.geometry, { key, tint } = parse(mesh.material?.name ?? 'plain_CCCCCC'), e = material(key), n = g.attributes.position.count, out = new THREE.BufferGeometry();
  const copy = (a, k) => { const r = new Float32Array(n * k); if (a) for (let i = 0; i < n; i++) { r[i * k] = a.getX(i); r[i * k + 1] = a.getY(i); if (k > 2) r[i * k + 2] = a.getZ(i); } return r; };
  out.setAttribute('position', new THREE.BufferAttribute(copy(g.attributes.position, 3), 3)); out.setAttribute('normal', new THREE.BufferAttribute(copy(g.attributes.normal, 3), 3)); out.setAttribute('uv', new THREE.BufferAttribute(copy(g.attributes.uv, 2), 2));
  const c = g.attributes.color ? copy(g.attributes.color, 3) : new Float32Array(n * 3).fill(1), base = tint ?? e.flat ?? { r: 1, g: 1, b: 1 }, d = tint && e.avg ? e.avg : { r: 1, g: 1, b: 1 };
  const r = base.r / Math.max(.02, d.r), gg = base.g / Math.max(.02, d.g), b = base.b / Math.max(.02, d.b); for (let i = 0; i < n; i++) { c[i * 3] *= r; c[i * 3 + 1] *= gg; c[i * 3 + 2] *= b; }
  out.setAttribute('color', new THREE.BufferAttribute(c, 3)); const ix = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i); out.setIndex(new THREE.BufferAttribute(ix, 1)); out.applyMatrix4(toNode); return { mat: e.mat, geo: out };
}
function finish(mat, list) {
  const geo = list.length > 1 ? mergeGeometries(list, false) : list[0]; if (list.length > 1) for (const g of list) g.dispose();
  if (geo.attributes.position.count < 65536) geo.setIndex(new THREE.BufferAttribute(new Uint16Array(geo.index.array), 1)); geo.computeBoundingSphere(); geo.computeBoundingBox();
  const m = new THREE.Mesh(geo, mat); m.name = mat.name; dress(m); return m;
}
const dress = (m) => { const lit = m.material.name === 'glow'; m.castShadow = !lit; m.receiveShadow = !lit; if (m.material.userData.depthMaterial) m.customDepthMaterial = m.material.userData.depthMaterial; };

async function build(name) {
  await libs(); const a = await assets().get('props/' + name); const root = new THREE.Group(); root.name = name;
  if (!a) { console.warn('[props] missing', name); const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), toon({ color: '#C9B9A0' })); m.name = 'missing'; root.add(m); root.userData.missing = true; return root; }
  a.scene.updateMatrixWorld(true); const buckets = new Map(), inv = new THREE.Matrix4();
  // A prop is: root empty → '<name>_static' plus one child per moving node.
  let top = a.scene; while (top.children.length === 1 && !top.isMesh && !top.children[0].isMesh && !(top.children[0].userData.name ?? top.children[0].name).endsWith('_static')) top = top.children[0];
  for (const part of top.children) {
    const id = part.userData.name ?? part.name, still = id === name + '_static' || part.isMesh && top === a.scene && top.children.length === 1; let holder = root;
    if (!still) { holder = new THREE.Group(); holder.name = id; part.matrixWorld.decompose(holder.position, holder.quaternion, holder.scale); holder.userData.node = true; root.add(holder); inv.copy(part.matrixWorld).invert(); } else inv.identity();
    const by = buckets.get(holder) ?? buckets.set(holder, new Map()).get(holder);
    part.traverse((o) => { if (!o.isMesh) return; const { mat, geo } = convert(o, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); by.has(mat) ? by.get(mat).push(geo) : by.set(mat, [geo]); });
  }
  for (const [h, by] of buckets) for (const [mat, list] of by) h.add(finish(mat, list));
  const box = new THREE.Box3().setFromObject(root); root.userData.box = box; return root;
}
const template = (name) => { if (!templates.has(name)) templates.set(name, build(name)); return templates.get(name); };

/** A fresh Group sharing cached geometry and materials. Moving parts are child Groups by name: (await prop('mill')).getObjectByName('wheel'). userData.box is the local bounds. */
export async function prop(name) { const t = await template(name); const c = t.clone(true); c.userData = { ...t.userData }; return c; }
export const preloadProps = (names) => Promise.all(names.map(template));

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
/** Many copies of one prop: Group of InstancedMeshes, one per material (moving nodes are baked at rest). t = {x,y,z,yaw=0,pitch=0,roll=0,s=1,sx?,sy?,sz?} */
export async function propInstances(name, transforms) {
  const t = await template(name), g = new THREE.Group(); g.name = name + '_instances'; if (!transforms.length) return g; t.updateMatrixWorld(true);
  const world = transforms.map((o) => { const k = o.s ?? 1; return new THREE.Matrix4().compose(_p.set(o.x, o.y ?? 0, o.z), _q.setFromEuler(_e.set(o.pitch ?? 0, o.yaw ?? 0, o.roll ?? 0, 'YXZ')), _s.set(o.sx ?? k, o.sy ?? k, o.sz ?? k)); });
  t.traverse((o) => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, o.material, world.length); im.name = o.name; world.forEach((w, i) => im.setMatrixAt(i, _m.multiplyMatrices(w, o.matrixWorld)));
    im.instanceMatrix.needsUpdate = true; dress(im); im.computeBoundingSphere(); im.computeBoundingBox(); g.add(im); });
  return g;
}
export { propInstances as placeInstances };

const melted = new WeakMap();
/**
 * The same surface with everything finer than `cell` metres melted together, for things seen from far off. Corners in one cell share a single point, so
 * nothing cracks open; every corner keeps its own normal, paint and uv, so edges stay crisp. Cached per geometry; returns the input when there is little to gain.
 */
export function coarse(geo, cell) {
  const had = melted.get(geo)?.get(cell); if (had) return had; const P = geo.attributes.position, n = P.count, ix = geo.index?.array ?? Uint32Array.from({ length: n }, (_, i) => i), id = new Uint32Array(n), at = new Map(), S = []; let out = geo;
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = (Math.round(x / cell) + 32768) * 4294967296 + (Math.round(y / cell) + 32768) * 65536 + Math.round(z / cell) + 32768; let c = at.get(k); if (c == null) { at.set(k, (c = S.length / 4)); S.push(0, 0, 0, 0); } id[i] = c; const o = c * 4; S[o] += x; S[o + 1] += y; S[o + 2] += z; S[o + 3]++; }
  const I = [], seen = new Set(), m = at.size; for (let i = 0; i < ix.length; i += 3) { const a = id[ix[i]], b = id[ix[i + 1]], c = id[ix[i + 2]]; if (a === b || b === c || a === c) continue; const key = a < b && a < c ? (a * m + b) * m + c : b < c ? (b * m + c) * m + a : (c * m + a) * m + b; if (seen.has(key)) continue; seen.add(key); I.push(ix[i], ix[i + 1], ix[i + 2]); }
  if (I.length && I.length < ix.length * 0.85) { out = pick(geo, I, (v, a) => { const o = id[v] * 4; a[0] = S[o] / S[o + 3]; a[1] = S[o + 1] / S[o + 3]; a[2] = S[o + 2] / S[o + 3]; }); }
  (melted.get(geo) ?? melted.set(geo, new Map()).get(geo)).set(cell, out); return out;
}
/** Just these triangles, with only the vertices they use. */
export function pick(geo, tris, move = null) { const map = new Map(), src = [], J = tris.map((v) => { let w = map.get(v); if (w == null) { map.set(v, (w = src.length)); src.push(v); } return w; }); return gather(geo, src, J, move); }
/** A geometry made of vertices src of another, indexed by J. move(oldVertex, [x,y,z]) may shift each point. */
export function gather(geo, src, J, move = null) {
  const out = new THREE.BufferGeometry(), t = [0, 0, 0]; for (const [k, a] of Object.entries(geo.attributes)) { const s = a.itemSize, d = new Float32Array(src.length * s); src.forEach((v, i) => { for (let j = 0; j < s; j++) d[i * s + j] = a.getComponent(v, j); if (move && k === 'position') { move(v, t); d.set(t, i * 3); } }); out.setAttribute(k, new THREE.BufferAttribute(d, s)); }
  out.setIndex(new THREE.BufferAttribute(src.length < 65536 ? new Uint16Array(J) : new Uint32Array(J), 1)); out.computeBoundingSphere(); out.computeBoundingBox(); return out;
}

/**
 * Collapse placed groups into one mesh per material (world space). Named moving nodes stay separate children, findable by name.
 * cell > 0 also splits by a square grid of that many metres, so a town can still be frustum-culled.
 */
export function mergeStatic(groups, { cell = 0, name = 'merged' } = {}) {
  const out = new THREE.Group(); out.name = name; const by = new Map(), c = new THREE.Vector3();
  const visit = (o) => {
    if (o.userData.node) { const n = o.clone(true); o.matrixWorld.decompose(n.position, n.quaternion, n.scale); out.add(n); return; }
    if (o.isInstancedMesh || o.isSkinnedMesh || o.isMesh && o.material.userData.depthMaterial) { const n = o.clone(); o.matrixWorld.decompose(n.position, n.quaternion, n.scale); out.add(n); return; }
    if (o.isMesh && o.visible) {
      const geo = o.geometry.clone().applyMatrix4(o.matrixWorld); if (o.matrixWorld.determinant() < 0) { const a = geo.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } }
      geo.boundingSphere ?? geo.computeBoundingSphere(); c.copy(geo.boundingSphere.center); const k = o.material.uuid + (cell ? `|${Math.floor(c.x / cell)}|${Math.floor(c.z / cell)}` : '') + '|' + Object.keys(geo.attributes).sort(); by.has(k) ? by.get(k).list.push(geo) : by.set(k, { mat: o.material, list: [geo] });
    }
    for (const ch of o.children) visit(ch);
  };
  for (const g of Array.isArray(groups) ? groups : [groups]) { g.updateWorldMatrix(true, true); visit(g); }
  for (const { mat, list } of by.values()) { for (const g of list) if (!(g.index.array instanceof Uint32Array)) g.setIndex(new THREE.BufferAttribute(new Uint32Array(g.index.array), 1)); out.add(finish(mat, list)); }
  return out;
}

/** Walkable bridge decks, local space: length along z, y=0 at both ends. */
export const BRIDGES = { stone_bridge: { length: 24, width: 5, rise: 1.4 }, plank_bridge: { length: 18, width: 2.6, rise: 0.6 }, iron_footbridge: { length: 12, width: 2.4, rise: 0.7 } };
/** Deck height above the prop's origin at local z (null past the ends). */
export function deckHeight(name, z) { const b = BRIDGES[name]; if (!b) return null; const t = z / (b.length / 2); return Math.abs(t) > 1 ? null : b.rise * (1 - t * t); }
