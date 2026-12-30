// Every pause-screen in the game: one slanted matchday programme on the left, a live fellkin on the right,
// and a stack of layers so that only the topmost thing ever hears a key or a click.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp } from '../core/math.js';
import { toon, toonGlobals } from '../gfx/toon.js';
import { createCreature } from '../actors/actor.js';
import * as fk from '../battle/fellkin.js';
import { ENCOUNTERS } from '../data/encounters.js';
import { TYPE_COLORS } from '../data/types.js';
import { anim, calm, DB, el, esc, icon, keyName, portrait, root, sfx, slideIn, STATUS, typeChip, uiScale } from './kit.js';
import { freeActor } from './portrait.js';
import './menus.css';
import { learnLayer, partyPage, pickLayer, summaryLayer } from './party.js';
import { bagPage } from './bag.js';
import { guidePage } from './guide.js';
import { MapArt, mapPage } from './map.js';
import { savePage, settingsPage } from './settings.js';
import { shopLayer } from './shop.js';
import { storageLayer } from './storage.js';

const scenes = import.meta.glob('../battle/evolution.js');
const LEAN = Math.tan(12 * Math.PI / 180);
const KEYMAP = { up: 'up', camUp: 'up', down: 'down', camDown: 'down', left: 'left', camLeft: 'left', right: 'right', camRight: 'right', interact: 'ok', jump: 'ok', back: 'back', menu: 'menu', surge: 'alt', orb: 'alt2', map: 'map', slot1: '1', slot2: '2', slot3: '3', slot4: '4' };
const TABS = [['party', 'Party', partyPage], ['bag', 'Bag', bagPage], ['guide', 'Guide', guidePage], ['map', 'Map', mapPage], ['save', 'Save', savePage], ['settings', 'Settings', settingsPage]];
const HINT = { ok: keyName('interact'), back: keyName('back'), menu: 'Esc', alt: keyName('surge'), alt2: keyName('orb'), left: keyName('left'), right: keyName('right'), up: keyName('up'), down: keyName('down') };

/* ───────────────────────── layers and focus ───────────────────────── */
/** One screen or pop-up. Focusable elements are registered with layer.f(el, {pick, focus, step, alt, off}). */
export class Layer {
  constructor(m, cls = '', { modal = false, edge = 860, cancel = undefined, label = '' } = {}) {
    this.m = m; this.modal = modal; this.edge = edge; this.cancel = cancel; this.cur = null; this.zones = {};
    this.el = el('div', `fkm-layer ${modal ? 'modal' : 'full'} ${cls}`); if (label) this.el.setAttribute('aria-label', label);
    this.done = new Promise((r) => { this.resolve = r; });
    this.el.addEventListener('pointermove', (e) => { if (e.clientX === m.mx && e.clientY === m.my) return; m.mx = e.clientX; m.my = e.clientY; const t = this.hit(e); if (t && t !== this.cur && !m.dragging) this.focus(t, { mouse: true }); });
    this.el.addEventListener('click', (e) => { if (this.eat) { this.eat = false; return; } const t = this.hit(e); if (t) { this.focus(t, { mouse: true, quiet: true }); this.pick(t, e); } else if (this.modal && e.target === this.el) this.key('back'); });
    this.el.addEventListener('contextmenu', (e) => { e.preventDefault(); if (m.top === this) this.key('back'); });
  }
  hit(e) { if (this.m.top !== this) return null; const t = e.target.closest?.('[data-f]'); return t && this.el.contains(t) ? t : null; }
  /** Make an element focusable. off: false | string reason | () => either. */
  f(e, o = {}) { e.dataset.f = ''; e.fk = o; if (e.tagName === 'BUTTON') { e.type = 'button'; e.tabIndex = -1; } if (o.off && typeof o.off !== 'function') e.setAttribute('aria-disabled', 'true'); return e; }
  items(zone) { const r = []; for (const e of this.el.querySelectorAll('[data-f]')) { if (zone !== undefined && this.zone(e) !== zone) continue; if (e.getClientRects().length) r.push(e); } return r; }
  zone(e) { return e?.closest('[data-zone]')?.dataset.zone ?? ''; }
  focus(e, { mouse = false, quiet = false } = {}) {
    if (!e || !this.el.contains(e)) return; if (e === this.cur && e.classList.contains('on')) return;
    this.cur?.classList.remove('on'); this.cur = e; e.classList.add('on'); this.zones[this.zone(e)] = e; if (!mouse) this.reveal(e); if (!quiet) sfx('ui_move');
    e.fk?.focus?.(e); this.onFocus?.(e); this.m.hint();
  }
  /** Manual scrolling: scrollIntoView would also nudge the fixed #ui root. */
  reveal(e) { const s = e.closest('.scroll'); if (!s) return; const a = e.getBoundingClientRect(), b = s.getBoundingClientRect(), pad = 14 * this.m.scale; if (a.top < b.top + pad) s.scrollTop -= b.top + pad - a.top; else if (a.bottom > b.bottom - pad) s.scrollTop += a.bottom - b.bottom + pad; }
  move(dir) {
    const all = this.items(this.zone(this.cur)); if (!this.cur || !this.cur.isConnected) return this.focus(this.first());
    const c = this.cur.getBoundingClientRect(), v = dir === 'up' || dir === 'down', s = dir === 'up' || dir === 'left' ? -1 : 1; let best = null, bs = Infinity, far = null, fs = -Infinity;
    const cx = (c.left + c.right) / 2, cy = (c.top + c.bottom) / 2;
    for (const e of all) {
      if (e === this.cur) continue; const r = e.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
      const along = (v ? y - cy : x - cx) * s; const gap = v ? Math.max(0, r.left - c.right, c.left - r.right) : Math.max(0, r.top - c.bottom, c.top - r.bottom); const off = Math.abs(v ? x - cx : y - cy);
      if (!v && gap > 2) continue;                                        // sideways moves stay on their own line
      if (along > 5) { const k = along + gap * 3 + off * 0.35; if (k < bs) { bs = k; best = e; } } else if (v) { const k = -along - gap * 3 - off; if (k > fs) { fs = k; far = e; } }
    }
    if (best) return this.focus(best); if (this.exit?.(this.zone(this.cur), dir)) return; if (far) this.focus(far);
  }
  pick(e = this.cur, ev) { if (!e?.fk) return; const off = typeof e.fk.off === 'function' ? e.fk.off() : e.fk.off; if (off) { sfx('ui_error'); anim(e, [{ translate: '0' }, { translate: '-6px' }, { translate: '5px' }, { translate: '0' }], { duration: 180 }); if (typeof off === 'string') this.m.note(off, 'bad'); return; } if (!e.fk.pick) return; if (!e.fk.mute) sfx('ui_ok'); e.fk.pick(e, ev); }
  key(a, rep = false) {
    if (this.onKey?.(a, rep)) return;
    if (a === 'up' || a === 'down') return this.move(a);
    if (a === 'left' || a === 'right') { const st = this.cur?.fk?.step; if (st) return st(a === 'left' ? -1 : 1, rep); return this.move(a); }
    if (rep) return; if (a === 'ok') return this.pick(); if (a === 'alt') return this.cur?.fk?.alt?.(); if (a === 'alt2') return this.cur?.fk?.alt2?.();
    if (a === 'back') { sfx('ui_back'); return this.back(); } if (a === 'menu') { sfx('ui_back'); return (this.menu ?? this.back).call(this); }
  }
  first() { return this.items()[0]; }
  back() { this.close(this.cancel); }
  close(result) { this.m.pop(this, result); }
}

/* ───────────────────────── the live fellkin on the right ───────────────────────── */
const FULL = new THREE.PlaneGeometry(2, 2);
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const SRGB = 'vec3 toS(vec3 c){ c /= max(1.0, max(c.r, max(c.g, c.b))); return mix(1.055*pow(max(c,0.0), vec3(0.41667)) - 0.055, c*12.92, step(c, vec3(0.0031308))); }';
class Stage {
  constructor(m) { this.m = m; this.actor = null; this.key = ''; this.spec = null; this.yaw = 0.55; this.spin = 0; this.held = 0; this.t = 0; this.k = 0; this.goal = 0; this.show01 = 0; this.tok = 0; this.wait = 0; this.fresh = 0; this.cx = 0.8; this.x0 = 0.4; this.draw = (raw) => this.render(raw); }
  build() {
    if (this.scene) return; const s = this.scene = new THREE.Scene(); const w = G.engine.scene.fog;   // same fog type as the world: shares its compiled shaders
    s.fog = w?.isFogExp2 ? new THREE.FogExp2('#ffffff', 0) : w ? new THREE.Fog('#ffffff', 1e5, 1e6) : null;
    this.hemi = new THREE.HemisphereLight('#CBD6FF', '#9087B8', 1.6); this.sun = new THREE.DirectionalLight('#FFE6BE', 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.normalBias = 0.012; s.add(this.hemi, this.sun, this.sun.target);
    this.cam = new THREE.PerspectiveCamera(24, 16 / 9, 0.05, 400); this.main = new THREE.Group(); s.add(this.main);
    this.disc = new THREE.Mesh(new THREE.CircleGeometry(1, 72), toon({ map: roundel(), transparent: true, rim: 0 })); this.disc.rotation.x = -Math.PI / 2; this.disc.receiveShadow = true; this.disc.renderOrder = -2; this.disc.material.depthWrite = false; this.main.add(this.disc);
    this.sil = new THREE.MeshBasicMaterial({ color: '#2A3150' }); this.sil.userData.shared = true;
    const u = this.u = { tFg: { value: null }, tBg: { value: null }, uX0: { value: 0.4 }, uCx: { value: 0.8 }, uAsp: { value: 1.78 }, uK: { value: 0 }, uT: { value: 0 }, uBand: { value: new THREE.Color('#465070').convertLinearToSRGB() }, uB: { value: 1 }, uF: { value: 0 } };
    const premul = { depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, vertexShader: VERT };
    this.comp = new THREE.Mesh(FULL, new THREE.ShaderMaterial({ ...premul, uniforms: u, fragmentShader: `uniform sampler2D tFg, tBg; uniform float uX0,uCx,uAsp,uK,uT,uB,uF; uniform vec3 uBand; varying vec2 vUv; ${SRGB}
      float band(float x, float a, float b, float w){ return smoothstep(a-w,a+w,x)*(1.0-smoothstep(b-w,b+w,x)); }
      void main(){ vec2 q = vec2((vUv.x-uCx)*uAsp, vUv.y-0.5); float sx = q.x - q.y*0.21256; float w = fwidth(sx);
        float a = mix(0.20, 0.52, smoothstep(0.25, 1.0, length(q*vec2(0.9,1.1)))); vec4 o = vec4(texture2D(tBg, vUv).rgb*(1.0-a) + vec3(0.118,0.133,0.188)*a, 1.0);
        float b = band(sx,-0.262,0.262,w)*uB; float g = b*(0.62 - 0.26*vUv.y); o = vec4(uBand*g + o.rgb*(1.0-g), g + o.a*(1.0-g));
        float ln = (band(sx,-0.284,-0.276,w) + band(sx,0.276,0.284,w)*1.0 + band(sx,0.296,0.299,w))*uB*0.85; o = vec4(vec3(0.984,0.973,0.941)*ln + o.rgb*(1.0-ln), ln + o.a*(1.0-ln));
        vec2 c = q - vec2(0.0,0.05); float r = length(c), an = atan(c.y,c.x)/6.28318; float sp = abs(fract(r*11.0 - an*2.0 + uT*0.015) - 0.5); float l = smoothstep(0.10,0.10-fwidth(r)*13.0-0.01,sp)*smoothstep(0.40,0.30,r)*smoothstep(0.05,0.10,r)*b*0.17; o = vec4(vec3(1.0,0.98,0.93)*l + o.rgb*(1.0-l), l + o.a*(1.0-l));
        if (uF > 0.5 && vUv.x > uX0){ vec4 f = texture2D(tFg, vec2((vUv.x-uX0)/(1.0-uX0), vUv.y)); float fa = clamp(f.a,0.0,1.0); if (fa > 0.002) o = vec4(toS(f.rgb/fa)*fa + o.rgb*(1.0-fa), fa + o.a*(1.0-fa)); }
        gl_FragColor = o*uK; }` })); this.comp.frustumCulled = false;
    // the world behind goes softly out of focus: quarter-size copy of the finished frame, blurred twice each way
    this.bg = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })); u.tBg.value = this.bg[0].texture;
    this.blur = new THREE.Mesh(FULL, new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: VERT, fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb*0.2270; c += (texture2D(t, vUv+d*1.3846).rgb + texture2D(t, vUv-d*1.3846).rgb)*0.3162; c += (texture2D(t, vUv+d*3.2308).rgb + texture2D(t, vUv-d*3.2308).rgb)*0.0703; gl_FragColor = vec4(c, 1.0); }' })); this.blur.frustumCulled = false;
    this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.v = new THREE.Vector3(); this.clear = new THREE.Color(); this.sunSave = new THREE.Vector3(); this.band = new THREE.Color('#465070').convertLinearToSRGB();
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.u.tFg.value = this.rt.texture;
  }
  start() { this.build(); this.goal = 1; this.fresh = 20; if (!G.engine.overlays.includes(this.draw)) { this.u.uB.value = 0; G.engine.overlays.push(this.draw); } }
  stop() { this.goal = 0; }
  /** spec: null | {id, gilded, sil}. Quick flicks through a list only load the one you settle on. */
  show(spec) { const k = spec ? `${spec.id}|${spec.gilded ? 1 : 0}|${spec.sil ? 1 : 0}` : ''; if (k === this.key) return; this.key = k; this.spec = spec; this.wait = this.actor ? 0.09 : 0.001; const c = spec && !spec.sil ? TYPE_COLORS[DB.CREATURES[spec.id]?.types?.[0]] : null; this.band?.set(c ?? '#465070').convertLinearToSRGB(); }
  async swap() {
    const tok = ++this.tok, s = this.spec; if (!s) { this.gone = true; return; }
    const a = await createCreature(s.id, { gilded: s.gilded, blob: false }); if (tok !== this.tok || !this.scene) return freeActor(a);
    if (s.sil) a.root.traverse((o) => { if (!o.isMesh) return; if (o.name === 'outline' || /^(eye|glow)/.test(o.material.name)) o.visible = false; else { o.material.dispose(); o.material = this.sil; } });
    freeActor(this.actor); this.actor = a; this.gone = false; this.silent = s.sil; a.fit = this.measure(a); this.main.add(a.root); this.show01 = 0; if (!this.held) { this.yaw = -0.5; this.spin = 0; } if (!s.sil) a.play('enter');
  }
  measure(a) { a.update(0.016); a.root.updateMatrixWorld(true); const b = new THREE.Box3(), q = new THREE.Box3(); a.model.traverse((o) => { if (o.isMesh && o.name !== 'outline' && o.visible) { if (o.isSkinnedMesh) { o.computeBoundingBox(); q.copy(o.boundingBox); } else { o.geometry.computeBoundingBox(); q.copy(o.geometry.boundingBox); } b.union(q.applyMatrix4(o.matrixWorld)); } }); const h = Math.max(0.2, b.max.y), r = Math.max(0.15, Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z)) * 0.88); return { h, r }; }
  light(f) { const R = Math.max(f.h, f.r * 2); this.sun.position.set(0.55, 1.25, 1).multiplyScalar(R * 2); const c = this.sun.shadow.camera; c.left = c.bottom = -R; c.right = c.top = R; c.near = 0.01; c.far = R * 6; c.updateProjectionMatrix(); }
  poke() { const a = this.actor; if (!a || this.silent || this.gone) return; a.play(a.anim.action ? 'nod' : 'cheer'); G.audio?.cry?.(this.spec?.id); }
  react(name) { if (!this.gone && !this.silent) this.actor?.play(name); }
  update(raw) {
    this.t += raw; if (this.wait > 0 && this.goal && (this.wait -= raw) <= 0) { this.wait = 0; this.swap(); }
    this.k = damp(this.k, this.goal, 14, raw); if (this.goal && this.k > 0.995) this.k = 1;
    // a paused world behind a menu cannot change: keep its blurred picture and spare the GPU, except just after a setting or the window did
    if (this.fresh > 0) this.fresh--; G.engine.scene.visible = !(this.k === 1 && G.engine.paused && !this.fresh);
    if (!this.goal && this.k < 0.01 && this.scene) { this.k = 0; const i = G.engine.overlays.indexOf(this.draw); if (i >= 0) { G.engine.overlays.splice(i, 1); this.rt.dispose(); this.bg.forEach((b) => b.dispose()); this.grab?.dispose(); this.grab = null; freeActor(this.actor); this.actor = null; this.tok++; this.key = ''; } }
  }
  render(raw) {
    const r = G.engine.renderer, W = G.engine.width, H = G.engine.height, pr = r.getPixelRatio(), u = this.u; const x0 = clamp(this.x0), rw = Math.max(2, Math.round(W * (1 - x0) * pr)), rh = Math.max(2, Math.round(H * pr)); if (this.rt.width !== rw || this.rt.height !== rh) this.rt.setSize(rw, rh);
    const a = this.actor; this.show01 = damp(this.show01, this.gone || !a ? 0 : 1, this.gone ? 18 : 9, raw); if (!this.held) { this.yaw += this.spin * raw; this.spin = damp(this.spin, 0, 2.4, raw); }
    u.uX0.value = x0; u.uCx.value = this.cx; u.uAsp.value = W / H; u.uK.value = this.k; u.uT.value = this.t; u.uBand.value.lerp(this.band, 1 - Math.exp(-9 * raw)); u.uB.value = damp(u.uB.value, this.key ? 1 : 0, 10, raw);
    const save = this.push(r), on = !!a && this.show01 > 0.01; u.uF.value = on ? 1 : 0;
    if (on) {
      r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear();
      a.update(raw); const f = a.fit, view = Math.max(f.h / 0.47, f.r * 2 / 0.56, f.r / (0.88 * (1 - this.cx) * W / H)), d = view / 2 / Math.tan(12 * Math.PI / 180), e = 1 - this.show01, c = this.cam; a.root.rotation.y = this.yaw + (calm() ? 0 : Math.sin(this.t * 0.5) * 0.1); a.root.position.x = e * f.h * 0.5; if (!this.silent) a.mat.setDissolve(e < 0.05 ? 0 : e);
      this.disc.scale.setScalar(Math.max(f.r * 1.3, f.h * 0.52)); this.disc.rotation.z = -this.yaw * 0.25; this.disc.material.opacity = Math.min(1, this.show01 * 1.2); this.light(f);
      const ty = view * 0.2; c.position.set(0, ty + d * 0.16, d * 0.987); c.lookAt(0, ty, 0); c.aspect = W / H; c.near = d * 0.1; c.far = d * 4; c.setViewOffset(W, H, (x0 - this.cx + 0.5) * W, 0, W * (1 - x0), H); this.shoot(r, c);
    }
    r.setRenderTarget(null); this.soften(r, W * pr | 0, H * pr | 0); r.setRenderTarget(null); r.autoClear = false; r.render(this.comp, this.ortho); this.pull(r, save);
  }
  soften(r, w, h) {
    if (!G.engine.scene.visible) return;
    if (!this.grab || this.grab.image.width !== w || this.grab.image.height !== h) { this.grab?.dispose(); this.grab = new THREE.FramebufferTexture(w, h); this.grab.minFilter = this.grab.magFilter = THREE.LinearFilter; this.bg.forEach((b) => b.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2))); }
    r.copyFramebufferToTexture(this.grab); const a = this.bg[0], b = this.bg[1], X = this.k / a.width, Y = this.k / a.height;
    this.pass(r, this.grab, b, X, 0); this.pass(r, b.texture, a, 0, Y); this.pass(r, a.texture, b, X * 2, 0); this.pass(r, b.texture, a, 0, Y * 2);
  }
  pass(r, src, dst, x, y) { const u = this.blur.material.uniforms; u.t.value = src; u.d.value.set(x, y); r.setRenderTarget(dst); r.render(this.blur, this.ortho); }
  push(r) { const s = this._save ??= {}; s.t = r.getRenderTarget(); s.auto = r.autoClear; r.getClearColor(this.clear); s.a = r.getClearAlpha(); this.sunSave.copy(toonGlobals.uSunDirView.value); s.rim = toonGlobals.uRimStrength.value; toonGlobals.uRimStrength.value = 0.45; return s; }
  pull(r, s) { r.setRenderTarget(s.t); r.autoClear = s.auto; r.setClearColor(this.clear, s.a); toonGlobals.uSunDirView.value.copy(this.sunSave); toonGlobals.uRimStrength.value = s.rim; }
  shoot(r, c) { c.updateMatrixWorld(); toonGlobals.uSunDirView.value.copy(this.sun.position).normalize().transformDirection(c.matrixWorldInverse); r.render(this.scene, c); }
}
/** Turf disc with a carved chalk ring: the hill-figure's own ground. */
function roundel() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.translate(S / 2, S / 2); const wob = (r, n, a, ph) => { x.beginPath(); for (let i = 0; i <= 180; i++) { const t = i / 180 * Math.PI * 2, q = r + Math.sin(t * n + ph) * a + Math.sin(t * (n * 2 + 1) + ph * 2) * a * 0.5; x[i ? 'lineTo' : 'moveTo'](Math.cos(t) * q, Math.sin(t) * q); } x.closePath(); };
  x.fillStyle = '#6FA944'; wob(246, 9, 3, 1); x.fill(); x.fillStyle = '#86BE4E'; wob(236, 7, 3, 0); x.fill(); x.fillStyle = '#93C957'; wob(168, 5, 5, 2); x.fill();
  x.strokeStyle = '#FBF8F0'; x.lineCap = 'round'; x.lineWidth = 11; for (const [a, b] of [[0.1, 1.9], [2.1, 3.7], [3.95, 6.05]]) { x.beginPath(); x.arc(0, 0, 208, a, b); x.stroke(); }
  x.lineWidth = 7; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i / 6 * Math.PI * 2 + 0.2); x.beginPath(); for (let k = 0; k <= 40; k++) { const t = k / 40 * Math.PI * 3.1, r = 3 + t * 2.3; x[k ? 'lineTo' : 'moveTo'](178 + Math.cos(t) * r, Math.sin(t) * r); } x.stroke(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ───────────────────────── Menus ───────────────────────── */
export class Menus {
  constructor() { this.layers = []; this.db = DB; this.fk = fk; this.encounters = ENCOUNTERS; this.stage = new Stage(this); this.scale = 1; this.tab = 'party'; this.mx = this.my = -1; this.dragging = false; this.art = new MapArt(); this.out = { x: NaN, z: NaN }; }
  get top() { return this.layers[this.layers.length - 1]; }
  get isOpen() { return this.layers.length > 0; }
  async init() {
    this.roster = Object.values(DB.CREATURES).sort((a, b) => a.num - b.num);
    for (const [a, k] of Object.entries(KEYMAP)) G.input.on('menu', a, (rep) => this.top?.key(k, rep));
    const free = () => G.mode === 'world' && !(G.player?.frozen > 0) && G.world?.busy !== true; G.input.on('world', 'menu', (rep) => { if (!rep && free()) this.open(); }); G.input.on('world', 'map', (rep) => { if (!rep && free()) this.open('map'); });
    this.onResize = () => { this.stage.fresh = 20; this.layout(); }; addEventListener('resize', this.onResize); G.bus.on('settings', () => { this.stage.fresh = 40; }); this.build();
  }
  build() {
    const r = this.root = el('div', 'fkm live gone', '', root()); r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Menu');
    this.hitArea = el('div', 'fkm-hit', '', r); this.plateEl = el('div', 'fkm-plate', '', r); el('div', 'fkm-e2', '', r); el('div', 'fkm-e1', '', r); this.panel = el('div', 'fkm-panel', '<svg class="fkm-mark" viewBox="0 0 400 300" aria-hidden="true"><path d="M20 196c34-4 52-26 84-44 34-20 74-30 118-24 18-26 48-52 92-64-14 20-28 34-34 50 26-10 56-10 86 4-24 2-44 10-58 24-6 34-30 52-64 60 26 14 56 30 88 30-34 14-78 2-112-20-46 4-84-2-114-20-20 26-52 46-98 44 24-10 44-26 52-46-16 4-28 6-40 6z"/><circle cx="296" cy="126" r="5"/><path d="M176 170a22 22 0 1 1 22 22 34 34 0 1 1 34-34"/></svg>', r);
    this.host = el('div', 'fkm-host', '', r); this.foot = el('div', 'fkm-foot', '', r); this.noteEl = el('div', 'fkm-note', '', r); this.noteEl.setAttribute('role', 'status');
    let px = 0, moved = 0, last = 0; const h = this.hitArea, S = this.stage;
    h.addEventListener('pointerdown', (e) => { if (e.button) return; h.setPointerCapture(e.pointerId); px = e.clientX; moved = 0; S.held = 1; S.spin = 0; last = performance.now(); });
    h.addEventListener('pointermove', (e) => { if (!S.held) return; const d = e.clientX - px, n = performance.now(); px = e.clientX; moved += Math.abs(d); S.yaw += d * 0.011; S.spin = clamp(d * 0.011 / Math.max(0.008, (n - last) / 1000), -9, 9); last = n; });
    const up = (e) => { if (!S.held) return; S.held = 0; if (performance.now() - last > 90) S.spin = 0; if (e.type === 'pointerup' && moved < 5) S.poke(); }; h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); h.addEventListener('contextmenu', (e) => { e.preventDefault(); this.top?.key('back'); });
    this.foot.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) this.top?.key(b.dataset.a); }); this.layout();
  }
  /** Styles are in rem on a 1280x720 board; anything set from here is in real pixels. */
  layout() { const r = this.root; if (!r) return; const s = this.scale = uiScale(); this.W = innerWidth; this.H = innerHeight; r.style.setProperty('--H', this.H + 'px'); r.style.setProperty('--lean', this.H * LEAN + 'px'); this.frame(); this.top?.onLayout?.(s); }
  /** Where the slanted edge falls. A taller window leans further, so the lower rows get their room back. */
  frame() { const L = this.layers.findLast((x) => !x.modal); if (!L) return; this.root.classList.toggle('bare', !L.el.classList.contains('main')); const e = Math.min(this.W + this.H * LEAN, L.edge * this.scale + Math.max(0, this.H - 720 * this.scale) * LEAN); this.root.style.setProperty('--edge', e + 'px'); const mid = e - this.H * LEAN / 2; this.stage.cx = (mid + 8 + this.W) / 2 / this.W; this.stage.x0 = Math.max(0, (e - this.H * LEAN) / this.W - 0.03); this.root.style.setProperty('--cx', this.stage.cx * this.W + 'px'); }
  update(dt, raw = dt) {
    const p = G.player?.pos; if (G.mode === 'world' && G.world?.space === 'overworld' && p?.isVector3) { this.out.x = p.x; this.out.z = p.z; }   // where to draw you on the map while indoors
    if (this.stage.goal || this.stage.k > 0) this.stage.update(raw); if (this.isOpen) this.top.update?.(raw); this.art.work(this.isOpen ? 7 : 1.5); }

  /* frame life-cycle: the first layer opens it, the last one closes it */
  push(L) {
    if (!this.layers.length) this.enter(); const prev = this.top; this.layers.push(L); this.host.appendChild(L.el); if (!L.modal) for (const x of this.layers) if (x !== L) x.el.classList.add('under'); prev?.el.classList.add('asleep');
    this.frame(); L.enter?.(); if (!L.cur) L.focus(L.first(), { quiet: true }); this.hint(true); if (!L.modal) slideIn(L.el, 34, 220); return L.done;
  }
  pop(L, result) {
    const i = this.layers.indexOf(L); if (i < 0) return; for (const x of this.layers.splice(i).reverse()) { x.leave?.(); if (this.layers.length || x !== L) x.el.remove(); else this.dying = x.el; if (x !== L) x.resolve(x.cancel); }
    if (!this.layers.length) this.exit(); else { const t = this.top; t.el.classList.remove('asleep'); let k = this.layers.length - 1; while (k >= 0) { this.layers[k].el.classList.remove('under'); if (!this.layers[k].modal) break; k--; } this.frame(); t.wake?.(); if (!t.cur?.isConnected) t.focus(t.first(), { quiet: true }); this.hint(true); }
    L.resolve(result);
  }
  enter() {
    clearTimeout(this.goneT); this.dying?.remove(); this.dying = null; const r = this.root; r.classList.remove('gone'); r.style.setProperty('--edge', '0px'); r.offsetWidth; r.classList.add('open'); this.popCtx = G.input.push('menu'); this.wasPaused = G.engine.paused; if (G.mode === 'world') G.engine.paused = true;
    if (G.mode === 'world') G.ui?.hud?.(false); root().classList.add('fkm-up'); this.stage.start(); sfx('ui_open');
  }
  exit() {
    const r = this.root; r.classList.remove('open'); r.style.setProperty('--edge', '0px'); this.popCtx?.(); G.engine.paused = this.wasPaused ?? false; if (G.mode === 'world') G.ui?.hud?.(true); root().classList.remove('fkm-up'); this.stage.stop(); this.plate(null); this.mx = -1;
    this.goneT = setTimeout(() => { r.classList.add('gone'); this.dying?.remove(); this.dying = null; this.noteEl.classList.remove('show'); }, 260);
  }
  closeAll() { if (this.layers.length) this.pop(this.layers[0], this.layers[0].cancel); }
  /** Step out of the way while a full-screen scene plays (evolution), then come back exactly where we were. */
  async aside(fn) { const r = this.root; r.classList.add('gone'); this.popCtx?.(); G.engine.paused = this.wasPaused ?? false; root().classList.remove('fkm-up'); this.stage.goal = 0; try { return await fn(); } finally { if (this.isOpen) { r.classList.remove('gone'); this.popCtx = G.input.push('menu'); if (G.mode === 'world') { G.engine.paused = true; G.ui?.hud?.(false); } root().classList.add('fkm-up'); this.stage.start(); } } }

  /* shared furniture */
  hint(force) { const L = this.top; if (!L) return; const h = (typeof L.hints === 'function' ? L.hints() : L.hints) ?? [['ok', 'Select'], ['back', 'Back']]; const s = h.map(([a, t]) => `<button type="button" tabindex="-1" class="fkm-key" data-a="${a}"><kbd>${HINT[a] ?? a}</kbd><span>${esc(t)}</span></button>`).join(''); if (force || s !== this.hintS) { this.hintS = s; this.foot.innerHTML = s; } }
  note(text, kind = '') { const n = this.noteEl; n.className = `fkm-note ${kind}`; n.innerHTML = `<span>${esc(text)}</span>`; n.offsetWidth; n.classList.add('show'); clearTimeout(this.noteT); this.noteT = setTimeout(() => n.classList.remove('show'), 2600); if (!this.isOpen) G.ui?.toast?.(text); }
  plate(html, key = html) { if (key === this.plateK) return; const p = this.plateEl; if (html == null) { p.classList.remove('show'); this.plateK = null; return; } const fresh = !this.plateK; this.plateK = key; p.innerHTML = html; p.classList.add('show'); if (!fresh && p.firstElementChild) anim(p.firstElementChild, [{ translate: '16px', opacity: 0.2 }, { translate: '0', opacity: 1 }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  /** Name card under the live fellkin. */
  plateFor(f, extra = '') { const s = this.db.CREATURES[f.id] ?? {}; this.plate(`<div class="plate"><div class="plate-top"><h2>${esc(this.nm(f))}</h2>${f.gilded ? '<span class="gild">Gilded</span>' : ''}<span class="num plate-lv">Lv ${f.level}</span></div><div class="plate-sub">${(s.types ?? []).map(typeChip).join('')}${f.nick && f.nick !== s.name ? `<span>${esc(s.name)}</span>` : ''}${extra}</div>${this.growth(f)}</div>`, `f${f.uid ?? f.id}${f.level}${f.xp ?? ''}${f.nick ?? ''}${extra}`); }
  /** How far along to the next level: the one thing the team sheet itself has no room for. */
  growth(f) { if (!f.uid || !Number.isFinite(f.xp)) return ''; const x = fk.xpProgress(f); return `<div class="plate-xp"><div class="bar xp" style="--v:${f.level >= 100 ? 1 : x.pct}"><i></i></div><span class="num">${f.level >= 100 ? 'Fully grown' : `${Math.max(0, x.need - x.into).toLocaleString('en-GB')} XP to Lv ${f.level + 1}`}</span></div>`; }
  nm(f) { return fk.nameOf(f); }
  status(f) { if (f.hp <= 0) return '<span class="tag bad">Fainted</span>'; if (!f.status) return ''; const [t, c] = STATUS[f.status] ?? [f.status, '#56657A']; return `<span class="tag" style="--t:${c}">${esc(t)}</span>`; }
  /** Pop-up list next to an element → Promise index | -1. items: [{label, icon, off, tone}] */
  choose(items, { at = null, title = '' } = {}) {
    const L = new Layer(this, 'pop', { modal: true, cancel: -1, label: title || 'Choose' }); const b = el('div', 'popbox', title ? `<div class="pop-t hd">${esc(title)}</div>` : '', L.el);
    items.forEach((it, i) => L.f(el('button', `poprow ${it.tone ?? ''}`, `${it.icon?.startsWith('<') ? it.icon : icon(it.icon ?? 'pin')}<span>${esc(it.label)}</span>`, b), { pick: () => L.close(i), off: it.off }));
    L.enter = () => { if (at) { const r = at.getBoundingClientRect(), s = this.scale, w = b.offsetWidth, h = b.offsetHeight; b.style.left = clamp(r.right - w * 0.55, 20 * s, this.W - w - 20 * s) + 'px'; b.style.top = clamp(r.top + 14 * s, 16 * s, this.H - h - 64 * s) + 'px'; } else b.classList.add('mid'); slideIn(b, 20, 160); }; return this.push(L);
  }
  /** Yes/no card. The safe answer has focus when `danger` is set. */
  confirm({ title, text = '', yes = 'Yes', no = 'No', danger = false }) {
    const L = new Layer(this, 'ask', { modal: true, cancel: false, label: title }); const b = el('div', `askbox${danger ? ' danger' : ''}`, `<h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}<div class="askrow"></div>`, L.el); const r = b.querySelector('.askrow');
    const y = L.f(el('button', `cta${danger ? ' bad' : ''}`, `<span>${esc(yes)}</span>`, r), { pick: () => L.close(true) }), n = L.f(el('button', 'cta quiet', `<span>${esc(no)}</span>`, r), { pick: () => L.close(false), mute: true }); L.enter = () => { L.focus(danger ? n : y, { quiet: true }); slideIn(b, 30, 180); }; return this.push(L);
  }
  /** Short text entry → string | null. */
  askText({ title, value = '', max = 12, yes = 'Done' }) {
    const L = new Layer(this, 'ask', { modal: true, cancel: null, label: title }); const b = el('div', 'askbox', `<h2>${esc(title)}</h2><input class="askin" maxlength="${max}" spellcheck="false" autocomplete="off" aria-label="${esc(title)}"><div class="askrow"></div>`, L.el); const i = b.querySelector('input'), r = b.querySelector('.askrow'); i.value = value; const ok = () => L.close(i.value.trim());
    L.f(el('button', 'cta', `<span>${esc(yes)}</span>`, r), { pick: ok }); L.f(el('button', 'cta quiet', '<span>Cancel</span>', r), { pick: () => L.close(null) });
    i.addEventListener('keydown', (e) => { if (e.code === 'F2') return; e.stopPropagation(); if (e.code === 'Enter') { e.preventDefault(); ok(); } if (e.code === 'Escape' || e.code === 'Tab') { e.preventDefault(); L.close(null); } }); L.enter = () => { slideIn(b, 30, 180); i.focus({ preventScroll: true }); i.select(); }; L.onKey = (a) => a === 'Enter' && (ok(), true); L.hints = [['Enter', 'Done'], ['menu', 'Cancel']]; return this.push(L);
  }
  /** Small portrait canvas; sil draws it as a dark cut-out. */
  thumb(id, { gilded = false, sil = false, size = 72, crop = 'body' } = {}) { const c = portrait(id, { gilded, size, crop }); if (sil) c.classList.add('sil'); return c; }
  async evolveScene(f) { const m = await scenes['../battle/evolution.js']?.(); return m?.evolveScene?.(f); }

  /* public screens */
  open(tab) { if (this.isOpen) { if (tab && this.layers[0].setTab) { while (this.layers.length > 1) this.pop(this.top, this.top.cancel); this.layers[0].setTab(tab, true); } return this.layers[0].done; } return this.push(mainLayer(this, tab)); }
  shop(stock) { return this.push(shopLayer(this, stock ?? [])); }
  storage() { return this.push(storageLayer(this)); }
  learnMove(f, moveId) { return f.moves.length < 4 ? Promise.resolve(f.moves.length) : this.push(learnLayer(this, f, moveId)); }
  summary(f) { return this.push(summaryLayer(this, f)); }
  pickParty(o = {}) { return this.push(pickLayer(this, o)); }
}

/** The tabbed main menu. Rail on the far left, current page beside it. */
function mainLayer(m, tab) {
  const L = new Layer(m, 'main', { label: 'Main menu' }); const railEl = el('div', 'fkm-rail', '', L.el); railEl.dataset.zone = 'rail'; el('div', 'fkm-pen', '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 25 13 7h12l-1.400 5h-7l-.8 3h6l-1.400 5h-6l-1.400 5z"/></svg>', railEl);
  const head = el('div', 'fkm-head', '', L.el), body = el('div', 'fkm-body', '', L.el); body.dataset.zone = 'page'; let page = null, id = null; const title = G.mode === 'title';   // from the title screen only the settings make sense
  const tabs = TABS.filter((t) => !title || t[0] === 'settings').map(([k, name]) => L.f(el('button', 'tab', `${icon(k)}<span>${name}</span>`, railEl), { focus: () => set(k), pick: () => intoPage(), mute: true, k }));
  const set = (k, anim = true) => {
    if (k === id) return; page?.leave?.(); body.textContent = ''; id = k; if (!title) m.tab = k; tabs.forEach((t) => t.classList.toggle('sel', t.fk.k === k)); const def = TABS.find((t) => t[0] === k); page = def[2](m, L); L.page = page; body.className = `fkm-body p-${k}`; body.appendChild(page.el);
    header(); L.edge = page.edge ?? 860; m.frame(); page.show?.(); if (anim) slideIn(page.el, 26, 200); m.hint(true);
  };
  const header = L.header = () => { const S = G.state; head.innerHTML = `<div class="head-l"><h1>${esc(page.title)}</h1><p>${page.sub?.() ?? ''}</p></div><div class="head-r">${page.aside?.() ?? `<span class="purse num">${icon('coin')}${(S.money ?? 0).toLocaleString('en-GB')}</span>`}</div>`; };
  const intoPage = () => { const z = L.zones.page; const t = z?.isConnected ? z : page.first?.() ?? L.items('page')[0]; if (t) { sfx('ui_ok'); L.focus(t, { quiet: true }); } else sfx('ui_error'); };
  L.setTab = (k, inside) => { set(k); if (inside) L.focus(page.first?.() ?? L.items('page')[0] ?? tabs.find((t) => t.fk.k === k), { quiet: true }); else L.focus(tabs.find((t) => t.fk.k === k), { quiet: true }); };
  L.exit = (zone, dir) => { if (zone === 'rail' && dir === 'right') { intoPage(); return true; } if (zone !== 'rail' && dir === 'left') { L.focus(tabs.find((t) => t.fk.k === id)); return true; } return false; };
  L.onKey = (a, rep) => page?.onKey?.(a, rep) || (a === 'map' && !rep && !title && (id === 'map' ? (sfx('ui_back'), L.close()) : L.setTab('map', true), true));
  L.back = () => { if (!title && L.zone(L.cur) !== 'rail') L.focus(tabs.find((t) => t.fk.k === id), { quiet: true }); else L.close(); }; L.menu = () => L.close();
  L.hints = () => (L.zone(L.cur) === 'rail' ? [['ok', 'Open'], ['back', 'Close']] : page?.hints?.() ?? [['ok', 'Select'], ['back', 'Back'], ['menu', 'Close']]);
  L.update = (raw) => page?.update?.(raw); L.wake = () => { page?.wake?.(); header(); }; L.leave = () => page?.leave?.(); L.onLayout = () => page?.onLayout?.();
  L.first = () => (L.cur && !L.cur.isConnected && page.first?.()) || tabs.find((t) => t.fk.k === id);
  L.enter = () => (title ? L.setTab('settings', true) : L.setTab(tab ?? m.tab, !!tab)); return L;
}
