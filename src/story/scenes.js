// Cutscenes: the Stage toolbox (actors, shots, dialogue, skipping), the little sets we build ourselves, and every scripted scene.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { G } from '../core/game.js';
import { tween, wait as pause } from '../core/tween.js';
import { clamp, lerp, damp, dampAngle, ease } from '../core/math.js';
import { createCreature, createHuman } from '../actors/actor.js';
import { toon, glow, addOutline, toonGlobals } from '../gfx/toon.js';
import { el, kbd } from '../ui/kit.js';
import { SPEAKERS, STARTERS } from './cast.js';

export const has = (s) => !!s && !s.missing;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const groundY = (x, z) => { const y = has(G.world) ? G.world.heightAt(x, z) : 0; return Number.isFinite(y) ? y : 0; };
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const P = (h) => h?.pos ?? h;
/** Real-time safety net round promises owned by other systems, so a lost callback can never strand the player. */
export const within = (p, ms) => { let t; return Promise.race([Promise.resolve(p), new Promise((r) => { t = setTimeout(r, ms); })]).finally(() => clearTimeout(t)); };

// ── Scene-only actors ────────────────────────────────────────────────────────
export class Extra {
  constructor(actor, x, z, yaw = 0, y = null) { this.actor = actor; this.lockY = y; this.yaw = this.want = yaw; this.goal = null; this.arrive = null; this.fly = null; actor.root.position.set(x, y ?? groundY(x, z), z); actor.root.rotation.y = yaw; G.engine.scene.add(actor.root); }
  get pos() { return this.actor.root.position; }
  walkTo(x, z, { run = false, speed = run ? 5.6 : 2.6 } = {}) { this.arrive?.(); return new Promise((r) => { this.goal = { x, z, speed }; this.arrive = r; }); }
  face(t) { this.want = yawTo(this.pos, P(t)); return this; }
  place(x, z, yaw = this.yaw, y = this.lockY) { this.goal = null; this.arrive?.(); this.arrive = null; this.lockY = y; this.pos.set(x, y ?? groundY(x, z), z); this.yaw = this.want = yaw; this.actor.root.rotation.y = yaw; return this; }
  play(n, d) { return this.actor.play(n, d); }
  update(dt) {
    const p = this.pos; let v = 0;
    if (this.goal) { const g = this.goal, dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz), s = g.speed * dt; if (d <= s + 0.02) { p.x = g.x; p.z = g.z; this.goal = null; const a = this.arrive; this.arrive = null; a?.(); } else { p.x += dx / d * s; p.z += dz / d * s; this.want = Math.atan2(dx, dz); v = g.speed; } }
    if (this.fly) this.fly(dt, this); else p.y = this.lockY ?? groundY(p.x, p.z);
    this.yaw = dampAngle(this.yaw, this.want, 10, dt); this.actor.root.rotation.y = this.yaw; this.actor.anim.setSpeed(v || this.pace || 0); this.actor.update(dt);
  }
  remove() { this.arrive?.(); this.arrive = null; const a = this.actor; a.dispose(); a.mat?.mats?.forEach((m) => m.dispose()); if (a.blob) { a.blob.geometry.dispose(); a.blob.material.dispose(); } }
}
const standInPlayer = { pos: V(), actor: null, walkTo: async () => {}, face() {}, play: async () => {} };
const playerHandle = { get pos() { return G.player.pos; }, get actor() { return G.player.actor; }, get yaw() { return G.player.yaw ?? 0; }, walkTo: (x, z, o) => G.player.walkTo(x, z, o), face: (t) => G.player.face(P(t)), play: (n, d) => G.player.actor?.play?.(n, d) ?? Promise.resolve() };
export const me = () => (has(G.player) && G.player.pos?.isVector3 ? playerHandle : standInPlayer);
const headY = (h) => (h?.actor?.height ?? 1.55) * (h?.actor?.scale ?? 1) * 0.88;

/** One running script. Everything it borrows (input, mode, camera, actors, sets) goes back in exit(), whatever happened. */
export class Stage {
  constructor(story, name, o = {}) {
    this.story = story; this.name = name; this.o = { film: true, skippable: true, release: 700, ...o }; this.extras = []; this.sets = []; this.ticks = []; this.black = 0; this.held = 0; this.age = 0; this.done = false; this.arm();
  }
  arm() { this.skipping = false; this.skipped = new Promise((r) => { this._skip = r; }); }
  enter() {
    G.ui.prompt?.(null); if (has(G.player)) G.player.freeze?.(); this.pop = G.input.push('dialog');
    if (this.o.film) this.film();
  }
  /** Go widescreen. Chats start without it and call this when they turn into a scene. */
  film() { this.o.film = true; G.setMode('cutscene'); G.ui.hud?.(false); G.ui.letterbox?.(true); }
  async exit() {
    if (this.done) return; this.done = true; this.chip?.remove(); this.chip = null; this._skip();
    for (const e of this.extras) e.remove(); for (const s of this.sets) s.dispose(); this.extras.length = this.sets.length = this.ticks.length = 0;
    this.pop?.(); if (has(G.player)) G.player.unfreeze?.();
    if (this.o.film) { G.ui.letterbox?.(false); if (this.o.release !== null) G.camera.release?.(this.black > 0.5 ? 0 : this.o.release); if (this.o.world !== false) { G.setMode('world'); G.ui.hud?.(true); } }
    if (this.black > 0) { this.black = 0; await within(G.ui.fade?.(0, 450), 1500); }
  }
  update(dt, raw) {
    for (const e of this.extras) e.update(dt); for (const f of this.ticks) f(dt);
    if (!this.o.film || !this.o.skippable) return; this.age += raw;
    const h = G.input.isHeld('interact') || G.input.isHeld('jump'); this.held = h && !this.locked ? this.held + raw : 0;
    if (this.locked && !h) this.locked = false; if (this.held > 0.95 && !this.skipping) this.skip();
    if (this.skipping && this.talking && G.input.context === 'dialog') G.input.press('interact');
    this.skipChip();
  }
  skipChip() {
    const show = !this.skipping && !this.quiet && this.held > 0.12;
    if (show && !this.chip) { this.chip = el('div', 'hint', '<span>Hold to skip</span><i style="display:block;width:92px;height:6px;background:rgba(251,248,240,.28);transform:skewX(-24deg);overflow:hidden"><b style="display:block;height:100%;background:var(--gold);transform-origin:left;transform:scaleX(0)"></b></i>', document.getElementById('ui')); this.chip.style.cssText = 'position:absolute;right:28px;bottom:22px;z-index:70;color:var(--chalk);font:700 15px var(--head);text-shadow:0 1px 3px rgba(20,22,40,.7)'; this.bar = this.chip.querySelector('b'); }
    if (this.chip) { this.chip.style.opacity = show ? 1 : 0; this.bar.style.transform = `scaleX(${clamp((this.held - 0.12) / 0.83)})`; }
  }
  skip() { this.skipping = true; this._skip(); for (const e of this.extras) if (e.goal) e.place(e.goal.x, e.goal.z, e.want); }
  /** Choices always get the player's own answer, so skipping ends there and needs a fresh key press afterwards. */
  unskip() { if (this.skipping) this.arm(); this.held = 0; this.locked = true; }
  race(p) { return this.skipping ? Promise.resolve() : Promise.race([p, this.skipped]); }
  wait(ms) { return this.race(pause(ms)); }
  // Dialogue ------------------------------------------------------------------
  handle(who) { return typeof who !== 'string' ? who : who === 'player' ? me() : this.cast?.[who] ?? this.story.person(who); }
  async say(who, lines, o = {}) {
    lines = [].concat(lines); if (this.skipping || !lines.length) return; const h = this.handle(who), anim = () => h?.actor?.anim; const acts = lines.map((l) => /^@(\w+)\s+/.exec(l)?.[1] ?? null), text = lines.map((l) => this.story.fill(l.replace(/^@\w+\s+/, '')));
    const line = (i) => { if (acts[i]) h?.actor?.play?.(acts[i]); const a = anim(); if (a) a.talking = 0.3 + text[i].length * 0.026; };
    this.talking = true; try { await G.ui.say?.(text, { speaker: o.speaker ?? SPEAKERS[who] ?? h?.def?.name ?? '', portrait: o.face === false ? null : this.story.face(who), auto: o.auto, onLine: line }); } finally { this.talking = false; const a = anim(); if (a) a.talking = 0; }
  }
  async choose(prompt, options, o = {}) { this.unskip(); const i = await G.ui.choose?.(this.story.fill(prompt), options, { portrait: o.who ? this.story.face(o.who) : null, ...(o.who ? { speaker: SPEAKERS[o.who] } : {}), ...o }); this.locked = true; return Number.isInteger(i) ? i : 0; }
  /** One big key, one big moment. True when it is pressed; false when skipped, waved past with E, or left alone for a while. */
  async press(action, title, sub, ms = 14000) {
    if (this.skipping) return false; const c = el('div', 'card ink', `<div style="display:flex;align-items:center;gap:1.5rem"><span class="story-key" style="font-size:3.25rem;line-height:1">${kbd(action)}</span><span><b class="hd" style="display:block;font-size:1.875rem;line-height:1.1">${title}</b><small style="font-size:1.0625rem;opacity:.86">${sub}</small></span></div>`, document.getElementById('ui')); c.style.cssText = 'position:absolute;top:auto;height:auto;width:max-content;left:50%;bottom:16%;filter:drop-shadow(0 6px 14px rgba(20,22,40,.4));transform:translateX(-50%);padding:1.125rem 2.25rem 1.25rem 1.75rem;z-index:30;border-bottom:4px solid var(--gold)';
    const k = c.querySelector('kbd'); Object.assign(k.style, { fontSize: '2.5rem', minWidth: '4rem', height: '4rem', borderRadius: '.625rem' }); k.animate([{ transform: 'none', boxShadow: '0 .375rem 0 #CFC6B2, 0 0 0 0 rgba(255,182,39,.85)' }, { transform: 'translateY(.3rem)', boxShadow: '0 .0625rem 0 #CFC6B2, 0 0 0 1.125rem rgba(255,182,39,0)' }, { transform: 'none', boxShadow: '0 .375rem 0 #CFC6B2, 0 0 0 1.25rem rgba(255,182,39,0)' }], { duration: 1050, iterations: Infinity, easing: 'ease-in-out' });
    c.animate([{ opacity: 0, transform: 'translateX(-50%) translateY(2rem)' }, { opacity: 1, transform: 'translateX(-50%)' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }); const offs = []; let t = 0;
    try { return await this.race(new Promise((done) => { offs.push(G.input.on('dialog', action, (rep) => !rep && done(true))); setTimeout(() => offs.push(G.input.on('dialog', 'interact', (rep) => !rep && done(false))), 1400); t = setTimeout(() => done(false), ms); })) === true; } finally { clearTimeout(t); offs.forEach((f) => f()); c.remove(); this.locked = true; this.held = 0; }
  }
  // Actors --------------------------------------------------------------------
  async creature(id, x, z, yaw = 0, { scale = 1, y = null, gilded = false } = {}) { const a = await createCreature(id, { gilded, ...(scale !== 1 ? { scale } : {}) }); return this.own(new Extra(a, x, z, yaw, y)); }
  async human(id, x, z, yaw = 0, { y = null } = {}) { const a = await createHuman(id); return this.own(new Extra(a, x, z, yaw, y)); }
  own(e) { if (this.done) e.remove(); else this.extras.push(e); return e; }
  drop(e) { const i = this.extras.indexOf(e); if (i >= 0) { this.extras.splice(i, 1); e.remove(); } }
  set(s) { G.engine.scene.add(s.group); this.sets.push(s); if (s.update) this.ticks.push(s.update); return s; }
  strike(s) { const i = this.sets.indexOf(s); if (i >= 0) { this.sets.splice(i, 1); const k = this.ticks.indexOf(s.update); if (k >= 0) this.ticks.splice(k, 1); s.dispose(); } }
  act(who, name) { return this.skipping ? Promise.resolve() : this.race(within(this.handle(who)?.actor?.play?.(name), 4000)); }
  face(a, b) { this.handle(a)?.face?.(this.handle(b)); }
  look(a, b) { this.face(a, b); this.face(b, a); }
  /** Walk with a guarantee: skipping, a blocked path or a lost promise all end at the mark. */
  async walk(who, x, z, o = {}) {
    const h = this.handle(who); if (!h) return; const d = Math.hypot(h.pos.x - x, h.pos.z - z); const ms = Math.min(12000, 1500 + d / (o.run ? 4 : 2) * 1000);
    if (!this.skipping) await this.race(within(h.walkTo(x, z, o), ms));
    if (Math.hypot(h.pos.x - x, h.pos.z - z) > 0.6) this.put(who, x, z, o.yaw);
  }
  put(who, x, z, yaw) {
    const h = this.handle(who); if (!h) return; const w = yaw ?? h.yaw ?? 0; if (h === playerHandle) return void G.player.teleport?.(x, z, w); if (h === standInPlayer) return void h.pos.set(x, 0, z);
    if (h.place) return void h.place(x, z, w); h.pos.x = x; h.pos.z = z; h.pos.y = groundY(x, z); if (yaw !== undefined) { h.yaw = yaw; if (h.actor?.root) h.actor.root.rotation.y = yaw; }
  }
  // Camera --------------------------------------------------------------------
  /** Keep a frame out of hills and walls. A blocked side view swaps to the other side before it settles for moving closer. */
  safe(f) {
    if (!has(G.world) || f.free) return f; const lift = (q) => { if (G.world.space === 'overworld') q.pos.y = Math.max(q.pos.y, groundY(q.pos.x, q.pos.z) + 0.45); const k = G.world.rayGround?.(q.look, q.pos); return typeof k === 'number' ? k : 1; };
    let k = lift(f); if (k < 0.98 && f.other) { const o = f.other(), k2 = lift(o); if (k2 > k) { f.pos.copy(o.pos); f.look.copy(o.look); k = k2; } } if (k < 0.98 && k > 0 && f.pull !== false) f.pos.lerpVectors(f.look, f.pos, Math.max(0.45, k * 0.94)); return f;
  }
  cut(f) { this.safe(f); this.focus(f); G.camera.shot?.({ pos: f.pos, look: f.look, fov: f.fov ?? 38 }, 0); return f; }
  /** Shadows and grass follow env.focus, which the follow camera stops driving during a shot. */
  focus(f) { if (has(G.env)) G.env.focus?.copy?.(f.focus ?? f.look); }
  go(f, ms = 1200, e = 'inOut') { this.safe(f); this.focus(f); return this.race(within(Promise.all([G.camera.shot?.({ pos: f.pos, look: f.look, fov: f.fov ?? 38 }, ms, e), pause(ms)]), ms * 4 + 1000)); }
  /** Cut to a, move to b. */
  async move(a, b, ms, e = 'inOut') { if (this.skipping) return; this.cut(a); await this.go(b, ms, e); }
  /** Cut to a frame that keeps breathing (a slow push) while people talk. */
  hold(f, push = 0.12, ms = 9000) { if (this.skipping) return; this.cut(f); const pos = f.pos.clone().lerp(f.look, push); G.camera.shot?.({ pos, look: f.look.clone(), fov: f.fov ?? 38 }, ms, 'out'); }
  frame(x, h, z, lx, lh, lz, fov = 38) { return { pos: V(x, groundY(x, z) + h, z), look: V(lx, groundY(lx, lz) + lh, lz), fov }; }
  /** Nudge a frame so its subject sits right of centre and a little high: the chalk ribbon owns the lower left. */
  clear(f, x = 0.2, y = 0.16) { const dx = f.look.x - f.pos.x, dz = f.look.z - f.pos.z, d = Math.hypot(dx, dz) || 1, k = f.pos.distanceTo(f.look) * Math.tan(f.fov * Math.PI / 360); f.look.x += dz / d * k * x * 1.78; f.look.z -= dx / d * k * x * 1.78; f.look.y -= k * y; return f; }
  /** Both of them, from the side, a little nearer to b so that a (the speaker) shows their face. */
  two(a, b, o = {}) {
    const { side = 1, dist = 2.7, h = 1.3, look = 1.05, fov = 34, bias = 0.42, swing = 0.32, last = false } = o;
    const A = this.handle(a).pos, B = this.handle(b).pos; const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 1; const fx = dx / d, fz = dz / d, r = dist + d * 0.75; const m = V(lerp(A.x, B.x, bias), lerp(A.y, B.y, bias), lerp(A.z, B.z, bias));
    return this.clear({ pos: V(m.x + fz * side * r + fx * r * swing, m.y + h, m.z - fx * side * r + fz * r * swing), look: V(m.x, m.y + look, m.z), fov, other: last ? null : () => this.two(a, b, { ...o, side: -side, last: true }) }, 0.12, 0.12);
  }
  over(a, b, { side = 1, back = 1.75, out = 0.95, h = 0.16, fov = 36 } = {}) {
    const A = this.handle(a), B = this.handle(b), p = A.pos, q = B.pos; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d;
    return this.clear({ pos: V(p.x - fx * back + fz * side * out, p.y + headY(A) + h, p.z - fz * back - fx * side * out), look: V(q.x, q.y + headY(B) - 0.08, q.z), fov, pull: false }, 0.02, 0.2);
  }
  close(a, { turn = 0.42, dist = 2.15, h = 0, fov = 30, drop = 0.1 } = {}) {
    const A = this.handle(a), y = (A.yaw ?? A.actor?.root?.rotation.y ?? 0) + turn, H = headY(A), k = Math.max(1, H / 1.36) * dist; return this.clear({ pos: V(A.pos.x + Math.sin(y) * k, A.pos.y + H + h, A.pos.z + Math.cos(y) * k), look: V(A.pos.x, A.pos.y + H - drop, A.pos.z), fov, pull: false }, 0.2, 0.1);
  }
  async fade(a, ms = 450, color) { this.black = a; await within(G.ui.fade?.(a, this.skipping ? Math.min(ms, 160) : ms, color), ms + 1500); }
  sfx(n, o) { G.audio.sfx?.(n, o); }
  /** Battles borrow the screen, then hand the film look back. */
  async battle(o) { this.quiet = true; this.held = 0; if (this.o.film) G.ui.letterbox?.(false); const vis = (v) => { for (const e of this.extras) e.actor.root.visible = v; for (const x of this.sets) x.group.visible = v; }; vis(false); try { return await this.story.fight(o); } finally { vis(true); this.arm(); this.quiet = false; this.locked = true; if (this.o.film) this.story.music(this.story.track, 0.8); if (this.o.film) { G.setMode('cutscene'); G.ui.hud?.(false); G.ui.letterbox?.(true); } } }
}

// ── Sets and props we build ourselves ────────────────────────────────────────
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
/** Position a geometry and give it one flat vertex colour, ready to merge. */
const part = (g, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
  if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; } for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.applyMatrix4(_m.compose(V(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), V(sx, sy, sz))); _c.set(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) _c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
};
const merge = (parts) => { const g = mergeGeometries(parts); parts.forEach((p) => p.dispose()); return g; };
const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const cyl = (r0, r1, h, n = 16) => new THREE.CylinderGeometry(r0, r1, h, n);
const ball = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
const solid = (g, o = {}) => { const m = new THREE.Mesh(g, toon({ vertexColors: true, ...o })); m.castShadow = m.receiveShadow = true; return m; };
const inked = (g, o) => { const w = new THREE.Group(), m = solid(g, o); w.add(m); addOutline(m); w.userData.mesh = m; return w; };
const free = (group) => () => { group.removeFromParent(); group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.name !== 'outline') { o.material.map?.dispose(); o.material.dispose(); } } }); };

/** Tether orb: amber glass globe in a hinged brass lattice. */
export function orbMesh(r = 0.09) {
  const g = new THREE.Group(); const T = (a, rx, ry, k = 0.085) => part(new THREE.TorusGeometry(r * 1.02 * a, r * k, 8, 28), '#C9913A', 0, 0, 0, rx, ry);
  const ring = (y) => part(new THREE.TorusGeometry(r * Math.sqrt(1.04 - y * y), r * 0.07, 8, 26), '#A8702A', 0, y * r, 0, Math.PI / 2);
  g.add(solid(merge([T(1, 0, 0), T(1, 0, Math.PI / 3), T(1, 0, -Math.PI / 3), ring(0.42), ring(-0.42), part(cyl(r * 0.3, r * 0.42, r * 0.22, 14), '#7A4E1E', 0, r * 1.04, 0), part(new THREE.TorusGeometry(r * 0.2, r * 0.06, 8, 18), '#C9913A', 0, r * 1.32, 0), part(cyl(r * 0.42, r * 0.34, r * 0.2, 14), '#7A4E1E', 0, -r * 1.02, 0)])));
  const heart = new THREE.Mesh(ball(r * 0.93), glow({ color: '#FFAA33', strength: 1.25, transparent: true, opacity: 0.88 })); g.add(heart); g.userData.heart = heart; return g;
}
/** The hay-cart the three starters are presented on. */
export function hayCart() {
  const W = '#9A6A3E', D = '#7A4F2C', H = '#E9C465', parts = [part(box(2.5, 0.12, 1.25), W, 0, 0.78, 0)];
  for (const s of [-1, 1]) { parts.push(part(box(2.6, 0.26, 0.08), W, 0, 0.98, s * 0.62), part(box(0.1, 0.12, 1.3), D, s * 0.85, 0.68, 0), part(box(1.5, 0.09, 0.09), D, -1.95, 0.7, s * 0.3, 0, 0, 0.1)); for (const x of [-1.2, 0, 1.2]) parts.push(part(box(0.08, 0.42, 0.1), D, x, 0.98, s * 0.68));
    const wx = 0.35, wz = s * 0.78; parts.push(part(new THREE.TorusGeometry(0.56, 0.06, 8, 30), D, wx, 0.6, wz), part(cyl(0.12, 0.12, 0.2, 14), '#5E3B20', wx, 0.6, wz, Math.PI / 2)); for (let i = 0; i < 4; i++) parts.push(part(box(1.08, 0.06, 0.05, 0.01), W, wx, 0.6, wz, 0, 0, i * Math.PI / 4)); }
  for (const [x, y, z, a, b, c] of [[-0.7, 0.93, 0, 0.62, 0.2, 0.5], [0.1, 0.95, 0.05, 0.74, 0.24, 0.52], [0.8, 0.92, -0.02, 0.52, 0.19, 0.5]]) parts.push(part(ball(1, 18, 10), H, x, y, z, 0, 0, 0, a, b, c));
  for (let i = 0; i < 26; i++) { const a = i * 2.4, x = -1.05 + (i % 9) * 0.26; parts.push(part(box(0.34, 0.018, 0.022, 0.006), i % 3 ? '#F3D681' : '#D7AC48', x, 1.07 + (i % 4) * 0.03, Math.sin(a) * 0.5, 0.2 * Math.sin(a * 2), a, 0.25 * Math.cos(a * 3))); }
  const g = inked(merge(parts)); return { group: g, dispose: free(g), top: 1.13 };
}
/** Enamelled shield won from a captain. kind 'moss' = sprig, 'gale' = gull over waves. */
export function crestMesh(kind) {
  const [a, b, c] = kind === 'gale' ? ['#1D3E6E', '#F6BE2C', '#FBF8F0'] : ['#2F7D46', '#FFB627', '#FBF3DC'];
  const S = (k) => { const s = new THREE.Shape(); s.moveTo(0, -0.62 * k); s.bezierCurveTo(-0.42 * k, -0.36 * k, -0.5 * k, -0.02 * k, -0.48 * k, 0.4 * k); s.quadraticCurveTo(-0.22 * k, 0.4 * k, 0, 0.56 * k); s.quadraticCurveTo(0.22 * k, 0.4 * k, 0.48 * k, 0.4 * k); s.bezierCurveTo(0.5 * k, -0.02 * k, 0.42 * k, -0.36 * k, 0, -0.62 * k); return s; };
  const ex = (s, d, z, hex, bev = 0.03) => part(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 18 }), hex, 0, 0, z);
  const blob = (pts) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); s.splineThru(pts.slice(1).map((p) => new THREE.Vector2(p[0], p[1]))); return s; }; const parts = [ex(S(1), 0.1, -0.05, b), ex(S(0.84), 0.03, 0.06, a, 0.012), ex(S(0.84), 0.03, -0.1, a, 0.012)];
  if (kind === 'gale') { const wave = (y, w) => blob([[-w, y], [-w * 0.6, y + 0.07], [-w * 0.2, y], [w * 0.2, y + 0.07], [w * 0.6, y], [w, y + 0.06], [w * 0.7, y - 0.06], [0, y - 0.05], [-w * 0.7, y - 0.07], [-w, y]]); parts.push(ex(wave(-0.14, 0.32), 0.03, 0.1, c, 0.008), ex(wave(-0.3, 0.22), 0.03, 0.1, c, 0.008), ex(blob([[-0.34, 0.17], [-0.18, 0.27], [0, 0.13], [0.18, 0.27], [0.34, 0.17], [0.17, 0.2], [0.03, 0.04], [-0.03, 0.04], [-0.17, 0.2], [-0.34, 0.17]]), 0.03, 0.1, c, 0.008)); }
  else { const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; if (t < 0.4) pts.push(V(-0.02, -0.46 + t * 1.15, 0.12)); else { const u = (t - 0.4) / 0.6, r = 0.17 * (1 - u * 0.86), a = Math.PI - u * 8.2; pts.push(V(0.15 + Math.cos(a) * r, 0.0 + Math.sin(a) * r + 0.06, 0.12)); } }
    parts.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.03, 10), c), part(ball(0.045, 14, 10), c, pts[40].x, pts[40].y, 0.12)); for (let i = 0; i < 7; i++) { const y = -0.32 + i * 0.075, l = 0.12 + Math.sin((i + 1) / 8 * Math.PI) * 0.1; parts.push(part(new THREE.CapsuleGeometry(0.018, l, 4, 10), c, -0.03 - l * 0.46, y + l * 0.3, 0.115, 0, 0, 0.95)); } for (const y of [-0.3, -0.2]) parts.push(part(new THREE.CapsuleGeometry(0.018, 0.13, 4, 10), c, 0.07, y - 0.02, 0.115, 0, 0, -1.2)); }
  return inked(merge(parts), { rim: 2 });
}
/** The Surge Band: three turns of chalk-white cord, a claret thong, and a gold bead with the hare's haunch-spiral on it. */
export function bandMesh() {
  const ring = (r, k, y, hex) => part(new THREE.TorusGeometry(r, k, 10, 36), hex, 0, y, 0, Math.PI / 2), parts = [ring(0.078, 0.0135, 0.02, '#FBF8F0'), ring(0.081, 0.0135, 0, '#FFFFFF'), ring(0.078, 0.0135, -0.02, '#FBF8F0'), ring(0.0865, 0.006, 0.011, '#B3264A'), ring(0.0865, 0.006, -0.011, '#B3264A')];
  const pts = []; for (let i = 0; i <= 26; i++) { const u = i / 26, a = u * 9.4, r = 0.006 + u * 0.021; pts.push(V(Math.cos(a) * r, Math.sin(a) * r, 0.103)); } parts.push(part(cyl(0.034, 0.034, 0.02, 24), '#E9A62A', 0, 0, 0.09, Math.PI / 2), part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0042, 6), '#FFF6DC')); return inked(merge(parts), { rim: 2 });
}
/** The Albarrow Cup: tall silver-gilt cup, twin hare-ear handles, claret ribbon, chalk base. */
export function cupMesh() {
  const pts = [[0, 0.3], [0.05, 0.3], [0.05, 0.36], [0.035, 0.42], [0.07, 0.47], [0.16, 0.53], [0.215, 0.64], [0.235, 0.78], [0.255, 0.8], [0.225, 0.805], [0.2, 0.66], [0.12, 0.55], [0, 0.52]].map(([x, y]) => new THREE.Vector2(x, y)); const parts = [part(new THREE.LatheGeometry(pts, 36), '#FFC24A'), part(cyl(0.12, 0.15, 0.1, 28), '#FBF3DC', 0, 0.25, 0), part(cyl(0.16, 0.18, 0.12, 28), '#B3264A', 0, 0.14, 0), part(cyl(0.19, 0.2, 0.06, 28), '#FBF3DC', 0, 0.05, 0), part(new THREE.TorusGeometry(0.06, 0.02, 8, 24), '#B3264A', 0, 0.45, 0, Math.PI / 2)];
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([V(s * 0.13, 0.565, 0), V(s * 0.27, 0.55, 0), V(s * 0.345, 0.65, 0), V(s * 0.31, 0.76, 0), V(s * 0.225, 0.775, 0)]); parts.push(part(new THREE.TubeGeometry(c, 20, 0.02, 10), '#E79A1E'), part(ball(1, 18, 14), '#FFC24A', s * 0.225, 0.985, -0.01, 0, 0, s * -0.2, 0.062, 0.225, 0.03), part(ball(1, 16, 12), '#B3264A', s * 0.223, 0.975, 0.014, 0, 0, s * -0.2, 0.036, 0.165, 0.016), part(box(0.05, 0.24, 0.012, 0.004), '#B3264A', s * 0.07, 0.36, 0.1, 0.25, 0, s * 0.3)); }
  return inked(merge(parts), { rim: 2 });
}
export const CLUB = {
  moss: { id: 'moss', space: 'mossgate_pitch', arena: 'mossgate', captain: 'fern', petals: 'leaf', color: '#7CBF45', name: 'Mossgate Ground', door: { space: 'overworld', x: 0, z: -278.5, yaw: 0 } },
  gale: { id: 'gale', space: 'gullhaven_pitch', arena: 'gullhaven', captain: 'nerys', petals: 'splash', color: '#8FD3F2', name: 'Gullhaven Ground', door: { space: 'overworld', x: 225, z: 87.5, yaw: Math.PI } },
};
/** Scarves in the away end for a captain's match; Jory brings his own lot to the final. */
const AWAY = { moss: ['#2B8584', '#E2A63A'], gale: ['#2B8584', '#F3E6CB'] };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const HEAD = '700 {}px "Bahnschrift","Avenir Next Condensed","Arial Narrow",sans-serif';
/** Pickup: a brown-paper parcel tied with amber twine. */
const parcelGeo = () => merge([part(box(0.34, 0.2, 0.26, 0.035), '#C89B62', 0, 0.11, 0), part(box(0.05, 0.215, 0.275, 0.012), '#FFB627', 0.03, 0.11, 0), part(box(0.355, 0.215, 0.05, 0.012), '#FFB627', 0, 0.11, 0.02), part(new THREE.TorusGeometry(0.045, 0.014, 8, 18), '#FFB627', -0.02, 0.245, 0.02, 0.5, 0.5), part(new THREE.TorusGeometry(0.045, 0.014, 8, 18), '#FFB627', 0.08, 0.245, 0.02, 0.5, -0.5), part(ball(0.022, 12, 8), '#D98E00', 0.03, 0.225, 0.02), part(box(0.1, 0.006, 0.06, 0.003), '#FBF8F0', -0.1, 0.216, -0.06, 0, 0.4)]);
export const parcelMesh = () => inked(parcelGeo());
const bellGeo = () => { const pr = [[0, 0.17], [0.045, 0.165], [0.06, 0.13], [0.07, 0.06], [0.1, 0.02], [0.11, 0], [0.095, 0], [0, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(); return merge([part(new THREE.LatheGeometry(pr, 24), '#F2B233', 0, 0.03, 0, 0, 0, 0.5), part(cyl(0.02, 0.024, 0.13, 12), '#7A4F2C', -0.1, 0.245, 0, 0, 0, 0.5), part(ball(0.03, 12, 8), '#8A5A1E', 0.03, 0.02, 0), part(box(0.05, 0.2, 0.01, 0.003), '#B3264A', -0.14, 0.13, 0.03, 0.3, 0, -0.3), part(box(0.05, 0.17, 0.01, 0.003), '#2F7D46', -0.16, 0.14, -0.02, -0.3, 0, -0.55)]); };
export const bellMesh = () => inked(bellGeo());
/** Corner-flag pennant that floats over whoever the story wants you to see next. */
export function markerMesh() {
  const f = new THREE.Shape(); f.moveTo(0, 0.44); f.lineTo(0.42, 0.29); f.lineTo(0, 0.14); f.closePath(); const g = merge([part(cyl(0.018, 0.018, 0.52, 10), '#1E2230', 0, 0.2, 0), part(ball(0.034, 12, 8), '#FBF8F0', 0, 0.47, 0), part(new THREE.ExtrudeGeometry(f, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.008, bevelSegments: 2 }), '#FFB627', 0.01, 0, -0.01)]);
  const w = new THREE.Group(), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); w.add(m); addOutline(m, { far: 300, width: 2.6 }); w.userData.mesh = m; return w;
}
/** A four-point glint that turns up over found things, tall enough to clear the meadow grass and readable from across a field. */
function glints(spots, lift, hex) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(spots.length * 3), S = new Float32Array(spots.length).fill(1); spots.forEach((s, i) => P.set([s.x, groundY(s.x, s.z) + lift, s.z], i * 3)); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aOn', new THREE.BufferAttribute(S, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: toonGlobals.uTime, uC: { value: new THREE.Color(hex) } }, vertexShader: 'attribute float aOn; uniform float uTime; varying float vA; void main(){ float ph = position.x * 1.7 + position.z * 0.9; vec4 mv = modelViewMatrix * vec4(position.x, position.y + 0.06 * sin(uTime * 2.2 + ph), position.z, 1.0); float d = -mv.z, beat = pow(0.5 + 0.5 * sin(uTime * 2.6 + ph), 2.0); vA = aOn * (1.0 - smoothstep(42.0, 60.0, d)) * (0.45 + 0.55 * beat); gl_Position = projectionMatrix * mv; gl_PointSize = aOn * clamp(430.0 / d, 14.0, 90.0) * (0.6 + 0.4 * beat); }',
    fragmentShader: 'uniform vec3 uC; varying float vA; void main(){ vec2 q = abs(gl_PointCoord * 2.0 - 1.0); float s = pow(q.x, 0.55) + pow(q.y, 0.55); float core = smoothstep(1.0, 0.80, s), rim = smoothstep(1.16, 0.98, s); if (rim * vA < 0.02) discard; gl_FragColor = vec4(mix(uC * 0.55, mix(uC, vec3(1.25, 1.2, 1.05), smoothstep(0.85, 0.55, s)), core), rim * vA);\n#include <colorspace_fragment>\n}' });
  const o = new THREE.Points(g, m); o.name = 'glint'; o.renderOrder = 4; g.computeBoundingSphere(); return { o, off(i) { S[i] = 0; g.attributes.aOn.needsUpdate = true; }, dispose() { g.dispose(); m.dispose(); } };
}
/** Instanced small things lying about the world; pop(i) collects one. */
export function scatterSet(kind, spots) {
  const g = kind === 'bell' ? bellGeo() : parcelGeo(), m = new THREE.InstancedMesh(g, toon({ vertexColors: true }), Math.max(1, spots.length)); m.castShadow = true; m.count = spots.length; const w = new THREE.Group(), o = new THREE.Object3D(), star = glints(spots, 1.2, kind === 'bell' ? '#FFD35A' : '#FFB627');
  const put = (i, k = 1) => { const s = spots[i]; o.position.set(s.x, groundY(s.x, s.z) + 0.02, s.z); o.rotation.y = (s.x * 7 + s.z * 3) % 6.28; o.scale.setScalar(k * 1.35); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; }; spots.forEach((s, i) => put(i)); w.add(m, star.o); addOutline(m); m.computeBoundingSphere(); w.name = 'story:' + kind;
  return { group: w, pop: (i) => { star.off(i); return tween(260, (k) => put(i, (1 - k) * (1 + Math.sin(k * Math.PI) * 0.8)), 'in'); }, dispose: () => { w.removeFromParent(); star.dispose(); g.dispose(); m.material.dispose(); m.dispose(); } };
}
/** White-painted fingerposts whose arms really point at their places. All of them are one mesh plus one lettering mesh. */
export function signMesh(signs) {
  const arms = signs.flatMap((s) => s.arms.map((a, i) => ({ s, a, i }))), ROW = 72, COLS = 2, W = 1024, H = ROW * Math.ceil(arms.length / COLS), parts = [], P = [], U = [], N = [], I = [];
  const map = canvasTex(W, H, (x) => { x.font = HEAD.replace('{}', 46); x.textBaseline = 'middle'; x.fillStyle = '#1E2230'; arms.forEach((r, k) => { r.w = Math.min(490, x.measureText(r.a[0]).width); x.fillText(r.a[0], (k % COLS) * 512 + 8, Math.floor(k / COLS) * ROW + ROW / 2 + 3, 490); }); });
  for (const s of signs) { const y = groundY(s.x, s.z); parts.push(part(box(0.13, 2.5, 0.13, 0.03), '#F4EFE2', s.x, y + 1.2, s.z), part(box(0.17, 0.5, 0.17, 0.02), '#1E2230', s.x, y + 0.2, s.z), part(ball(0.095, 16, 12), '#1E2230', s.x, y + 2.53, s.z), part(new THREE.ConeGeometry(0.05, 0.12, 12), '#FFB627', s.x, y + 2.65, s.z)); }
  arms.forEach(({ s, a, i, w }, k) => {
    const len = w / 330 + 0.22, h = 0.2, y = groundY(s.x, s.z) + 2.22 - i * 0.25, r = Math.atan2(-(a[2] - s.z), a[1] - s.x), c = Math.cos(r), n = Math.sin(r); const sh = new THREE.Shape(); sh.moveTo(0, -h / 2); sh.lineTo(len, -h / 2); sh.lineTo(len + 0.12, 0); sh.lineTo(len, h / 2); sh.lineTo(0, h / 2); sh.closePath();
    parts.push(part(new THREE.ExtrudeGeometry(sh, { depth: 0.036, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 1 }), '#FBF8F0', s.x + c * 0.05 + n * -0.018, y, s.z - n * 0.05 + c * -0.018, 0, r));
    const u0 = ((k % COLS) * 512 + 8) / W, u1 = u0 + w / W, v1 = 1 - Math.floor(k / COLS) * ROW / H, v0 = v1 - ROW / H, x0 = 0.14, x1 = x0 + w / 330, th = ROW / 330 / 2; for (const f of [1, -1]) { const b = P.length / 3, z = f * 0.028; for (const [lx, ly, u, v] of [[x0, -th, f > 0 ? u0 : u1, v0], [x1, -th, f > 0 ? u1 : u0, v0], [x1, th, f > 0 ? u1 : u0, v1], [x0, th, f > 0 ? u0 : u1, v1]]) { P.push(s.x + c * lx + n * z, y + ly, s.z - n * lx + c * z); U.push(u, v); N.push(n * f, 0, c * f); } I.push(...(f > 0 ? [b, b + 1, b + 2, b, b + 2, b + 3] : [b, b + 2, b + 1, b, b + 3, b + 2])); }
  });
  const w = inked(merge(parts)), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const t = new THREE.Mesh(g, toon({ map, transparent: true, depthWrite: false, rim: 0 })); w.add(t); w.name = 'story:signs'; return { group: w, dispose: free(w) };
}

// ── Scripts ──────────────────────────────────────────────────────────────────
// Each script is async (S, story, args). It may be entered from any save, so it checks flags before every beat and commits progress as it goes.
const PI = Math.PI; const HARE = { x: 122, z: -150, foot: -119 };
export const GREEN = { cart: [-6.7, 322, 0.594], me: [-4, 326], prof: [-8.7, 319.4], jory: [-7.4, 327.1] };
const shade = (h, k) => h?.actor?.mat?.setFlash?.(k, '#0D1022');
const flash = (S, ms = 700) => { const p = G.engine?.post; if (!p?.set || S.skipping) return; tween(ms, (k) => p.set({ flash: (1 - k) * 0.85 }), 'out').then(() => p.set({ flash: 0 })); };
const crowd = (v) => { if (has(G.world)) G.world.setCrowd?.(v); G.audio.crowd?.(v); };
const pop = (name, pos, o) => { if (has(G.fx)) G.fx.burst?.(name, pos, o); };
const lead = () => G.state.party[0];
/** Across the pitch: low and close on the home captain, then a long lens from behind the player's shoulder. */
const HERO = () => ({ pos: V(1.25, 0.85, -8.9), look: V(-0.5, 1.12, -12.2), fov: 32, pull: false }), LONG = () => ({ pos: V(-0.62, 1.9, 19.6), look: V(0.45, 0.62, -12.2), fov: 10, pull: false });

/** Slow golden-hour drift over the Wold with the Long Hare on its hill. Runs until stop(). */
export function titleCamera() {
  let live = true, t = 0; const p = V(), l = V(), A = [V(-6, 44, 62), V(26, 58, 34), V(62, 40, 4)], B = [V(112, 26, -140), V(118, 24, -150), V(120, 24, -150)]; const cp = new THREE.CatmullRomCurve3(A), cl = new THREE.CatmullRomCurve3(B);
  G.camera.script?.((_, cam, dt) => { if (!live) return; t += dt; const k = 0.5 - 0.5 * Math.cos(t * 0.052); cp.getPoint(k, p); cl.getPoint(k, l); p.y = Math.max(p.y, groundY(p.x, p.z) + 8) + Math.sin(t * 0.3) * 0.4; cam.position.copy(p); cam.lookAt(l); if (Math.abs(cam.fov - 34) > 0.01) { cam.fov = 34; cam.updateProjectionMatrix(); } G.env.focus?.set?.(lerp(p.x, l.x, 0.35), 4, lerp(p.z, l.z, 0.35)); }, 3.6e6);
  return () => { live = false; };
}

export const SCRIPTS = {
  /** Dawn over the Chalk Giants, the Professor talking us in, and one very small fellkin showing what a Surge is. */
  async prologue(S, st) {
    const say = (l) => S.say('prof', l, { auto: true }); G.env.autoWeather = false; G.env.setWeather?.('sunny', 0); G.env.setHour?.(5.6, 0); G.env.setHour?.(7.1, 30); G.audio.ambience?.('wold_dawn'); st.music('title', 2);
    const hare = (x, h, z, lx, ly, fov) => ({ pos: V(x, groundY(x, z) + h, z), look: V(lx, ly, HARE.z + 8), fov }); S.cut(hare(-20, 22, 6, 104, 19, 30)); await S.fade(0, 1600); const drift = S.go(hare(34, 17, -28, 106, 19, 30), 15000, 'linear');
    await say(['Long before the football, somebody cut giants into these hills.', 'Hares. Horses. One very odd badger. Scrubbed white every spring.']); await S.race(Promise.race([drift, pause(500)]));
    S.move(hare(80, 9, -98, 98, 24, 42), hare(146, 11, -100, 122, 24, 38), 9500, 'inOut'); await say(['Folk say they\'re asleep. I say they\'re listening.']);
    const cx = 108, cz = -116, cub = await S.creature('clovub', cx, cz, 0.5); const H = groundY(cx, cz);
    const low = { pos: V(cx + 1.4, H + 0.35, cz + 4.4), look: V(cx - 0.34, H + 0.1, cz), fov: 21 }, high = { pos: V(cx + 9, H + 2.0, cz + 27), look: V(cx - 4, H + 6, cz), fov: 46 };
    S.hold(low, 0.08, 5000); if (!S.skipping) { cub.play('nod'); G.audio.cry?.('clovub'); } await say(['Get enough people roaring at once, and the chalk wakes up...']);
    if (!S.skipping) { G.env.surge?.(0.85, 1.6); S.sfx('surge_start'); pop('ring', V(cx, H + 0.1, cz), { color: '#FFE3A0', scale: 3 }); G.camera.shake?.(0.35, 1600); S.go(high, 2600, 'inOut'); await S.race(tween(2500, (k) => { cub.actor.setScale(1 + k * 21); cub.actor.mat.setSurge(k); }, 'inOut')); cub.play('roar'); G.audio.cry?.('clovub', { pitch: 0.45 }); G.camera.shake?.(0.7, 1300); }
    await say(['...and lends its size to one small friend. We call it the Surge.']); await S.wait(300);
    if (!S.skipping) { S.sfx('surge_end'); G.env.surge?.(0, 1.4); S.race(tween(900, (k) => { cub.actor.setScale(22 - k * 21); cub.actor.mat.setSurge(1 - k); }, 'in')); S.go(low, 1100, 'inOut'); await S.wait(1150); cub.play('shrug'); }
    S.move(hare(62, 10, -84, 100, 22, 36), hare(40, 20, -52, 104, 20, 34), 11000, 'out'); await say(['Forty years I\'ve studied it, and I still drop my tea.']); S.sfx('metal', { vol: 0.35, pitch: 1.7 }); await say(['Which reminds me, {name}. You were due at nine.']);
    G.env.surge?.(0, 0); await S.fade(1, 900);
  },

  /** Home doorstep: Jory arrives at a sprint and leaves the same way. */
  async doorstep(S, st) {
    G.env.setWeather?.('sunny', 0); G.env.setHour?.(16.5, 0); st.music('village', 1.5); const h = { x: 24, z: 344 }; S.put('player', h.x, h.z, PI + 0.9); const j = S.handle('jory'); S.put('jory', 9, 337, PI / 2); S.black = 1;
    S.cut(S.frame(12, 7.5, 330, 24, 1.6, 347, 40)); S.fade(0, 700); G.ui.banner?.('Thistlecombe', 'Half past four in the afternoon'); S.go(S.frame(16.5, 2.6, 334, 24, 1.1, 344.5, 38), 3400, 'inOut'); const run = S.walk('jory', 21.6, 342, { run: true, yaw: 0.9 }); await S.wait(2700); await run;
    S.look('jory', 'player'); S.hold(S.over('player', 'jory', { side: -1 }), 0.08); await S.say('jory', ['@wave There you are! I\'ve been up since five. Did forty press-ups.', 'Well. Nine.']);
    S.hold(S.two('jory', 'player', { side: -1 }), 0.08); await S.say('jory', ['@point Prof\'s got three fellkin on the green, and she won\'t start without you.', '@cheer Race you! Last one there\'s a soggy crumpet!']);
    S.cut(S.frame(20, 2.2, 349, 12, 1, 334, 42)); S.walk('jory', 6, 331, { run: true }); await S.wait(1500); S.put('jory', ...st.placeOf('jory')); st.setFlag('doorstep', true); if (G.settings?.showHints !== false) G.ui.toast?.('WASD to walk, Shift to run, E to talk', { icon: 'run', ms: 8000 });
  },

  /** The green: three orbs on a hay-cart, one choice, first match, gifts. */
  async green(S, st) {
    const [cx, cz, cy] = GREEN.cart, me_ = GREEN.me; const top = groundY(cx, cz) + 1.13; const on = (u) => [cx + Math.cos(cy) * u, cz - Math.sin(cy) * u];
    S.put('prof', ...GREEN.prof, cy); S.put('jory', ...GREEN.jory, 1.9); const wide = S.frame(-18, 4.6, 337, -5.5, 1.2, 322.5, 40), wide2 = S.frame(-13.2, 2.2, 331.4, -5.8, 1.0, 323, 40);
    if (!st.flag('starter')) {
      S.move(wide, wide2, 3600); await S.walk('player', ...me_, { yaw: cy + PI }); S.face('player', 'prof'); S.hold(S.close('prof', { turn: 0.3, dist: 1.9 }), 0.08); await S.say('prof', ['@wave {name}! Splendid. Half past four is practically nine o\'clock.', 'Three fellkin. Hand-reared, house-trained, mostly.']);
      S.hold(S.frame(cx + 3.6, 1.9, cz + 3.4, cx, 1.15, cz, 36), 0.12); const three = []; for (let i = 0; i < 3 && !S.skipping; i++) { const [x, z] = on((i - 1) * 0.82); st.cartOrb(i, false); S.sfx('orb_open', { pitch: 0.94 + i * 0.08 }); pop('captureStars', V(x, top + 0.2, z), { color: '#FFC24A' }); const c = await S.creature(STARTERS[i], x, z, cy, { y: top, scale: 0.9 }); c.play('enter'); G.audio.cry?.(STARTERS[i]); three.push(c); await S.wait(420); }
      await S.say('jory', ['Oh, they\'re brilliant. Look at his face! Look at ALL their faces!']); S.hold(S.over('player', 'prof', { side: 1, out: 0.8, h: 0.3, fov: 40 }), 0.1); await S.say('prof', ['Go on. Look them in the eye. The right one usually looks back.']);
      S.unskip(); const id = (await G.ui.starterPick?.(STARTERS)) ?? STARTERS[0]; S.locked = true; for (const c of three) S.drop(c); for (let i = 0; i < 3; i++) st.cartOrb(i, i !== STARTERS.indexOf(id)); st.gainStarter(id);
      const [sx, sz] = [me_[0] - 0.95, me_[1] - 1.15], kin = await S.creature(id, sx, sz, cy + 0.3); S.look('player', kin); S.hold(S.clear(S.frame(me_[0] + 0.5, 0.95, me_[1] - 3.3, me_[0] - 0.4, 0.84, me_[1] - 0.5, 42), 0.02, 0.06), 0.08); kin.play('cheer'); pop('heal', V(sx, groundY(sx, sz) + 0.6, sz), { color: '#FF8FB0' }); G.audio.cry?.(id); await S.wait(1300);
      await S.say('prof', ['@cheer Oh, that\'s a match. I\'d know that look anywhere.']); const sp = st.speciesName(id); if (await S.choose(`Give your ${sp} a nickname?`, [`No, ${sp} suits`, 'Yes, I\'ve got one']) === 1) { st.nameStarter(await G.ui.ask?.(`What will you call your ${sp}?`, sp, 10)); S.locked = true; } // asked first, so mashing E never types into the name
      S.hold(S.close('jory', { turn: 0.35 }), 0.08); await S.say('jory', ['Then I\'m having {rival}. No reason.', '@shrug It beats yours. That\'s the reason.']); S.drop(kin); st.setFlag('starter', id); st.autosave(false);
    }
    if (!st.flag('jory1')) {
      S.put('player', ...me_, cy + PI); S.look('jory', 'player'); S.hold(S.two('jory', 'player', { side: -1, dist: 2.6 }), 0.1); await S.say('jory', ['@point Right then, {name}. First match of the season. Right here, right now!']);
      const r = await S.battle({ trainer: 'jory1', pos: V(2, groundY(2, 338), 338), yaw: PI / 2, music: 'battle_trainer', soft: true }); st.setFlag('jory1', r.outcome); st.healParty(); S.put('player', ...me_, cy + PI); S.look('jory', 'player'); S.hold(S.two('jory', 'player', { side: -1 }), 0.1);
      await S.say('jory', r.outcome === 'lose' ? ['@cheer Get in! One-nil to me!', 'Don\'t sulk. You were brilliant. I was just a bit more brilliant.'] : ['@shrug Ha! Fine. One-nil to you.', 'It\'s a long season, though. I peak late.']);
    }
    if (!st.flag('gifts')) {
      S.put('player', ...me_, cy + PI); S.face('player', 'prof'); S.face('prof', 'player'); S.hold(S.over('player', 'prof', { side: 1, fov: 38 }), 0.1); await S.say('prof', ['Marvellous! And nobody\'s hat caught fire. Here, you\'ll want these.']); S.act('prof', 'nod'); st.setFlag('gifts', true); await st.gift(S, [['orb_copper', 10], ['tonic', 5], ['field_guide', 1]]);
      await S.say('prof', ['Orbs, tonics, and a Field Guide. I drew the badgers myself.']); S.hold(S.close('jory', { turn: -0.3 }), 0.08); await S.say('jory', ['The Albarrow Cup\'s on! Win two crests and you\'re in the final.', '@point I\'ll be there. I\'ll be the one lifting it. Bye!']);
      S.hold(S.frame(-9, 2.4, 331, 0, 1.4, 312, 42), 0.05); S.walk('jory', 0.5, 304, { run: true }); await S.wait(1500); st.vanish('jory'); await S.say('prof', ['North up Larkrise Lane, through the gate. And do mind the view.', 'It has a habit of stopping people.']); await S.walk('player', -0.8, 319.8, { yaw: PI }); S.put('player', -0.8, 319.8, PI); S.put('prof', ...GREEN.prof, cy); st.autosave();
    }
  },

  /** Without a starter the lane can wait. */
  async turnBack(S) { S.say('jory', ['Oi! Green\'s this way! Other way! No, OTHER other way!'], { auto: true }); const p = me().pos, d = Math.hypot(p.x, p.z - 330) || 1; await S.walk('player', p.x - p.x / d * 9, p.z - (p.z - 330) / d * 9, { run: true }); await S.wait(1600); },

  async nell(S, st) {
    const n = S.handle('nell'); S.look('nell', 'player'); S.hold(S.two('nell', 'player', { side: 1 }), 0.08); await S.say('nell', ['@wave Morning! Afternoon! Whichever. That\'s tall grass, that is.', 'Rustling means fellkin. Want to see how an orb\'s thrown?']);
    st.setFlag('nell_met', true); if (await S.choose('Have a throwing lesson?', ['Yes please', 'I\'ll work it out'], { cancel: true, who: 'nell' }) !== 0) { await S.say('nell', ['Suit yourself. Wear them down first, then aim for the middle.']); return; }
    await S.say('nell', ['Knock it down till its bar goes amber, then pick Orbs and let fly.', '@point There! By the hedge! Go on!']); st.give('orb_copper', 3);
    const r = await S.battle({ kind: 'wild', foes: [['wagfinch', 3]], pos: V(30, groundY(30, 238), 238), yaw: PI, music: 'battle_wild', soft: true }); S.look('nell', 'player'); S.hold(S.close('nell', { turn: 0.35 }), 0.08);
    await S.say('nell', r.outcome === 'caught' ? ['@cheer In the bag! Natural, you are. Shame about the shoes.', 'Two of you to carry the shopping now. Mind how you go!'] : ['Slippery so-and-so. There\'s always another. Keep the spare orbs.']);
  },

  async gate(S, st) {
    await S.walk('player', 0.4, 157.4, { yaw: PI }); S.look('sunil', 'player'); S.hold(S.two('sunil', 'player', { side: 1, h: 1.5 }), 0.1);
    if (!G.state.party.length) { await S.say('sunil', ['Hold up. The Wold\'s no place for a lone pair of wellies.']); await S.walk('player', 0, 163, {}); return; }
    await S.say('sunil', ['Hold up. Ticket? Permit? Note from your mum?', 'Ah, you\'ve got {kin}. That\'s the only ticket you need.']); S.hold(S.close('sunil', { turn: 0.3 }), 0.08); await S.say('sunil', ['@point It\'s all open past here. If it\'s bigger than a shed, run.']);
    S.walk('sunil', 5.2, 154.4, { yaw: -0.6 }); S.move(S.frame(1.8, 2.3, 162.5, -0.3, 1.5, 150, 42), S.frame(1.2, 1.9, 160.4, -0.3, 1.7, 148, 42), 3200); await S.wait(700); S.sfx('whistle'); S.sfx('door'); st.setFlag('wold_open', true); await S.wait(2300); S.act('sunil', 'wave'); st.autosave(false);
  },

  /** First sight of the Wide Wold: over the brow, music opens up, the Long Hare on its hill. */
  async vista(S, st) {
    S.put('player', 0, 150.5, PI); S.walk('player', -2.2, 139.5, { speed: 2 }); st.music('wold', 1.2); const g = groundY(-3, 132);
    S.move({ pos: V(1.0, groundY(1, 153) + 0.55, 153.2), look: V(-1, groundY(0, 142) + 1.1, 141), fov: 40 }, { pos: V(1.2, groundY(1, 150) + 1.5, 149.5), look: V(0, g + 3, 120), fov: 44 }, 2500, 'inOut'); await S.wait(2450);
    const birds = []; for (let i = 0; i < 7 && !S.skipping; i++) { const b = await S.creature('wagfinch', 0, 130, 0, { scale: 1.6 }); const o = i * 0.13, r = i % 2 ? 1 : -1; let t = -o; b.want = PI - 0.5; b.actor.anim.rig.flap = true; b.pace = 3; b.fly = (dt) => { t += dt; const k = t * 9; b.pos.set(-16 + k * 0.72 + r * (i * 0.9), g + 3 + k * 0.32 + Math.sin(t * 3 + i) * 0.5, 138 - k + i * 1.1); }; birds.push(b); }
    const p0 = { pos: V(1.2, groundY(1, 150) + 1.5, 149.5), look: V(6, g + 6, 100), fov: 46 }, p1 = { pos: V(-4, g + 17, 141), look: V(44, 14, -60), fov: 44 }, p2 = { pos: V(-8, g + 21, 128), look: V(HARE.x - 22, 20, HARE.z), fov: 30 };
    S.cut(p0); if (!S.skipping) { G.audio.sting?.('reveal'); G.ui.banner?.('The Wide Wold', 'Open country. Mind the giants.'); } await S.go(p1, 4200, 'inOut'); await S.go(p2, 4600, 'inOut'); await S.wait(1200);
    S.put('player', -2.2, 139.5, PI); S.hold(S.close('player', { turn: 0.6, dist: 3.1, drop: 0.25 }), 0.05); S.act('player', 'cheer'); await S.wait(1300); st.setFlag('vista', true); st.autosave();
  },

  async edith(S, st) {
    S.look('edith', 'player'); S.hold(S.two('edith', 'player', { side: -1 }), 0.08); await S.say('edith', ['@wave Lovely day for it. Word of warning, duck.']); let g = null;
    if (!S.skipping) { const x = -190, z = 72, y = groundY(x, z); g = await S.creature('barghast', x, z, 1.3, { scale: 1.9 }); S.hold({ pos: V(x + 9, y + 1.0, z + 12), look: V(x - 1.6, y + 1.9, z), fov: 30, pull: false }, 0.1, 6000); G.audio.cry?.('barghast'); const dog = g; S.wait(700).then(() => dog.play('roar')); } await S.say('edith', ['That black dog by the abbey? Level forty-two. It ate my flask.']); if (g) S.drop(g); g = null;
    if (!S.skipping) { const x = 215, z = -90, y = groundY(x, z); g = await S.creature('slateram', x, z, -1.2, { scale: 1.7 }); S.hold({ pos: V(x - 13, y + 1.2, z + 7), look: V(x, y + 1.6, z), fov: 32 }, 0.1, 6000); G.audio.cry?.('slateram'); const ram = g; S.wait(600).then(() => ram.play('roar')); } await S.say('edith', ['And the ram up at Slate Teeth thinks he owns gravity.']); if (g) S.drop(g);
    S.hold(S.close('edith', { turn: 0.3 }), 0.08); await S.say('edith', ['See a big one, give it a wide berth. They mostly mind their manners.', '@point There\'s a rambler by that humming barrow. He\'ll see you right.']); st.setFlag('hiker', true);
  },

  /** Barrow dens, explained by the three who will not stop turning up. */
  async magnus(S, st) {
    const den = st.denById('den_downs') ?? { id: 'den_downs', x: -40, z: 110, stars: 1 }; S.look('magnus', 'player'); S.face('pip', 'player'); S.hold(S.two('magnus', 'player', { side: -1, dist: 3.2 }), 0.08); await S.say('magnus', ['Shh. Hear that hum? That\'s a Barrow Den. Somebody big\'s asleep in there.']);
    S.hold(S.frame(den.x + 8, 3.2, den.z + 8.5, den.x, 1.6, den.z, 40), 0.18, 6000); await S.say('magnus', ['Old stones wake the chalk, same as a crowd does. Takes four Wardens to settle it.']); S.hold(S.close('pip', { turn: 0.25, dist: 2.3 }), 0.08); await S.say('pip', ['@cheer Three and a half! I\'m nearly nine!']); st.setFlag('den_met', true);
    if (await S.choose('Go in with Magnus, Pip and Dot?', ['Lead the way', 'Not just yet'], { cancel: true, who: 'magnus' }) === 0) await st.raid(S, den, true); else await S.say('magnus', ['Wise. Never raid on an empty stomach. We\'ll be here.']);
  },

  async hettie(S, st, at) {
    S.look('hettie', 'player'); S.hold(S.two('hettie', 'player', { side: 1 }), 0.08); await S.say('hettie', at === 'city' ? ['@wave You WALKED here? On purpose? Across all that?', 'I had it waiting under the oak. Never mind, I\'ve brought it to you.'] : ['@wave You\'re walking? On purpose? Across all this?', 'No. Absolutely not. Hold my spanner.']);
    S.hold(S.close('hettie', { turn: 0.3 }), 0.08); await S.say('hettie', ['Built it from a gate, a mangle and two prams.', '@shrug Rides like a dream. Brakes like a rumour.']); st.setFlag('bike', true); S.sfx('bike_bell'); await st.gift(S, [['bike', 1]]); G.ui.toast?.('Press B to ride', { icon: 'run' }); st.autosave();
  },

  async brasswick(S, st) {
    S.put('player', 0, -141, PI); st.music('city', 1.5); S.move({ pos: V(1.6, 3.7, -140), look: V(0, 7.5, -190), fov: 46 }, { pos: V(0.5, 19, -176), look: V(-13, 10, -250), fov: 42 }, 4600, 'inOut'); if (!S.skipping) G.ui.banner?.('Brasswick', 'Home of Mossgate Ground'); await S.wait(2600);
    await S.go({ pos: V(1.5, 13, -196), look: V(0, 12, -300), fov: 40 }, 3600, 'inOut'); st.appear('jory', -1.4, -154, 0); await S.walk('player', 0.6, -148.5, { yaw: PI }); S.walk('jory', -0.2, -151.2, { run: true, yaw: 0 }); await S.wait(500); S.look('jory', 'player'); S.hold(S.two('jory', 'player', { side: 1 }), 0.08);
    await S.say('jory', ['@wave Smell that? Onions, coal smoke and destiny!', 'Mossgate Ground\'s straight up the high street. Captain\'s called Fern.', 'She\'s lovely. She flattened me. Twice.']); st.setFlag('brasswick', true);
    if (!st.flag('jory2')) { const c = await S.choose('Jory wants a warm-up match before Mossgate.', ['You\'re on', 'Later, Jory'], { cancel: true, who: 'jory' }); if (c === 0) { const r = await S.battle({ trainer: 'jory2', pos: V(0, groundY(0, -147), -147), yaw: PI, music: 'battle_trainer', soft: true }); st.setFlag('jory2', r.outcome); if (r.outcome === 'lose') st.healParty(); S.look('jory', 'player'); S.hold(S.two('jory', 'player', { side: 1 }), 0.08); await S.say('jory', r.outcome === 'lose' ? ['@cheer Two-one! I mean, whatever it is. I\'m winning!', 'Fixed your lot up. Wayside\'s on the right for next time.'] : ['You\'ve got good. It\'s annoying. Keep doing it.']); } }
    await S.say('jory', ['@point Wayside rest-house on the right, shop on the left. Pies everywhere.', 'See you in Gullhaven!']); S.walk('jory', 1, -176, { run: true }); await S.wait(900); st.vanish('jory'); if (!st.flag('bike')) { st.appear('hettie', 2.6, -145.5, -2.2); await SCRIPTS.hettie(S, st, 'city'); st.vanish('hettie'); } st.setFlag('brasswick', true); st.checkIn('wayside_brasswick'); st.autosave();
  },

  /** Out of the dark and into the noise. brief = you have walked it before. */
  async walkout(S, st, { club, who, brief = false }) {
    const C = CLUB[club]; await S.fade(1, 420); st.music(null, 0.6); crowd(0.12); await st.go({ space: C.space, x: 0, z: brief ? 41 : 50.5, yaw: PI }); G.world?.modules?.stadium?.setAway?.(...(who === 'jory' ? ['#1E2A4A', '#F08A2C'] : AWAY[club])); const m = me(); const cap = await S.human(st.modelOf(who), 0, -12.2, 0, { y: G.player.pos?.y ?? 0 }); S.cast = { ...S.cast, [who]: cap }; cap.actor.anim.setPose(who === 'fern' ? 'crossed' : 'ready');
    const l = lead(), kin = l ? await S.creature(l.id, 0.95, 60, PI, { gilded: l.gilded, y: G.player.pos?.y ?? 0 }) : null; if (kin?.actor.height > 2.2) kin.actor.setScale(2.2 / kin.actor.height); // even the big ones have to fit the tunnel
    const girth = (kin?.actor.radius ?? 0.2) * (kin?.actor.scale ?? 1), kx = clamp(0.6 + girth, 0.95, 2.2), kz = 0.4 + girth * 0.7, near = kx > 1.25 ? -1.15 : 0.62; kin?.place(kx, (brief ? 41 : 50.5) + kz, PI); const tall = Math.min(1.7, (kin?.actor.height ?? 0.5) * (kin?.actor.scale ?? 1)); const dark = (k) => { shade(m, k); shade(kin, k); }; const spd = 2.55, end = 14.6; dark(brief ? 0.35 : 0.74);
    const track = (fn, ms) => S.race(within(G.camera.script?.((t, cam, dt) => { const f = fn(t, m.pos); cam.position.copy(f[0]); cam.lookAt(f[1]); if (Math.abs(cam.fov - f[2]) > 0.01) { cam.fov = f[2]; cam.updateProjectionMatrix(); } G.env.focus?.copy?.(m.pos); }, ms), ms + 1500)); const a = V(), b = V();
    try {
      if (!S.skipping) { m.walkTo(0, end, { speed: spd }); kin?.walkTo(kx + 0.3, end + kz, { speed: spd }); S.fade(0, 700); }
      if (!brief && !S.skipping) {
        tween(5800, (k) => crowd(lerp(0.12, 0.5, k)), 'in'); await track((t, p) => [a.set(near, 0.5 + t * 0.35, p.z + 3.4 - t * 0.6), b.set(-0.05, 1.22, p.z - 8), 44], 3100);
        if (!S.skipping) await track((t, p) => { dark(lerp(0.66, 0.3, t)); return [a.set(-0.95 + t * 0.25, 1.28, p.z - 2.5 - t * 0.25), b.set(0.15, 1.24, p.z), 34]; }, 2100);
        if (!S.skipping && kin) await track((t, p) => { dark(lerp(0.3, 0.16, t)); const z = kin.pos.z; return [a.set(-0.55, tall * 0.55 + 0.12, z - 1.5 - tall * 0.9), b.set(kx, tall * 0.55, z), 38]; }, 1200);
      }
      if (!S.skipping) { const z0 = m.pos.z; track((t, p) => { dark(0.16 * (1 - t)); const e = ease.inOut(t); return [a.set(lerp(0.5, 2.6, e), lerp(1.5, 3.4, e), lerp(z0 + 2.4, p.z + 5.2, e)), b.set(0, lerp(1.6, 4.2, e), p.z - 18), lerp(42, 58, e)]; }, 3000); await S.wait(620); crowd(1); S.sfx('crowd_cheer'); S.sfx('whistle', { vol: 0.5 }); flash(S, 900); st.music(who === 'jory' ? 'final' : 'battle_gym', 0.3); for (const s of [-1, 1]) pop('confetti', V(s * 7, 7, 24), { count: 60, scale: 1.6 }); await S.wait(2380); }
      dark(0); if (!S.skipping) S.move({ pos: V(-16, 11, 22), look: V(0, 1, 0), fov: 46 }, { pos: V(-8.5, 4.2, 15), look: V(0, 1.3, -2), fov: 42 }, 3400); await S.wait(3300);
    } finally { dark(0); crowd(0.85); S.put('player', 0, end, PI); kin?.place(kx + 0.3, end + kz, PI); if (S.black) await S.fade(0, 200); }
    if (!S.skipping) { S.move({ pos: V(1.5, 0.55, -8.9), look: V(0, 1.35, -12.2), fov: 34 }, { pos: V(0.9, 0.75, -9.6), look: V(0, 1.42, -12.2), fov: 32 }, 2200, 'out'); cap.play(who === 'nerys' ? 'cheer' : 'nod'); await S.wait(1500); } return cap;
  },

  /** Captain match from tunnel to handshake. */
  async captain(S, st, club) {
    const C = CLUB[club], who = C.captain, key = club === 'moss' ? 'fern' : 'nerys', again = st.hasCrest(club); await SCRIPTS.walkout(S, st, { club, who, brief: !!st.flag(club + '_walked') }); st.setFlag(club + '_walked', true);
    const L = club === 'moss' ? { open: ['Thirty years I\'ve walked this pitch. Every morning, dew on my boots.', 'It\'s soft, it\'s patient, and it doesn\'t give an inch.', '@nod Neither do I. Whenever you\'re ready, love.'], back: ['Back again? Good. Roots want watering more than once.', '@nod Let\'s see how you\'ve grown.'], won: ['Thirty years, and I\'ve never heard it roar like that.', 'You bent when you had to. You didn\'t break. That\'s the whole trick.'], re: ['@cheer Well grown, love. Well grown.'] }
      : { open: ['@point THERE YOU ARE! LOVELY DAY FOR IT!', 'Forty-one souls I\'ve pulled out of that sea. Never lost one.', 'Never lost my voice, either! NOW LET\'S SEE IF YOU FLOAT!'], back: ['@cheer BACK FOR MORE! THAT\'S THE SPIRIT!'], won: ['@cheer HA! SOAKED AND STANDING!', 'Sorry. Indoor voice. You were magnificent out there.'], re: ['@cheer STILL FLOATING! GOOD LAD! GOOD LASS! GOOD WHICHEVER!'] };
    const words = again ? L.back : L.open; S.hold(HERO(), 0.05); await S.say(who, words.slice(0, 1)); S.hold(LONG(), 0.02); await S.say(who, words.slice(1)); if (club === 'moss' && !st.flag('surge')) await SCRIPTS.band(S, st);
    const r = await S.battle({ trainer: key, arena: C.arena, music: 'battle_gym', boost: again }); if (r.outcome !== 'win') { if (r.outcome === 'lose') { S.hold(HERO(), 0.06); await S.say(who, st.trainer(key).lines.win); } else { await S.fade(1, 300); crowd(0); await st.go(C.door); await S.fade(0, 300); } return false; }
    S.put('player', 0, 1.5, PI); S.cast[who].place(0, -0.5, 0); S.cast[who].actor.anim.setPose(null); crowd(1); st.music('victory', 0.3); S.hold(S.two(who, 'player', { side: 1, dist: 3 }), 0.1); for (const s of [-1, 1]) pop('confetti', V(s * 4, 5, 0), { count: 50, scale: 1.4 }); await S.say(who, again ? L.re : L.won);
    if (!again) { await SCRIPTS.award(S, st, club); S.hold(S.over('player', who, { side: 1, fov: 36 }), 0.08);
      if (club === 'moss') { await S.say('fern', ['That\'s your Moss Crest. Keep the Band. The chalk likes you.', 'It\'ll wake for you in any stadium, and down in the barrows too.']); await S.say('fern', ['Nerys has the other crest, out at Gullhaven. You\'ll hear her before you see her.']); }
      else await S.say('nerys', ['That\'s two crests, and that\'s the FINAL! Sorry. Final.', '@point Get yourself back to Mossgate. Somebody\'s been waiting there all day.']); }
    await S.fade(1, 500); crowd(0); await st.go(C.door); st.healParty(); st.syncCast(true); S.cut(S.over('player', { pos: V(C.door.x, me().pos.y, C.door.z + Math.cos(C.door.yaw) * 6), actor: null }, { back: 3.4, out: 0.9, h: 0.7, fov: 44 })); await S.fade(0, 500); st.autosave(); return true;
  },

  /** Fair's fair: Fern throws you a Surge Band the length of the pitch, and the hill answers the first time you ask it. */
  async band(S, st) {
    const m = me(), fern = S.handle('fern'), y = m.pos.y ?? 0, ground = G.world?.modules?.stadium, chalk = (v) => ground?.setSurge?.(v), hand = (h, out) => { const b = h.actor?.anim?.b?.handR; return b ? b.getWorldPosition(out) : out.set(h.pos.x, h.pos.y + 1.25, h.pos.z); };
    const g = bandMesh(), at = V(); let hold = fern, spin = 0; g.scale.setScalar(0.72); const set = S.set({ group: g, dispose: free(g), update: (dt) => { if (hold) hand(hold, g.position); spin += dt; g.scale.setScalar(damp(g.scale.x, hold ? 0.72 : 1.7, 14, dt)); g.rotation.set(hold ? 0.5 : spin * 9, spin * (hold ? 0.8 : 4), 0.3); } });
    try {
      crowd(0.35); S.hold(S.close('fern', { turn: 0.32, dist: 2.2 }), 0.08); await S.say('fern', ['Hang on. I\'ve got one of these and you haven\'t. I don\'t play uneven.']);
      if (!S.skipping) {
        fern.actor.anim.setPose(null); S.cut({ pos: V(2.0, y + 1.5, -9.6), look: V(-0.1, y + 1.25, -12.2), fov: 36, pull: false }); fern.play('throw'); await S.wait(520); const from = hand(fern, V()), to = V(m.pos.x + 0.16, y + 1.42, m.pos.z - 0.3); hold = null; S.sfx('throw'); S.sfx('crowd_gasp', { vol: 0.7 }); crowd(0.1); const tail = has(G.fx) ? G.fx.trail?.(g, { color: '#FFD98A', ms: 420, width: 0.1 }) : null;
        S.race(within(G.camera.script?.((t, cam) => { const k = clamp(t * 1.02); cam.position.set(g.position.x + lerp(2.6, 1.1, k), y + lerp(1.5, 1.75, k) + Math.sin(k * PI) * 2.1, Math.min(g.position.z + lerp(1.4, -3.4, ease.inOut(k)), to.z - 2.9)); cam.lookAt(at.copy(g.position).setY(g.position.y - 0.15)); if (Math.abs(cam.fov - 40) > 0.01) { cam.fov = 40; cam.updateProjectionMatrix(); } G.env.focus?.copy?.(g.position); }, 1550), 3000));
        await S.race(tween(1550, (k) => { g.position.lerpVectors(from, to, k); g.position.y += Math.sin(k * PI) * 3.4; }, 'linear')); tail?.stop?.(); hold = S.skipping ? null : m; if (!S.skipping) { S.sfx('orb_click', { pitch: 0.8 }); S.sfx('crest', { vol: 0.6 }); m.play('cheer'); G.camera.shake?.(0.12, 220); pop('gild', V(m.pos.x, y + 1.6, m.pos.z - 0.2), { count: 22 }); crowd(0.8); S.sfx('crowd_cheer', { vol: 0.7 }); S.hold({ pos: V(m.pos.x + 0.95, y + 1.15, m.pos.z - 2.5), look: V(m.pos.x + 0.1, y + 1.4, m.pos.z), fov: 38, pull: false }, 0.08); await S.wait(900); }
      }
      st.setFlag('surge', true); await st.gift(S, [['surge_band', 1]]); await S.wait(500); S.hold(S.close('fern', { turn: 0.25, dist: 2.3 }), 0.08); await S.say('fern', ['Surge Band. Chalk, string and a bit of the hill. Once a match, it wakes up.', '@point Go on. Give it a tug. Let them hear you.']);
      if (!S.skipping) {
        const low = { pos: V(m.pos.x + 1.15, y + 0.42, m.pos.z + 3.1), look: V(m.pos.x - 0.35, y + 3.0, -10), fov: 56, pull: false }, up = { pos: V(m.pos.x + 1.5, y + 0.34, m.pos.z + 3.9), look: V(m.pos.x - 0.5, y + 6.4, -14), fov: 62, pull: false }; m.face?.(V(0, y, -12.2)); S.cut(low);
        const yes = await S.press('surge', 'Wake the hill', 'That\'s your Surge key. Any stadium, any barrow, once a match.');
        if (yes && !S.skipping) { S.sfx('surge_start'); m.play('cheer'); chalk(1); G.env.surge?.(0.9, 1.1); crowd(1); S.sfx('crowd_cheer'); flash(S, 700); G.camera.shake?.(0.4, 1500); pop('ring', V(m.pos.x, y + 0.1, m.pos.z), { color: '#FFE3A0', scale: 3 }); pop('gild', V(m.pos.x, y + 1.3, m.pos.z), { count: 40 }); S.go(up, 2300, 'out'); await S.wait(900); G.env.lightning?.(0.7); await S.wait(1900); S.sfx('surge_end'); G.env.surge?.(0, 1.3); chalk(0); crowd(0.7); }
        S.hold(S.close('fern', { turn: 0.25, dist: 2.3 }), 0.08); await S.say('fern', yes ? ['@nod There she goes. Heard that in Gullhaven, I shouldn\'t wonder.', 'Now save it. When it counts, press R and hold on to your hat.'] : ['Saving it? Sensible. Once a match, press R when it counts.', '@nod And hold on to your hat.']);
      }
    } finally { chalk(0); if ((G.env?.surgeLevel ?? 0) > 0.01) G.env.surge?.(0, 0.6); S.strike(set); crowd(0.85); S.cast?.fern?.actor?.anim.setPose('crossed'); S.hold(HERO(), 0.05); }
  },

  /** The crest turns between them while the ground goes berserk. */
  async award(S, st, club) {
    const g = crestMesh(club), y = (me().pos.y ?? 0) + 1.34; g.scale.setScalar(0.001); g.position.set(0, y - 0.5, 0.5); let t = 0; const set = S.set({ group: g, dispose: free(g), update: (dt) => { t += dt; g.rotation.y = PI / 2 + Math.sin(t * 1.3) * 0.5 + (1 - Math.min(1, t / 1.2)) * 9; g.position.y = lerp(y - 0.5, y, ease.out(Math.min(1, t / 0.9))) + Math.sin(t * 2) * 0.012; g.scale.setScalar(0.42 * ease.outBack(Math.min(1, t / 0.7))); } });
    S.sfx('crest'); G.audio.sting?.('crest'); if (!S.skipping) S.move({ pos: V(3.2, y + 0.3, 0.75), look: V(0, y + 0.14, 0.5), fov: 36, pull: false }, { pos: V(2.55, y + 0.12, 0.55), look: V(0, y + 0.12, 0.5), fov: 34, pull: false }, 3200, 'out'); pop('gild', V(0, y, 0.5), { count: 40 }); st.award(club); await S.wait(1300); if (!S.skipping) G.ui.banner?.(club === 'moss' ? 'Moss Crest' : 'Gale Crest', `Won at ${CLUB[club].name}`); S.act('player', 'cheer'); for (const s of [-1, 1]) pop('confetti', V(-0.6, y + 2.2, 0.5 + s * 1.6), { count: 70, scale: 1.3 }); await S.wait(2700); S.strike(set);
  },

  async gullhaven(S, st) {
    st.music('city', 1.5); S.move({ pos: V(206, 9, 74), look: V(250, 5, 92), fov: 42 }, { pos: V(222, 12.5, 77), look: V(275, 11, 60), fov: 40 }, 4600); if (!S.skipping) G.ui.banner?.('Gullhaven', 'Next stop, the sea'); await S.wait(3800); st.setFlag('gullhaven', true); st.checkIn('wayside_gullhaven');
    if (st.hasCrest('moss') && !st.flag('jory3_met')) await SCRIPTS.jory3(S, st); st.autosave();
  },
  async jory3(S, st) {
    st.setFlag('jory3_met', true); const p = me().pos.clone(); st.appear('jory', p.x + 5, p.z, -PI / 2); S.walk('jory', p.x + 2, p.z, { run: true, yaw: -PI / 2 }); await S.wait(900); S.look('jory', 'player'); S.hold(S.two('jory', 'player', { side: -1 }), 0.08); await S.say('jory', ['@wave You got it! You got the Moss one! Show me. Show me!', 'I\'m not jealous. I\'m motivated. There\'s a difference, and it\'s loud.']);
    if (await S.choose('Jory wants another go.', ['Bring it on', 'After some chips'], { cancel: true, who: 'jory' }) === 0) { const r = await S.battle({ trainer: 'jory3', pos: p, yaw: PI / 2, music: 'battle_trainer', soft: true }); st.setFlag('jory3', r.outcome); if (r.outcome === 'lose') st.healParty(); S.look('jory', 'player'); S.hold(S.two('jory', 'player', { side: -1 }), 0.08); await S.say('jory', r.outcome === 'lose' ? ['@cheer Told you. Motivated!', 'Patched your lot up. Can\'t have you limping into the final.'] : ['Right. See you at the final. Save me a pie.']); }
    S.walk('jory', p.x + 16, p.z + 1, { run: true }); await S.wait(800); st.vanish('jory'); st.autosave();
  },

  async raft(S, st) {
    S.look('kell', 'player'); S.face('midge', 'player'); S.hold(S.two('kell', 'player', { side: -1 }), 0.08); await S.say('kell', ['@wave You\'re the one who beat Fern! We heard the roar from here.', 'That your bike? Does it float?']); S.hold(S.close('midge', { turn: 0.3 }), 0.08); await S.say('midge', ['It does now.']);
    S.hold(S.two('kell', 'player', { side: 1 }), 0.08); st.setFlag('raft', true); S.sfx('splash'); if (!st.flag('bike')) st.setFlag('bike', true); await st.gift(S, [['raft_kit', 1]]); await S.say('kell', ['Ride at the water and look confident. The floats do the rest.', '@point There\'s an island in the Mere nobody\'s set foot on in years.', 'And Nerys is waiting at the ground. Take a towel.']); st.autosave();
  },

  /** Cup Final day: nerves in the tunnel, ninety minutes on the pitch, one cup. */
  async final(S, st) {
    S.look('jory', 'player'); S.hold(S.two('jory', 'player', { side: 1 }), 0.1); await S.say('jory', ['You came. Course you came.', 'I\'ve not slept. Don\'t tell anyone. My mum\'s in row F.']); if (!st.flag('final_talk')) { await S.say('jory', ['Remember the soggy crumpet? Look at us now.']); st.setFlag('final_talk', true); }
    const c = await S.choose('Walk out for the Cup Final?', ['Let\'s do this', 'I need a minute'], { cancel: true, who: 'jory' }); if (c !== 0) { await S.say('jory', ['Good. Me too. Get your lot rested. I\'ll be here.']); return; }
    await S.say('jory', ['@nod Whatever happens, chips after?']); st.healParty(); const cap = await SCRIPTS.walkout(S, st, { club: 'moss', who: 'jory', brief: false });
    for (;;) {
      S.hold(HERO(), 0.05); await S.say('jory', ['@point No saves. No excuses.']); S.hold(LONG(), 0.02); await S.say('jory', ['Best mate I\'ve ever had. LET\'S GO!']); const r = await S.battle({ trainer: 'jory_final', arena: 'mossgate', music: 'final', soft: true }); if (r.outcome === 'win') break;
      st.healParty(); S.put('player', 0, 1.6, PI); cap.place(0, -0.6, 0); S.hold(S.two('jory', 'player', { side: 1 }), 0.08); await S.say('jory', ['Hang on. The ref\'s got her hand up. Extra time!']); if (await S.choose('Play extra time?', ['One more half', 'Come back another day'], { cancel: true, who: 'jory' }) !== 0) { await S.say('jory', ['Then it\'s a replay. I\'ll keep the grass warm.']); await S.fade(1, 500); crowd(0); await st.go(CLUB.moss.door); await S.fade(0, 400); return; } S.put('player', 0, 14.6, PI); cap.place(0, -12.2, 0);
    }
    await SCRIPTS.cupWin(S, st, cap);
  },
  async cupWin(S, st, cap) {
    st.music('victory', 0.4); crowd(1); S.put('player', 0, 1.5, PI); cap.place(0, -0.6, 0); S.hold(S.two('jory', 'player', { side: 1, dist: 3 }), 0.1); await S.say('jory', ['@shrug Best match of my life. And I lost. How\'s that fair?', '@cheer Come here, you absolute champion!']);
    const y = me().pos.y ?? 0; const prof = await S.human(st.modelOf('prof'), 2.3, 0.6, -PI / 2, { y }), fern = await S.human(st.modelOf('fern'), -2.4, -0.4, PI / 2 - 0.3, { y }), ner = await S.human(st.modelOf('nerys'), -2.9, 1.1, PI / 2, { y }); S.cast = { ...S.cast, prof, fern, nerys: ner }; S.hold(S.close(prof, { turn: 0.35 }), 0.08);
    await S.say('prof', ['Wardens, friends, people who only came for the pies...', '@point I give you the Crown of Albarrow. I give you {name}!']);
    const g = cupMesh(), k0 = me(); g.scale.setScalar(0.62); S.set({ group: g, dispose: free(g), update: () => { const up = k0.actor?.anim?.action === 'cheer' ? 0.12 : 0; g.position.set(k0.pos.x, y + 1.5 + up, k0.pos.z - 0.12); g.rotation.y += 0.004; } }); S.sfx('crest'); G.audio.sting?.('crest'); st.setFlag('champion', true); cap.place(1.45, 1.0, -0.35); prof.place(2.7, 1.5, -0.8);
    S.put('player', 0, 1.5, 0); if (!S.skipping) { S.move({ pos: V(1.2, y + 0.7, 5.2), look: V(0, y + 1.45, 1.5), fov: 36 }, { pos: V(-1.9, y + 1.1, 6.6), look: V(0, y + 1.6, 1.2), fov: 40 }, 5200); G.ui.banner?.('Champion of Albarrow', G.state.player.name); } for (let i = 0; i < 4 && !S.skipping; i++) { S.act('player', 'cheer'); [cap, prof, fern, ner].forEach((h, j) => { if ((i + j) % 2 === 0) h.play('cheer'); }); S.sfx('crowd_cheer', { vol: 0.7 }); for (const s of [-1, 0, 1]) pop('confetti', V(s * 2.6 - 0.5, y + 3.6, 2.6), { count: 90, scale: 1.5 }); await S.wait(1350); }
    if (!S.skipping) { S.go({ pos: V(-13, 15, 26), look: V(0, 2, -4), fov: 48 }, 4200, 'inOut'); await S.wait(3000); } await S.fade(1, 900); crowd(0); S.quiet = true; st.music('title', 1); await G.ui.credits?.(); S.quiet = false; st.healParty(); st.setFlag('credits', true); await SCRIPTS.after(S, st);
  },
  /** Next morning: the season is over, the hills are not. */
  async after(S, st) {
    G.env.setHour?.(9.2, 0); G.env.setWeather?.('sunny', 0); await st.go({ space: 'overworld', x: -11.1, z: 321.4, yaw: 2.3 }); st.syncCast(true); st.appear('prof', ...GREEN.prof, 0.594); st.music('village', 1.5); S.cut(S.frame(-18, 4.6, 337, -5.5, 1.2, 322.5, 40)); await S.fade(0, 900); S.go(S.frame(-13.2, 2.2, 331.4, -5.8, 1.0, 323, 40), 3000); await S.wait(1600); S.look('prof', 'player'); S.hold(S.two('prof', 'player', { side: 1 }), 0.08);
    await S.say('prof', ['@wave Good morning, Champion. Did you sleep in the scarf? You did.', 'Something odd. Two of the oldest barrows started humming at kick-off.', '@point One by the Mere, one right under the Long Hare. Five stars apiece.', 'I\'d go myself, but I\'ve dropped my tea.']); st.setFlag('legends_open', true); st.refreshDens(); st.autosave();
  },

  /** The mending table does its turn while the camera leans in. */
  async rest(S, st) {
    const show = st.healShow; S.act('keeper', 'nod'); if (show && G.world.space === 'wayside') { const h = G.world.modules?.interiors?.heal ?? null, p = h ? V(h.x, h.y, h.z) : null; if (p && !S.skipping) S.hold({ pos: V(p.x + 1.5, p.y + 1.15, p.z + 2.0), look: V(p.x, p.y + 0.22, p.z), fov: 34, free: true }, 0.12, 4000); await S.race(within(show(G.state.party.length), 6000)); } else { S.sfx('heal'); pop('heal', V(me().pos.x, me().pos.y + 0.8, me().pos.z), { color: '#8FE0A0' }); await S.wait(700); } st.healParty();
  },

  /** Beaten in the field: lights out, then a warm room and no lecture. */
  async whiteout(S, st) {
    S.quiet = true; st.music('sorrow', 0.8); await S.fade(1, 900, '#12141F'); const lost = Math.floor((G.state.money ?? 0) * 0.1); if (lost > 0) st.pay(-lost); st.healParty(); const w = G.state.wayside, home = !w || (w.z > 300 && Math.abs(w.x) < 70);
    if (home) await st.go({ space: 'overworld', x: 25.2, z: 344, yaw: 0.45 }); else { (G.state.doors ??= {}).wayside = { x: w.x, z: w.z, yaw: w.yaw ?? 0 }; await st.go({ space: 'wayside', x: 0, z: -0.1, yaw: PI }); }
    st.syncCast(true); await pause(120); const who = home ? 'bea' : 'keeper'; S.look(who, 'player'); st.zoneMusic(true); S.cut(S.two(who, 'player', { side: 1, dist: 2.4 })); S.quiet = false; await S.fade(0, 900);
    await S.say(who, home ? ['There you are, love. Out like a light, all of you.', 'Drink your tea. The hills aren\'t going anywhere.'] : ['@nod Easy now. You came in a bit crumpled, but you\'re all patched up.', 'Slow down out there. The hills aren\'t going anywhere.']); if (lost > 0) G.ui.toast?.(`Dropped ${st.coins(lost)} on the way`, { icon: 'coin' }); st.autosave();
  },
};
