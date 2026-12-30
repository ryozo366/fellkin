// The Warden on foot, on the bike and on the raft. Logic runs on `pos`/`vel`; present() turns it into a believable body.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, wrapAngle, lerp, smooth } from '../core/math.js';
import { createHuman } from './actor.js';
import { Bike, Streaks, Wake, SADDLE, ik2, worldAim } from './bike.js';
import { toVec } from './camera.js';
import { disposeActor } from './npcs.js';
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math; const V = () => new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0);
export const WALK = 3.2, SPRINT = 6.4, BIKE = 13, RAFT = 8.5;
const RADIUS = 0.32, GRAV = 15, JUMP_V = 4.35, FLOAT_DEPTH = 0.32;
const DUST = { path: ['dust', '#E6CFA6'], sand: ['dust', '#EBDCB4'], stone: ['dust', '#D8D2C6'], snow: ['snow', '#FFFFFF'], water: ['splash', '#DFF3FA'], grass: ['leaf', '#8CC152'], wood: ['dust', '#D9C6A4'] };
const KNEE = new THREE.Vector3(0, 0.05, 1), ELBOW_L = new THREE.Vector3(0.75, -0.75, -0.35), ELBOW_R = new THREE.Vector3(-0.75, -0.75, -0.35);
// How fast the planted boot really travels backwards at animator speeds 0, 0.4, 0.8 … (measured on the human rig, see tests/harness/actors.html).
const STANCE = [0.01, 0.44, 1.04, 1.99, 2.25, 2.37, 2.54, 2.66, 2.80, 3.08, 3.88, 4.74, 5.62, 6.56, 7.48, 8.31, 8.91, 9.26];
/** Drives a human animator so boots grip: picks a lively pose for ground speed v, then trims the cadence to match. Call just before update(dt). */
export function gait(anim, v, dt) {
  if (v < 0.05) { anim.setSpeed(0); return; } const a = v < 3.2 ? v * 1.34 : 4.3 + (min(v, 7) - 3.2) * 0.53; anim.setSpeed(a); const i = min(15, Math.floor(a / 0.4)), V = lerp(STANCE[i], STANCE[i + 1], a / 0.4 - i);
  anim.phase = (anim.phase - dt * (1.15 + a * 0.235) * (1 - clamp(v / V, 0.5, 1.15)) + 1) % 1;
}

export class Player {
  constructor() {
    this.pos = V(); this.vel = V(); this.yaw = PI; this.speed = 0; this.state = 'foot'; this.actor = null; this.look = null; this.riding = false; this.afloat = false; this.frozen = 0; this.space = 'overworld';
    this.floorY = 0; this.vy = 0; this.air = false; this.visY = 0; this.omega = 0; this.lean = 0; this.pitch = 0; this.acc = 0; this.steer = 0; this.drive = 0; this.mount = 0; this.surface = 'grass'; this.inGrass = false; this.normal = new THREE.Vector3(0, 1, 0);
    this.hop = null; this.walk = null; this.faceT = null; this.jumpBuf = 0; this.coyote = 0; this.idle = 0; this.stuckT = 0; this.safeT = 0; this.safe = []; this.travel = 0; this.trail = 0; this.hidden = false; this.look3 = null; this.lookScan = 0; this.waved = false; this.ikW = 0; this.footW = 0; this.pelvis = 0; this.skid = 0; this.squash = 0; this.fall = 0; this.wasRiding = false; this.token = 0; this.climb = 0; this.turnV = 0;
    this._a = V(); this._b = V(); this._c = V(); this._n = V(); this._next = V(); this._q = new THREE.Quaternion(); this._q2 = new THREE.Quaternion(); this._e = new THREE.Euler(); this._opt = { water: false };
  }
  async init() {
    const s = G.state?.player ?? { look: 'wren', x: 24, z: 346, yaw: 0 }; const scene = G.engine.scene; this.bike = new Bike(); this.streaks = new Streaks(); this.wake = new Wake(); scene.add(this.bike.root, this.streaks.mesh, this.wake.mesh);
    await this.setLook(s.look ?? 'wren'); this.teleport(s.x ?? 0, s.z ?? 0, s.yaw ?? 0); const I = G.input, B = G.bus;
    I.on('world', 'jump', (rep) => { if (!rep) this.jumpBuf = 0.14; });
    I.on('world', 'interact', (rep) => { if (!rep && this.canAct() && !this.air) G.world?.tryInteract?.(); });
    I.on('world', 'bike', (rep) => { if (!rep) this.toggleBike(); });
    B.on('beforeSave', (st) => { const p = st?.player; if (!p) return; p.x = +this.pos.x.toFixed(2); p.z = +this.pos.z.toFixed(2); p.yaw = +this.yaw.toFixed(3); p.space = typeof G.world?.space === 'string' ? G.world.space : p.space; p.riding = this.riding; if (this.look) p.look = this.look; });
    B.on('space', () => { this.wasRiding = false; if (!this.canRide()) this.dismount(true); this.safe.length = 0; });
    B.on('mode', ({ mode, prev }) => { // battles stage their own cast, so ours steps out of shot and comes back exactly as it was
      if (mode === 'battle') { this.unface(); this.wasRiding = this.riding; this.dismount(true); this.vel.set(0, 0, 0); this.speed = 0; this.setHidden(true); this.wake.update(1, this.pos, 0, 0, false); }
      else if (prev === 'battle') { this.setHidden(false); this.actor?.anim.reset(); this.actor?.anim.setPose(null); this.sync(); if (this.wasRiding && this.canRide()) { this.mountUp(true); if (this.canRaft() && this.wet(this.pos.x, this.pos.z)) { this.afloat = true; this.state = 'raft'; this.bike.raft(true, true); } } this.wasRiding = false; } });
  }

  // ---------- public ----------
  async setLook(look) {
    if (look === this.look && this.actor) return this.actor; const t = ++this.token; const a = await createHuman(look); if (t !== this.token) { disposeActor(a); return this.actor; }
    const old = this.actor; this.actor = a; this.look = look; if (G.state?.player) G.state.player.look = look; G.engine.scene.add(a.root); a.anim.onStep = (run) => this.step(run); a.root.rotation.order = 'YXZ'; disposeActor(old);
    this.headH = a.height; this.sync(); this.setHidden(this.hidden); return a;
  }
  teleport(x, z, yaw = this.yaw) {
    const far = hypot(x - this.pos.x, z - this.pos.z) > 3; this.endWalk(true); this.hop = null; this.air = false; this.vy = 0; this.vel.set(0, 0, 0); this.speed = 0; this.unface(); this.yaw = yaw; this.pos.set(x, this.ground(x, z), z); this.space = G.world?.space ?? 'overworld'; this._opt.water = this.canRaft(); G.world?.collide?.(this.pos, RADIUS, this._opt); x = this.pos.x; z = this.pos.z; this.pos.y = this.ground(x, z);   // never land inside a cart or a wall
    const wet = this.depth(x, z) > FLOAT_DEPTH + 0.1; if (this.riding || wet) { if (this.canRide() && (!wet || this.canRaft())) { if (!this.riding) this.mountUp(true); this.afloat = wet; this.bike.raft(wet, true); this.state = wet ? 'raft' : 'bike'; } else { this.dismount(true); if (wet) this.unstick(); } } else this.state = 'foot';
    if (this.afloat) this.pos.y = 0; this.floorY = this.pos.y; if (far) this.safe.length = 0; this.sync(); this.actor && (this.actor.anim.first = true); G.camera?.snap?.(yaw); G.roamers?.onTeleport?.();
  }
  freeze() { this.frozen++; } unfreeze() { this.frozen = max(0, this.frozen - 1); }
  canAct() { return G.mode === 'world' && !this.frozen && !this.hop && !this.walk && G.camera?.mode !== 'free'; }
  /** Walks in a straight line, round small obstacles; resolves true on arrival, false if replaced. Never strands a cutscene. */
  walkTo(x, z, { run = false, speed = 0 } = {}) { this.endWalk(false); if (this.riding) this.dismount(); return new Promise((res) => { const d = hypot(x - this.pos.x, z - this.pos.z), v = speed || (run ? 5.4 : 2.7); this.walk = { x, z, v, res, t: 0, max: d / v * 1.6 + 1.2, best: d, stall: 0 }; this.unface(); this.state = 'scripted'; }); }
  endWalk(ok) { const w = this.walk; if (!w) return; this.walk = null; this.state = this.riding ? (this.afloat ? 'raft' : 'bike') : 'foot'; w.res(ok); }
  /** Turn towards a point, actor, npc or yaw. Resolves once turned. */
  face(t) { if (t == null) return Promise.resolve(); this.faceT = typeof t === 'number' ? t : (toVec(t, this._a), atan2(this._a.x - this.pos.x, this._a.z - this.pos.z)); return new Promise((r) => { this._faceR?.(); this._faceR = r; }); }
  unface() { this.faceT = null; this._faceR?.(); this._faceR = null; }
  setHidden(h) { this.hidden = h; if (this.actor) this.actor.root.visible = !h; if (h) { this.streaks.mesh.visible = false; this.wake.mesh.visible = false; } }
  get flags() { return G.state?.flags ?? {}; }
  canRide() { const s = G.world?.space; return !!this.flags.bike && (typeof s !== 'string' || s === 'overworld'); }
  canRaft() { return !!this.flags.raft; }
  toggleBike() {
    if (!this.canAct() || this.air) return; if (this.riding) { if (this.afloat) { G.ui?.toast?.('Reach the bank first', { icon: 'run' }); G.audio?.sfx?.('ui_error'); return; } this.dismount(); return; }
    if (!this.canRide()) { if (this.flags.bike) { G.ui?.toast?.('No cycling indoors', { icon: 'run' }); G.audio?.sfx?.('ui_error'); } return; } this.mountUp();
  }
  mountUp(instant = false) { if (this.riding) return; this.riding = true; this.state = 'bike'; this.afloat = false; this.mount = instant ? 1 : 0; this.steer = 0; this.drive = 0; this.bike.show(true, instant); this.bike.raft(false, true); this.heading(); if (!instant) { this.bike.ring(); G.audio?.sfx?.('bike_bell'); this.puff(6, 0.7); } }
  dismount(instant = false) { if (!this.riding) return; this.riding = false; this.afloat = false; if (this.state !== 'scripted') this.state = 'foot'; this.bike.show(false, instant); if (instant) { this.mount = 0; this.ikW = 0; } else { G.audio?.sfx?.('land', { vol: 0.5 }); this.puff(5, 0.6); const v = hypot(this.vel.x, this.vel.z); if (v > SPRINT) this.vel.multiplyScalar(SPRINT / v); } }
  heading() { this.speed = hypot(this.vel.x, this.vel.z); }

  // ---------- world queries, tolerant of anything missing ----------
  ground(x, z) { const h = G.world?.heightAt?.(x, z); return Number.isFinite(h) ? h : 0; }
  depth(x, z) { const d = G.world?.waterDepth?.(x, z); return Number.isFinite(d) ? d : 0; }
  /** Deep enough to float, and not standing on a bridge above it. */
  wet(x, z) { return this.depth(x, z) > FLOAT_DEPTH && this.ground(x, z) < -0.12; }
  /** May we roll into water here? Only from a low bank, so bridges and quays keep their edges. */
  launch() { return this.afloat || (this.riding && this.canRaft() && this.pos.y < 0.6); }
  /** One guarded move; returns true if something was hit. May start a ledge hop. */
  advance(dx, dz) {
    const n = this._next.set(this.pos.x + dx, this.pos.y, this.pos.z + dz); this._opt.water = this.launch(); const r = G.world?.collide?.(n, this.riding ? RADIUS + 0.08 : RADIUS, this._opt); let hit = !!r?.hit;
    if (r?.ledge?.to && !this.air && !this.walk) { const t = r.ledge.to, ox = t.x - this.pos.x, oz = t.z - this.pos.z; if (ox * dx + oz * dz > 0) { this.startHop(t); return true; } }
    if (!Number.isFinite(n.x) || !Number.isFinite(n.z)) return true; if (G.npcs?.pushOut?.(n, RADIUS)) hit = true;
    if ((G.world?.space ?? 'overworld') === 'overworld' || G.world?.missing) { n.x = clamp(n.x, -300, 300); n.z = clamp(n.z, -400, 400); }
    const g = this.ground(n.x, n.z), g0 = this.air ? this.pos.y : this.ground(this.pos.x, this.pos.z), run = hypot(n.x - this.pos.x, n.z - this.pos.z); // cliffs the collider set does not cover
    if (g - g0 > 0.42 + run * 1.5 || (run > 1e-4 && !this.afloat && (g - g0) / run > 1.75 && g > g0 + 0.02)) { const sx = this.pos.x + (n.x - this.pos.x) * 0, gx = this.ground(n.x, this.pos.z) - g0, gz = this.ground(this.pos.x, n.z) - g0; if (abs(n.x - this.pos.x) > 1e-4 && gx < abs(n.x - this.pos.x) * 1.4) n.z = this.pos.z; else if (abs(n.z - this.pos.z) > 1e-4 && gz < abs(n.z - this.pos.z) * 1.4) n.x = sx; else return true; hit = true; }
    this.pos.x = n.x; this.pos.z = n.z; return hit;
  }
  startHop(to) { const p = this.pos, d = hypot(to.x - p.x, to.z - p.z), y1 = Number.isFinite(to.y) ? to.y : this.ground(to.x, to.z), drop = max(0, p.y - y1); this.hop = { x0: p.x, y0: p.y, z0: p.z, x1: to.x, y1, z1: to.z, t: 0, T: clamp(0.34 + d * 0.05 + drop * 0.07, 0.4, 0.85), h: 0.42 + d * 0.06, speed: hypot(this.vel.x, this.vel.z) }; this.state = 'hop'; this.unface(); this.hopYaw = atan2(to.x - p.x, to.z - p.z); this.actor?.play('jump', this.hop.T); G.audio?.sfx?.('jump'); this.puff(4, 0.5); }
  /** True when no direction leads even a metre away, however the walls are slid along. */
  boxedIn() { this._opt.water = this.launch(); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, sx = sin(a) * 0.2, sz = cos(a) * 0.2, q = this._c.copy(this.pos); for (let k = 0; k < 9; k++) { q.x += sx; q.z += sz; G.world?.collide?.(q, RADIUS, this._opt); if (hypot(q.x - this.pos.x, q.z - this.pos.z) > 0.95) { if (abs(this.ground(q.x, q.z) - this.pos.y) < 1.4) return false; break; } } } return true; }
  /** Nearest open spot, else back to where we last stood freely. */
  unstick() {
    const p = this.pos, q = this._c; this.vel.set(0, 0, 0); this._opt.water = this.launch();
    const y0 = this.depth(p.x, p.z) > 0.1 ? max(p.y, 0.2) : p.y; for (let r = 0.5; r < 110; r += r < 3 ? 0.5 : r < 20 ? 1 : 4) for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + r, x = p.x + sin(a) * r, z = p.z + cos(a) * r; q.set(x, p.y, z); G.world?.collide?.(q, RADIUS + 0.12, this._opt); const g = this.ground(x, z); if (hypot(q.x - x, q.z - z) < 0.02 && abs(g - y0) < 1.6 && (this._opt.water || this.depth(x, z) <= 0.1)) { const ox = p.x, oz = p.z, oy = p.y; p.set(x, g, z); if (this.boxedIn()) { p.set(ox, oy, oz); continue; } this.floorY = g; this.air = false; this.vy = 0; this.sync(); return true; } }
    const w = G.state?.wayside, s = this.safe.pop() ?? (w && (w.space ?? 'overworld') === (G.world?.space ?? 'overworld') ? w : null); if (s) { p.set(s.x, this.ground(s.x, s.z), s.z); this.floorY = p.y; this.air = false; this.vy = 0; this.sync(); return true; } return false;
  }

  // ---------- frame ----------
  update(dt, raw) {
    if (!this.actor) return; const mode = G.mode; if (mode === 'battle' && !this.walk) return; if (dt <= 0) return;
    if (!Number.isFinite(this.pos.x + this.pos.y + this.pos.z)) { const s = this.safe.pop() ?? G.state?.wayside ?? { x: 24, z: 346 }; this.teleport(s.x, s.z, 0); }
    this.jumpBuf = max(0, this.jumpBuf - dt); const y0 = this.yaw;
    if (this.hop) this.updateHop(dt); else if (this.walk) this.updateWalk(dt); else if (this.riding) this.updateRide(dt); else this.updateFoot(dt);
    this.omega = damp(this.omega, wrapAngle(this.yaw - y0) / dt, 14, dt); if (this.faceT !== null && !this.walk && !this.hop && this.speed < 0.3) { this.yaw = dampAngle(this.yaw, this.faceT, 9, dt); if (abs(wrapAngle(this.faceT - this.yaw)) < 0.06) { this._faceR?.(); this._faceR = null; if (!this.frozen) this.faceT = null; } }
    this.vertical(dt); this.sense(dt); this.present(dt);
  }
  /** Camera-relative stick: writes direction into (ix, iz), returns 0..1. */
  stick() { if (!this.canAct() || G.input.context !== 'world') { this.ix = this.iz = 0; return 0; } const a = G.input.axis('world'); if (!a.x && !a.y) { this.ix = this.iz = 0; return 0; } const c = G.camera?.yaw; const y = Number.isFinite(c) ? c : 0, s = sin(y), k = cos(y); this.ix = s * a.y - k * a.x; this.iz = k * a.y + s * a.x; return 1; }
  updateFoot(dt) {
    const m = this.stick(), run = m && G.input.isHeld('sprint'); let top = m ? (run ? SPRINT : WALK) : 0; const v = this.vel; if (m && this.faceT !== null) this.unface();
    if (top) { const w = this.depth(this.pos.x, this.pos.z); if (w > 0.05) top *= 1 - 0.45 * clamp(w / 0.5); top *= 1 - 0.22 * clamp((this.normal.x * -this.ix + this.normal.z * -this.iz) * 1.6); }
    const tx = this.ix * top, tz = this.iz * top, dx = tx - v.x, dz = tz - v.z, d = hypot(dx, dz), sp = hypot(v.x, v.z); const turning = m && sp > 1 && (v.x * this.ix + v.z * this.iz) / sp < 0;
    const a = (this.air ? 9 : m ? (turning ? 46 : 32) : 27) * dt; if (d <= a) { v.x = tx; v.z = tz; } else { v.x += dx / d * a; v.z += dz / d * a; }
    if (!this.air && sp > 4.8 && (turning || !m)) { if (this.skid <= 0) { this.puff(turning ? 7 : 4, 0.7); this.skid = 0.35; } } this.skid -= dt;
    if (m) { const want = atan2(this.ix, this.iz), df = wrapAngle(want - this.yaw); const rate = clamp(abs(df) * 13, 3, this.air ? 7 : 17) * dt; this.yaw = wrapAngle(this.yaw + clamp(df, -rate, rate)); }
    this.move(dt, m);
    if (this.jumpBuf > 0 && this.coyote > 0 && this.canAct()) this.jump();
  }
  updateRide(dt) {
    const m = this.stick(), v = this.vel, raft = this.afloat; let s = this.speed; const topS = raft ? RAFT : BIKE, hard = m && G.input.isHeld('sprint'); if (m && this.faceT !== null) this.unface(); let want = 0, turn = 0, brake = false;
    if (m) { const df = wrapAngle(atan2(this.ix, this.iz) - this.yaw), ad = abs(df); brake = ad > 2.35 && s > 3.5; const cap = raft ? lerp(2.3, 1.55, clamp(s / RAFT)) : lerp(4.6, 2.05, clamp(s / BIKE)); turn = clamp(df * 5.5, -cap, cap); want = brake ? 0 : topS * (1 - 0.5 * smooth(0.5, 2.1, ad)); const hill = this.normal.x * -sin(this.yaw) + this.normal.z * -cos(this.yaw); want *= 1 - clamp(hill * 0.8, -0.06, 0.3); if (!raft && this.inGrass) want *= 0.86; }
    const stop = this.frozen || !this.canAct(); const acc = brake || stop ? 20 : m ? (want > s ? (raft ? 4.6 : hard ? 13 : 9.2) * (1 - 0.45 * clamp(s / topS)) : 7) : raft ? 2.6 : 5.2; s = s < want ? min(want, s + acc * dt) : max(want, s - acc * dt);
    if (brake && this.skid <= 0 && !raft) { this.puff(6, 0.8); this.skid = 0.16; } this.skid -= dt; this.turnV = damp(this.turnV, this.air ? turn * 0.4 : turn, raft ? 4.5 : 11, dt); this.yaw = wrapAngle(this.yaw + this.turnV * dt);
    this.acc = damp(this.acc, (s - this.speed) / dt, 8, dt); const fx = sin(this.yaw), fz = cos(this.yaw); // the raft slides a little through turns, tyres do not
    const g = 1 - Math.exp(-(raft ? 3.2 : 26) * dt); const side = v.x * fz - v.z * fx; const keep = side * (1 - g); v.x = fx * s + fz * keep; v.z = fz * s - fx * keep; this.speed = s; this.drive = damp(this.drive, m && !brake ? 1 : 0, 7, dt); this.steer = this.turnV * 0.9 / max(2.2, s) * (raft ? 1.4 : 1.15);
    this.move(dt, m);
    if (!this.riding) return; const w = this.wet(this.pos.x, this.pos.z); if (w && !this.afloat && !this.air && this.canRaft()) { this.afloat = true; this.state = 'raft'; this.bike.raft(true); G.audio?.sfx?.('splash'); this.fx('splash', 14, 1.1); this.vy = 0; } else if (this.afloat && !w && this.depth(this.pos.x, this.pos.z) < FLOAT_DEPTH - 0.06) { this.afloat = false; this.state = 'bike'; this.bike.raft(false); G.audio?.sfx?.('step_water'); this.fx('splash', 8, 0.8); }
    if (this.jumpBuf > 0 && this.coyote > 0 && !this.afloat && this.canAct()) this.jump(0.94);
  }
  updateWalk(dt) {
    const w = this.walk, dx = w.x - this.pos.x, dz = w.z - this.pos.z, d = hypot(dx, dz), v = this.vel; w.t += dt; if (d < 0.05 + this.speed * dt || w.t > w.max) { this.pos.x = w.x; this.pos.z = w.z; this.pos.y = this.ground(w.x, w.z); v.set(0, 0, 0); this.speed = 0; this.endWalk(true); return; }
    const s = min(w.v, 0.5 + d * 4), a = min(1, 14 * dt); v.x += (dx / d * s - v.x) * a; v.z += (dz / d * s - v.z) * a; this.yaw = dampAngle(this.yaw, atan2(dx, dz), 10, dt); if (d < w.best - 0.03) { w.best = d; w.stall = 0; } else w.stall += dt;
    if (w.stall > 0.5) { this.pos.x += v.x * dt; this.pos.z += v.z * dt; this.speed = hypot(v.x, v.z); } else this.move(dt, 0);
  }
  updateHop(dt) {
    const h = this.hop; h.t = min(1, h.t + dt / h.T); const t = h.t, p = this.pos; p.x = lerp(h.x0, h.x1, t); p.z = lerp(h.z0, h.z1, t); p.y = lerp(h.y0, h.y1, t * t) + h.h * 4 * t * (1 - t); this.yaw = dampAngle(this.yaw, this.hopYaw, 16, dt); this.air = true; this.floorY = lerp(h.y0, h.y1, smooth(0.25, 1, t)); this.speed = hypot(h.x1 - h.x0, h.z1 - h.z0) / h.T;
    if (t >= 1) { this.hop = null; this.air = false; this.vy = 0; p.y = h.y1; this.state = this.riding ? 'bike' : 'foot'; const s = min(h.speed, this.riding ? BIKE : SPRINT); this.vel.set(sin(this.hopYaw) * s, 0, cos(this.hopYaw) * s); this.speed = s; this.land(4.5); }
  }
  move(dt, m) {
    const v = this.vel, d = hypot(v.x, v.z) * dt; if (d < 1e-5) { this.speed = 0; if (!this.riding) v.set(0, 0, 0); this.stuck(dt, m, 0); return; } const n = min(8, Math.ceil(d / 0.2)), k = dt / n, x0 = this.pos.x, z0 = this.pos.z; let hit = false;
    for (let i = 0; i < n; i++) { if (this.advance(v.x * k, v.z * k)) hit = true; if (this.hop) return; }
    if (hit && m && hypot(this.pos.x - x0, this.pos.z - z0) < d * 0.35) this.slipPast(v.x / d * dt, v.z / d * dt, dt);
    const mx = this.pos.x - x0, mz = this.pos.z - z0, got = hypot(mx, mz) / dt, exp = d / dt; this.speed = got; if (hit) { if (this.riding) { const along = max(0, mx * sin(this.yaw) + mz * cos(this.yaw)) / dt; if (exp > 7 && along < exp * 0.35) { G.audio?.sfx?.('hit_weak', { vol: 0.5 }); G.camera?.shake?.(0.35, 220); this.puff(6, 0.8); } this.speed = min(exp, along + 0.2); v.x = sin(this.yaw) * this.speed; v.z = cos(this.yaw) * this.speed; } else if (got < exp * 0.98) { v.x = lerp(v.x, mx / dt, 0.6); v.z = lerp(v.z, mz / dt, 0.6); } } else if (this.riding) this.speed = exp;
    this.travel += got * dt; this.stuck(dt, m, got);
  }
  /** Head-on into something narrow (a post, a trunk, a wall's end): ease sideways round it. Broad walls still stop you. */
  slipPast(fx, fz, dt) {
    const q = this._c, W = G.world; if (!W?.collide) return; const r = this.riding ? RADIUS + 0.08 : RADIUS; this._opt.water = this.launch();
    for (let L = 0.3; L < 1.35; L += 0.3) for (let s = -1; s < 2; s += 2) { const x = this.pos.x - fz * L * s, z = this.pos.z + fx * L * s; q.set(x, this.pos.y, z); if (W.collide(q, r, this._opt)?.ledge || hypot(q.x - x, q.z - z) > 0.12) continue; q.x += fx * 0.5; q.z += fz * 0.5; const ax = q.x, az = q.z; W.collide(q, r, this._opt); if (hypot(q.x - ax, q.z - az) > 0.15) continue; const k = min(L, (this.riding ? 3.4 : 2.4) * dt); this.advance(-fz * k * s, fx * k * s); return; }
  }
  stuck(dt, m, got) {
    if (!m || got > 0.4 || this.air) { this.stuckT = 0; if ((this.safeT -= dt) < 0 && got > 0.8 && !this.air && !this.afloat) { this.safeT = 0.6; const s = this.safe.length > 7 ? this.safe.shift() : {}; s.x = this.pos.x; s.z = this.pos.z; this.safe.push(s); } return; }
    if ((this.stuckT += dt) > 0.9) { this.stuckT = 0.3; if (this.boxedIn()) this.unstick(); }
  }
  jump(k = 1) { this.jumpBuf = 0; this.coyote = 0; this.air = true; this.vy = JUMP_V * k; this.fall = 0; if (!this.riding) this.actor.play('jump', 0.6); G.audio?.sfx?.('jump', { vol: 0.8 }); if (this.speed > 3) this.puff(3, 0.5); }
  vertical(dt) {
    if (this.hop) return; const p = this.pos; if (this.afloat) { p.y = damp(p.y, 0, 9, dt); this.floorY = p.y; this.air = false; this.coyote = 0.1; return; } const g = this.ground(p.x, p.z);
    if (this.air) { this.vy -= GRAV * dt; p.y += this.vy * dt; this.fall = max(this.fall, -this.vy); if (p.y <= g && this.vy <= 0.5) { p.y = g; this.air = false; this.land(this.fall); this.vy = 0; this.fall = 0; } }
    else { const drop = p.y - g; if (drop > (this.speed > 7 ? 0.3 : 0.45)) { this.air = true; this.vy = 0; this.fall = 0; } else { const rise = (g - p.y) / dt; if (this.riding && this.speed > 8 && this.climb > 1.6 && rise < this.climb - 2.6 && rise < 1.2) { this.air = true; this.vy = min(3.6, this.climb * 0.8); this.fall = 0; p.y += this.vy * dt; } else { p.y = g; this.climb = damp(this.climb, rise, 18, dt); } } }
    this.coyote = this.air ? this.coyote - dt : 0.1; this.floorY = this.air && this.vy > -6 ? max(min(this.floorY, p.y), g) : g;
  }
  land(v) { this.climb = 0; if (v < 1.2) return; const k = clamp(v / 7); this.squash = 0.35 + k * 0.65; G.audio?.sfx?.('land', { vol: 0.35 + k * 0.5 }); this.puff(4 + Math.round(k * 8), 0.6 + k * 0.5); if (v > 6.5) G.camera?.shake?.(0.25, 200); }

  // ---------- dressing ----------
  fx(name, count, scale, color) { G.fx?.burst?.(name, this._b.set(this.pos.x, this.pos.y + 0.06, this.pos.z), { count, scale, color }); }
  puff(count, scale) { const d = DUST[this.surface] ?? DUST.path; this.fx(d[0], d[0] === 'leaf' ? Math.ceil(count * 0.4) : count, scale, d[1]); }
  step(run) {
    const now = this.actor.anim.t; if (this.riding || this.air || this.hidden || now - (this.stepAt ?? -1) < 0.13) return; this.stepAt = now; const s = this.surface; this.stepN = (this.stepN ?? 0) + 1; G.bus.emit('step', { surface: s, run: run > 0.5 });   // audio turns this into the footfall
    if (this.inGrass) { if (this.stepN % 2) G.audio?.sfx?.('rustle', { vol: 0.22 }); if (this.speed > 2) this.fx('leaf', run > 0.5 ? 3 : 1, 0.55, '#6FB04A'); } else if (s === 'water') this.fx('splash', run > 0.5 ? 6 : 3, 0.5); else if (s === 'snow') this.fx('snow', run > 0.5 ? 4 : 2, 0.5); else if (run > 0.4 && s !== 'grass') this.puff(2, 0.45);
  }
  sense(dt) {
    const p = this.pos, w = G.world; const s = w?.surfaceAt?.(p.x, p.z); this.surface = this.depth(p.x, p.z) > 0.04 && this.ground(p.x, p.z) < 0 ? 'water' : typeof s === 'string' ? s : 'grass'; this.inGrass = w?.inTallGrass?.(p.x, p.z) === true;
    const n = w?.normalAt?.(p.x, p.z, this._n); const ok = this._n.lengthSq() > 0.5 && n !== undefined; if (!ok) this._n.set(0, 1, 0); if (this.afloat) this._n.set(0, 1, 0); this.normal.lerp(this._n, 1 - Math.exp(-12 * dt)).normalize();
    if (this.riding && !this.air) { this.trail += this.speed * dt; if (this.trail > (this.afloat ? 1.1 : 2.4)) { this.trail = 0; if (this.afloat) { if (this.speed > 3 && (this.wakeN = (this.wakeN ?? 0) + 1) % 3 === 0) this.fxAt('splash', -0.8, 3, 0.34); } else { if (this.speed > 5) this.fxAt((DUST[this.surface] ?? DUST.path)[0], -0.5, this.surface === 'grass' ? 1 : 2, 0.5, (DUST[this.surface] ?? DUST.path)[1]); if ((this.rollN = (this.rollN ?? 0) + 1) % 2 === 0) G.audio?.sfx?.('bike_roll', { vol: clamp(this.speed / 13) * 0.4, pitch: 0.85 + this.speed / 13 * 0.35 }); } } }
    // glance at whoever is nearby; wave at the lens after a while
    if (this.speed > 0.2 || this.riding || G.mode !== 'world') { this.idle = 0; this.waved = false; } else this.idle += dt;
    if ((this.lookScan -= dt) < 0) { this.lookScan = 0.4; this.look3 = !this.riding && this.speed < 4 ? G.npcs?.nearestTo?.(p, 4.5)?.pos ?? G.roamers?.nearestTo?.(p, 9)?.pos ?? null : null; if (this.look3 && !this.look3.isVector3) this.look3 = null; }
    const A = this.actor.anim; if (this.look3) { const dx = this.look3.x - p.x, dz = this.look3.z - p.z, a = wrapAngle(atan2(dx, dz) - this.yaw); if (abs(a) < 1.7) A.lookAt(a * 0.8, clamp(-(this.look3.y - p.y) / max(1, hypot(dx, dz)) * 0.6, -0.4, 0.4)); else A.lookAt(0, 0); } else A.lookAt(clamp(this.omega * 0.12, -0.5, 0.5), 0);
    if (this.idle > 9 && !this.waved && !this.frozen && G.mode === 'world' && !A.action && !A.pose && abs(wrapAngle((G.camera?.yaw ?? 0) - this.yaw)) > 2.2) { this.waved = true; this.actor.play('wave'); }
  }
  fxAt(name, back, count, scale, color) { G.fx?.burst?.(name, this._b.set(this.pos.x + sin(this.yaw) * back, this.pos.y + 0.08, this.pos.z + cos(this.yaw) * back), { count, scale, color }); }
  /** Snap visuals to logic (after teleports and battles). */
  sync() { this.visY = this.pos.y; this.lean = this.pitch = this.squash = this.pelvis = this.footW = 0; const a = this.actor; if (!a) return; a.root.position.copy(this.pos); a.root.rotation.set(0, this.yaw, 0); a.body.rotation.set(0, 0, 0); if (this.bike) { this.bike.root.position.copy(this.pos); this.bike.root.rotation.y = this.yaw; } }
  present(dt) {
    const a = this.actor, A = a.anim, b = A.b, p = this.pos, ride = this.riding; const fade = G.mode === 'world' ? G.camera?.playerFade ?? 0 : 0, near = fade > 0.5; a.fade(fade);
    this.mount = ride ? min(1, this.mount + dt * 4.2) : max(0, this.mount - dt * 6); const mk = smooth(0, 1, this.mount);
    const dy = p.y - this.visY; this.visY = this.air || this.hop || this.afloat || abs(dy) > 0.6 ? p.y : damp(this.visY, p.y, 26, dt); const t = A.t; const bob = this.afloat ? sin(t * 2.1) * 0.035 + sin(t * 1.3 + 1) * 0.02 - 0.05 : 0; const y = this.visY + bob;
    a.root.position.set(p.x, y, p.z); a.root.rotation.y = this.yaw;
    // lean into turns; the bike banks properly, a runner only hints at it
    const leanT = ride ? clamp(-this.turnV * this.speed / 9.81 * (this.afloat ? 0.14 : 0.46), -0.55, 0.55) : clamp(-this.omega * this.speed * 0.012, -0.16, 0.16); this.lean = damp(this.lean, leanT, ride ? 9 : 10, dt);
    let pt = 0; if (ride) { if (this.air) pt = clamp(-this.vy * 0.05, -0.2, 0.3); else if (this.afloat) pt = -0.05 * clamp(this.speed / 5) + sin(t * 1.7) * 0.02 - clamp(this.acc * 0.012, -0.05, 0.07); else { const fx = sin(this.yaw), fz = cos(this.yaw); pt = -atan2(this.ground(p.x + fx * 0.5, p.z + fz * 0.5) - this.ground(p.x - fx * 0.42, p.z - fz * 0.42), 0.92); pt = clamp(pt, -0.75, 0.75); } } else if (!this.air) pt = clamp((this.normal.x * sin(this.yaw) + this.normal.z * cos(this.yaw)) * -0.22, -0.12, 0.12) * clamp(this.speed / 3); this.pitch = damp(this.pitch, pt, ride ? 13 : 7, dt);
    this.squash = damp(this.squash, 0, 11, dt); const q = this.squash * 0.085; const body = a.body; body.rotation.set(this.pitch, 0, this.lean); body.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6);
    const k = a.height / 1.5, up = sin(min(1, this.mount) * PI) * (ride ? 0.22 : 0.06); a.model.position.set(0, SADDLE.y * mk * k + up + (ride ? this.squash * -0.03 : 0) - this.pelvis, SADDLE.z * mk);
    // animate
    if (ride) { if (A.pose !== 'ride') A.setPose('ride'); A.setSpeed(0); } else { if (A.pose === 'ride') A.setPose(null); gait(A, this.air || this.hop ? 0 : this.speed, dt); }
    a.update(dt); if (ride && b.hips) { const tuck = smooth(6, 13, this.speed) * 0.10 - 0.14; b.hips.rotation.x += tuck; if (b.head) b.head.rotation.x -= tuck * 0.8; }
    // bike under the rider, then hands and boots reach for it
    const B = this.bike; B.root.position.set(p.x, y, p.z); B.root.rotation.y = this.yaw; B.tilt.rotation.set(this.pitch, 0, this.lean); B.tilt.position.y = this.afloat ? -0.03 : 0; if (near) B.root.visible = false; else if (B.k > 0.01) B.root.visible = true; B.update(dt, { speed: this.speed, steer: this.steer, drive: this.drive * (this.air ? 0.3 : 1) });
    this.ikW = ride ? smooth(0.45, 1, this.mount) : 0; if (this.ikW > 0 && !near) this.gripBike(this.ikW); else if (!ride) this.plantFeet(dt);
    this.streaks.update(dt, a.root.position, this.yaw, this.speed, ride && !this.afloat ? smooth(9.5, 13, this.speed) * 0.42 : 0); this.wake.update(dt, p, this.yaw, this.speed, this.afloat);
    // contact shadow hugs the slope and stays on the ground during jumps
    const bl = a.blob; if (bl) { const h = max(0, y - this.floorY); bl.visible = !this.afloat; bl.position.set(0, 0.035 - h, ride ? 0.03 : 0); const s = a.radius * 2.6 * (1 - clamp(h * 0.35, 0, 0.45)); bl.scale.set(s, ride ? s * 1.55 : s, 1); const cy = cos(this.yaw), sy = sin(this.yaw), n = this.normal; this._a.set(n.x * cy - n.z * sy, n.y, n.x * sy + n.z * cy); bl.quaternion.setFromUnitVectors(this._c.set(0, 0, 1), this._a); }
  }
  gripBike(w) {
    const b = this.actor.anim.b, B = this.bike, t = this._a; B.root.updateWorldMatrix(true, true); if (!b.legL1 || !b.legL2) return;
    ik2(b.legL1, b.legL2, b.footL, B.footL.getWorldPosition(t), KNEE, w); ik2(b.legR1, b.legR2, b.footR, B.footR.getWorldPosition(t), KNEE, w); this.actor.root.getWorldQuaternion(this._q); this._q2.copy(this._q).multiply(_x(this.pitch + 0.10 + sin(B.crank) * 0.16)); worldAim(b.footL, this._q2, w); this._q2.copy(this._q).multiply(_x(this.pitch + 0.10 - sin(B.crank) * 0.16)); worldAim(b.footR, this._q2, w);
    ik2(b.armL1, b.armL2, b.handL, B.gripL.getWorldPosition(t), ELBOW_L, w); ik2(b.armR1, b.armR2, b.handR, B.gripR.getWorldPosition(t), ELBOW_R, w);
  }
  /** On slopes and steps each boot meets its own bit of ground, and the hips drop to let the lower leg reach. */
  plantFeet(dt) {
    const b = this.actor.anim.b; if (!b.footL || !b.footR || !b.legL1 || this.hop || this.air || G.mode === 'battle') { this.footW = 0; this.pelvis = damp(this.pelvis, 0, 10, dt); return; } if (this.normal.y > 0.9985 && this.pelvis < 0.004) { this.footW = 0; this.pelvis = 0; return; }
    this.footW = damp(this.footW, 1, 8, dt); const L = this._a, R = this._b, y = this.actor.root.position.y; b.footL.updateWorldMatrix(true, false); b.footR.updateWorldMatrix(true, false); L.setFromMatrixPosition(b.footL.matrixWorld); R.setFromMatrixPosition(b.footR.matrixWorld);
    const dl = clamp(this.ground(L.x, L.z) - y, -0.34, 0.34), dr = clamp(this.ground(R.x, R.z) - y, -0.34, 0.34); const sink = this.pelvis; this.pelvis = damp(this.pelvis, clamp(-min(dl, dr), 0, 0.3), 12, dt); const w = this.footW; L.y += sink + dl; R.y += sink + dr;
    b.footL.getWorldQuaternion(this._q); b.footR.getWorldQuaternion(this._q2); const fx = sin(this.yaw), fz = cos(this.yaw), sl = -atan2(-(this.normal.x * fx + this.normal.z * fz), this.normal.y) ; const T = _x2(fz, -fx, sl); this._q.premultiply(T); this._q2.premultiply(T);
    ik2(b.legL1, b.legL2, b.footL, L, KNEE, w); ik2(b.legR1, b.legR2, b.footR, R, KNEE, w); worldAim(b.footL, this._q, w); worldAim(b.footR, this._q2, w);
  }
}
const _qx = new THREE.Quaternion(), _qt = new THREE.Quaternion(), _ax = new THREE.Vector3();
const _x = (a) => _qx.setFromAxisAngle(_ax.set(1, 0, 0), a);
const _x2 = (x, z, a) => _qt.setFromAxisAngle(_ax.set(x, 0, z), a);
