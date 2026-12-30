// People of Albarrow: standing, strolling, chatting, and trainers who spot you. Also Marks, the little pennants that pop above heads.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, wrapAngle, ease, makeRng } from '../core/math.js';
import { wait } from '../core/tween.js';
import { humanSync } from './actor.js';
import { toVec } from './camera.js';
import { gait } from './player.js';
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math; const V = () => new THREE.Vector3();
const HEAD_FONT = '"Bahnschrift","Avenir Next Condensed","Arial Narrow",sans-serif';

// ---------- marks: '!' '?' and friends ----------
const MARKS = { '!': ['#FFB627', '#1E2230', '!'], danger: ['#B3264A', '#FBF8F0', '!'], '?': ['#FBF8F0', '#1A8F90', '?'], '...': ['#FBF8F0', '#465070', '…'], happy: ['#FBF8F0', '#B3264A', 'heart'], zzz: [null, '#FBF8F0', 'z'] };
const texes = new Map();
function markTex(kind) {
  if (texes.has(kind)) return texes.get(kind); const [bg, ink, ch] = MARKS[kind] ?? MARKS['!']; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (bg) { const card = () => { x.beginPath(); x.moveTo(34, 10); x.lineTo(112, 10); x.lineTo(94, 92); x.lineTo(68, 92); x.lineTo(56, 118); x.lineTo(50, 92); x.lineTo(16, 92); x.closePath(); }; card(); x.lineWidth = 12; x.strokeStyle = '#1E2230'; x.stroke(); x.fillStyle = bg; x.fill(); }
  x.fillStyle = ink; if (ch === 'heart') { x.translate(64, 54); x.scale(2.1, 2.1); x.beginPath(); x.moveTo(0, 13); x.bezierCurveTo(-22, -3, -11, -17, 0, -7); x.bezierCurveTo(11, -17, 22, -3, 0, 13); x.fill(); }
  else if (kind === 'zzz') { x.strokeStyle = '#1E2230'; for (const [px, py, s] of [[36, 88, 42], [66, 58, 54], [98, 26, 38]]) { x.font = `700 ${s}px ${HEAD_FONT}`; x.lineWidth = 9; x.strokeText('z', px, py); x.fillText('z', px, py); } }
  else { x.font = `700 ${ch === '…' ? 78 : 86}px ${HEAD_FONT}`; x.fillText(ch, 64, ch === '…' ? 36 : 55); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texes.set(kind, t); return t;
}
/** marks.pop('!', target, { h, ms, size }) → { stop() }. target: Vector3 or anything with .pos; h = metres above it. */
export class Marks {
  constructor() { this.live = []; this.pool = []; this.group = new THREE.Group(); this.group.name = 'marks'; G.engine.scene.add(this.group); }
  pop(kind, target, { h = 1.9, ms = 1100, size = 0.62, quiet = false } = {}) {
    for (const m of this.live) if (m.target === target) m.t = max(m.t, m.ms - 90); const s = this.pool.pop() ?? new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); s.material.map = markTex(kind); s.material.needsUpdate = !s.userData.used; s.userData.used = true; s.center.set(0.44, 0.06); s.renderOrder = 20; s.visible = true; this.group.add(s);
    const m = { s, target, h, ms, size, t: 0, kind, quiet, dead: false, stop() { this.t = max(this.t, this.ms - 120); } }; this.live.push(m); return m;
  }
  update(dt) {
    const cam = G.engine.camera; for (let i = this.live.length - 1; i >= 0; i--) { const m = this.live[i]; m.t += dt * 1000; if (m.t >= m.ms) { m.dead = true; m.s.visible = false; m.s.removeFromParent(); this.pool.push(m.s); this.live.splice(i, 1); continue; }
      const p = m.target.isVector3 ? m.target : m.target.pos; const a = clamp(m.t / 230), out = clamp((m.ms - m.t) / 120), k = ease.outBack(a) * out; const zz = m.kind === 'zzz'; m.s.position.set(p.x + (zz ? sin(m.t * 0.0016) * 0.12 : 0), p.y + m.h + (zz ? m.t / m.ms * 0.35 : 0), p.z); const d = m.s.position.distanceTo(cam.position); const sz = m.size * clamp(d / 9, 0.8, 3.2) * (m.quiet ? 0.8 : 1); m.s.scale.set(sz * max(0.001, k), sz * max(0.001, k) * (1 + (1 - a) * 0.5), 1); m.s.material.opacity = out; m.s.material.rotation = zz ? 0 : sin(m.t * 0.02) * 0.10 * max(0, 1 - m.t / 500); }
  }
  clear() { for (const m of this.live) { m.dead = true; m.s.removeFromParent(); this.pool.push(m.s); } this.live.length = 0; }
}

/** Frees everything one actor owns; geometry stays with the asset cache unless it was a stand-in. */
export function disposeActor(a) {
  if (!a) return; a.anim.onStep = null; a.root.traverse((o) => { if (o.isSkinnedMesh && o.name !== 'outline') o.skeleton?.dispose(); if (a.placeholder && o.isMesh) o.geometry.dispose(); }); a.root.removeFromParent(); a.mat.mats.forEach((m) => m.dispose()); if (a.blob) { a.blob.geometry.dispose(); a.blob.material.dispose(); }
}

// ---------- one person ----------
const VERB = /^(talk|speak|ask|chat|challenge|shop|buy|rest|heal|read|look|greet|show|board|ride|take)\b/i;
const _v = V(), _w = V(), _n = V();
let serial = 0;
export class Npc {
  constructor(mgr, def) {
    this.mgr = mgr; this.def = def; this.id = def.id ?? 'npc' + (++serial); this.model = Array.isArray(def.model) ? def.model[0] : def.model ?? 'villager_a'; this.name = def.name ?? def.label ?? ''; this.space = def.space ?? 'overworld'; this.pos = V(); this.vel = V(); this.yaw = def.yaw ?? 0; this.yawT = this.yaw; this.homeYaw = this.yaw; this.home = { x: def.x ?? 0, z: def.z ?? 0 }; this.pose = def.pose ?? null;
    this.anchor = new THREE.Object3D(); this.anchor.name = 'npc:' + this.id; this.anchor.visible = false; G.engine.scene.add(this.anchor); this.speed = 0; this.path = null; this.busy = 0; this.near = false; this.wait = 1 + mgr.rng() * 3; this.stroll = 0; this.turnHold = 0; this.gone = false; this.shown = false; this.tick = (++serial) % 3; this.acc = 0; this.leg = 0; this.lookT = 0; this.placed = false; this.saw = 0; this.said = 0;
    this.actor = null; this.swap(this.model); this.place(this.home.x, this.home.z, this.yaw);
    if (def.talk || def.trainer || def.interact) { const label = !def.label ? (this.name ? 'Talk to ' + this.name : 'Talk') : VERB.test(def.label) ? def.label : 'Talk to ' + def.label; this.offTalk = G.world?.addInteractable?.({ object: this.anchor, pos: this.pos, radius: def.radius ?? 2.1, label, enabled: () => this.canTalk(), onInteract: () => this.mgr.talk(this) }, this.space); }
  }
  /** Shows the real model as soon as it is in memory; until then the person simply is not there yet. */
  swap(id) { const path = 'humans/' + id; const put = () => { if (this.gone) return; this.dropActor(); this.actor = humanSync(id); G.engine.scene.add(this.actor.root); this.actor.root.visible = false; this.shown = false; this.actor.root.rotation.order = 'YXZ'; this.loaded = true; this.sync(); }; if (G.assets.ready.has(path)) put(); else { this.actor ??= humanSync(id); this.loaded = false; G.assets.get(path).then(() => put()); } }
  dropActor() { disposeActor(this.actor); this.actor = null; }
  get height() { return this.actor?.height ?? 1.6; }
  canTalk() { return !this.busy && this.shown && !this.gone && (this.def.enabled?.() ?? true); }
  ground(x, z) { const h = G.world?.heightAt?.(x, z); return Number.isFinite(h) ? h : 0; }
  place(x, z, yaw = this.yaw) { this.endPath(false); this.pos.set(x, this.ground(x, z), z); this.yaw = this.yawT = yaw; this.speed = 0; this.sync(); return this; }
  sync() { this.anchor.position.copy(this.pos); this.anchor.position.y += 1; this.anchor.updateMatrixWorld(); const a = this.actor; if (a) { a.root.position.copy(this.pos); a.root.rotation.y = this.yaw; a.anim.first = true; } }
  /** Resolves true on arrival, false if replaced. */
  walkTo(x, z, { run = false, speed = 0, stop = 0 } = {}) { this.endPath(false); return new Promise((res) => { const v = speed || (run ? 5.2 : 2.2), d = hypot(x - this.pos.x, z - this.pos.z); this.path = { x, z, v, stop, res, t: 0, max: d / v * 1.7 + 1.5, best: d, stall: 0 }; }); }
  endPath(ok) { const p = this.path; if (!p) return; this.path = null; p.res(ok); }
  face(t) { if (t == null) return Promise.resolve(); this.yawT = typeof t === 'number' ? t : (toVec(t, _v), atan2(_v.x - this.pos.x, _v.z - this.pos.z)); this.turnHold = 2.5; return new Promise((r) => { const t0 = performance.now(); const f = () => { if (this.gone || abs(wrapAngle(this.yawT - this.yaw)) < 0.08 || performance.now() - t0 > 900) r(); else requestAnimationFrame(f); }; f(); }); }
  play(n, d) { return this.actor?.play(n, d) ?? Promise.resolve(); }
  /** Speak through the UI with mouth, gesture and speaker name taken care of. */
  async say(lines, o = {}) { lines = [].concat(lines); const A = () => this.actor?.anim; const old = this.pose; this.said++; const n = this.said; const talk = (s) => { const a = A(); if (a) a.talking = 0.35 + String(s ?? '').length * 0.032; }; if (!this.pose || this.pose === 'ready') A()?.setPose('talk'); talk(lines[0]); try { return await G.ui?.say?.(lines, { speaker: this.name, ...o, onLine: (i) => { talk(lines[i]); o.onLine?.(i); } }); } finally { if (n === this.said) { const a = A(); if (a) { a.talking = 0; a.setPose(old); } } } }
  mark(kind, ms = 1100) { return this.mgr.marks.pop(kind, this, { h: this.height + 0.28, ms }); }
  remove() { if (this.gone) return; this.gone = true; this.endPath(false); this.offTalk?.(); this.anchor.removeFromParent(); this.dropActor(); this.mgr.drop(this); }

  update(dt, P, d2) { // d2 = squared distance to the player
    const w = this.path; let v = 0;
    if (w) { const dx = w.x - this.pos.x, dz = w.z - this.pos.z, d = hypot(dx, dz); w.t += dt; if (d <= max(w.stop, 0.04 + this.speed * dt) || w.t > w.max) { if (w.t > w.max || w.stop === 0) { this.pos.x = w.x; this.pos.z = w.z; } this.endPath(true); } else { v = min(w.v, 0.5 + d * 3.5); if (d < w.best - 0.02) { w.best = d; w.stall = 0; } else w.stall += dt; this.yawT = atan2(dx, dz) + this.steerRound(dx / d, dz / d, P, w); if (w.idle && abs(wrapAngle(this.yawT - this.yaw)) > 1.1) v *= 0.15; } if (w.idle && w.stall > 1.2) this.endPath(false); }
    this.speed = damp(this.speed, v, 9, dt); if (this.speed < 0.03) this.speed = 0;
    if (this.speed > 0) { const s = this.speed * dt, f = this.path ?? null; let mx = sin(this.yaw), mz = cos(this.yaw); if (f && !f.idle) { const dx = f.x - this.pos.x, dz = f.z - this.pos.z, d = hypot(dx, dz) || 1; const k = 0.7; mx = mx * (1 - k) + dx / d * k; mz = mz * (1 - k) + dz / d * k; } _w.set(this.pos.x + mx * s, this.pos.y, this.pos.z + mz * s); if (!f || f.stall < 0.6) G.world?.collide?.(_w, 0.3, NO_WATER); if (Number.isFinite(_w.x) && Number.isFinite(_w.z)) { this.pos.x = _w.x; this.pos.z = _w.z; } }
    this.pos.y = damp(this.pos.y, this.ground(this.pos.x, this.pos.z), 20, dt); this.yaw = dampAngle(this.yaw, this.yawT, this.speed > 0.2 ? 8 : 7, dt); this.anchor.position.set(this.pos.x, this.pos.y + 1, this.pos.z);
  }
  /** Slip round the player instead of walking into them. */
  steerRound(fx, fz, P, w) { if (!P || this.busy) return 0; const dx = P.x - this.pos.x, dz = P.z - this.pos.z, d = hypot(dx, dz); if (d > 1.7 || d < 0.01) return 0; const ahead = (dx * fx + dz * fz) / d; if (ahead < 0.35) return 0; if (w.idle && d < 1) w.stall += 0.02; return (dx * fz - dz * fx > 0 ? -1 : 1) * 0.9 * ahead; }
  /** Small-scale life between errands. */
  think(dt, d2) {
    const D = this.def, A = this.actor.anim; if (this.turnHold > 0) this.turnHold -= dt; const P = G.player?.pos; this.near = d2 < 22 && !!P && !this.asleep;
    if (this.near) { const dx = P.x - this.pos.x, dz = P.z - this.pos.z, a = wrapAngle(atan2(dx, dz) - this.yaw); if (abs(a) < 1.9) A.lookAt(a * 0.85, clamp(-(P.y - this.pos.y) * 0.3, -0.3, 0.3)); else A.lookAt(0, 0); if (d2 < 5.5 && !this.path && !this.busy && this.pose !== 'sit' && this.turnHold <= 0 && abs(a) > 0.9) this.yawT = this.yaw + a; }
    else { if ((this.lookT -= dt) < 0) { this.lookT = 2 + this.mgr.rng() * 4; A.lookAt((this.mgr.rng() - 0.5) * 1.1, (this.mgr.rng() - 0.6) * 0.2); } if (!this.path && !this.busy && this.turnHold <= 0 && !D.wander) this.yawT = this.homeYaw; }
    if (!D.wander || this.busy || this.path || (this.near && d2 < 7)) return; if ((this.wait -= dt) > 0) return; const R = this.mgr.rng; this.wait = 2 + R() * 5;
    if (R() < 0.28) { this.play(R.pick(['nod', 'shrug', 'wave', 'point'])); return; }
    let x, z; if (Array.isArray(D.wander)) { const q = D.wander[this.leg = (this.leg + 1) % D.wander.length]; x = q.x ?? q[0]; z = q.z ?? q[1]; if (q.wait) this.wait = q.wait; } else { const r = typeof D.wander === 'number' ? D.wander : 4, a = R() * PI * 2, k = Math.sqrt(R()) * r; x = this.home.x + sin(a) * k; z = this.home.z + cos(a) * k; if ((G.world?.waterDepth?.(x, z) ?? 0) > 0 || abs(this.ground(x, z) - this.pos.y) > 2.5) return; _w.set(x, this.pos.y, z); G.world?.collide?.(_w, 0.4, NO_WATER); x = _w.x; z = _w.z; }
    this.walkTo(x, z, { speed: 1.15 + R() * 0.4 }); if (this.path) { this.path.idle = true; this.path.max += 3; }
  }
}
const NO_WATER = { water: false };

/** How far a trainer sees, in metres, and how long you must stay in view before they speak up, in seconds. */
export const SIGHT = 4.5, LINGER = 0.9;
// ---------- everyone ----------
export class Npcs {
  constructor() { this.list = []; this.map = new Map(); this.marks = new Marks(); this.rng = makeRng(4417); this.frame = 0; this.spotting = null; this.calm = 0; this.scan = 0; }
  init() { G.bus.on('mode', ({ mode, prev }) => { if (mode === 'battle') this.marks.clear(); if (prev === 'battle') this.calm = 6; }); G.bus.on('space', () => { this.calm = 1.2; this.marks.clear(); }); }
  spawn(def) { this.map.get(def.id)?.remove(); const n = new Npc(this, def); this.list.push(n); this.map.set(n.id, n); return n; }
  get(id) { return this.map.get(id); }
  drop(n) { const i = this.list.indexOf(n); if (i >= 0) this.list.splice(i, 1); if (this.map.get(n.id) === n) this.map.delete(n.id); }
  clear() { for (const n of [...this.list]) n.remove(); }
  nearestTo(p, r = 5) { let best = null, bd = r * r; for (const n of this.list) { if (!n.shown) continue; const d = (n.pos.x - p.x) ** 2 + (n.pos.z - p.z) ** 2; if (d < bd) { bd = d; best = n; } } return best; }
  /** People are solid: nudges a mover out of anyone it overlaps. */
  pushOut(p, r) { let hit = false; for (const n of this.list) { if (!n.shown || n.ghost) continue; const dx = p.x - n.pos.x, dz = p.z - n.pos.z, m = r + 0.27, d2 = dx * dx + dz * dz; if (d2 >= m * m || abs(p.y - n.pos.y) > 1.5) continue; const d = Math.sqrt(d2) || 0.01; p.x = n.pos.x + dx / d * m; p.z = n.pos.z + dz / d * m; hit = true; } return hit; }

  async talk(n) { // the one doorway into every conversation
    if (n.busy || !n.def.talk && !n.def.trainer) return; n.busy++; n.endPath(false); const P = G.player; P?.freeze?.(); G.ui?.prompt?.(null); G.camera?.chat?.(n);
    try { if (n.pose !== 'sit') n.face(P); P?.face?.(n); await wait(160); if (n.def.talk) await n.def.talk(n); else await this.fight(n); }
    catch (e) { console.error('[npc talk]', n.id, e); } finally { n.busy--; n.wait = 2.5; n.turnHold = 1.2; P?.unfreeze?.(); G.camera?.chat?.(null); this.calm = max(this.calm, 0.6); }
  }

  // Trainers: easy-going. They have to be close, look straight at you, and see you linger before they ask for a match.
  // ------------------------------------------------------------------
  trainerId(n) { const t = n.def.trainer; return typeof t === 'string' ? t : t?.id; }
  beaten(n) { const id = this.trainerId(n), f = G.state?.flags ?? {}; return !!(n.beaten || f['beat_' + id] || f['trainer_' + id] || n.def.trainer?.done?.()); }
  armed() { const s = G.state; return G.mode === 'world' && G.input.context === 'world' && this.calm <= 0 && !this.spotting && !G.cheats.noEncounters && !G.player?.frozen && !G.player?.hop && !G.player?.walk && !!s?.party?.some?.((f) => f.hp > 0); }
  /** Can this trainer see the player? A cone in front, and nothing solid in between. */
  spots(n, d2) { const r = min(n.def.trainer?.range ?? n.def.sight ?? SIGHT, SIGHT); if (d2 > r * r) return false; const P = G.player, dx = P.pos.x - n.pos.x, dz = P.pos.z - n.pos.z, d = Math.sqrt(d2) || 1; if (abs(P.pos.y - n.pos.y) > 2.2) return false; if ((dx * sin(n.yaw) + dz * cos(n.yaw)) / d < (d < 1.4 ? 0.5 : 0.88)) return false; _v.set(n.pos.x, n.pos.y + 1.3, n.pos.z); _w.set(P.pos.x, P.pos.y + 1.1, P.pos.z); const k = G.world?.rayGround?.(_v, _w); return !Number.isFinite(k) || k > 0.97; }
  async spotted(n) {
    this.spotting = n; n.busy++; const P = G.player; P.freeze(); G.ui?.prompt?.(null);
    try { n.endPath(false); n.face(P); G.camera?.glance?.(n); G.audio?.sfx?.('alert', { vol: 0.6 }); n.mark('!', 1100); n.play('wave', 0.9); await wait(620); P.face(n);
      const dx = P.pos.x - n.pos.x, dz = P.pos.z - n.pos.z, d = hypot(dx, dz) || 1; if (d > 2.3) await n.walkTo(P.pos.x - dx / d * 2.0, P.pos.z - dz / d * 2.0, { speed: 2.2 }); n.face(P); G.camera?.chat?.(n); await wait(140);
      if (n.def.talk) await n.def.talk(n, { spotted: true }); else await this.fight(n); }
    catch (e) { console.error('[trainer]', n.id, e); } finally { n.busy--; this.spotting = null; n.eye = 0; G.camera?.chat?.(null); this.calm = 6; P.unfreeze(); if (n.def.wander === undefined && !n.gone) n.walkTo(n.home.x, n.home.z).then((ok) => { if (ok) n.yawT = n.homeYaw; }); }
  }
  /** Plain trainer battle for anyone the story has not scripted. */
  async fight(n) {
    const id = this.trainerId(n); const { TRAINERS } = await import('../data/trainers.js'); const { createFellkin } = await import('../battle/fellkin.js'); const t = TRAINERS[id]; if (!t) return; if (this.beaten(n)) { await n.say(t.lines?.lose ?? 'Good match, that.'); return; } await n.say(t.lines?.intro ?? 'Fancy a match?');
    const r = await G.battle?.start?.({ kind: 'trainer', foes: t.team.map((f) => createFellkin(f.id, f.level, { moves: f.moves })), trainer: t, arena: 'field', pos: G.player.pos.clone().lerp(n.pos, 0.5), yaw: atan2(n.pos.x - G.player.pos.x, n.pos.z - G.player.pos.z), canRun: false }); if (r?.outcome === 'win') { n.beaten = true; if (G.state) G.state.flags['beat_' + id] = true; await n.say(t.lines?.lose ?? 'Well played!'); } else if (r) await n.say(t.lines?.win ?? 'Better luck next time.');
  }

  update(dt, raw) {
    this.frame++; if (this.calm > 0) this.calm -= dt; this.marks.update(dt); const cam = G.engine.camera.position, P = G.player?.pos?.isVector3 ? G.player.pos : null, space = typeof G.world?.space === 'string' ? G.world.space : 'overworld', battle = G.mode === 'battle'; const armed = this.armed(), rig = G.camera;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const n = this.list[i], a = n.actor; if (!a || !n.loaded) continue; const dc2 = (n.pos.x - cam.x) ** 2 + (n.pos.z - cam.z) ** 2; const on = n.space === space && dc2 < 12100 && !battle && !n.hidden;
      if (!on) { if (n.shown || a.root.visible) { a.root.visible = false; n.shown = false; } if (n.path && !battle) n.update(dt, null, 1e9); continue; } if (!n.shown) { n.shown = true; n.pos.y = n.ground(n.pos.x, n.pos.z); n.sync(); } const d2 = P ? (n.pos.x - P.x) ** 2 + (n.pos.z - P.z) ** 2 : 1e9;
      const seen = typeof rig?.sees === 'function' && rig.frustum ? rig.sees(_n.set(n.pos.x, n.pos.y + 0.9, n.pos.z), 2.6) : true; a.root.visible = seen;
      n.acc += dt; if (dc2 > 3600 && (this.frame + n.tick) % 3) continue; const k = n.acc; n.acc = 0; if (k <= 0) continue;
      n.think(k, d2); n.update(k, P, d2); a.root.position.copy(n.pos); a.root.rotation.y = n.yaw; const st = clamp(n.speed); if (n.pose && a.anim.pose === null && st < 0.1) a.anim.setPose(n.pose); else if (st >= 0.1 && a.anim.pose === n.pose && n.pose !== null) a.anim.setPose(null); if (seen) { const q = min(k, 0.1); gait(a.anim, n.speed, q); a.update(q); } const far = dc2 > 2500; if (n.far !== far) { n.far = far; a.root.traverse((o) => { if (o.name === 'outline') o.visible = !far; else if (o.isSkinnedMesh) o.castShadow = !far && !/^(glow|eye)/.test(o.material.name); }); }
      if (n.def.trainer && !n.busy) { // a puzzled look first: walk on by and nothing comes of it
        if (armed && !this.spotting && d2 < SIGHT * SIGHT && !this.beaten(n) && this.spots(n, d2)) { if (!n.eye) n.mark('?', LINGER * 1000); n.eye = (n.eye || 0) + k; if (n.eye >= LINGER) { n.eye = 0; this.spotted(n); } } else if (n.eye) n.eye = max(0, n.eye - k * 0.5);
      }
    }
  }
}
