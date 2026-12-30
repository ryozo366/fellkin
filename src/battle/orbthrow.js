// Tether Orbs: brass-latticed lantern globes with a hinged lid. Throwing one, calling a fellkin out or back, and the capture itself.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G } from '../core/game.js';
import { clamp, lerp, smooth, ease } from '../core/math.js';
import { tween, wait } from '../core/tween.js';
import { toon, addOutline } from '../gfx/toon.js';
import { ITEMS } from '../data/items.js';
import { fxMat, geo } from './movefx.js';
const V = () => new THREE.Vector3(); const { sin, cos, PI, max, min } = Math; const _a = V(), _b = V(), _c = V();
const sfx = (n, o) => G.audio?.sfx?.(n, o);
/** Light-forms: brighter than white so the bloom picks them up. */
export const LIGHT = new THREE.Color(1.75, 1.42, 0.86);
const AMBER = { hot: '#FFF3C2', mid: '#FFBE4A', deep: '#E07C1E', bit: 'spark', lit: 1 };
let parts = null;
function shape() {   // built once: lower bowl, lid (hinged at the back), both of unit radius
  if (parts) return parts; const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }; const T = (r, t, a, seg = 22) => new THREE.TorusGeometry(r, t, 7, seg, a); const ribs = 7; const low = [], top = [];
  for (let i = 0; i < ribs; i++) { const y = i / ribs * PI * 2 + PI / ribs; top.push(T(1, 0.062, PI / 2, 12).rotateY(y)); low.push(T(1, 0.062, PI / 2, 12).rotateX(PI).rotateY(y)); }
  low.push(T(1.015, 0.085, PI * 2, 40).rotateX(PI / 2).translate(0, -0.05, 0), T(0.72, 0.05, PI * 2, 30).rotateX(PI / 2).translate(0, -0.70, 0), new THREE.CylinderGeometry(0.34, 0.50, 0.22, 18).translate(0, -1.03, 0), new THREE.BoxGeometry(0.26, 0.3, 0.13).translate(0, -0.03, 1.07));
  top.push(T(1.015, 0.07, PI * 2, 40).rotateX(PI / 2).translate(0, 0.06, 0), T(0.72, 0.05, PI * 2, 30).rotateX(PI / 2).translate(0, 0.70, 0), new THREE.CylinderGeometry(0.17, 0.32, 0.18, 16).translate(0, 1.03, 0), T(0.17, 0.05, PI * 2, 18).translate(0, 1.27, 0));
  const m = (l) => { const g = mergeGeometries(l.map(plain)); g.computeBoundingSphere(); return g; }; return (parts = { low: m(low), top: m(top).translate(0, 0, 1) });
}
export class Orb {
  constructor(id = 'orb_copper') {
    const p = shape(), col = ITEMS[id]?.color ?? '#C77B45'; this.root = new THREE.Group(); this.root.name = 'tether-orb'; this.tilt = new THREE.Group(); this.root.add(this.tilt); const brass = this.brass = toon({ color: new THREE.Color(col).lerp(new THREE.Color('#F0B552'), id === 'orb_copper' ? 0.42 : 0.06), rim: 1.8 }); const accent = this.accent = toon({ color: new THREE.Color(col).offsetHSL(0, 0.02, -0.1), rim: 1.4 });
    this.low = new THREE.Mesh(p.low, accent); this.tilt.add(this.low); this.hinge = new THREE.Group(); this.hinge.position.z = -1; this.top = new THREE.Mesh(p.top, brass); this.hinge.add(this.top); this.tilt.add(this.hinge); for (const m of [this.low, this.top]) { m.castShadow = true; m.frustumCulled = false; this[m === this.low ? 'ol' : 'ot'] = addOutline(m, { width: 1.7, color: '#3A2430' }); }
    this.glass = new THREE.Mesh(geo('sphere'), fxMat('ball', id === 'orb_dusk' ? { hot: '#E9DCFF', mid: '#A58BE8', deep: '#5A3F9A' } : AMBER, { u: { uK: 1.5, uGain: 1.25, uAlpha: 0.94 } })); this.glass.scale.setScalar(0.92); this.glass.renderOrder = 3; this.tilt.add(this.glass); this.blob = new THREE.Mesh(geo('quad'), fxMat('flare', { hot: '#1C1638', mid: '#1C1638', deep: '#1C1638' }, { u: { uGain: 1 } })); this.r = 0.16; this.setR(0.16);
  }
  setR(r) { this.r = r; this.root.scale.setScalar(max(1e-4, r)); }
  /** Soft contact shadow for close-ups; y = turf height under the orb. */
  ground(y) { const b = this.blob, h = this.root.position.y - y; if (!b.parent) { this.root.parent?.add(b); b.renderOrder = 1; b.material.vertexShader = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }'; b.material.needsUpdate = true; b.rotation.x = -PI / 2; } b.position.set(this.root.position.x, y + 0.012, this.root.position.z); b.scale.setScalar(this.r * (3.2 + h)); b.material.uniforms.uAlpha.value = clamp(1.15 - (h / this.r - 1) * 0.12, 0, 0.95); }
  /** 0 shut .. 1 wide open */
  open(k) { this.hinge.rotation.x = -k * 1.9; }
  glow(g) { this.glass.material.uniforms.uGain.value = g; }
  dispose() { this.root.removeFromParent(); this.blob.removeFromParent(); this.blob.material.dispose(); this.brass.dispose(); this.accent.dispose(); this.glass.material.dispose(); }
}
export const orbRadius = (h) => clamp(0.115 + h * 0.035, 0.125, 0.95);
const HELD = 0.085;
export class OrbShow {
  constructor(stage, fx, cam) { this.stage = stage; this.fx = fx; this.cam = cam; this.orbs = new Set(); }
  make(id, r) { const o = new Orb(id); o.setR(r); this.stage.group.add(o.root); this.orbs.add(o); return o; }
  drop(o) { if (this.orbs.delete(o)) o.dispose(); }
  dispose() { for (const o of this.orbs) o.dispose(); this.orbs.clear(); }
  hand(p, out = V()) { const b = p?.anim?.b; const h = b?.handR ?? b?.armR2; if (h) return h.getWorldPosition(out); return p ? p.at(0.72, out) : out.copy(this.stage.c).setY(this.stage.y0 + 1.2); }
  /** Overarm throw: the orb rides in the hand until release, then flies. */
  async lob(person, orb, to, { ms = 520, h = 1.1, spin = 3, delay = true } = {}) {
    const from = V(), R = orb.r; if (person) { orb.setR(Math.min(R, HELD)); person.face({ x: to.x, z: to.z }); person.play('throw'); const hold = this.stage.tick(() => { this.hand(person, orb.root.position); orb.root.position.y += orb.r * 0.6; }); await wait(delay ? 545 : 200); hold(); this.hand(person, from); } else from.copy(this.stage.personSpot('foe')).setY(this.stage.y0 + 1.4);
    sfx('throw'); const tr = this.fx.trail((v) => v.copy(orb.root.position), { type: AMBER, w: R * 0.5, n: 12 }); await tween(ms, (k) => { orb.root.position.lerpVectors(from, to, k); orb.root.position.y += sin(PI * k) * h; orb.tilt.rotation.x = k * PI * 2 * spin; orb.setR(lerp(Math.min(R, HELD), R, min(1, k * 1.6))); }, 'linear'); orb.tilt.rotation.x = 0; tr.finish(); return orb;
  }
  /** A fellkin out of light: grows from the orb, flash settles, lands with its own weight. */
  async appear(b, { from = null, ms = 460, cry = true } = {}) {
    const fx = this.fx; b.visible = true; b.mat.setDissolve(0); b.mat.setFlash(1, LIGHT); b.anim.reset(); b.down = false; b.scaleTo(b.mul); const m = b.mul, y0 = from ? max(0, from.y - b.at(0, _a).y) * 0.8 : 0.4; b.play('enter', 0.75); b.at(0.5, _b); fx.flare(_b, { size: b.h * 1.4 + 0.5, type: AMBER, ms: 520 }); fx.gather((v) => b.centre(v), AMBER, { n: 18, r: b.h * 0.9 + 0.4, ms: 380, size: 0.05 + b.h * 0.05 });
    await tween(ms, (k, t) => { b.scaleTo(m * max(0.02, ease.outBack(t))); b.off.y = y0 * (1 - k) ** 2; }, 'out'); b.off.y = 0; b.scaleTo(m); b.at(0, _a); fx.dust(_a, max(0.25, b.r * 0.9), 12); fx.ring(_a.setY(_a.y + 0.08), { type: AMBER, normal: 'up', r0: b.r * 0.5, r1: b.r * 2.6 + 0.6, ms: 420 }); sfx('land', { vol: 0.6, pitch: clamp(1.4 - b.h * 0.2, 0.5, 1.4) }); if (b.h > 1.4) this.cam.shake(clamp(b.h * 0.1, 0.12, 0.6), 260);
    if (cry) G.audio?.cry?.(b.id, {}); tween(320, (k) => b.mat.setFlash(1 - k, LIGHT)); return b;
  }
  /** Throw, open in the air, call the fellkin down to its place. */
  async sendOut(person, b, { id = 'orb_copper', quick = false } = {}) {
    b.visible = false; const orb = this.make(id, orbRadius(b.h)); const to = b.at(0, V()); to.y += min(1.1, b.H * 0.7) + 0.55; const back = V(); await this.lob(person, orb, to, { ms: quick ? 320 : 460, h: 1.2 + b.h * 0.2, delay: !quick }); sfx('orb_open');
    const face = Math.atan2(sin(b.yawT), cos(b.yawT)); orb.root.rotation.y = face; tween(150, (k) => orb.open(k), 'outBack'); orb.glow(2.4); this.beamDown(orb, b); await wait(110); const done = this.appear(b, { from: to });
    const R1 = orb.r; back.copy(to); this.hand(person, _c); const end = _c.clone(); tween(420, (k) => { orb.root.position.lerpVectors(back, end, k); orb.root.position.y += sin(PI * k) * 0.5; orb.open(1 - k); orb.setR(lerp(R1, HELD, k)); }, 'inOut').then(() => this.drop(orb)); await done; return b;
  }
  /** Cone of lamplight from the open orb to the turf. */
  beamDown(orb, b) { const m = this.fx.mesh('cone', 'tube', AMBER, { u: { uAlpha: 0.6, uGain: 1.2 }, add: true, order: 4 }); const top = orb.root.position.clone(), H = max(0.3, top.y - b.at(0, _a).y); m.position.copy(top); m.rotation.x = PI / 2; m.scale.set(0.3, 0.3, H); return this.fx.add(m, 560, (k) => { const s = lerp(0.12, b.r * 1.1 + 0.15, ease.out(min(1, k * 2.5))); m.scale.set(s, s, H); m.material.uniforms.uAlpha.value = 0.6 * (1 - smooth(0.4, 1, k)); }, { mats: [m.material] }); }
  /** Body → light → point. Leaves the body hidden at its normal scale. */
  async drawIn(b, to, ms = 520) {
    const fx = this.fx, m = b.mul; b.flash(LIGHT, 1e5, 1); b._flash?.cancel?.(); await tween(170, (k) => b.mat.setFlash(k, LIGHT)); const c = b.centre(V()), hs = b.h; const g = typeof to === 'function' ? to : (v) => v.copy(to); fx.swarm('spark', { n: 26, lit: 1, ms: ms + 240, color: ['#FFD98A', '#FFF3C2', '#FFB627'] }, (q, i, r) => { q.a = r() * PI * 2; q.b = r(); q.c = (0.3 + r() * 0.7) * hs * 0.55; q.delay = r() * ms * 0.5; q.ms = ms * 0.62; q.s = 0.05 + hs * 0.05; q.x = c.x; q.y = c.y; q.z = c.z; }, (q, k) => { g(_b); const e = k * k, rr = q.c * (1 - e); q.x = lerp(c.x, _b.x, e) + cos(q.a + k * 5) * rr; q.z = lerp(c.z, _b.z, e) + sin(q.a + k * 5) * rr; q.y = lerp(c.y, _b.y, e) + (q.b - 0.5) * rr * 1.6; });
    const p0 = b.off.clone(); const at = b.at(0, V()); await tween(ms, (k, t) => { g(_b); const e = ease.in(t); b.scaleTo(m * max(0.012, 1 - e)); b.off.x = p0.x + (_b.x - at.x) * e; b.off.z = p0.z + (_b.z - at.z) * e; b.off.y = p0.y + max(0, _b.y - at.y - b.h * 0.5) * e; b.mat.setDissolve(smooth(0.45, 1, t) * 0.7); }, 'linear'); b.visible = false; b.scaleTo(m); b.off.set(0, 0, 0); b.mat.setDissolve(0); b.mat.setFlash(0);
  }
  async recall(person, b, { id = 'orb_copper' } = {}) {
    if (!b?.visible) return; const orb = this.make(id, HELD); const hold = this.stage.tick(() => { this.hand(person, orb.root.position); orb.root.position.y += 0.1; }); if (person) { person.face(b); person.play('point', 1.0); } sfx('orb_open', { pitch: 0.85 }); await wait(200); orb.root.rotation.y = person ? person.yawT : 0; tween(140, (k) => orb.open(k)); this.fx.tube((v) => v.copy(orb.root.position), (v) => b.centre(v), { type: AMBER, r: 0.05 + b.h * 0.02, ms: 640, fire: 0.18 }); await wait(120); await this.drawIn(b, (v) => v.copy(orb.root.position), 420); orb.open(0); orb.glow(1.9); sfx('orb_click', { vol: 0.6 }); await wait(130); hold(); this.drop(orb);
  }
  /** The whole catching sequence. Resolves once the outcome has been shown. */
  async capture(person, foe, { id = 'orb_copper', wobbles = 0, caught = false, big = false } = {}) {
    const { stage, fx, cam } = this; const R = orbRadius(foe.h) * (big ? 1.1 : 1), orb = this.make(id, R); const top = foe.at(1, V()); top.y += 0.35 + R; const side = stage.rt, back = _a.copy(stage.f).multiplyScalar(-1); const above = top.clone().addScaledVector(back, foe.r * 0.5 + 0.1);
    if (person) { const s = cam.first([-0.12, -0.3, -0.5].map((el) => () => cam.solve([{ body: person, x: -0.42, y: -0.05, hh: 1.15 }, { body: foe, x: 0.36, y: 0.06, hh: clamp(0.5 * (foe.h / 1.2) ** 0.3, 0.34, 1.2) }], { el, fov: 44 }))); if (s) { s.push = 0.1; cam.cut(s); } }
    const lob = this.lob(person, orb, above, { ms: 640, h: 1.5 + foe.h * 0.35, spin: 4 }); await wait(700); const s2 = cam.hero(foe, { hh: 0.66, az: 0.75, el: 0.16, y: -0.14 }); if (s2) { s2.push = 0.07; cam.cut(s2); } await lob; sfx('hit_weak', { vol: 0.5 }); foe.play('hit', 0.4);
    orb.root.rotation.y = Math.atan2(-stage.f.x, -stage.f.z); await tween(130, (k) => { orb.root.position.y = above.y + 0.3 * k; }, 'out'); tween(170, (k) => orb.open(k), 'outBack'); orb.glow(2.6); sfx('orb_open'); fx.flare(orb.root.position, { size: R * 7, type: AMBER, ms: 500 }); await wait(140); await this.drawIn(foe, (v) => v.copy(orb.root.position), 560); await tween(110, (k) => orb.open(1 - k), 'in'); sfx('orb_click', { vol: 0.5, pitch: 0.8 }); fx.ring(orb.root.position, { type: AMBER, r0: R, r1: R * 5, ms: 300 });
    // drop, two bounces, settle
    const land = V().copy(foe.home); land.y = stage.floor(land.x, land.z) + R * 1.1; const y0 = orb.root.position.y, p0 = orb.root.position.clone(), turf = land.y - R * 1.1; const shade = stage.tick(() => orb.ground(turf)); const mood = (v) => G.engine.post?.set?.({ vignette: 0.75 * v, saturation: 1 - 0.18 * v }); tween(600, mood); const view = (d, el, az) => cam.spot(land, d, Math.atan2(-stage.f.x, -stage.f.z) + az, el, 32); cam.cut(Object.assign(view(R * 13, 0.16, -0.5), { push: 0.05 })); const drop = 160 + Math.sqrt(max(0.1, y0 - land.y)) * 190;
    await tween(drop, (k, t) => { orb.root.position.lerpVectors(p0, land, t); orb.root.position.y = lerp(y0, land.y, t * t); orb.tilt.rotation.z = t * 2; }, 'linear'); for (const [h, ms] of [[R * 3.2, 300], [R * 1.2, 200]]) { sfx('land', { vol: 0.7, pitch: 1.6 }); _a.copy(land).setY(land.y - R); fx.dust(_a, R * 1.4, 7); const z0 = orb.tilt.rotation.z; await tween(ms, (k, t) => { orb.root.position.y = land.y + sin(PI * t) * h; orb.tilt.rotation.z = lerp(z0, z0 > 1 ? PI * 2 * 0.98 : PI * 2, t); }, 'linear'); } orb.tilt.rotation.set(0, 0, 0); sfx('land', { vol: 0.4, pitch: 1.8 }); orb.glow(1.0);
    G.audio?.crowd?.(0.25); orb.root.position.y = land.y; const n = caught ? 3 : clamp(wobbles, 0, 3); await wait(340);
    for (let i = 0; i < n; i++) { const s = view(R * (12 - i * 2.1), 0.14 - i * 0.02, -0.5 + i * 0.32); s.push = 0.1; if (i) cam.glide(s, 340); else cam.glide(s, 300); const d = i % 2 ? 1 : -1; sfx('orb_wobble', { pitch: 1 + i * 0.09 }); orb.glow(1.9); await tween(520, (k, t) => { const a = sin(t * PI * 3) * (1 - t) ** 1.3; orb.tilt.rotation.z = d * a * 0.62; orb.tilt.position.x = d * a * 0.42; orb.glow(1 + 0.9 * sin(PI * t)); }, 'linear'); orb.tilt.rotation.z = orb.tilt.position.x = 0; await wait(310 + i * 90); }
    if (caught) {
      tween(260, (k) => mood(1 - k)); cam.glide(Object.assign(view(R * 7.6, 0.2, 0.3), { push: 0.03 }), 220); sfx('orb_click'); orb.glow(3); tween(500, (k) => orb.glow(3 - 1.7 * k)); tween(260, (k, t) => { orb.root.scale.setScalar(R * (1 + 0.14 * sin(PI * t))); }); fx.ring(land, { type: AMBER, r0: R, r1: R * 7, ms: 420 }); fx.ring(land, { type: AMBER, r0: R, r1: R * 9, ms: 560, delay: 110 }); fx.star(land, { size: R * 2.9, type: AMBER, spikes: 5, ms: 380, push: -R * 1.6, rot: PI / 2 });
      fx.swarm('star', { n: 9, lit: 1, ms: 1100, color: ['#FFD15A', '#FFF1B8', '#FFB627'], g: 5.5, drag: 0.6 }, (q, i, r) => { const a = i / 9 * PI * 2; q.x = land.x; q.y = land.y + R; q.z = land.z; q.vx = cos(a) * (1.4 + R * 3); q.vz = sin(a) * (1.4 + R * 3); q.vy = 2.6 + R * 6 + r() * 0.8; q.s = R * 1.1; q.wz = 5; q.wy = 4; q.ms = 900; }); G.fx?.burst?.('captureStars', land, { scale: max(0.6, R * 4) }); G.audio?.sting?.('capture'); G.audio?.crowd?.(0.7); await wait(950); return true;
    }
    // break-out
    tween(200, (k) => mood(1 - k)); shade(); orb.blob.visible = false; sfx('escape'); cam.shake(0.3, 260); cam.cut(Object.assign(cam.hero(foe, { hh: 0.7, az: 0.6, el: 0.12 }) ?? view(R * 10, 0.2, 0), { push: 0.05 })); orb.glow(3); tween(90, (k) => orb.open(k)); fx.star(land, { size: foe.h * 0.8 + 0.4, type: AMBER, ms: 300, spikes: 13 }); fx.scatter(land, AMBER, { n: 14, speed: 4, size: 0.1 }); const o0 = orb.root.position.clone(); tween(520, (k, t) => { orb.root.position.copy(o0).addScaledVector(side, 1.6 * t); orb.root.position.y = o0.y + sin(PI * t) * 1.1; orb.tilt.rotation.z = -t * 9; orb.setR(R * (1 - smooth(0.7, 1, t))); }, 'linear').then(() => this.drop(orb)); await this.appear(foe, { ms: 340, cry: true }); await foe.play('roar', 0.9); return false;
  }
}
