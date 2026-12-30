// Painted leaf cards for trees, bushes, hedges, reeds and flowers.
// One atlas, one material per colour: a whole crown (cards and its solid inner shape) is a single draw call.
import * as THREE from 'three';
import { toon, toonGlobals } from './toon.js';
import { makeRng } from '../core/math.js';

/**
 * Atlas cells, 4 x 2 [column, row]. Card UVs, as written in Blender, pick one by whole numbers: u in [n, n+1] is column n, v in [m, m+1] row m.
 * Adding 2k to v keeps the picture and darkens the card by k steps of baked occlusion (0-6).
 * Plain 0..1 UVs give the rounded broadleaf cluster. 'solid' has no holes: v 1 → 2 runs dark → light, for the shape inside a crown.
 */
export const LEAF_CELLS = { round: [0, 0], needle: [1, 0], willow: [2, 0], blossom: [3, 0], small: [0, 1], airy: [1, 1], blade: [2, 1], solid: [3, 1] };
const COLS = 4, ROWS = 2, CUT = 0.5;
const grey = (t, a = 1) => { const v = Math.round(255 * Math.min(1, Math.max(0, t))); return `rgba(${v},${v},${v},${a})`; };

/** One leaf, base at (x,y), pointing along `a`, painted in two tones split by the midrib. */
function leaf(g, x, y, a, len, wid, tone, { point = 0.25, rib = 0.07 } = {}) {
  g.save(); g.translate(x, y); g.rotate(a);
  const half = (s) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.12, s * wid * 0.62, len * (0.82 - point * 0.4), s * wid * 0.66, len, 0); g.lineTo(0, 0); g.closePath(); };
  half(1); g.fillStyle = grey(tone); g.fill(); g.strokeStyle = grey(tone); g.lineWidth = 1.5; g.stroke();
  half(-1); g.fillStyle = grey(tone + rib); g.fill(); g.strokeStyle = grey(tone + rib); g.stroke(); g.restore();
}
/** Overlapping ruff of leaves: dark ones first and outermost, pale ones last and nearest the middle. */
function ruff(g, S, rng, { layers, len, wid, spread = 0.5, point }) {
  const c = S / 2;
  for (const [n, r0, r1, t0, t1] of layers) for (let i = 0; i < n; i++) {
    const a = (i + rng() * 0.8) / n * Math.PI * 2, r = S * (r0 + (r1 - r0) * Math.sqrt(rng())), L = S * len * (0.82 + rng() * 0.36);
    leaf(g, c + Math.cos(a) * r, c + Math.sin(a) * r, a + (rng() - 0.5) * spread * 2, L, S * wid * (0.85 + rng() * 0.3), t0 + (t1 - t0) * rng(), { point });
  }
}
const disc = (g, S, r, t) => { g.fillStyle = grey(t); g.beginPath(); g.arc(S / 2, S / 2, S * r, 0, 7); g.fill(); };
const PAINT = {
  round(g, S, rng) { disc(g, S, 0.27, 0.46); ruff(g, S, rng, { len: 0.25, wid: 0.205, spread: 0.4, layers: [[13, 0.20, 0.235, 0.42, 0.48], [11, 0.11, 0.19, 0.56, 0.63], [8, 0.03, 0.12, 0.70, 0.77], [5, 0.0, 0.05, 0.84, 0.90]] }); },
  small(g, S, rng) { disc(g, S, 0.33, 0.40); ruff(g, S, rng, { len: 0.13, wid: 0.10, spread: 0.7, layers: [[26, 0.31, 0.35, 0.36, 0.44], [24, 0.22, 0.32, 0.50, 0.60], [22, 0.12, 0.26, 0.62, 0.74], [14, 0.02, 0.16, 0.78, 0.94]] }); },
  airy(g, S, rng) { disc(g, S, 0.16, 0.42); ruff(g, S, rng, { len: 0.135, wid: 0.115, spread: 1.1, point: 0.05, layers: [[22, 0.27, 0.36, 0.42, 0.52], [22, 0.16, 0.30, 0.54, 0.66], [13, 0.10, 0.22, 0.68, 0.84], [9, 0.0, 0.06, 0.84, 0.95]] }); },
  // A flat conifer bough: grows from the bottom edge (v = 0, at the trunk) up to a ragged tip.
  needle(g, S, rng) {
    const c = S / 2, bough = (x, y, a, L, w, t) => { const n = Math.max(6, Math.round(L / (S * 0.022)));
      for (let i = 0; i < n; i++) { const k = i / n, px = x + Math.cos(a) * L * k, py = y + Math.sin(a) * L * k, nl = w * (1 - k * 0.55); for (const s of [1, -1]) leaf(g, px, py, a + s * (0.95 - 0.35 * k), nl, S * 0.036, t + 0.16 * k + (rng() - 0.5) * 0.06, { point: 0.6, rib: 0.03 }); }
      leaf(g, x + Math.cos(a) * L * 0.86, y + Math.sin(a) * L * 0.86, a, w * 1.0, S * 0.04, t + 0.2, { point: 0.6, rib: 0.03 }); };
    g.fillStyle = grey(0.36); g.beginPath(); g.moveTo(c - S * 0.12, S); g.lineTo(c - S * 0.27, S * 0.52); g.lineTo(c, S * 0.16); g.lineTo(c + S * 0.27, S * 0.52); g.lineTo(c + S * 0.12, S); g.fill();
    for (let i = 0; i < 7; i++) { const y = S * (0.94 - i * 0.105); for (const s of [1, -1]) bough(c, y, -Math.PI / 2 + s * (1.02 - i * 0.075), S * (0.43 - i * 0.042), S * 0.115, 0.42 + i * 0.03); }
    bough(c, S * 0.95, -Math.PI / 2, S * 0.82, S * 0.12, 0.60);
  },
  // Hanging withies: rooted along the top edge (v = 1).
  willow(g, S, rng) {
    const strand = (x, y0, L, t) => { const ph = rng() * 6, amp = S * (0.012 + rng() * 0.014), n = Math.round(L / (S * 0.052)); g.strokeStyle = grey(t - 0.06); g.lineWidth = S * 0.010; g.beginPath(); g.moveTo(x, y0); for (let i = 1; i <= n; i++) g.lineTo(x + Math.sin(ph + i * 0.35) * amp, y0 + L * i / n); g.stroke();
      for (let i = 0; i <= n; i++) { const k = i / n, px = x + Math.sin(ph + i * 0.35) * amp, py = y0 + L * k; for (const s of [1, -1]) leaf(g, px, py + (s > 0 ? S * 0.02 : 0), Math.PI / 2 + s * (0.42 + rng() * 0.28) * (1 - k * 0.5), S * (0.105 + rng() * 0.03) * (1 - k * 0.3), S * 0.034, t + (rng() - 0.5) * 0.10, { point: 0.7, rib: 0.04 }); } };
    for (let i = 0; i < 12; i++) strand(S * (0.10 + 0.80 * (i + rng() * 0.7) / 12), S * (0.05 + rng() * 0.12), S * (0.56 + rng() * 0.24), 0.42);
    for (let i = 0; i < 9; i++) strand(S * (0.12 + 0.76 * (i + rng() * 0.8) / 9), S * (0.02 + rng() * 0.16), S * (0.52 + rng() * 0.30), 0.58);
    for (let i = 0; i < 6; i++) strand(S * (0.14 + 0.72 * (i + rng() * 0.9) / 6), S * (0.06 + rng() * 0.22), S * (0.40 + rng() * 0.28), 0.78);
  },
  // Sprays of five-petalled flowers with gaps between, so the green shows through.
  blossom(g, S, rng) {
    const flower = (x, y, r, t) => { const a0 = rng() * 6; g.fillStyle = grey(t - 0.30); g.beginPath(); g.arc(x, y, r * 0.98, 0, 7); g.fill();
      for (let i = 0; i < 5; i++) { const a = a0 + i * Math.PI * 0.4; g.fillStyle = grey(t + (i % 2 ? 0 : 0.06)); g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.47, r * 0.40, a, 0, 7); g.fill(); }
      g.fillStyle = grey(0.30); g.beginPath(); g.arc(x, y, r * 0.20, 0, 7); g.fill(); };
    const ring = (n, r0, r1, t, z) => { for (let i = 0; i < n; i++) { const a = (i + rng() * 0.4) / n * 6.283, r = S * (r0 + (r1 - r0) * rng()); flower(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r, S * z * (0.9 + rng() * 0.2), t); } };
    ring(9, 0.30, 0.36, 0.60, 0.105); ring(7, 0.17, 0.22, 0.76, 0.115); ring(4, 0.03, 0.08, 0.92, 0.12);
  },
  // Upright tuft of blades, rooted along the bottom edge.
  blade(g, S, rng) {
    for (const [n, t, h] of [[13, 0.40, 0.92], [11, 0.62, 0.78], [7, 0.88, 0.62]]) for (let i = 0; i < n; i++) { const x = S * (0.24 + 0.52 * (i + rng() * 0.7) / n), H = S * h * (0.72 + rng() * 0.3), lean = (x / S - 0.5) * S * 0.75 + (rng() - 0.5) * S * 0.12, w = S * 0.030;
      g.fillStyle = grey(t + (rng() - 0.5) * 0.08); g.beginPath(); g.moveTo(x - w, S); g.quadraticCurveTo(x - w + lean * 0.15, S - H * 0.55, Math.min(S * 0.97, Math.max(S * 0.03, x + lean)), S - H); g.quadraticCurveTo(x + w + lean * 0.3, S - H * 0.5, x + w, S); g.closePath(); g.fill(); }
  },
  solid(g, S) { const k = g.createLinearGradient(0, S, 0, 0); k.addColorStop(0, grey(0)); k.addColorStop(1, grey(1)); g.fillStyle = k; g.fillRect(-2, -2, S + 4, S + 4); },
};
/** Own mip chain: colour is alpha-weighted (no dark fringes) and each cell keeps its coverage, so distant crowns stay full. */
function mipChain(base, cell) {
  const out = [base], hist = new Float64Array(256), cover = []; const N = COLS * ROWS;
  const scan = (im, c, i) => { const x0 = (i % COLS) * c, y0 = Math.floor(i / COLS) * c; hist.fill(0); for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) hist[im.data[((y0 + y) * im.width + x0 + x) * 4 + 3]]++; };
  for (let i = 0; i < N; i++) { scan(base, cell, i); let n = 0; for (let a = 128; a < 256; a++) n += hist[a]; cover.push(n / (cell * cell)); }
  for (let p = base, c = cell >> 1; p.width > 1 && p.height > 1; c >>= 1) {
    const w = p.width >> 1, h = p.height >> 1, m = new ImageData(w, h), s = p.data, d = m.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0, v = 0; const o = (y * w + x) * 4;
      for (let k = 0; k < 4; k++) { const q = ((y * 2 + (k >> 1)) * p.width + x * 2 + (k & 1)) * 4, w4 = s[q + 3] + 0.01; a += s[q + 3]; v += s[q] * w4; }
      d[o] = d[o + 1] = d[o + 2] = v / (a + 0.04); d[o + 3] = a / 4; }
    if (c >= 4) for (let i = 0; i < N; i++) { if (cover[i] > 0.995) continue; scan(m, c, i); let n = 0, t = 255; const want = cover[i] * c * c; while (t > 8 && n < want) n += hist[t--]; const k = 128 / Math.max(24, t);
      const x0 = (i % COLS) * c, y0 = Math.floor(i / COLS) * c; for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) { const o = ((y0 + y) * w + x0 + x) * 4 + 3; d[o] = Math.min(255, d[o] * k); } }
    out.push(m); p = m;
  }
  return out;
}
let shared = null;
/** The leaf atlas (tone in rgb, coverage in alpha). Shared: do not dispose. */
export function leafTexture() {
  if (shared) return shared;
  const S = 512, cv = document.createElement('canvas'); cv.width = S * COLS; cv.height = S * ROWS; const g = cv.getContext('2d', { willReadFrequently: true });
  for (const [name, [u, v]] of Object.entries(LEAF_CELLS)) { g.save(); g.translate(u * S, v * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); PAINT[name](g, S, makeRng(name.length * 977 + u * 31 + v * 7)); g.restore(); }
  const base = g.getImageData(0, 0, cv.width, cv.height), d = base.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] === 0) d[i] = d[i + 1] = d[i + 2] = 112;
  const t = new THREE.CanvasTexture(cv); t.mipmaps = mipChain(base, S); t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / COLS, 1 / ROWS); t.flipY = false; t.name = 'leaf-atlas'; return (shared = t);
}

const SWAY_PARS = 'uniform float uTime; uniform vec3 uWind; uniform float uSway; varying float vFkTint; varying float vFkH; varying float vFkAo;';
// World-space sway: nothing at the root, more with height, plus a small flutter; instance and model transforms are undone afterwards.
const SWAY = /* glsl */`
  mat3 fkM = mat3(modelMatrix); vec3 fkO = modelMatrix[3].xyz;
  #ifdef USE_INSTANCING
    fkO = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz; fkM = fkM * mat3(instanceMatrix);
  #endif
  float fkS2 = max(dot(fkM[1], fkM[1]), 1e-6); vec3 fkP = fkO + fkM * transformed; vFkH = max(transformed.y, 0.0) * sqrt(fkS2);
  float fkAmp = uSway * min(vFkH * 0.010 + vFkH * vFkH * 0.0035, 0.42); float fkPh = dot(fkO.xz, vec2(0.21, 0.17));
  float fkG = sin(uTime * 0.9 + fkPh + fkP.x * 0.06) * 0.6 + sin(uTime * 2.1 + fkPh * 1.7 + fkP.z * 0.33 + fkP.y * 0.2) * 0.4;
  vec3 fkOff = vec3(uWind.x, 0.0, uWind.z) * (0.35 + 0.65 * fkG) * fkAmp;
  fkOff += vec3(sin(uTime * 3.7 + dot(fkP, vec3(2.3, 1.1, 1.9))), sin(uTime * 4.3 + dot(fkP, vec3(1.3, 2.1, 2.7))) * 0.7, cos(uTime * 3.1 + dot(fkP, vec3(1.7, 1.9, 1.2)))) * min(fkAmp * 0.35, 0.028) * (0.4 + length(uWind.xz));
  transformed += transpose(fkM) * fkOff / fkS2;
  vFkAo = floor((1.0 - uv.y) * 0.5 + 0.001);
  vFkTint = fract(sin(dot(floor(fkO.xz * 3.0), vec2(12.9898, 78.233))) * 43758.5453);`;
const cache = new Map(); let depth = null;
/** Shadow pass twin of the leaf material, with the same sway. Assign to mesh.customDepthMaterial (optional). */
export function leafDepthMaterial() {
  if (depth) return depth;
  depth = new THREE.MeshDepthMaterial({ map: leafTexture(), alphaTest: CUT, side: THREE.DoubleSide });
  depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, toonGlobals, { uSway: { value: 1 } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SWAY_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY); };
  depth.customProgramCacheKey = () => 'fk-leaf-depth'; return depth;
}
/** Sunlit leaf tip for a base colour: lighter, a little yellower. */
export function leafTip(color) { const c = new THREE.Color(color), h = {}; c.getHSL(h); const green = h.h > 0.14 && h.h < 0.5 ? 1 : 0; return c.setHSL(h.h + (0.19 - h.h) * 0.30 * green, Math.min(1, h.s * (green ? 1.0 : 0.9)), h.l + (1 - h.l) * (h.l > 0.8 ? 0.6 : 0.20)); }
/**
 * Toon material for leaf cards. Cached per option set, works on Mesh and InstancedMesh (instanceColor tints).
 * color body, tip sunlit tips, shade gaps between leaves; sway 0..1+ wind response; soft metres the shadow lookup is lifted off the crown.
 */
export function leafCardMaterial({ color = '#5FA53C', tip = null, shade = null, sway = 1, soft = 0.8, rim = 0.55 } = {}) {
  const k = [new THREE.Color(color).getHexString(), tip ? new THREE.Color(tip).getHexString() : '', shade ? new THREE.Color(shade).getHexString() : '', sway, soft, rim].join('|'); if (cache.has(k)) return cache.get(k);
  const c = new THREE.Color(color), hsl = {}; c.getHSL(hsl); const pale = hsl.l > 0.72;
  const dark = shade ? new THREE.Color(shade) : c.clone().multiply(new THREE.Color().setRGB(...(pale ? [0.60, 0.56, 0.66] : hsl.h < 0.15 || hsl.h > 0.8 ? [0.62, 0.45, 0.42] : [0.30, 0.42, 0.52])));
  const u = { uSway: { value: sway }, uTip: { value: tip ? new THREE.Color(tip) : leafTip(color) }, uShade: { value: dark }, uSoft: { value: soft }, uBack: { value: pale ? 0.10 : 0.34 }, uSpan: { value: new THREE.Vector4(...(pale ? [0.25, 0.80, 0.80, 1.0] : [0.10, 0.64, 0.64, 1.0])) } };
  const m = toon({ color, map: leafTexture(), alphaTest: CUT, side: THREE.DoubleSide, rim, key: 'leafcard', patch: (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSoft;\n' + SWAY_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY)
      // Crowns take shadow as one soft mass: look the shadow up a little outside the surface instead of leaf on leaf.
      .replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\nworldPosition.xyz += transformNormalByInverseViewMatrix(normalize(transformedNormal), viewMatrix) * uSoft;\n#endif\n#include <shadowmap_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTip; uniform vec3 uShade; uniform float uBack; uniform vec4 uSpan; varying float vFkTint; varying float vFkAo; float fkTone;')
      .replace('#include <map_fragment>', /* glsl */`
        vec4 fkT = texture2D(map, vMapUv); fkTone = fkT.r; diffuseColor.a *= fkT.a;
        float fkAo = floor(vFkAo + 0.5); float fkMix = clamp(fkTone - 0.055 * fkAo + 0.07 * sin(vObj.x * 1.3 + vObj.y * 0.9) * sin(vObj.z * 1.1 - vObj.y * 0.7), 0.0, 1.0);
        vec3 fkBody = mix(uShade, diffuse, smoothstep(uSpan.x, uSpan.y, fkMix)); fkBody = mix(fkBody, uTip, smoothstep(uSpan.z, uSpan.w, fkMix) * 0.70) * (1.0 - 0.075 * fkAo);
        diffuseColor.rgb = fkBody * mix(vec3(0.93, 0.95, 1.02), vec3(1.07, 1.04, 0.92), vFkTint);`)
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
      .replace('#include <opaque_fragment>', /* glsl */`
        float fkLit = smoothstep(0.05, 0.75, dot(normal, uSunDirView)); outgoingLight *= mix(vec3(1.0), vec3(1.09, 1.04, 0.84), fkLit * 0.7);
        float fkThru = pow(clamp(dot(-fkV, uSunDirView), 0.0, 1.0), 2.5) * (1.0 - fkLit * 0.5); outgoingLight += uTip * vec3(1.25, 1.05, 0.45) * fkThru * uBack * (0.4 + fkTone);
        #include <opaque_fragment>`);
  } });
  // Coverage goes to the MSAA mask only: keep the target's own alpha opaque.
  m.alphaToCoverage = true; Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); m.userData.u.uSway = u.uSway; m.userData.depthMaterial = leafDepthMaterial(); m.name = 'leafcard'; cache.set(k, m); return m;
}
