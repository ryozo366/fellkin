// Third-person camera: soft orbit follow that never clips, plus scripted shots for story and battle.
// yaw is the heading the camera LOOKS along, same convention as Player.yaw (0 = south/+z); pitch > 0 looks down.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, wrapAngle, lerp, smooth, ease } from '../core/math.js';
import { toonGlobals } from '../gfx/toon.js';
const { sin, cos, PI, min, max, abs, hypot, floor } = Math; const V = () => new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0);
const FOV = 48, PITCH = 0.17, PITCH_IN = 0.36, LOW = -0.42, HIGH = 1.2;
const LENS = 0.3, SHOULDER = 0.44, ROOM_YAW = 0.6; // air kept round the lens · how far the hero stands off centre · how far a room may be looked round
/** Accepts Vector3, [x,y,z], {x,y,z}, Object3D, or anything with .pos / .position / .centre(). */
export function toVec(p, out) {
  if (!p) return out; if (p.isVector3) return out.copy(p); if (Array.isArray(p)) return out.set(p[0], p[1], p[2]);
  if (p.isObject3D) return p.getWorldPosition(out); if (typeof p.centre === 'function') return p.centre(out); if (p.pos) return toVec(p.pos, out); if (p.position) return toVec(p.position, out); return out.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
}
export class CameraRig {
  constructor() {
    this.cam = G.engine.camera; this.mode = 'follow'; this.zoom = 1; this.yawT = PI; this.pitchT = PITCH; this._yaw = PI; this._pitch = PITCH; this.vYaw = 0; this.vPitch = 0;
    this.pivot = V(); this.ahead = V(); this.dist = 5; this.len = 5; this.hold = 0; this.lift = 0; this.rise = 0; this.sh = 0; this.squeeze = 0; this.hideT = 0; this.near = []; this.veils = []; this.playerFade = 0; this.slope = 0; this.fov = FOV; this.sinceOrbit = 9; this.frustum = new THREE.Frustum(); this.nearPlayer = false;
    this.easeT = 0; this.talk = null; this.side = 1; this.back = null; this.chatK = 0; this.job = null; this.blend = null; this._shake = null; this.shakeOff = V(); this.shakeQ = new THREE.Quaternion(); this.lastPos = V(); this.lastQ = new THREE.Quaternion(); this.shook = false; this._prev = 'follow'; this.fly = { yaw: 0, pitch: 0, speed: 14 };
    this._a = V(); this._b = V(); this._c = V(); this._d = V(); this._want = V(); this._look = V(); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._sph = new THREE.Sphere(); this.snapNext = true;
  }
  init() {
    G.bus.on('mode', ({ mode, prev }) => { if (prev === 'battle' && mode !== 'battle' && this.mode !== 'free') { this.stopJob(false); this.mode = 'follow'; this.release(650); } });
    G.bus.on('space', () => { this.snapNext = true; });
  }
  get yaw() { return this._yaw; } set yaw(v) { this._yaw = this.yawT = v; this.vYaw = 0; }
  get pitch() { return this._pitch; } set pitch(v) { this._pitch = this.pitchT = clamp(v, LOW, HIGH); this.vPitch = 0; }
  /** Jump straight to the follow pose behind the player (teleports, doors). */
  snap(yaw = G.player?.yaw) { if (Number.isFinite(yaw)) this.yaw = yaw; this.pitch = this.basePitch(); this.snapNext = this.arrive = true; this.blend = null; }
  basePitch() { return this.indoors() ? PITCH_IN : PITCH; }
  indoors() { const s = G.world?.space; return typeof s === 'string' && s !== 'overworld' && !s.endsWith('_pitch'); }

  /** Rooms are doll's houses: three walls, open to the south. Returns their floor plan, or null anywhere else. */
  room() { const h = G.world?.here; return h && h.preset === 'interior' && typeof h.bounds?.x0 === 'number' ? h.bounds : null; }

  // ---------- scripted control ----------
  /** fn(t 0..1, camera, dt) every frame for ms; the pose is then held until release(). Resolves true, or false if replaced. */
  script(fn, ms = 1000) {
    this.stopJob(false); this.mode = 'script'; this.blend = null; const cam = this.cam;
    return new Promise((res) => { const job = { fn, ms: max(0, ms ?? Infinity), t: 0, res }; if (job.ms === 0) { fn(1, cam, 0); cam.updateMatrixWorld(); this.job = null; res(true); return; } this.job = job; fn(0, cam, 0); });
  }
  /** Glide from wherever the camera is to {pos, look, fov, roll}. pos/look may be live objects and are tracked. */
  shot(to = {}, ms = 800, e = 'inOut') {
    const cam = this.cam, p0 = cam.position.clone(), q0 = cam.quaternion.clone(), f0 = cam.fov, f = typeof e === 'function' ? e : ease[e] ?? ease.inOut; const P = V(), L = V(), m = new THREE.Matrix4(), q1 = new THREE.Quaternion(), qr = new THREE.Quaternion(); const Z = new THREE.Vector3(0, 0, 1);
    return this.script((t) => { const k = f(t); toVec(to.pos ?? p0, P); if (to.look) { m.lookAt(P, toVec(to.look, L), UP); q1.setFromRotationMatrix(m); if (to.roll) q1.multiply(qr.setFromAxisAngle(Z, to.roll)); } else q1.copy(q0); cam.position.lerpVectors(p0, P, k); cam.quaternion.slerpQuaternions(q0, q1, k); this.setFov(lerp(f0, to.fov ?? f0, k)); }, ms);
  }
  stopJob(v) { const j = this.job; this.job = null; j?.res(v); }
  /** Hand control back to the follow camera, easing over ms. */
  release(ms = 600) {
    this.stopJob(false); const cam = this.cam; this.mode = 'follow'; this.len = this.dist; this.resetFollow();
    const far = G.player?.pos?.isVector3 ? cam.position.distanceTo(G.player.pos) : 0;
    this.blend = ms > 0 && far < 60 ? { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov, t: 0, ms } : null; if (!this.blend) this.snapNext = true;
    return new Promise((r) => { if (this.blend) this.blend.res = r; else r(true); });
  }
  /** Frame a chat between the player and whoever they face; null goes back to normal. Ignored while a script or shot runs. */
  chat(who) { if (who === this.talk) return; const P = G.player; if (who && P?.pos?.isVector3) { const w = toVec(who, this._d), a = Math.atan2(w.x - P.pos.x, w.z - P.pos.z); this.side = wrapAngle(this._yaw - a) >= 0 ? 1 : -1; this.back = { yaw: this.yawT, pitch: this.pitchT }; this.yawT = this._yaw + wrapAngle(a + this.side * 0.62 - this._yaw); this.pitchT = 0.11; } else if (this.talk && this.back) { this.pitchT = this.back.pitch; this.yawT = this._yaw + wrapAngle(this.back.yaw - this._yaw); } this.talk = who ?? null; this.sinceOrbit = 0; this.easeT = 0.9; }
  /** Swing just enough that `who`, some way off, is not hidden behind the player's head. */
  glance(who) { const P = G.player; if (!who || !P?.pos?.isVector3) return; const w = toVec(who, this._d), a = Math.atan2(w.x - P.pos.x, w.z - P.pos.z), d = wrapAngle(this._yaw - a); this.yawT = this._yaw + wrapAngle(a + (d >= 0 ? 1 : -1) * 0.24 - this._yaw); this.easeT = 0.9; this.sinceOrbit = 0; }
  resetFollow() { const p = G.player; if (!p?.pos?.isVector3) return; this.pivot.set(p.pos.x, (p.floorY ?? p.pos.y), p.pos.z); this.ahead.set(0, 0, 0); this.lift = 0; }
  /** amount ~0..1 (1 = giant stamping). Stacks by taking the stronger. */
  shake(amount = 0.3, ms = 300) { if (!(amount > 0)) return; const s = this._shake, a = min(1.6, amount); if (s && s.a * (1 - s.t / s.ms) ** 2 > a) return; this._shake = { a, ms: max(30, ms), t: 0, s: (s?.s ?? 0) + 1.7 }; }
  setFov(f) { if (abs(this.cam.fov - f) > 0.01) { this.cam.fov = f; this.cam.updateProjectionMatrix(); } }
  /** Is a sphere in view (last frame's frustum)? Used by actors to skip work. */
  sees(pos, r = 1) { this._sph.center.copy(pos); this._sph.radius = r; return this.frustum.intersectsSphere(this._sph); }

  // ---------- frame ----------
  update(dt, raw) {
    const cam = this.cam; if (this.shook) { if (cam.position.equals(this.lastPos)) cam.position.sub(this.shakeOff); if (cam.quaternion.equals(this.lastQ)) cam.quaternion.multiply(this._q.copy(this.shakeQ).invert()); this.shook = false; }
    if (this.mode !== this._prev) { if (this.mode === 'free') { this._e.setFromQuaternion(cam.quaternion); this.fly.yaw = this._e.y; this.fly.pitch = this._e.x; this.stopJob(false); } else if (this._prev === 'free' && this.mode === 'follow') this.release(500); this._prev = this.mode; }
    if (this.mode === 'script') { const j = this.job; if (j) { j.t += dt * 1000; const t = min(1, j.t / j.ms); try { j.fn(t, cam, dt); } catch (e) { console.error('[camera script]', e); j.t = j.ms; } if (j.t >= j.ms && this.job === j) this.stopJob(true); } }
    else if (this.mode === 'free') this.freeFly(raw);
    else if (G.mode !== 'battle') this.follow(dt, raw);
    this.applyShake(raw); cam.updateMatrixWorld(); this._m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this._m);
  }
  freeFly(dt) {
    const f = this.fly, I = G.input, c = this.cam, on = I.context === 'world'; const s = G.settings?.sensitivity ?? 1; if (on && I.mouse.dragging) { f.yaw -= I.mouse.dx * 0.004 * s; f.pitch = clamp(f.pitch - I.mouse.dy * 0.004 * s, -1.5, 1.5); }
    if (on) { f.yaw += (I.isHeld('camLeft') - I.isHeld('camRight')) * 1.6 * dt; f.pitch = clamp(f.pitch + (I.isHeld('camUp') - I.isHeld('camDown')) * 1.2 * dt, -1.5, 1.5); f.speed = clamp(f.speed * 0.85 ** I.mouse.wheel, 1, 160); }
    c.quaternion.setFromEuler(this._e.set(f.pitch, f.yaw, 0)); if (!on) return; const a = I.axis('world'), v = f.speed * (I.isHeld('sprint') ? 3 : 1) * dt; this._a.set(a.x, 0, -a.y).applyQuaternion(c.quaternion); c.position.addScaledVector(this._a, v); if (I.isHeld('jump')) c.position.y += v; if (I.isHeld('back')) c.position.y -= v; G.env?.focus?.copy?.(c.position);
  }
  height(x, z) { const h = G.world?.heightAt?.(x, z); return Number.isFinite(h) ? h : 0; }

  // ---------- what the lens must keep clear of ----------
  /** Everything solid within R metres, once a frame. Thin things (posts, trunks, tripods) are faded or slipped past; the rest stop the lens. */
  gather(x, z, R) {
    const C = G.world?.collision, out = this.near; out.length = 0; if (!C?.at || this.room()) return; const space = G.world.space, s = ++C.stamp;
    for (let i = floor((x - R) / 8); i <= floor((x + R) / 8); i++) for (let j = floor((z - R) / 8); j <= floor((z + R) / 8); j++) for (const c of C.at(i * 8 + 4, j * 8 + 4, space)) {
      if (c.seen === s) continue; c.seen = s; if (c.top === undefined) { c.foot = c.y ?? this.height(c.x, c.z); c.top = c.foot + c.h; c.thin = c.type === 'circle' ? c.r < 0.75 : max(c.hx, c.hz) < 0.6; } out.push(c); }
  }
  /** Where a ball of radius r, sent from o along d, first meets solid c: metres, or L when it never does. A start already too close only counts what is still ahead. */
  meet(c, o, d, L, r) {
    const x = o.x - c.x, z = o.z - c.z, over = o.y - c.top; let a = 0, b = L; this.out = L;
    if (c.type === 'circle') { const q = hypot(x, z), gap = max(q - c.r, over); if (gap < 0.02) return L; const R = c.r + min(r, gap - 0.01), k = d.x * d.x + d.z * d.z, h = x * d.x + z * d.z, e = q * q - R * R; if (k < 1e-6) { if (e > 0) return L; } else { const D = h * h - k * e; if (D < 0) return L; const w = Math.sqrt(D); a = max(a, (-h - w) / k); b = min(b, (-h + w) / k); } r = min(r, gap - 0.01); }
    else { const u = x * c.cos - z * c.sin, v = x * c.sin + z * c.cos, gap = max(abs(u) - c.hx, abs(v) - c.hz, over); if (gap < 0.02) return L; r = min(r, gap - 0.01); const du = d.x * c.cos - d.z * c.sin, dv = d.x * c.sin + d.z * c.cos, hu = c.hx + r, hv = c.hz + r;
      if (abs(du) < 1e-6) { if (abs(u) > hu) return L; } else { const p = (-hu - u) / du, q = (hu - u) / du; a = max(a, min(p, q)); b = min(b, max(p, q)); } if (abs(dv) < 1e-6) { if (abs(v) > hv) return L; } else { const p = (-hv - v) / dv, q = (hv - v) / dv; a = max(a, min(p, q)); b = min(b, max(p, q)); } }
    const y = over - r; if (abs(d.y) < 1e-6) { if (y > 0) return L; } else if (d.y > 0) b = min(b, -y / d.y); else a = max(a, -y / d.y); this.out = b; return a < b ? a : L;
  }
  /** Clear distance from o along unit d, up to L. land: also stop at the ground, once it is well over the lens. */
  sweep(o, d, L, r = LENS, land = false) {
    let best = L; for (const c of this.near) if (!c.thin) best = min(best, this.meet(c, o, d, best, r)); if (!land) return best;
    const n = min(24, Math.ceil(best / 0.6)); let p = 1; for (let i = 1; i <= n; i++) { const t = best * i / n, q = o.y + d.y * t - this.height(o.x + d.x * t, o.z + d.z * t) + 0.7; if (q < 0) return max(0, best * (i - 1 + p / (p - q)) / n); p = q; } return best;
  }
  boom(yaw, pitch, out) { const c = cos(pitch); return out.set(-sin(yaw) * c, sin(pitch), -cos(yaw) * c); }
  /** 0 solid … 1 gone: how far a body (feet at p, radius r, height h) should fade because it fills the lens or stands between it and the hero. */
  veil(p, r, h) {
    if (this.mode !== 'follow' || this.blend || this.talk) return 0; const c = this.cam.position, P = G.player.pos, dy = max(0, c.y - (p.y + h), p.y - c.y), q = hypot(c.x - p.x, c.z - p.z); const lens = 1 - smooth(r + 0.2, r + 0.8, hypot(max(0, q), dy));
    const ax = P.x - c.x, az = P.z - c.z, l2 = ax * ax + az * az, t = l2 > 0.01 ? ((p.x - c.x) * ax + (p.z - c.z) * az) / l2 : 1; if (t < 0.08 || t > 0.86) return lens; const side = hypot(c.x + ax * t - p.x, c.z + az * t - p.z), line = lerp(c.y, P.y + 0.7, t); return max(lens, line < p.y + h ? 0.72 * (1 - smooth(r * 0.8 + 0.1, r + 0.4, side)) * smooth(0.86, 0.72, t) : 0);
  }
  /** Lamp posts, tripods and trunks in the way thin out; toon.js reads the list as [x, z, radius, amount]. */
  fadePosts(raw, pos, px, py, pz) {
    const list = toonGlobals.uVeil?.value; if (!list) return; const L = this.veils, ax = px - pos.x, az = pz - pos.z, l2 = max(0.01, ax * ax + az * az);
    for (const c of this.near) { if (!c.thin || c.h < 1.3 || c.top < pos.y - 1.6) continue; const w = c.type === 'circle' ? c.r : max(c.hx, c.hz), dx = c.x - pos.x, dz = c.z - pos.z, t = (dx * ax + dz * az) / l2, side = hypot(ax * t - dx, az * t - dz), q = hypot(dx, dz) - w; c.want = max(t > 0.02 && t < 0.9 ? 1 - smooth(w + 0.25, w + 0.55, side) : 0, t > 0 ? 1 - smooth(1.9, 3.0, q) : 0); if (c.want > 0.02 && c.veil === undefined) { c.veil = 0; L.push(c); } }
    for (let i = L.length - 1; i >= 0; i--) { const c = L[i], on = this.near.includes(c); c.veil = damp(c.veil, on ? c.want : 0, 9, raw); if (c.veil < 0.02 && !(on && c.want > 0.02)) { c.veil = undefined; L.splice(i, 1); } } L.sort((a, b) => b.veil - a.veil);
    for (let i = 0; i < list.length; i++) { const c = L[i]; if (c) { list[i].set(c.x, c.z, (c.type === 'circle' ? c.r : max(c.hx, c.hz)) + 0.42, c.veil * 0.86); toonGlobals.uVeilFoot.value.setComponent(i, c.foot + 0.12); } else list[i].w = 0; }
  }

  follow(dt, raw) {
    const P = G.player; if (!P?.pos?.isVector3) return; const cam = this.cam, I = G.input, S = G.settings ?? {}, sens = clamp(S.sensitivity ?? 1, 0.1, 4), inv = S.invertY ? -1 : 1; const live = I?.context === 'world' && G.mode === 'world';
    const sp = P.speed ?? 0, ride = !!P.riding, indoors = this.indoors(), room = this.room(), px = P.pos.x, pz = P.pos.z; const snap = this.snapNext; this.snapNext = false; this.sinceOrbit += raw; const fast = ride ? smooth(4, 13, sp) : smooth(3.4, 6.4, sp);
    // orbit input
    let kx = 0, ky = 0;
    if (live) { const m = I.mouse; if (m.dragging && (m.dx || m.dy)) { this.yawT -= m.dx * 0.0046 * sens; this.pitchT += m.dy * 0.0036 * sens * inv; this.sinceOrbit = 0; } if (m.wheel) this.zoom = clamp(this.zoom * 1.13 ** m.wheel, 0.5, 2.1); kx = I.isHeld('camLeft') - I.isHeld('camRight'); ky = (I.isHeld('camDown') - I.isHeld('camUp')) * inv; if (kx || ky) this.sinceOrbit = 0; }
    this.vYaw = damp(this.vYaw, kx * 2.5 * sens, kx ? 9 : 14, raw); this.vPitch = damp(this.vPitch, ky * 1.35 * sens, ky ? 9 : 14, raw); this.yawT += this.vYaw * raw; this.pitchT += this.vPitch * raw;
    // a room is always seen from its open side; elsewhere the camera drifts back behind the traveller, never fighting a recent orbit or spinning round when they run at the lens
    if (room) { const d = wrapAngle(this.yawT - PI); this.yawT -= d; this.yawT += clamp(d, -ROOM_YAW, ROOM_YAW) * (sp > 0.8 && this.sinceOrbit > 1.5 ? Math.exp(-0.8 * raw) : 1); if (snap) this._yaw = this.yawT; }
    else if (sp > 0.8 && this.sinceOrbit > 0.9 && P.state !== 'scripted') { const d = wrapAngle(P.yaw - this.yawT), w = smooth(0.9, 2.2, this.sinceOrbit) * (1 - this.squeeze); const k = (ride ? 2.1 : sp > 4 ? 0.6 : 0.32) * w * smooth(0.8, 3, sp); const toward = abs(d) > 2.5 ? (ride ? 0.6 : 0) : 1; this.yawT += clamp(d, -1.5, 1.5) * toward * (1 - Math.exp(-k * raw)); this.pitchT = damp(this.pitchT, this.basePitch(), 0.7 * w, raw); }
    this.pitchT = clamp(this.pitchT, room ? 0.12 : LOW, room ? 0.8 : HIGH); this.easeT = max(0, this.easeT - raw); const kr = this.easeT > 0 ? 6 : 20, y0 = this._yaw; this._yaw = this._yaw + (this.yawT - this._yaw) * (1 - Math.exp(-kr * raw)); this._pitch = damp(this._pitch, this.pitchT, kr * 0.9, raw); const swing = clamp((this._yaw - y0) / max(raw, 1e-3), -3, 3); if (abs(this.yawT) > 60) { const w = wrapAngle(this.yawT) - this.yawT; this.yawT += w; this._yaw += w; }
    this.gather(px, pz, this.dist + 3);
    // arriving with a wall at our back: turn to the nearest side that has room for the lens
    if (snap && this.arrive && !room) { this.arrive = false; const o = this._a.set(px, P.pos.y + 1.7, pz); let best = 0, turn = 0; for (const a of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.9, -1.9, PI]) { const q = this.sweep(o, this.boom(this._yaw + a, 0.25, this._b), 4.2, LENS, true); if (q > best + 0.05) { best = q; turn = a; } if (best > 3.4) break; } this._yaw = this.yawT = this._yaw + turn; }
    const yaw = this._yaw, fx = sin(yaw), fz = cos(yaw);
    // hills: look up a climb and down a descent
    let sl = 0; if (!indoors) sl = clamp((this.height(px + fx * 5, pz + fz * 5) - this.height(px - fx * 2, pz - fz * 2)) / 7, -0.8, 0.8); this.slope = snap ? sl : damp(this.slope, sl, 1.6, raw);
    const pitch = clamp(this._pitch - this.slope * 0.30 + fast * 0.035, LOW, HIGH);
    // pivot: over one shoulder, slightly ahead of the motion; hops and stairs are smoothed out; at speed it climbs so the country opens up
    const fy = P.floorY ?? P.pos.y, ty = lerp(fy, max(fy, P.pos.y), 0.3); const lead = ride ? 0.15 : 0.12; this.ahead.x = damp(this.ahead.x, (P.vel?.x ?? 0) * lead, 2.6, raw); this.ahead.z = damp(this.ahead.z, (P.vel?.z ?? 0) * lead, 2.6, raw);
    const jump = snap || (px - this.pivot.x) ** 2 + (pz - this.pivot.z) ** 2 > 120; if (jump) { this.pivot.set(px, ty, pz); this.ahead.set(0, 0, 0); this.lift = 0; } else { const k = P.state === 'hop' ? 7 : 13 - fast * 3; this.pivot.x = damp(this.pivot.x, px, k, raw); this.pivot.z = damp(this.pivot.z, pz, k, raw); this.pivot.y = damp(this.pivot.y, ty, 7, raw); }
    const baseD = room ? 4.5 : indoors ? 4.7 : (ride ? 6.3 : 5.1) + fast * (ride ? 1.5 : 0.9); this.chatK = damp(this.chatK, this.talk ? 1 : 0, 5, raw); const ck = this.chatK > 0.01 ? this.chatK : 0, wantD = lerp(baseD * this.zoom, 3.3, ck); this.dist = jump ? baseD * this.zoom : damp(this.dist, wantD, this.talk ? 6 : 3.2, raw);
    const D = this.dist, riseT = (ride ? 0.12 + fast * 0.42 : fast * 0.26) * (1 - ck), shT = room || this.talk ? 0 : SHOULDER * (ride ? 0.8 : 1) * clamp(D / 5, 0.6, 1.3); if (jump) { this.rise = riseT; this.sh = shT; } else { this.rise = damp(this.rise, riseT, 2.4, raw); this.sh = damp(this.sh, shT, 3, raw); }
    const chest = this._b.set(px, P.pos.y + 1.0, pz), piv = this._a.set(this.pivot.x + this.ahead.x - fz * this.sh, this.pivot.y + 1.38 + D * 0.055 + this.rise, this.pivot.z + this.ahead.z + fx * this.sh);
    if (ck && this.talk) { const w = toVec(this.talk, this._d); piv.x = lerp(piv.x, lerp(px, w.x, 0.5), ck); piv.z = lerp(piv.z, lerp(pz, w.z, 0.5), ck); piv.y = lerp(piv.y, P.pos.y + 0.98, ck); }
    // the pivot itself must be in open air, reached from straight above the hero
    const d = this._d, o = this._c.set(px, piv.y, pz); d.copy(piv).sub(o); const off = d.length(); if (off > 0.02) { d.divideScalar(off); piv.copy(o).addScaledVector(d, this.sweep(o, d, off, 0.24)); }
    // the boom: a hard stop at anything solid, a gentle early pull from where the lens is about to be, a slow way back out
    this.boom(yaw, pitch, d); const main = max(0.3, this.sweep(piv, d, D, LENS, true)); let soft = main;
    if (sp > 0.5 || abs(swing) > 0.1) { const q = this._want.set(piv.x + (P.vel?.x ?? 0) * 0.24, piv.y, piv.z + (P.vel?.z ?? 0) * 0.24); soft = min(soft, lerp(D, max(0.6, this.sweep(q, this.boom(yaw + swing * 0.24, pitch, this._look), D, LENS)), 0.85)); }
    let hides = false; for (const c of this.near) { if (!c.thin) continue; const a = this.meet(c, piv, d, D, 0.2); if (a >= D || a < 0.9) continue; if (this.out >= D - 0.02) soft = min(soft, a); else if (!toonGlobals.uVeil && c.top > P.pos.y + 1.4 && this.meet(c, piv, d, D, 0.02) < D) { hides = true; if (this.hideT > 0.45) soft = min(soft, a); } } this.hideT = hides ? this.hideT + raw : 0;   // the lens is in a post, or a post has hidden the hero for a while
    if (jump) this.len = main; else if (soft < this.len - 0.01) { this.len = min(main, damp(this.len, soft, 11, raw)); this.hold = 0.4; } else if ((this.hold -= raw) < 0 && soft > this.len + 0.12) this.len = damp(this.len, soft, 2.4, raw); this.len = min(this.len, main);
    // boxed in: swing slowly towards the open side
    const sq = !room && !this.talk && main < min(2.4, D * 0.5) && this.sinceOrbit > 0.8; this.squeeze = damp(this.squeeze, sq ? 1 : 0, sq ? 3 : 2, raw); if (sq && this.squeeze > 0.4) { const a = this.sweep(piv, this.boom(yaw + 0.7, pitch, this._look), D), b = this.sweep(piv, this.boom(yaw - 0.7, pitch, this._look), D); if (max(a, b) > main + 0.9) this.yawT += (a > b ? 1 : -1) * 0.8 * this.squeeze * raw; }
    const pos = this._c.copy(piv).addScaledVector(d, this.len), look = this._look.copy(piv);
    if (room) { pos.x = clamp(pos.x, room.x0 + 0.45, room.x1 - 0.45); pos.z = max(pos.z, room.z0 + 1.2); }
    // back against a wall: rise and look down over the shoulder rather than into the hair
    const tight = room ? 0 : smooth(2.0, 0.7, this.len); if (tight > 0.001) { pos.y += this.sweep(pos, UP, 0.85 * tight, 0.2); look.lerp(chest, tight * 0.7); look.x += fx * 0.6 * tight; look.z += fz * 0.6 * tight; }
    // ground: ride over it rather than through it
    const r = 0.35; let ground = max(this.height(pos.x, pos.z), this.height(pos.x + fz * r, pos.z - fx * r), this.height(pos.x - fz * r, pos.z + fx * r), this.height(pos.x + fx * 0.6, pos.z + fz * 0.6)) + 0.38; if (!indoors && (G.world?.waterDepth?.(pos.x, pos.z) ?? 0) > 0) ground = max(ground, 0.4);
    const need = max(0, ground - pos.y); this.lift = need > this.lift ? (jump ? need : max(need - 0.25, damp(this.lift, need, 14, raw))) : damp(this.lift, need, 3, raw); pos.y += this.lift; if (pos.y < ground - 0.24) pos.y = ground - 0.24;
    this._m.lookAt(pos, look, UP); this._q.setFromRotationMatrix(this._m); if (abs(look.x - pos.x) + abs(look.z - pos.z) < 0.02) this._q.setFromEuler(this._e.set(-pitch, yaw + PI, 0));
    const wide = clamp(1.5 / max(0.5, cam.aspect), 1, 1.45); const f = (FOV + fast * (ride ? 9 : 4)) * wide; this.fov = jump ? f : damp(this.fov, f, 3.5, raw);
    this.fadePosts(raw, pos, px, P.pos.y, pz); const b = this.blend; if (b) { b.t += raw * 1000; const t = min(1, b.t / b.ms), k = ease.inOut(t); cam.position.lerpVectors(b.p, pos, k); cam.quaternion.slerpQuaternions(b.q, this._q, k); this.setFov(lerp(b.f, this.fov, k)); if (t >= 1) { this.blend = null; b.res?.(true); } }
    else { cam.position.copy(pos); cam.quaternion.copy(this._q); this.setFov(this.fov); }
    this.playerFade = b ? 0 : 1 - smooth(0.62, 1.0, hypot(cam.position.x - px, cam.position.z - pz, max(0, cam.position.y - P.pos.y - (ride ? 1.75 : 1.5))));
    G.env?.focus?.set?.(px + fx * (ride ? 9 : 6), fy, pz + fz * (ride ? 9 : 6));
  }
  applyShake(raw) {
    const s = this._shake; if (!s) return; s.t += raw * 1000; if (s.t >= s.ms) { this._shake = null; return; } const k = s.a * (1 - s.t / s.ms) ** 2, t = s.t * 0.001 * 31 + s.s, c = this.cam;
    this.shakeOff.set(sin(t * 1.7) + sin(t * 2.9 + 1), sin(t * 2.1 + 2) + sin(t * 3.3), 0).multiplyScalar(0.09 * k).applyQuaternion(c.quaternion); this.shakeQ.setFromEuler(this._e.set(sin(t * 1.9 + 4) * 0.012 * k, sin(t * 1.5 + 5) * 0.010 * k, sin(t * 2.3) * 0.020 * k));
    c.position.add(this.shakeOff); c.quaternion.multiply(this.shakeQ); this.lastPos.copy(c.position); this.lastQ.copy(c.quaternion); this.shook = true;
  }
}
