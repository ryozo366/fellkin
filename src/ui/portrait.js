// Off-screen studio: portrait() snapshots a species or person once onto a transparent canvas; Stage3D draws live actors over the finished frame.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { createCreature, createHuman } from '../actors/actor.js';
import { toonGlobals, outlineMaterial } from '../gfx/toon.js';

const V = new THREE.Vector3(), SUN = new THREE.Vector3(-0.55, 0.95, 0.85).normalize();
let own = null;
const renderer = () => G.engine?.renderer ?? (own ??= new THREE.WebGLRenderer({ antialias: false, alpha: true }));

/** The one light setup used for every studio shot, so icons, turntables and versus cards match. */
export function studioLights(scene) {
  const sun = new THREE.DirectionalLight('#FFE9C8', 3); sun.position.copy(SUN).multiplyScalar(20);
  scene.add(new THREE.HemisphereLight('#D2DAFF', '#9486BC', 1.6), sun, sun.target);
}
// The toon shader reads scene-wide sun and rim uniforms: borrow them for our shot, then hand them back untouched.
const keep = { sun: new THREE.Vector3(), rim: new THREE.Color(), rs: 0 };
function studioRender(r, scene, camera, target) {
  const g = toonGlobals; keep.sun.copy(g.uSunDirView.value); keep.rim.copy(g.uRimColor.value); keep.rs = g.uRimStrength.value;
  camera.updateMatrixWorld(); g.uSunDirView.value.copy(SUN).transformDirection(camera.matrixWorldInverse); g.uRimColor.value.set('#FFF1D2'); g.uRimStrength.value = 0.4;
  const auto = r.autoClear, a = r.getClearAlpha(); r.getClearColor(keepC); r.autoClear = true; r.setClearColor(0x000000, 0); r.setRenderTarget(target);
  try { r.render(scene, camera); } finally { r.setRenderTarget(null); r.autoClear = auto; r.setClearColor(keepC, a); g.uSunDirView.value.copy(keep.sun); g.uRimColor.value.copy(keep.rim); g.uRimStrength.value = keep.rs; }
}
const keepC = new THREE.Color();
const makeTarget = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.NoColorSpace });
const quadGeo = new THREE.PlaneGeometry(2, 2), quadCam = new THREE.Camera();
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const SRGB = 'vec3 enc(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }';
// Input is linear and premultiplied. uStraight=1 writes plain alpha, top row first, for putImageData; 0 writes premultiplied for blending on screen.
const blitMat = () => new THREE.ShaderMaterial({ uniforms: { t: { value: null }, uStraight: { value: 0 }, uA: { value: 1 } }, vertexShader: VERT, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  fragmentShader: `uniform sampler2D t; uniform float uStraight, uA; varying vec2 vUv; ${SRGB}
  void main(){ vec4 c = texture2D(t, uStraight > 0.5 ? vec2(vUv.x, 1.0 - vUv.y) : vUv); float a = clamp(c.a, 0.0, 1.0); vec3 s = enc(c.rgb / max(a, 0.0001)); gl_FragColor = uStraight > 0.5 ? vec4(s, a) : vec4(s * a, a) * uA; }` });
let snap = null;                                                       // { mat, quad, scene } shared by all snapshots

/** Vertices of an actor in rest pose; `head` keeps only what the head carries (ears, horns, crest included). */
function points(actor, head) {
  const out = []; actor.root.updateMatrixWorld(true); const H = actor.anim.b.head, under = new Map();
  const ofHead = (b) => { if (!under.has(b)) { let p = b, y = false; while (p) { if (p === H) { y = true; break; } p = p.parent; } under.set(b, y); } return under.get(b); };
  actor.model.traverse((m) => {
    if (!m.isMesh || m.name === 'outline') return; const pos = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight; const step = Math.max(1, Math.floor(pos.count / 2500));
    for (let i = 0; i < pos.count; i += step) {
      if (head) { if (m.isSkinnedMesh && si) { let k = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, k)) k = j; if (!ofHead(m.skeleton.bones[si.getComponent(i, k)])) continue; } else if (!ofHead(m)) continue; }
      out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
    }
  });
  return out;
}
/** Aim `cam` from yaw/pitch so the given points fill the frame, leaving `margin` round them. */
function frame(cam, pts, yaw, pitch, margin, tall = 9) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, yaw, 0, 'YXZ')), inv = q.clone().invert(); const box = new THREE.Box3(); for (const p of pts) box.expandByPoint(V.copy(p).applyQuaternion(inv));
  box.max.y = Math.min(box.max.y, box.min.y + (box.max.x - box.min.x) * tall);                      // very long ears run out of the top
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()); const half = Math.max(s.x / cam.aspect, s.y) / 2 * margin; const d = half / Math.tan(cam.fov * Math.PI / 360) + s.z * 0.3;
  c.z += d; cam.position.copy(c).applyQuaternion(q); cam.quaternion.copy(q); cam.near = Math.max(0.01, d * 0.05); cam.far = d * 4 + s.z; cam.updateProjectionMatrix(); return { size: s, dist: d };
}
/** Free only what this actor owns: its materials. Geometry stays with the asset cache. */
export function freeActor(a) { if (!a) return; a.dispose(); a.mat.mats.forEach((m) => m.dispose()); a.blob?.geometry.dispose(); a.blob?.material.dispose(); a.model.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); if (a.placeholder && o.isMesh) o.geometry.dispose(); }); }

const SHOTS = { body: { yaw: 0.5, pitch: 0.12, margin: 1.08 }, face: { yaw: 0.42, pitch: 0.06, margin: 1.04 }, bust: { yaw: -0.3, pitch: 0.02, margin: 1.0 }, stand: { yaw: 0.34, pitch: 0.04, margin: 1.04 } };
async function shoot(id, kind, crop, gilded, px) {
  const actor = await (kind === 'human' ? createHuman : createCreature)(id, { gilded, blob: false }); const r = renderer();
  const scene = new THREE.Scene(); studioLights(scene); scene.add(actor.root); let rt, out;
  try {
    let pts = points(actor, crop === 'face' || crop === 'bust'); if (pts.length < 8) pts = points(actor, false);
    if (crop === 'bust') { const b = new THREE.Box3().setFromPoints(pts), h = b.max.y - b.min.y, c = b.getCenter(new THREE.Vector3()); const w = h * 1.15; pts = [new THREE.Vector3(c.x - w, b.min.y - h * 0.95, c.z), new THREE.Vector3(c.x + w, b.max.y + h * 0.06, c.z)]; }
    actor.model.traverse((o) => { if (o.name === 'outline') o.material = outlineMaterial({ vertexColors: !!o.geometry.attributes.color, map: o.material.map ?? null, width: crop === 'face' ? 9 : 5.5 }); });
    const A = actor.anim; A.t = 3; A.phase = 0; A.blinkT = 99; if (crop === 'bust' || crop === 'stand') A.setPose('ready'); for (let i = 0; i < 24; i++) actor.update(1 / 60);
    const s = SHOTS[crop] ?? SHOTS.body, cam = new THREE.PerspectiveCamera(20, 1, 0.05, 100); frame(cam, pts, s.yaw, s.pitch, s.margin, crop === 'face' ? 1.25 : 9);
    rt = makeTarget(px, px); out = new THREE.WebGLRenderTarget(px, px, { depthBuffer: false });
    studioRender(r, scene, cam, rt);
    if (!snap) { const mat = blitMat(); mat.blending = THREE.NoBlending; mat.uniforms.uStraight.value = 1; const quad = new THREE.Mesh(quadGeo, mat); quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad); snap = { mat, sc }; }
    snap.mat.uniforms.t.value = rt.texture; r.setRenderTarget(out); r.render(snap.sc, quadCam); r.setRenderTarget(null); snap.mat.uniforms.t.value = null;
    const buf = new Uint8Array(px * px * 4); await r.readRenderTargetPixelsAsync(out, 0, 0, px, px, buf);
    const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf.buffer), px, px), 0, 0); c.missing = actor.placeholder; return c;
  } finally { rt?.dispose(); out?.dispose(); freeActor(actor); }
}
const cache = new Map(); let chain = Promise.resolve();
const nextFrame = () => new Promise((r) => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
/**
 * portrait('clovub', { gilded, size=96, crop='body'|'face', kind='creature'|'human' }) → <canvas class="portrait">, filled as soon as the
 * one-time render is ready (`canvas.ready` resolves then). People: portrait('jory', { kind:'human', crop:'bust' }) or 'human:jory'.
 * `canvas.missing` is true when no model exists yet and the stand-in was drawn. Each call returns its own canvas, so the same species can appear many times on one screen. `size` is in layout px (rem/16).
 */
export function portrait(id, { gilded = false, size = 96, crop = 'body', kind = 'creature' } = {}) {
  if (typeof id === 'string' && /^humans?[:/]/.test(id)) { kind = 'human'; id = id.replace(/^humans?[:/]/, ''); }
  const scale = Math.min(devicePixelRatio || 1, 2) * Math.max(1, parseFloat(document.documentElement.style.getPropertyValue('--u')) || 1); const want = size * scale; const px = want <= 128 ? 160 : want <= 256 ? 288 : want <= 480 ? 512 : 800;
  const c = document.createElement('canvas'); c.width = c.height = px; c.className = 'portrait'; c.style.setProperty('--pz', size / 16 + 'rem'); c.setAttribute('aria-hidden', 'true'); if (!id) { c.ready = Promise.resolve(c); return c; }
  const key = [kind, id, crop, gilded ? 1 : 0, px].join('|'); let e = cache.get(key);
  if (!e) { e = { img: null, p: null }; cache.set(key, e); if (cache.size > 96) for (const [k, o] of cache) if (o.img) { cache.delete(k); break; } e.p = chain = chain.then(nextFrame).then(() => shoot(id, kind, crop, gilded, px)).then((img) => { e.img = img; }, (err) => { cache.delete(key); console.warn('[portrait]', id, err?.message ?? err); }); }
  const paint = () => { if (e.img) { c.getContext('2d').drawImage(e.img, 0, 0); c.missing = e.img.missing; c.classList.add('done'); } return c; };
  c.ready = e.img ? Promise.resolve(paint()) : e.p.then(paint); return c;
}

/**
 * Live 3D over the finished frame, inside the box of a DOM element. Rendered with 4x MSAA to its own target, then laid over the game canvas.
 * new Stage3D({ el, fov, backdrop }) → add things to .scene, aim .camera, set .onFrame = (dt) => {}, call dispose() when done.
 * backdrop: true paints an animated matchday field across the whole screen behind the stage; fade it with .fade (0..1).
 */
export class Stage3D {
  constructor({ el, fov = 26, backdrop = false } = {}) {
    this.el = el; this.scene = new THREE.Scene(); studioLights(this.scene); this.camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 200); this.fade = 0; this.goal = 1; this.t = 0; this.onFrame = null; this.rt = null; this.actors = [];
    this.quad = new THREE.Mesh(quadGeo, blitMat()); this.quad.frustumCulled = false; this.comp = new THREE.Scene(); this.comp.add(this.quad); this.w = this.h = 0;
    if (backdrop) { this.back = new THREE.Mesh(quadGeo, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uA: { value: 0 }, uT: { value: 0 }, uAsp: { value: 1 }, uTint: { value: new THREE.Color('#2A8A90') } }, vertexShader: VERT, fragmentShader: BACKDROP })); this.back.frustumCulled = false; this.backScene = new THREE.Scene(); this.backScene.add(this.back); }
    this.draw = (dt) => { try { this.render(dt); } catch (e) { if (!this.err) console.error('[stage3d]', e); this.err = true; } };
    G.engine?.overlays.push(this.draw);
  }
  async add(id, { kind = 'creature', ...o } = {}) { const a = await (kind === 'human' ? createHuman : createCreature)(id, o); if (this.dead) { freeActor(a); return a; } this.actors.push(a); this.scene.add(a.root); return a; }
  remove(a) { this.actors = this.actors.filter((x) => x !== a); freeActor(a); }
  /** Point the camera so an actor of this height sits nicely, looking slightly down on it. */
  frameHeight(h, { pitch = 0.14, margin = 1.5, y = 0.5 } = {}) { const d = h * margin / (2 * Math.tan(this.camera.fov * Math.PI / 360)); this.camera.position.set(0, h * y + Math.sin(pitch) * d, Math.cos(pitch) * d); this.camera.lookAt(0, h * y, 0); }
  render(dt) {
    const E = G.engine; if (!E || this.dead) return; const r = E.renderer; this.t += dt; this.fade += Math.sign(this.goal - this.fade) * Math.min(Math.abs(this.goal - this.fade), dt / 0.28);
    if (!G.env || G.env.missing) toonGlobals.uTime.value += dt;
    for (const a of this.actors) a.update(dt); this.onFrame?.(dt);
    const b = this.el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return; const pr = r.getPixelRatio(), w = Math.round(b.width * pr), h = Math.round(b.height * pr);
    if (!this.rt || this.w !== w || this.h !== h) { this.rt?.dispose(); this.rt = makeTarget(w, h); this.w = w; this.h = h; this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
    studioRender(r, this.scene, this.camera, this.rt);
    const auto = r.autoClear; r.autoClear = false; r.setRenderTarget(null);
    if (this.back) { const u = this.back.material.uniforms; u.uA.value = this.fade; u.uT.value = this.t; u.uAsp.value = E.width / Math.max(1, E.height); r.setViewport(0, 0, E.width, E.height); r.render(this.backScene, quadCam); }
    this.quad.material.uniforms.t.value = this.rt.texture; this.quad.material.uniforms.uA.value = this.fade; r.setViewport(b.left, E.height - b.bottom, b.width, b.height); r.render(this.comp, quadCam);
    r.setViewport(0, 0, E.width, E.height); r.autoClear = auto;
  }
  dispose() {
    if (this.dead) return; this.dead = true; if (G.engine) G.engine.overlays = G.engine.overlays.filter((f) => f !== this.draw); this.actors.forEach(freeActor); this.actors = []; this.rt?.dispose(); this.quad.material.dispose(); this.back?.material.dispose();
    this.scene.traverse((o) => { if (o.isMesh) { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m?.map?.dispose(); m?.dispose(); }); } }); this.scene.clear();
  }
}
// Broad slanted bands with a low hill line and slow chalk contour curves: the "matchday" field behind the starter and name screens.
const BACKDROP = /* glsl */`
uniform float uA, uT, uAsp; uniform vec3 uTint; varying vec2 vUv;
float line(float d, float w){ return 1.0 - smoothstep(w, w + 0.0035, abs(d)); }
void main(){
  vec2 p = vec2((vUv.x - 0.5) * uAsp, vUv.y - 0.5); float s = p.x - p.y * 0.2126;
  vec3 ink = vec3(0.118, 0.133, 0.188); vec3 c = mix(ink, uTint, smoothstep(-0.7, 0.55, p.y) * 0.72 + 0.14);
  float band = floor((s + uT * 0.006) * 4.0); c += (fract(band * 0.5) < 0.25 ? 0.016 : -0.006);
  float g = exp(-dot(p - vec2(0.0, 0.03), p - vec2(0.0, 0.03)) * 3.4); c += (uTint * 1.1 + vec3(0.34, 0.28, 0.16)) * g * 0.40;
  float h1 = -0.235 + 0.05 * sin(p.x * 1.7 + 0.8) + 0.018 * sin(p.x * 4.3); float hill = smoothstep(0.004, 0.0, p.y - h1); c = mix(c, mix(uTint, vec3(0.16, 0.36, 0.26), 0.7) * (0.92 + p.y * 0.6), hill * 0.92);
  for (int i = 0; i < 4; i++) { float k = float(i); float y = h1 - 0.05 - k * 0.062 + 0.02 * sin(p.x * (2.2 + k * 0.4) + uT * 0.05 + k * 1.7); c += vec3(0.98, 0.95, 0.86) * line(p.y - y, 0.0014) * (0.17 - k * 0.03); }
  c *= 1.0 - 0.32 * dot(p, p); gl_FragColor = vec4(c, uA);
}`;
