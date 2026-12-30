// The fighting ground: where everybody stands, and the Body wrapper that moves, scales and tints each actor on it.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle } from '../core/math.js';
import { tween } from '../core/tween.js';
import { createCreature, createHuman } from '../actors/actor.js';
import { CREATURES } from '../data/creatures.js';
const V = () => new THREE.Vector3();
const _a = V(), _b = V();
const GIANT_MIN = 9, GIANT_MAX = 14;
/** Height in metres a species reaches under the Surge. */
export const giantHeight = (h) => clamp(8.6 + h * 1.7, GIANT_MIN, GIANT_MAX);

/** Link an actor's shaders off the main thread before it is ever drawn, so nobody arrives with a stutter. */
async function prepare(actor) {
  const E = G.engine, r = E?.renderer; if (!r?.compileAsync) return actor; const was = r.getRenderTarget(); let job = null; try { if (E.post?.rt) r.setRenderTarget(E.post.rt); job = r.compileAsync(actor.root, E.camera, E.scene); } catch (e) { console.info('[battle] prepare', e.message); } finally { r.setRenderTarget(was); }
  if (job) await Promise.race([job.catch(() => {}), new Promise((ok) => setTimeout(ok, 1200))]); return actor;
}
const SHAPES = new Map(); const DIRS = []; for (const y of [-1, -0.35, 0.35, 1]) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; DIRS.push([Math.sin(a) * (1 - Math.abs(y) * 0.45), y, Math.cos(a) * (1 - Math.abs(y) * 0.45)]); } DIRS.push([0, 1, 0], [0, -1, 0]);
/** The outermost points of a species as it stands (ears, horns, tail and all), read once from the skin, plus where its face is. The camera frames these, not a guess from the height. */
function shapeOf(actor) {
  const key = actor.kind + ':' + actor.id; let s = SHAPES.get(key); if (s) return s; const v = V(), all = [], inv = new THREE.Matrix4(); for (let i = 0; i < 3; i++) actor.update(1 / 60); actor.root.updateWorldMatrix(true, true); inv.copy(actor.root.matrixWorld).invert();
  actor.model.traverse((o) => { if (!o.isMesh || o.name === 'outline') return; o.skeleton?.update(); const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 420)); for (let i = 0; i < n; i += st) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv); all.push(v.x, v.y, v.z); } });
  const pick = new Set(); for (const [x, y, z] of DIRS) { let b = -1e9, k = 0; for (let i = 0; i < all.length; i += 3) { const d = all[i] * x + all[i + 1] * y + all[i + 2] * z; if (d > b) { b = d; k = i; } } pick.add(k); } const pts = []; for (const k of pick) pts.push(all[k], Math.max(0, all[k + 1]), all[k + 2]);
  const b = actor.anim.b, face = V(), e = [b.eyeL, b.eyeR].filter(Boolean); if (e.length) { for (const o of e) face.add(o.getWorldPosition(v).applyMatrix4(inv)); face.divideScalar(e.length); } else face.set(0, actor.height * 0.8, actor.radius * 0.6); s = { pts: new Float32Array(pts), few: new Float32Array(pts.filter((_, i) => Math.floor(i / 3) % 2 === 0)), face: [face.x, face.y, face.z], mask: faceMask(actor) }; SHAPES.set(key, s); return s;
}
/** A ball round eyes and muzzle in the skin's own rest space: [x, y, z, radius]. */
function faceMask(actor) {
  let eyes = null; const skins = []; actor.model.traverse((o) => { if (!o.isMesh || o.name === 'outline') return; const n = o.material.name ?? ''; if (n.startsWith('eye')) { o.geometry.computeBoundingBox(); eyes = (eyes ?? new THREE.Box3().makeEmpty()).union(o.geometry.boundingBox); } else if (n.startsWith('skin')) skins.push(o.geometry.attributes.position); }); if (!eyes) return [0, 0, 0, 0]; const e = eyes.getCenter(V()), s = eyes.getSize(V()).multiplyScalar(0.5), m = e.clone(); m.z = eyes.max.z;
  for (const p of skins) for (let i = 0; i < p.count; i += 2) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (Math.abs(x - e.x) < s.x * 0.8 && y > e.y - s.y * 3.4 && y < e.y + s.y && z > m.z) m.set(x, y, z); } const c = e.clone().lerp(m, 0.45); return [c.x, c.y, c.z, Math.max(s.x * 1.3, e.distanceTo(m) * 0.62 + s.y * 1.1)];
}
/**
 * Fighters wear the house shader with two additions that only show under the Surge: chalk lines stop short of eyes and muzzle, and a warm key from the lens side
 * lifts whatever the claret sky leaves muddy, so cream stays cream. Done in the material, not with a lamp: one more light would rebuild every shader in the scene.
 */
export function dress(actor) {
  const mask = { value: new THREE.Vector4(...faceMask(actor)) }; for (const m of actor.mat.mats) {
    if (!m.isMeshToonMaterial || m.userData.dressed) continue; m.userData.dressed = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uFaceMask = mask; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uFaceMask;\nvoid main() {').replace(/fk_knot\(([^;]*?)\) \* uSurge;/, 'fk_knot($1) * uSurge * smoothstep(0.88, 1.16, length(vObj - uFaceMask.xyz) / max(uFaceMask.w, 0.001));')
      .replace('outgoingLight = mix(outgoingLight, uFlashColor, uFlash);', 'if (uSurge > 0.001) { float fkK = dot(normal, vec3(-0.42, 0.50, 0.757)); vec3 fkW = diffuseColor.rgb * vec3(1.0, 0.95, 0.88) * (0.40 + 0.34 * smoothstep(0.30, 0.36, fkK)); outgoingLight = mix(outgoingLight, max(outgoingLight, fkW), uSurge); }\noutgoingLight = mix(outgoingLight, uFlashColor, uFlash);'); };
    m.customProgramCacheKey = () => key + '|fighter';
  } return actor;
}
/** One actor on the stage: feet position + offset + scale, always standing on the arena floor. */
export class Body {
  constructor(stage, actor, { side = 'me', f = null, H = null } = {}) {
    this.shape = shapeOf(actor); this.stance = 0; this.stanceT = 0; this.cut = false;   // stance: turned a little towards the lens while waiting; cut: off camera because it would stand in the way
    this.stage = stage; this.actor = actor; this.side = side; this.f = f; this.id = actor.id; this.human = actor.kind === 'human';
    const want = H ?? actor.height; this.base = want / actor.height; this.H = want; this.R = Math.min(actor.radius * this.base, want * 0.75); this.mul = 1; this.squash = 1;
    this.pos = V(); this.home = V(); this.off = V(); this.yaw = 0; this.yawT = 0; this.turn = 9; this.giant = false; this.down = false; this.present = true; this.lookT = null; this.auras = [];
    this._flash = null; this._mv = null; this._scaled = -1; stage.group.add(actor.root); this.apply();
  }
  get h() { return this.H * this.mul; }
  get r() { return this.R * this.mul; }
  get anim() { return this.actor.anim; }
  get mat() { return this.actor.mat; }
  set visible(v) { this.present = v; this.actor.root.visible = v && !this.cut; }
  /** Taken out of the picture (not out of the fight) while it would hide somebody. */
  hide(v) { if (v !== this.cut) { this.cut = v; this.actor.root.visible = this.present && !v; } }
  get visible() { return this.present; }
  place(p, yaw) { this._mv?.cancel?.(); this.pos.copy(p); this.home.copy(p); this.off.set(0, 0, 0); if (yaw != null) this.yaw = this.yawT = yaw; this.apply(); return this; }
  face(p) { const q = p.pos ?? p; this.yawT = Math.atan2(q.x - this.pos.x, q.z - this.pos.z); return this; }
  scaleTo(m) { this.mul = m; this.apply(); }
  forward(out) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  /** Metres the feet are from where they belong. */
  get astray() { return Math.hypot(this.pos.x + this.off.x - this.home.x, this.pos.z + this.off.z - this.home.z); }
  /** Middle of the body; k = 0 feet .. 1 crown. */
  at(k, out) { const x = this.pos.x + this.off.x, z = this.pos.z + this.off.z; return out.set(x, this.stage.floor(x, z) + this.off.y + this.h * k, z); }
  centre(out) { return this.at(0.5, out); }
  /** Where breath, beams and spells leave from. */
  muzzle(out) { this.actor.headPos(out); const lo = this.at(0.3, _a).y, hi = this.at(0.95, _a).y; out.y = clamp(out.y, lo, hi); this.forward(_a); return out.addScaledVector(_a, this.r * 0.55 + this.h * 0.08); }
  play(name, dur) { return this.actor.play(name, dur); }
  apply() {
    const a = this.actor, x = this.pos.x + this.off.x, z = this.pos.z + this.off.z, s = this.base * this.mul;
    a.root.position.set(x, this.stage.floor(x, z) + this.off.y, z); a.root.rotation.y = this.yaw + this.stance;
    if (this._scaled !== s) { this._scaled = s; a.setScale(s); }
    a.body.scale.set(s * (2 - this.squash), s * this.squash, s * (2 - this.squash));
    if (a.blob) { a.blob.position.y = 0.03 + Math.min(0.06, s * 0.01) - this.off.y; a.blob.material.opacity = clamp(1 - this.off.y / (this.h * 2.5 + 0.4), 0.15, 1); }
  }
  update(dt) {
    this.yaw = dampAngle(this.yaw, this.yawT, this.turn, dt); this.stance = damp(this.stance, this.stanceT, this.stanceT ? 4 : 10, dt);
    if (this.lookT && this.anim) { this.lookT.at(0.75, _a); this.at(0.8, _b); const dx = _a.x - _b.x, dz = _a.z - _b.z; let y = Math.atan2(dx, dz) - this.yaw - this.stance; y = Math.atan2(Math.sin(y), Math.cos(y)); y *= 1 - 0.45 * Math.min(1, Math.abs(this.stance)); this.anim.lookAt(clamp(y, -0.7, 0.7), clamp(-Math.atan2(_a.y - _b.y, Math.hypot(dx, dz)), -0.45, 0.4)); }
    this.apply(); if (this.present) this.actor.update(dt * (this.giant ? 0.62 : 1));   // giants move with weight
  }
  /** Glide the feet to p; hop is the height of the arc in metres. */
  moveTo(p, ms, { hop = 0, e = 'inOut', speed = 0 } = {}) {
    this._mv?.cancel?.(); const x0 = this.pos.x + this.off.x, z0 = this.pos.z + this.off.z, x1 = p.x, z1 = p.z, y0 = this.off.y; this.pos.set(x0, 0, z0); this.off.set(0, y0, 0); if (speed) this.anim.setSpeed(speed);
    return this._mv = tween(ms, (k, raw) => { this.pos.x = x0 + (x1 - x0) * k; this.pos.z = z0 + (z1 - z0) * k; this.off.y = y0 * (1 - k) + Math.sin(Math.PI * raw) * hop; if (raw >= 1 && speed) this.anim.setSpeed(0); }, e);
  }
  flash(color = '#ffffff', ms = 220, peak = 1) { this._flash?.cancel?.(); this.mat.setFlash(peak, color); return (this._flash = tween(ms, (k) => this.mat.setFlash(peak * (1 - k)), 'out')); }
  dispose() { for (const a of this.auras) a.stop?.(); this.auras.length = 0; this.actor.root.traverse((o) => { if (o.isMesh && o.name !== 'outline') { for (const m of [o.material].flat()) m?.dispose?.(); if (o.isSkinnedMesh) o.skeleton?.dispose?.(); } }); this.actor.blob?.geometry.dispose(); this.actor.dispose(); }
}

export class Stage {
  constructor() { this.group = new THREE.Group(); this.group.name = 'battle'; this.arena = null; this.bodies = new Set(); this.me = null; this.foe = null; this.allies = []; this.trainer = null; this.rival = null; this.allyPeople = []; this.raid = false; this.sep = 5; this.f = V(); this.rt = V(); this.y0 = 0; this.tickers = new Set(); }
  open(arena, { raid = false } = {}) {
    this.arena = arena; this.raid = raid; this.yaw = arena.yaw ?? 0; this.c = arena.center.clone(); this.f.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.rt.set(-this.f.z, 0, this.f.x);
    this.y0 = this.floor(this.c.x, this.c.z); G.engine.scene.add(this.group);
  }
  floor(x, z) { const y = this.arena?.floor ? this.arena.floor(x, z) : G.world?.heightAt?.(x, z); return Number.isFinite(y) ? y : (this.y0 ?? 0); }
  /** Stage coordinates (x to our right, z towards the foe) → world. */
  at(x, z, out = V(), up = 0) { out.copy(this.c).addScaledVector(this.rt, x).addScaledVector(this.f, z); out.y = this.floor(out.x, out.z) + up; return out; }
  local(p, out) { const dx = p.x - this.c.x, dz = p.z - this.c.z; return out.set(dx * this.rt.x + dz * this.rt.z, p.y - this.y0, dx * this.f.x + dz * this.f.z); }
  /** Gap between the two fighters for their current sizes. */
  measure(hm = this.me?.h ?? 1, hf = this.foe?.h ?? 1, rm = this.me?.r ?? 0.4, rf = this.foe?.r ?? 0.4) {
    const big = Math.max(hm, hf), room = this.arena?.kind === 'field' || !this.arena?.kind ? 15 : 24;
    this.sep = clamp(1.75 + rm + rf + Math.min(big, 5) * 0.95 + Math.max(0, big - 5) * (Math.min(hm, hf) > 5 ? 0.3 : 0.68) + Math.min(hm, hf, 5) * 0.45, 2.6, room); return this.sep;
  }
  spot(side, out = V()) { const s = this.sep / 2; return this.at(0, side === 'me' ? -s : s, out); }
  personSpot(side, out = V()) {
    const s = this.sep / 2;
    if (side === 'me') { const r = this.me?.r ?? 0.5; return this.at(-(0.95 + Math.min(r, 4) * 0.7), -s - 2.85 - Math.min(r, 4) * 0.8, out); }
    const r = this.foe?.r ?? 0.5; return this.at(-(1.35 + Math.min(r, 4) * 0.95), s + 3.4 + Math.min(r, 3.4) * 0.5, out);   // both wardens keep to the far side, clear of the lens
  }
  /** Raid allies: i = 0..2. Against a giant they stand well forward on both sides, small and whole in the picture; round a tired one they step right back. */
  allySpot(i, person, out = V()) {
    const boss = this.sep / 2, big = (this.foe?.h ?? 9) > 5, a = (big ? [-0.6, 0.6, 0.9] : [-1.35, 1.45, 2.0])[i] ?? 0, d = (big ? this.sep * [0.74, 0.7, 0.86][i] : Math.max(4.4, this.sep * 0.9)) + (person ? 1.7 : 0), k = person ? (big ? 0.12 : 0.2) * Math.sign(a) : 0; return this.at(Math.sin(a + k) * d, boss - Math.cos(a + k) * d, out);
  }
  add(b) { this.bodies.add(b); return b; }
  remove(b) { if (!b) return; this.bodies.delete(b); b.dispose(); for (const k of ['me', 'foe', 'trainer', 'rival']) if (this[k] === b) this[k] = null; }
  async creature(side, f, scale = 1) { const a = await prepare(dress(await createCreature(f.id, { gilded: !!f.gilded }))); const sp = CREATURES[f.id]; return this.add(new Body(this, a, { side, f, H: (sp?.height ?? a.height) * scale })); }
  async human(side, id) { const a = await prepare(await createHuman(id)); return this.add(new Body(this, a, { side })); }
  /** Per-frame helpers with a life of their own: fn(dt) → false to stop. */
  tick(fn) { this.tickers.add(fn); return () => this.tickers.delete(fn); }
  update(dt) { for (const b of this.bodies) b.update(dt); for (const f of this.tickers) if (f(dt) === false) this.tickers.delete(f); }
  /** Bodies slide apart or together to suit new sizes. */
  settle(ms = 500) {
    this.measure(); const jobs = []; const go = (b, p) => { if (!b) return; b.home.copy(p); if (ms) jobs.push(b.moveTo(p, ms)); else b.place(p, b.yaw); };
    go(this.me, this.spot('me')); go(this.foe, this.spot('foe')); go(this.trainer, this.personSpot('me')); go(this.rival, this.personSpot('foe'));
    if (this.raid) this.allies.forEach((a, i) => { go(a, this.allySpot(i, false)); go(this.allyPeople[i], this.allySpot(i, true)); });
    return Promise.all(jobs).then(() => this.faceOff());
  }
  /** Waiting for orders: both fighters open their shoulders to the lens, so ours shows an eye and a cheek instead of its back. */
  stance(on) { const { me, foe } = this; if (me) me.stanceT = on ? -(me.h > 5 ? 0.5 : 0.78) : 0; if (foe) foe.stanceT = on ? (foe.h > 5 ? 0.6 : 0.4) : 0; }
  faceOff() { const { me, foe } = this; if (me && foe) { me.face(foe); foe.face(me); me.lookT = foe; foe.lookT = me; } if (foe) { this.trainer?.face(foe); for (const a of [...this.allies, ...this.allyPeople]) if (a) { a.face(foe); a.lookT = foe; } } if (me) this.rival?.face(me); }
  dispose() { for (const b of [...this.bodies]) this.remove(b); this.tickers.clear(); this.group.removeFromParent(); this.group.clear(); try { this.arena?.release?.(); } catch (e) { console.error('[battle] arena release', e); } this.arena = null; }
}
