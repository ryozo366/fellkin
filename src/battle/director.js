// Plays BattleCore's events, strictly in order, as a broadcast: who is on camera, what flies, what the scorebugs do.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, smooth } from '../core/math.js';
import { tween, wait } from '../core/tween.js';
import { getMove } from '../data/moves.js';
import { STAT_NAMES, nameOf, xpProgress } from './fellkin.js';
import { pal, typeSfx } from './movefx.js';
const V = () => new THREE.Vector3(); const { sin, cos, PI, max, min } = Math; const _a = V(), _b = V(); const TAU = PI * 2;
const sfx = (n, o) => G.audio?.sfx?.(n, o);
const STATUS_TYPE = { burn: 'Ember', poison: 'Shade', para: 'Volt', sleep: 'Gale' };
const POISON = { hot: '#EBD3FF', mid: '#B06BD6', deep: '#6A3594', bit: 'bubble', lit: 1 };
const STAT_COL = { up: { hot: '#FFF3C4', mid: '#FFB627', deep: '#E07A1F', bit: 'chevron', lit: 1 }, down: { hot: '#D8E4FF', mid: '#6F8FE0', deep: '#3D4FA0', bit: 'chevron', lit: 1 } };
const CAUSE = { burn: ['Ember', 'fire'], poison: [POISON, 'splash'], trap: ['Leaf', 'leaf'], recoil: ['Plain', 'hit_weak'], hazard: ['Earth', 'rock'], shield: ['Chalk', 'shield_break'] };

export class Director {
  constructor(o) { Object.assign(this, o); /* stage fx cam moves orbs surge core info */ this.ui = G.ui?.battle ?? {}; this.busy = false; this.hurry = 1; this.push = 3.2; this.after = []; this.hits = 0; this.ctx = null; this.log = []; this.xp = new Map(); this.gains = { money: 0, items: {} }; this.levelled = new Set(); this.auraT = { me: 0, foe: 0 }; this.status = { me: null, foe: null }; this.surgeN = { me: 0, foe: 0 }; this.dead = false; this.reveal = null; }
  get cine() { return this.fx.rich; }
  body(side, ally = null) { return ally != null ? this.stage.allies[ally] : side === 'me' ? this.stage.me : this.stage.foe; }
  person(side) { return side === 'me' ? this.stage.trainer : this.stage.rival; }
  /** Confirm was pressed while something is playing: run the current beat fast instead of cutting it. */
  skip() { if (this.busy) this.hurry = this.push; }
  pace(push = 3.2) { this.hurry = 1; this.push = push; }
  beat(ms) { return wait(ms); }
  async settle() { this.after.push(...(this.ctx?.after?.splice(0) ?? [])); if (!this.after.length) return; const a = this.after; this.after = []; await Promise.all(a); }

  /** Per-frame: ailments that linger on a body. */
  update(dt) {
    for (const s of ['me', 'foe']) { const b = this.body(s), st = this.status[s]; if (!b?.visible || !st || b.down) continue; this.auraT[s] -= dt; if (this.auraT[s] > 0) continue; this.auraT[s] = st === 'sleep' ? 1.15 : st === 'para' ? 1.5 : 0.9; if (!b.present) continue; b.at(0.6, _a); const h = b.h, o = _a.clone();
      if (st === 'sleep') this.fx.swarm('zed', { n: 2, lit: 1, ms: 1500, color: ['#FFFFFF', '#C4DBFF'], core: '#FFFFFF' }, (q, i) => { q.x = o.x; q.y = b.at(1, _b).y; q.z = o.z; q.vy = 0.35 + h * 0.18; q.vx = 0.16 + i * 0.1; q.s = 0.08 + h * 0.06 + i * 0.035; q.delay = i * 340; q.ms = 1100; q.wy = 0.6; });
      else if (st === 'para') { for (let i = 0; i < 2; i++) { b.at(0.3 + 0.5 * i, _a); const p = _a.clone().add(_b.set((Math.random() - 0.5) * b.r * 2, 0, (Math.random() - 0.5) * b.r * 2)), q = p.clone().add(_b.set((Math.random() - 0.5) * h * 0.6, (Math.random() - 0.5) * h * 0.5, (Math.random() - 0.5) * h * 0.6)); this.fx.bolt(p, q, { w: 0.02 + h * 0.012, ms: 170, n: 7, forks: 0, strikes: 2, jag: 0.24 }); } }
      else { const p = st === 'burn' ? pal('Ember') : POISON; this.fx.swarm(st === 'burn' ? 'flame' : 'bubble', { n: 5, lit: 1, ms: 900, color: [p.mid, p.deep], core: p.hot }, (q, i, r) => { const a = r() * TAU; q.x = o.x + cos(a) * b.r * 0.9; q.z = o.z + sin(a) * b.r * 0.9; q.y = o.y + (r() - 0.6) * h * 0.6; q.vy = 0.4 + h * 0.3; q.s = 0.06 + h * 0.06; q.delay = i * 90; q.ms = 560; }); } }
  }

  async play(events) {
    this.busy = true; this.stage.stance(false); try { for (let i = 0; i < events.length && !this.dead; i++) { const e = events[i]; this.log.push(e.type); const f = this['on_' + e.type]; if (f) { try { await f.call(this, e, events, i); } catch (err) { console.error(`[battle] ${e.type}`, err); this.recover(); } } } await this.settle(); } finally { this.busy = false; this.hurry = 1; }
  }
  /** After an unexpected error: everybody back on their spot, visible, at the right size. */
  recover() { const s = this.stage; for (const b of [s.me, s.foe, ...s.allies]) if (b && !b.down) { b.visible = true; b.off.set(0, 0, 0); b.squash = 1; b.mat.setFlash(0); b.mat.setDissolve(0); b.pos.copy(b.home); } this.cam.live = null; const c = this.cam.classic(); if (c) this.cam.cut(c); }
  bars(side, d) { this.ui.bars?.(side, d); }
  say(text, wait_) { return this.ui.message?.(text, { wait: wait_ }) ?? wait(400); }

  // ---------- talk ----------
  async on_text(e, ev, i) {
    const next = ev[i + 1]?.type; if (e.speaker) { const p = this.person('foe'); if (p) { this.cam.cut(this.cam.hero(p, { hh: 1.15, az: 0.4, y: -0.1 })); p.play('point', 1.4); } this.pace(); await this.say(`${e.speaker}: \u201C${e.text}\u201D`, 1500); return; }
    if (next === 'move' || next === 'surge') { this.pace(); this.say(e.text, 900); await wait(next === 'surge' ? 520 : 330); return; }
    if (next === 'orb' || next === 'send' || next === 'recall' || next === 'weather') { this.say(e.text, 900); await wait(300); return; }
    this.pace(); await this.say(e.text, clamp(260 + e.text.length * 8, 380, 900));
  }

  // ---------- coming and going ----------
  async on_send(e) {
    const st = this.stage, side = e.side; await this.settle(); this.pace(6); this.status[side] = e.f.status ?? null; this.surgeN[side] = 0; const old = side === 'me' ? st.me : st.foe; const isFoe = side === 'foe'; const bar = { f: e.f, hp: e.hp, max: e.max, surge: 0, xp: isFoe ? undefined : xpProgress(e.f), team: isFoe && this.info.kind === 'trainer' ? this.core.foes.map((f) => f.hp > 0) : undefined };
    if (isFoe && G.state?.guide) { (G.state.guide.seen ??= {})[e.f.id] = 1; }
    if (isFoe && this.reveal) { const r = this.reveal; this.reveal = null; await r(bar); if (e.f.status === 'sleep') st.foe?.anim.setPose('sleep'); return; }   // wild and raid openings already put the body on the pitch
    if (old) st.remove(old); const b = await st.creature(side, e.f); st[side === 'me' ? 'me' : 'foe'] = b; b.visible = false; st.measure(); for (const x of [st.me, st.foe]) if (x) { const p = st.spot(x.side); if (x === b) b.place(p); else if (x.pos.distanceToSquared(p) > 0.02) x.moveTo(p, 260).then(() => x.home.copy(p)), x.home.copy(p); } st.trainer?.place(st.personSpot('me')); st.rival?.place(st.personSpot('foe')); st.faceOff(); b.yaw = b.yawT; const who = this.person(side); if (who) { who.yaw = who.yawT; }
    if (this.cine && who) { const s = isFoe ? this.cam.first([[0.35, 0.02], [0.7, 0.12]].map(([az, el]) => () => this.cam.solve([{ body: who, x: 0.40, y: 0.0, hh: 0.92 }, { body: b, x: -0.18, y: -0.18, hh: null, w: 0.6 }], { el: el - 0.12, fov: 40, free: true, start: [2.4 + b.r, 1.1, st.sep / 2 - 3.2 - b.h, 0] }))) : this.cam.first([-0.08, -0.22, -0.4].map((el) => () => this.cam.solve([{ body: who, x: -0.44, y: -0.12, hh: 1.2 }, { body: b, x: 0.02, y: -0.2, hh: null, w: 1.2 }, ...(st.foe?.present ? [{ body: st.foe, x: 0.42, y: 0.02, hh: null, w: 0.5 }] : [])], { el, fov: 44, overlap: true }))); if (s) { s.push = 0.12; this.cam.cut(s); } }
    const p = this.orbs.sendOut(who, b, { id: e.f.orb ?? 'orb_copper', quick: !this.cine }); await wait(who ? 1050 : 300); if (this.cine) { const s = this.cam.hero(b, isFoe ? { hh: 0.72, az: 0.5 } : { hh: clamp(0.34 + b.h * 0.12, 0.38, 0.8), az: 0.34, el: 0.03, y: -0.26, x: -0.12, fov: 40 }); if (s) { s.push = 0.08; this.cam.cut(s); } } this.bars(side, bar); await p; if (e.f.status === 'sleep') b.anim.setPose('sleep'); if (e.f.gilded) await this.gild(b); await wait(isFoe ? 380 : 240);
  }
  async gild(b) { sfx('fairy', { pitch: 1.3 }); b.centre(_a); const o = _a.clone(); G.fx?.burst?.('gild', o, { scale: b.h }); this.fx.swarm('star', { n: 14, lit: 1, ms: 1100, color: ['#FFE08A', '#FFFFFF', '#FFC23A'] }, (q, i, r) => { const a = i / 14 * TAU; q.x = o.x + cos(a) * b.r; q.z = o.z + sin(a) * b.r; q.y = o.y + (r() - 0.5) * b.h; q.vy = 0.5 + r() * 0.5; q.vx = cos(a) * 0.5; q.vz = sin(a) * 0.5; q.s = 0.08 + b.h * 0.07; q.wy = 6; q.delay = r() * 350; q.ms = 720; }); b.flash('#FFE9A8', 500, 0.6); await wait(700); }
  async on_recall(e) { await this.settle(); this.pace(6); const b = this.body(e.side); if (!b) return; this.status[e.side] = null; if (this.cine) { const s = e.side === 'me' ? this.cam.shoulder() : this.cam.hero(b, { hh: 0.6 }); if (s) this.cam.cut(s); } await this.orbs.recall(this.person(e.side), b); this.stage.remove(b); }
  async on_faint(e) {
    await this.settle(); this.pace(); const b = this.body(e.side); if (!b) return; this.status[e.side] = null; b.lookT = null; b.down = true; const s = this.cine ? this.cam.first([[0.9, 0.05], [0.5, 0.14], [1.3, 0.3]].map(([az, el]) => () => this.cam.close(b, { az, el, hh: b.h > 4 ? 1 : 0.6, x: e.side === 'me' ? -0.14 : 0.14, y: -0.12, fov: 34 }))) : null; if (s) { s.push = 0.05; this.cam.cut(s); } G.audio?.cry?.(b.id, { pitch: 0.72 }); b.anim.setPose(null); const p = b.play('faint', 1.15); await wait(560); sfx('faint'); b.at(0, _a); this.fx.dust(_a, max(0.35, b.r), 12); if (b.h > 2) this.cam.shake(0.5, 380); G.audio?.crowd?.(0.9); G.world?.setCrowd?.(0.9); await p; await wait(180);
    b.centre(_a); const o = _a.clone(); this.fx.swarm('spark', { n: 18, lit: 1, ms: 900, color: ['#FFE9B0', '#FFFFFF'], core: '#fff' }, (q, i, r) => { const a = r() * TAU; q.x = o.x + cos(a) * b.r; q.z = o.z + sin(a) * b.r; q.y = o.y - b.h * 0.3; q.vy = 0.8 + r(); q.s = 0.05 + b.h * 0.05; q.delay = r() * 350; q.ms = 520; }); const wasMe = e.side; const m = b.mat; tween(200, (k) => m.setFlash(k, '#FFF1CC')); await tween(560, (k) => m.setDissolve(k), 'in'); b.visible = false; m.setDissolve(0); m.setFlash(0); const w = this.body(wasMe === 'me' ? 'foe' : 'me'); if (this.cine && w?.visible && !w.down && this.info.kind !== 'raid') { const v = this.cam.hero(w, { hh: 0.72, az: 0.5, y: -0.06 }); if (v) { v.push = 0.04; this.cam.cut(v); } w.play(w.side === 'me' ? 'cheer' : 'roar', 1.2); } if (e.side === 'foe' && this.info.kind === 'trainer') this.bars('foe', { team: this.core.foes.map((f) => f.hp > 0) });
  }

  // ---------- moves ----------
  async on_move(e, ev, i) {
    await this.settle(); this.pace(); const A = this.body(e.side, e.ally), T = e.side === 'me' ? this.stage.foe : this.stage.me; const move = getMove(e.move); this.hits = 0; this.ctx = null; if (!A?.visible) return; for (const x of [A, T]) if (x && !x.down && x.astray > 0.06) await x.moveTo(x.home, 160); const c = { A, T: T?.visible ? T : A, move, hits: 0, miss: false, blocked: false };
    let seen = null; for (let j = i + 1; j < ev.length; j++) { const x = ev[j]; if (x.type === 'move' || x.type === 'send') break; if (x.type === 'miss') { c.miss = true; break; } if (x.type === 'damage' && !x.cause) { c.hits++; seen ??= x; } else if (x.type === 'shield' && x.broken) { c.wall = true; seen ??= x; } else if (x.type === 'text' && !seen && ev[j - 1]?.type === 'move' && !/stands|braces|nothing/.test(x.text)) break; }
    c.blocked = move.kind !== 'status' && !c.miss && !c.hits && !c.wall; const big = (move.power ?? 0) >= 85 || c.hits > 1; c.cine = this.cine && e.ally == null && (big || this.moves.n % 2 === 0) && move.kind !== 'phys'; if (seen?.type === 'damage' && move.kind !== 'status') c.crit = seen.crit; c.solo = e.ally == null; this.ctx = c;
    A.down = false; if (e.surge) { this.pace(5); await this.surge.signature(c); } else await this.moves.perform(c); if (c.blocked) this.guard(T);
  }
  guard(T) { if (!T) return; sfx('hit_weak'); T.centre(_a); this.fx.ring(_a, { type: 'Chalk', r0: T.h * 0.4, r1: T.h * 0.9 + 0.3, ms: 380 }); const b = this.fx.ball({ type: 'Chalk', r: max(T.h * 0.62, T.r * 1.2) + 0.1, freq: 1.3, gain: 1 }); b.obj.position.copy(_a); this.after.push(tween(420, (k) => { b.obj.material.uniforms.uAlpha.value = 0.5 * (1 - k); }).then(() => b.stop())); }
  async on_miss(e) { const T = this.body(e.side === 'me' ? 'foe' : 'me'); if (T) this.ui.popup?.(T.at(1.05, V()), 'Missed', 'miss'); G.audio?.crowd?.(0.5); await wait(320); }
  async on_damage(e, ev, i) {
    const b = this.body(e.side); if (!b) return; const cause = e.cause; const top = b.at(clamp(0.85 - b.h * 0.03, 0.55, 0.85), V()); const ratio = e.amount / max(1, e.max);
    if (cause) { await this.settle(); const [t, s] = CAUSE[cause] ?? ['Plain', 'hit_weak']; if (cause !== 'recoil' && cause !== 'shield' && cause !== 'hazard' && this.cine) { const sh = this.cam.classic(); if (sh) { sh.push = 0.05; this.cam.cut(sh); } } sfx(s, { vol: 0.7 }); b.centre(_a); this.fx.scatter(_a, t, { n: 9, speed: 1.6 + b.h * 0.4, size: 0.06 + b.h * 0.05, ms: 560 }); b.flash(cause === 'poison' ? '#B06BD6' : cause === 'burn' ? '#FF9A4A' : '#FFFFFF', 260, 0.7); if (cause !== 'hazard') b.play('hit', 0.4); this.ui.popup?.(top, e.amount, 'hit'); await Promise.all([this.ui.hp?.(e.side, e.from, e.to, e.max, 420) ?? wait(420), wait(420)]); return; }
    const c = this.ctx; if (this.hits++ > 0 && c?.again && this.cine) await c.again(this.hits); const eff = e.eff ?? 1, strong = eff > 1, weak = eff < 1, crit = !!e.crit; const type = c?.move?.type ?? 'Plain', p = c?.pal ?? pal(type), surge = !!c?.move?.surge; const heavy = strong || crit || surge || ratio > 0.4;
    // impact: freeze, flash, shove, scatter
    sfx(crit ? 'crit' : strong || surge ? 'hit_strong' : weak ? 'hit_weak' : 'hit'); G.engine.freeze?.(surge ? 130 : heavy ? 95 : weak ? 35 : 60); this.cam.shake(clamp(0.16 + ratio * 0.7 + (heavy ? 0.22 : 0), 0.14, 1.1), heavy ? 420 : 260); b.flash(heavy ? '#FFFFFF' : p.hot, heavy ? 300 : 200, 1); if (heavy && this.cine) this.cam.punch(crit || strong ? 0.13 : 0.08); if (!(this.surge.wall && e.side === 'foe')) b.play('hit', heavy ? 0.62 : 0.46);
    const at = b.centre(V()); const d = c?.dir ?? _a.set(0, 0, 0); at.addScaledVector(d, -b.r * 0.55); const S = clamp(0.14 + b.h * 0.5, 0.3, 5) * (heavy ? 1.25 : weak ? 0.75 : 1); if (this.cine) { this.fx.star(at, { size: S, type: p, ms: heavy ? 340 : 240, spikes: heavy ? 13 : 9, push: b.r * 0.5 + 0.2 }); this.fx.scatter(at, p, { n: weak ? 6 : heavy ? 18 : 11, speed: 2.4 + b.h * 0.9, size: 0.08 + b.h * 0.055, dir: _b.copy(d).multiplyScalar(0.5) }); } else this.fx.star(at, { size: S * 0.8, type: p, ms: 220 });
    this.shove(b, d, clamp(0.12 + ratio * 0.9, 0.1, 0.8) * min(b.h, 3) * (weak ? 0.5 : 1)); this.ui.popup?.(top, e.amount, crit ? 'crit' : strong ? 'strong' : weak ? 'weak' : 'hit');
    if (strong && this.cine) { this.fx.ring(at, { type: p, r0: S * 0.4, r1: S * 2.4, ms: 460, cells: 30 }); this.fx.ring(at, { type: 'Chalk', r0: S * 0.3, r1: S * 3.1, ms: 620, delay: 90, cells: 40 }); sfx(typeSfx(type), { vol: 0.5, pitch: 0.8 }); G.audio?.crowd?.(0.85); if (this.hits === 1 && c && !surge && !c.close) { const s = this.cam.impact(b); if (s) { s.push = 0.1; this.cam.cut(s); } } }
    const more = ev[i + 1]?.type === 'damage' && !ev[i + 1].cause; await Promise.all([this.ui.hp?.(e.side, e.from, e.to, e.max, more ? 220 : heavy ? 640 : 480) ?? wait(400), wait(more ? 200 : heavy ? 560 : 380)]);
  }
  shove(b, d, amt) { const x = d.x * amt, z = d.z * amt; this.after.push(tween(420, (k, t) => { if (b.down) return; const q = t < 0.18 ? t / 0.18 : 1 - smooth(0.18, 1, t); b.off.x = x * q; b.off.z = z * q; }, 'linear').then(() => { if (!b.down) { b.off.x = b.off.z = 0; } })); }

  // ---------- numbers and moods ----------
  async on_heal(e) { await this.settle(); this.pace(); const b = this.body(e.side); if (!b) return; if (this.cine) { const s = this.cam.hero(b, { hh: 0.8, az: 0.55 }); if (s) { s.push = 0.05; this.cam.cut(s); } } sfx('heal'); b.at(0, _a); const o = _a.clone(); G.fx?.burst?.('heal', o, { scale: b.h }); this.fx.ring(o.clone().setY(o.y + 0.1), { type: 'Heal', normal: 'up', r0: b.r * 0.6, r1: b.r * 2.4 + 0.4, ms: 600 }); this.fx.swarm('plus', { n: 12, lit: 1, ms: 1000, color: ['#9BE38A', '#F6FFE6', '#6CC873'] }, (q, i, r) => { const a = i / 12 * TAU; q.x = o.x + cos(a) * (b.r + 0.12); q.z = o.z + sin(a) * (b.r + 0.12); q.y = o.y + 0.1; q.vy = b.h * (0.9 + r() * 0.5); q.s = 0.06 + b.h * 0.07; q.delay = i * 34; q.ms = 620; q.wy = 3; }); b.flash('#CFFFC0', 480, 0.4); this.ui.popup?.(b.at(0.95, V()), e.to - e.from, 'heal'); await Promise.all([this.ui.hp?.(e.side, e.from, e.to, e.max, 640) ?? wait(600), wait(620)]); }
  async on_stage(e, ev, i) {
    const b = this.body(e.side); if (!b) return; await this.settle(); this.pace(); const up = e.delta > 0, c = up ? STAT_COL.up : STAT_COL.down; const again = ev[i - 1]?.type === 'text' && ev[i - 2]?.type === 'stage' && ev[i - 2].side === e.side; if (this.cine && !again) { const s = this.cam.hero(b, { hh: 0.78, az: 0.6 }); if (s) { s.push = 0.05; this.cam.cut(s); } } sfx(up ? 'heal' : 'hit_weak', { vol: 0.6, pitch: up ? 1.5 : 0.7 }); b.at(0, _a); const o = _a.clone(), n = 5 + Math.abs(e.delta) * 5;
    this.fx.swarm('chevron', { n, lit: 1, ms: 900, color: [c.mid, c.hot], core: c.hot }, (q, k, r) => { const a = k / n * TAU, R = b.r + 0.16; q.x = o.x + cos(a) * R; q.z = o.z + sin(a) * R; q.y = o.y + (up ? 0.05 : b.h * 1.1); q.vy = (up ? 1 : -1) * b.h * (1.25 + r() * 0.4); q.s = 0.11 + b.h * 0.10; q.rz = up ? 0 : PI; q.ry = Math.atan2(G.engine.camera.position.x - q.x, G.engine.camera.position.z - q.z); q.delay = (k % 5) * 60; q.ms = 560; }); b.flash(c.mid, 460, 0.35); this.ui.popup?.(b.at(0.9, V()), `${STAT_NAMES[e.stat] ?? e.stat} ${up ? '+' : '\u2212'}${Math.abs(e.delta)}`, 'stat'); await wait(430);
  }
  async on_status(e) {
    const b = this.body(e.side); if (!b) return; await this.settle(); this.pace(); const t = e.status === 'poison' ? POISON : pal(STATUS_TYPE[e.status] ?? 'Plain'); this.status[e.side] = e.status; this.auraT[e.side] = 0.7; if (this.cine) { const s = this.cam.hero(b, { hh: 0.85, az: 0.5 }); if (s) { s.push = 0.05; this.cam.cut(s); } } sfx({ burn: 'fire', poison: 'splash', para: 'zap', sleep: 'fairy' }[e.status] ?? 'shadow', { vol: 0.8, pitch: 0.9 }); this.bars(e.side, { status: e.status }); b.centre(_a); const o = _a.clone();
    if (e.status === 'sleep') { b.anim.setPose('sleep'); this.fx.swarm('zed', { n: 4, lit: 1, ms: 1300, color: ['#FFFFFF', '#C4DBFF'] }, (q, i) => { q.x = o.x; q.y = b.at(1, _b).y; q.z = o.z; q.vy = 0.6 + b.h * 0.2; q.vx = (i - 1.5) * 0.25; q.s = 0.1 + b.h * 0.08; q.delay = i * 170; q.ms = 800; }); } else { this.fx.scatter(o, t, { n: 16, speed: 1.5 + b.h, size: 0.07 + b.h * 0.06, ms: 700, kind: e.status === 'poison' ? 'bubble' : null }); if (e.status === 'para') for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; this.fx.bolt(_a.set(o.x + cos(a) * b.r * 1.3, o.y - b.h * 0.4, o.z + sin(a) * b.r * 1.3).clone(), _b.set(o.x + cos(a + 1) * b.r, o.y + b.h * 0.5, o.z + sin(a + 1) * b.r).clone(), { w: 0.03 + b.h * 0.015, ms: 380, n: 9, forks: 1, jag: 0.2 }); } b.play('hit', 0.5); } b.flash(t.mid, 520, 0.6); await wait(560);
  }
  async on_cure(e) { const b = this.body(e.side); if (!b) return; await this.settle(); this.status[e.side] = null; b.anim.setPose(null); this.bars(e.side, { status: null }); sfx('heal', { pitch: 1.2 }); this.fx.scatter(b.centre(V()), 'Heal', { n: 12, speed: 1.6, size: 0.06 + b.h * 0.05, kind: 'star' }); b.flash('#FFFFFF', 340, 0.5); await wait(380); }
  async on_weather(e) {
    const E = G.env; const natural = !e.turns; const name = natural ? this.info.weather ?? e.weather : e.weather; this.ui.strip?.({ weather: natural && (name === 'sunny' || name === 'overcast') ? null : { name, turns: e.turns || 0 } }); if (E?.weather === name) return; await this.settle(); this.pace(); E?.setWeather?.(name, 1.5); if (this.cine && !natural) { const s = this.cam.shoulder(); if (s) { s.pan = 0.9; s.rise = 0.25; this.cam.cut(s); } sfx({ rain: 'rain', storm: 'thunder', snow: 'wind', fog: 'wind', sunny: 'levelup' }[name] ?? 'wind', { vol: 0.6 }); if (name === 'storm') E?.lightning?.(0.9); await wait(780); }
  }
  async on_surge(e) {
    await this.settle(); const b = this.body(e.side); if (!b) return; if (e.on) { this.surgeN[e.side] = 3; this.pace(12); if (this.reveal) { return; } this.ui.message?.('', {}); const hud = this.cine; if (hud) this.ui.quiet?.(true); try { await this.surge.rise(b, this.person(e.side)); } finally { if (hud) this.ui.quiet?.(false); } this.bars(e.side, { hp: e.hp, max: e.max, surge: this.info.kind === 'raid' && e.side === 'foe' ? true : 3 }); if (e.side === 'me') this.ui.strip?.({ surge: null }); await wait(200); }
    else { this.surgeN[e.side] = 0; this.pace(8); this.bars(e.side, { hp: e.hp, max: e.max, surge: 0 }); await this.surge.fade(b); G.audio?.music?.(this.info.music, { fade: 0.8 }); if (e.hp <= 0 && this.info.kind === 'raid') { b.anim.setPose('sleep'); sfx('faint'); b.at(0, _a); this.fx.dust(_a, b.r + 0.4, 12); this.status.foe = null; } }
  }
  async on_shield(e) { await this.settle(); this.surge.shield({ ...e, boss: this.stage.foe }); this.ui.shield?.({ left: e.left, total: e.total }); this.ui.bars?.('foe', { shield: { left: e.left, total: e.total } }); if (!e.broken && this.cine) { const s = this.cam.hero(this.stage.foe, { hh: 1.0, az: 0.25, el: 0.04, fov: 48 }); if (s) this.cam.cut(s); await wait(620); } else await wait(420); if (e.left <= 0) this.ui.shield?.(null); }

  // ---------- the orb ----------
  async on_orb(e) {
    await this.settle(); this.pace(5); const foe = this.stage.foe; if (!foe) return; this.status.foe = null; this.ui.quiet?.(true); try { foe.anim.setPose(null); const ok = await this.orbs.capture(this.stage.trainer, foe, { id: e.id, wobbles: e.wobbles, caught: e.caught, big: this.info.kind === 'raid' }); if (ok) { this.caught = true; } else if (this.info.kind === 'raid') { this.fx.scatter(foe.centre(V()), 'Chalk', { n: 24, speed: 3, size: 0.2 }); await tween(500, (k) => foe.mat.setDissolve(k)); foe.visible = false; foe.mat.setDissolve(0); } } finally { this.ui.quiet?.(false); }
  }

  // ---------- rewards ----------
  async on_xp(e, ev, i) {
    const r = this.xp.get(e.index) ?? { index: e.index, f: this.core.party[e.index], amount: 0, from: e.pct?.[0] ?? 0, to: 1, levels: [] }; r.amount += e.amount; r.to = e.pct?.[1] ?? 1; this.xp.set(e.index, r); if (!e.active) return; await this.settle(); this.pace(); let ups = 0; for (let j = i + 1; j < ev.length && ev[j].type !== 'xp'; j++) if (ev[j].type === 'level' && ev[j].index === e.index) ups++; this.xpLeft = ups; this.xpTo = e.pct?.[1] ?? 1; const b = this.stage.me; if (this.cine && b?.visible) { const s = this.cam.hero(b, { hh: 0.8, az: 0.45, x: -0.1 }); if (s) { s.push = 0.04; this.cam.cut(s); } } sfx('xp'); this.bars('me', { xp: ups ? 1 : this.xpTo }); await wait(620);
  }
  async on_level(e) {
    const f = this.core.party[e.index], r = this.xp.get(e.index); r?.levels.push(e.level); this.levelled.add(e.index); G.bus.emit('level', { fellkin: f }); const b = this.stage.me; if (!(e.index === this.core.me?.index) || !b?.visible) { sfx('level', { vol: 0.5 }); return; } this.xpLeft = max(0, (this.xpLeft ?? 1) - 1); sfx('level'); this.bars('me', { level: e.level, hp: e.hp, max: e.max, xp: 0 }); b.at(0, _a); const o = _a.clone(); G.fx?.burst?.('levelup', o, { scale: b.h });
    b.play('cheer', 1.1); b.flash('#FFE9A8', 700, 0.75); this.ui.popup?.(b.at(1.1, V()), `Level ${e.level}`, 'info'); for (let k = 0; k < 3; k++) this.fx.ring(o.clone().setY(o.y + 0.08), { type: 'Chalk', normal: 'up', r0: b.r * 0.5, r1: b.r * 2.4 + 0.7, ms: 620, delay: k * 130 }); this.fx.swarm('spark', { n: 26, lit: 1, ms: 1100, color: ['#FFD15A', '#FFF3C4', '#FFB627'] }, (q, k, rn) => { const a = k / 26 * TAU * 2, R = b.r + 0.2; q.x = o.x + cos(a) * R; q.z = o.z + sin(a) * R; q.y = o.y; q.vy = b.h * (1.8 + rn() * 1.6) + 0.6; q.s = 0.09 + b.h * 0.08; q.sy = 2; q.delay = rn() * 260; q.ms = 620; }); this.fx.swarm('star', { n: 8, lit: 1, ms: 1000, color: ['#FFFFFF', '#FFD15A'], g: 5 }, (q, k) => { const a = k / 8 * TAU; q.x = o.x; q.y = o.y + b.h; q.z = o.z; q.vx = cos(a) * 1.7; q.vz = sin(a) * 1.7; q.vy = 2.4; q.s = 0.09 + b.h * 0.06; q.wz = 6; }); await wait(420); this.bars('me', { xp: this.xpLeft ? 1 : this.xpTo }); await wait(this.xpLeft ? 260 : 380);
  }
  async on_need(e) {
    if (e.what !== 'learn') return; const f = this.core.party[e.index]; if (!f) return; const m = getMove(e.move); await this.say(`${nameOf(f)} could learn ${m.name}, but it only has room for four moves.`, true); let slot = -1; this.asking = true; try { slot = (await G.menus?.learnMove?.(f, e.move)) ?? -1; } finally { this.asking = false; } const old = this.core.learn(e.index, e.move, Number.isInteger(slot) ? slot : -1); if (old) { sfx('level', { vol: 0.6 }); await this.say(`Out goes ${getMove(old).name}. ${nameOf(f)} learned ${m.name}!`, 900); } else await this.say(`${nameOf(f)} did not learn ${m.name}.`, 800);
  }
  async on_reward(e) {
    this.gains.money += e.money || 0; for (const [id, n] of Object.entries(e.items ?? {})) this.gains.items[id] = (this.gains.items[id] ?? 0) + n; const S = G.state; if (!S) return; if (e.money) { S.money = (S.money ?? 0) + e.money; G.bus.emit('money', S.money); sfx('money'); } const it = Object.entries(e.items ?? {}); if (it.length) { for (const [id, n] of it) S.bag[id] = (S.bag[id] ?? 0) + n; G.bus.emit('bag', S.bag); }
  }
  async on_end(e) { this.outcome = e.outcome; await this.settle(); }
}
