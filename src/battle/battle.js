// G.battle: sets up a fight wherever you are standing, asks for commands, plays what the rules say, writes the results home and puts the world back.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp } from '../core/math.js';
import { tween, wait } from '../core/tween.js';
import { ITEMS } from '../data/items.js';
import { CREATURES } from '../data/creatures.js';
import { BattleCore } from './core.js';
import { canEvolve, nameOf } from './fellkin.js';
import { captureChance } from './capture.js';
import { toon, addOutline } from '../gfx/toon.js';
import { Stage } from './stage.js';
import { BattleCam, LIFT } from './cameras.js';
import { Fx, MoveFx, geo, fxMat, solidMat } from './movefx.js';
import { Orb, OrbShow } from './orbthrow.js';
import { SurgeShow } from './surgeshow.js';
import { Director } from './director.js';
import { evolveScene } from './evolution.js';
const V = () => new THREE.Vector3(); const sfx = (n, o) => G.audio?.sfx?.(n, o); const PARTY_MAX = 6;
const TALL = /fight|orbs|bag|team/;   // the views whose cards reach up to mid-screen
const WEATHERS = ['sunny', 'overcast', 'rain', 'fog', 'storm', 'snow'];

export class Battle {
  constructor() { this.active = false; this.run = null; this.choosing = false; this.warm = null; }
  /** Draw every effect once, microscopically, so the first hit of the game does not hitch. The materials are kept, which keeps the programs. */
  async init() {
    try {
      const E = G.engine; if (!E?.scene) return; const grp = new THREE.Group(); grp.name = 'battle-warm'; const add = (g, m) => { const x = new THREE.Mesh(geo(g), m); x.frustumCulled = false; grp.add(x); return x; };
      for (const [k, g] of [['slash', 'arc'], ['ring', 'ring'], ['star', 'quad'], ['tube', 'tube'], ['ball', 'sphere'], ['crack', 'ring'], ['patch', 'ring'], ['knot', 'ring'], ['wave', 'wave']]) add(g, fxMat(k, 'Chalk')); add('quad', fxMat('flare', 'Chalk', { add: true })); add('tube', fxMat('cone', 'Chalk', { add: true }));
      const bits = new THREE.InstancedMesh(geo('star'), solidMat({}), 1), slab = new THREE.InstancedMesh(geo('slab'), toon({ color: '#C9BFAC', flat: true }), 1); for (const m of [bits, slab]) { m.setMatrixAt(0, new THREE.Matrix4()); m.frustumCulled = false; grp.add(m); } bits.setColorAt(0, new THREE.Color('#fff')); slab.castShadow = true; addOutline(slab, { width: 2, color: '#4A3E4E' });
      const orb = new Orb(); grp.add(orb.root); const st = { group: grp, floor: () => 0 }, fx = new Fx(st); fx.ribbon([V(), V().set(0, 1, 0), V().set(0, 2, 0)], { ms: 1e9 }); grp.scale.setScalar(1e-5); E.scene.add(grp); this.warm = { grp, fx }; let n = 0;
      const off = E.add('battle-warm', 59, () => { if (E.camera) E.camera.getWorldDirection(grp.position).multiplyScalar(2).add(E.camera.position); if (++n > 3) { off(); grp.removeFromParent(); } });
    } catch (e) { console.info('[battle] warm-up skipped:', e.message); }
  }
  get stage() { return this.run?.stage ?? null; }
  get core() { return this.run?.core ?? null; }

  /** See CONTRACTS.md. Never throws: an unexpected error ends the fight as 'run' with the world restored. */
  async start(o = {}) {
    if (this.active) return { outcome: 'run', caught: null }; const S = G.state, party = S?.party ?? []; if (!party.some((f) => f.hp > 0) || !(o.foes?.length || o.trainer?.team?.length)) { console.warn('[battle] nothing to fight with'); return { outcome: 'run', caught: null }; }
    this.active = true; const E = G.engine, kind = o.kind ?? (o.trainer ? 'trainer' : 'wild'), offs = []; const env = G.env; const before = { mode: G.mode === 'battle' ? 'world' : G.mode, scale: E.timeScale, weather: env?.weather, auto: env?.autoWeather, surge: env?.surgeLevel ?? 0, focus: env?.focus?.clone?.() }; let result = { outcome: 'run', caught: null }, r = null, evo = [];
    try {
      r = this.run = this.build(o, kind, before); offs.push(G.input.push('battle')); G.player?.freeze?.(); G.ui?.hud?.(false); G.ui?.prompt?.(null); if (env) env.autoWeather = false; if (G.camera?.mode !== 'free') G.camera?.script?.(() => {}, 1e9); G.setMode('battle'); r.cam.adopt(); r.cam.shot.push = 0.32;
      for (const a of ['interact', 'jump', 'click']) offs.push(G.input.on('battle', a, (rep) => { if (!rep && !this.choosing && !r.director.asking) r.director.skip(); })); offs.push(E.add('battle-cam', 31, (dt, raw) => r.cam.update(dt, raw))); G.bus.emit('battleStart', { kind }); G.audio?.music?.(r.info.music, { fade: 0.25 });
      await this.opening(r); const d = r.director; await d.play(r.core.begin()); r.surge.wall = r.surge.wall ?? null;
      while (!r.core.over && !d.dead) await this.round(r);
      result = await this.finish(r); evo = r.evo ?? [];
    } catch (e) { console.error('[battle]', e); if (r?.core?.state?.outcome) result = { outcome: r.core.state.outcome, caught: r.core.caught ?? null }; }
    finally {
      this.choosing = false; try { if (evo.length && r) { await G.ui?.fade?.(1, 260, '#1B1A33'); this.tidy(r, before); for (const f of evo) await evolveScene(f, { embedded: true }); } } catch (e) { console.error('[battle] evolution', e); }
      const veil = evo.length > 0; try { if (r) this.tidy(r, before); } catch (e) { console.error('[battle] tidy', e); } for (const f of offs.reverse()) try { f(); } catch (e) { console.error('[battle]', e); }
      E.timeScale = before.scale; E.hitstop = 0; if (env && before.auto !== undefined) env.autoWeather = before.auto; if (before.focus && env?.focus?.copy) env.focus.copy(before.focus); G.player?.unfreeze?.(); this.run = null; this.active = false; G.bus.emit('party', S.party); G.bus.emit('battleEnd', { outcome: result.outcome, caught: result.caught, kind });
      if (before.mode !== 'world') G.audio?.music?.(null, { fade: 1.2 }); G.setMode(before.mode); if (before.mode === 'world') G.ui?.hud?.(true); if (G.camera?.mode === 'script') G.camera.release?.(650); if (veil) G.ui?.fade?.(0, 420);
    }
    return result;
  }
  build(o, kind, before) {
    const S = G.state, arenaKind = o.arena ?? (kind === 'raid' ? 'den' : 'field'); const pos = (o.pos?.isVector3 ? o.pos : o.pos ? V().set(o.pos.x ?? 0, o.pos.y ?? 0, o.pos.z ?? 0) : G.player?.pos)?.clone?.() ?? V(); const yaw = Number.isFinite(o.yaw) ? o.yaw : G.player?.yaw ?? 0;
    const arena = G.world?.arena?.(arenaKind, pos, yaw) ?? { center: pos, yaw, half: 7, kind: 'field', floor: null, release() {} }; if (!arena.center) arena.center = pos; const stage = new Stage(); stage.open(arena, { raid: kind === 'raid' });
    const stadium = arenaKind === 'mossgate' || arenaKind === 'gullhaven', den = arenaKind === 'den'; const flags = S.flags ?? {}; const outdoors = !stadium && !den; const weather = outdoors && WEATHERS.includes(before.weather) ? before.weather : 'sunny'; const mayS = !!(flags.surge || (S.crests ?? []).includes('moss')) && (stadium || den);
    const core = new BattleCore({ kind, party: S.party, foes: o.foes?.length ? o.foes : o.trainer.team, trainer: o.trainer ?? null, weather, surge: { player: mayS, foe: !!o.trainer?.surge && stadium }, cheats: G.cheats, stars: o.stars ?? 0, night: !!G.env?.isNight || den, canRun: o.canRun ?? kind === 'wild', allies: o.allies ?? null });
    const music = o.music ?? (kind === 'raid' ? 'raid' : kind === 'trainer' ? (o.trainer?.crest ? 'battle_gym' : 'battle_trainer') : 'battle_wild'); const info = { kind, weather: outdoors ? before.weather : weather, music, trainer: o.trainer ?? null, stadium, den, stars: o.stars ?? 0, surge: mayS, canRun: o.canRun ?? kind === 'wild', pos, scale: clamp(o.scale || (kind === 'wild' && G.roamers?.engaged?.giant && G.roamers.engaged.scale) || 1, 0.5, 2.2) };   // the big ones of the fields stay as big as they were
    const fx = new Fx(stage), cam = new BattleCam(stage), moves = new MoveFx(stage, fx, cam), orbs = new OrbShow(stage, fx, cam), surge = new SurgeShow(stage, fx, cam, orbs); const director = new Director({ stage, fx, cam, moves, orbs, surge, core, info }); if (stadium) { G.world?.setCrowd?.(0.45); G.audio?.crowd?.(0.4); }
    return { stage, fx, cam, moves, orbs, surge, director, core, info, idle: 0, idleN: 0, done: false };
  }
  update(dt, raw) {
    const r = this.run; if (!r || r.done) return; G.engine.timeScale = (G.cheats?.speed || 1) * (this.choosing ? 1 : r.director.hurry); r.stage.update(dt); r.fx.update(dt); r.director.update(dt);
    if (this.choosing) { r.cam.liftT = TALL.test(G.ui?.battle?.el?.dataset.view) ? LIFT : 0; r.idle += raw; if (r.idle > (r.idleN ? 7.5 : 9)) { r.idle = 0; r.idleN++; const s = r.cam.idleShot(r.idleN); if (s) r.cam.cut(s); } }
  }

  // ---------- the opening ----------
  async opening(r) {
    const { stage, cam, fx, info, core, director: d } = r; const ui = G.ui?.battle, kind = info.kind; sfx('alert', { vol: kind === 'wild' ? 0.5 : 0.8 }); G.engine.freeze?.(70); G.engine.post?.set?.({ flash: 0.35 });
    const foeF = core.foes.find((f) => f.hp > 0), meF = core.party.find((f) => f.hp > 0); const look = G.state?.player?.look ?? 'wren'; const jobs = [stage.human('me', look)]; if (info.trainer) jobs.push(stage.human('foe', info.trainer.model ?? 'villager_a')); if (kind !== 'trainer') jobs.push(stage.creature('foe', foeF, info.scale)); G.assets?.get?.('creatures/' + meF.id); for (const f of core.foes) G.assets?.get?.('creatures/' + f.id);
    const allyJobs = kind === 'raid' ? core.allies.map(async (a, i) => { const [p, b] = await Promise.all([a.model ? stage.human('me', a.model) : null, stage.creature('me', a.f)]); stage.allyPeople[i] = p; stage.allies[i] = b; if (p) p.visible = false; b.visible = false; }) : [];
    const loaded = await Promise.all(jobs); await Promise.all(allyJobs); stage.trainer = loaded[0]; if (info.trainer) stage.rival = loaded[1]; else stage.foe = loaded[loaded.length - 1]; const foe = stage.foe; stage.measure(meHeight(meF), foe?.h ?? meHeight(foeF)); stage.trainer.place(stage.personSpot('me')); stage.trainer.anim.setPose('ready'); stage.rival?.place(stage.personSpot('foe')); if (foe) foe.place(stage.spot('foe')); stage.faceOff(); for (const b of stage.bodies) { b.face(b.side === 'me' ? stage.spot('foe') : stage.spot('me')); b.yaw = b.yawT; }
    const allies = core.allies.map((a) => ({ name: a.name, id: a.f.id, f: a.f, hp: a.hp, max: a.max })); const showHud = () => { ui?.begin?.({ kind, trainer: info.trainer, foes: core.foes, allies, stars: info.stars, surge: info.surge, canRun: info.canRun, team: kind === 'trainer' ? core.foes.map((f) => f.hp > 0) : null }); ui?.strip?.({ turn: 1, weather: info.weather && info.weather !== 'sunny' && info.weather !== 'overcast' ? info.weather : null, surge: info.surge ? 1 : null }); };
    const rich = fx.rich;
    if (kind === 'wild') {
      const home = foe.home.clone(), from = home.clone().lerp(stage.c, 0.62); foe.place(from); foe.yaw = foe.yawT = stage.yaw + Math.PI; const s = cam.hero(foe, { hh: 0.74, az: 0.55, el: 0.1, y: -0.08 }); s.push = 0.09; foe.home.copy(home); s.look.add(home).sub(from); s.pos.add(home).sub(from); { const y = stage.floor(s.pos.x, s.pos.z) + 0.25; if (s.pos.y < y) s.pos.y = y; }
      sfx('wind', { vol: 0.7, pitch: 1.3 }); const pan = rich ? cam.whip(s, 760) : (cam.cut(s), wait(60)); await wait(rich ? 430 : 30); sfx('jump', { vol: 0.5 }); const slide = foe.moveTo(home, 430, { hop: 0.32 * Math.min(foe.h, 2) + 0.12, e: 'out' }); foe.home.copy(home); foe.squash = 1.06; await slide; foe.squash = 0.86; tween(240, (k) => { foe.squash = 0.86 + 0.14 * k; }, 'outBack'); const g = foe.at(0, V()); fx.dust(g, Math.max(0.3, foe.r), 13); sfx('land', { vol: 0.8, pitch: clamp(1.4 - foe.h * 0.2, 0.5, 1.4) }); if (foe.h > 1.6) cam.shake(0.5, 380); await pan; showHud();
      d.reveal = async (bar) => { d.bars('foe', bar); G.audio?.cry?.(foe.id, {}); foe.play('roar', 1.1); await wait(620); if (bar.f.gilded) await d.gild(foe); };
    } else if (kind === 'trainer') {
      const rv = stage.rival; const s = cam.hero(rv, { hh: 1.02, az: 0.42, el: 0.02, y: -0.08, x: 0.16 }); s.push = 0.05; sfx('wind', { vol: 0.7, pitch: 1.2 }); rv.anim.setPose('crossed'); if (rich) await cam.whip(s, 780); else cam.cut(s); rv.play('point', 1.4); if (info.stadium) { G.world?.setCrowd?.(0.8); G.audio?.crowd?.(0.8); G.world?.scoreboard?.({ home: info.trainer?.name, away: G.state?.player?.name, homeHp: 1, awayHp: 1, text: 'KICK-OFF' }); } if (rich) { await wait(420); await ui?.versus?.(info.trainer); } rv.anim.setPose('ready'); showHud();
    } else {
      foe.visible = false; stage.allies.forEach((a, i) => { a.place(stage.allySpot(i, false)); a.visible = false; const p = stage.allyPeople[i]; if (p) { p.place(stage.allySpot(i, true)); p.anim.setPose('ready'); } }); stage.faceOff(); for (const b of [...stage.allies, ...stage.allyPeople]) if (b) { b.face(stage.c); b.yaw = b.yawT; }
      const c = stage.spot('foe'); const wide = cam.spot(c.clone().setY(stage.y0 + 1.6), stage.sep * 1.15 + 4, stage.yaw + Math.PI + 0.5, 0.2, 52); wide.push = 0.12; wide.orbit = 0.06; cam.cut(wide); await wait(500); showHud(); let bar0 = null;
      d.reveal = async (bar) => { bar0 = bar; }; r.raidIntro = async (e) => { await r.surge.rise(foe, null, { sleeping: true }); G.audio?.music?.(info.music, { fade: 0.4 }); d.bars('foe', { ...bar0, hp: e.hp, max: e.max, surge: true }); await this.callAllies(r); };
      const on = d.on_surge.bind(d); let first = true; d.on_surge = async (e) => { if (e.on && first && e.side === 'foe') { first = false; d.pace(12); d.surgeN.foe = 3; ui?.quiet?.(true); try { await r.raidIntro(e); } finally { ui?.quiet?.(false); } } else await on(e); };
    }
  }
  /** Raid partners throw their orbs together. */
  async callAllies(r) { const { stage, orbs, cam } = r; stage.settle(0); for (const p of stage.allyPeople) if (p) p.visible = true; for (const b of [...stage.allies, ...stage.allyPeople]) if (b) { b.yaw = b.yawT; } const H = stage.foe?.h ?? 9; const s = cam.spot(stage.c.clone().setY(stage.y0 + H * 0.36), stage.sep * 1.05 + 3, stage.yaw + Math.PI + 0.85, 0.12, 60); s.orbit = 0.07; cam.cut(s); await Promise.all(stage.allies.map((a, i) => wait(i * 170).then(() => orbs.sendOut(stage.allyPeople[i], a, { id: ['orb_copper', 'orb_silver', 'orb_gilt'][i] })))); }

  // ---------- a turn ----------
  async round(r) {
    const { core, director: d, cam, stage } = r, ui = G.ui?.battle, S = G.state; let ev;
    if (core.state.phase === 'replace') { const s = cam.shoulder(); const t = stage.trainer; if (t) cam.cut(cam.hero(t, { hh: 0.95, az: 0.7 }) ?? s); let i = -1; this.choosing = true; r.idle = -1e9; try { i = await this.pickNext(core); } finally { this.choosing = false; r.idle = 0; } ev = core.replace(i); await d.play(ev); return; }
    const A = core.actions(), catching = core.state.phase === 'catch'; ui?.strip?.({ turn: core.state.turn + 1, weather: weatherChip(core, r.info), surge: r.info.surge || G.cheats.surgeAnywhere ? (A.canSurge ? 1 : null) : null }); if (r.info.stadium) this.board(r);
    if (stage.me && !catching) { stage.me.home.copy(stage.spot('me')); } stage.stance(true); const shot = catching && stage.foe ? cam.target() : cam.idleShot(0); if (shot) { if (r.first) cam.cut(shot); else cam.glide(shot, 620); } r.first = true; stage.trainer?.anim.setPose('ready'); if (catching && !this.orbCount()) { await d.play(core.turn({ type: 'run' })); return; }
    this.choosing = true; r.idle = 0; r.idleN = 0; let act; const list = catching ? [...this.orbIds().map((id) => ({ type: 'orb', id })), { type: 'run' }] : A.list;
    try { act = await ui?.command?.({ f: core.me.f, foe: { ...core.foe.f, types: core.foe.types, max: core.foe.max, hp: core.foe.hp }, actions: list, canSurge: !!A.canSurge, kind: r.info.kind, phase: core.state.phase, canRun: !!A.canRun, party: S.party, catchChance: (id) => captureChance(core.catchOdds(id, catching ? core.den?.catchBonus : 1)) }); } finally { this.choosing = false; cam.liftT = 0; }
    act ??= A.list[0] ?? { type: 'run' }; if (act.type === 'orb' && !(S.bag?.[act.id] > 0)) act = { type: 'none' }; ev = core.turn(act); const used = core.state.used; if (used && S.bag?.[used] > 0) { if (--S.bag[used] <= 0) delete S.bag[used]; G.bus.emit('bag', S.bag); }
    if (core.state.refused) sfx('ui_error'); await d.play(ev); this.track(r);
  }
  orbIds() { const b = G.state?.bag ?? {}; return Object.keys(b).filter((id) => ITEMS[id]?.kind === 'orb' && b[id] > 0); }
  orbCount() { return this.orbIds().length; }
  /** Every mutation lives on the party objects already; this only tells the rest of the game. */
  track() { G.bus.emit('party', G.state.party); }
  board(r) { const { core } = r; G.world?.scoreboard?.({ home: r.info.trainer?.name, away: G.state?.player?.name, homeHp: core.foe.pct, awayHp: core.me.pct, text: `TURN ${core.state.turn + 1}` }); }
  async pickNext(core) {
    const ok = (f) => f?.hp > 0; const P = core.party; const alive = P.map((f, i) => i).filter((i) => ok(P[i])); if (alive.length === 1) return alive[0]; const ui = G.ui?.battle; for (let k = 0; k < 20; k++) { let i = -1; if (typeof ui?.pickTeam === 'function') i = await ui.pickTeam({ title: 'Who comes on?', forced: true, f: core.me.f, party: P }); else i = (await G.menus?.pickParty?.({ title: 'Who comes on?', filter: (f) => (ok(f) ? true : 'Fainted') })) ?? -1; if (Number.isInteger(i) && ok(P[i])) return i; if (i == null) break; } return alive[0];
  }

  // ---------- the end ----------
  async finish(r) {
    const { core, director: d, info, stage, cam } = r, S = G.state, ui = G.ui?.battle, outcome = core.state.outcome ?? d.outcome ?? 'run'; let caught = null;
    if (outcome === 'caught' && core.caught) { caught = core.caught; const z = G.world?.zoneAt?.(info.pos.x, info.pos.z); if (!caught.met || typeof caught.met !== 'string') caught.met = info.den ? 'a barrow den' : z?.sub && z?.subName ? z.subName : z?.name ?? 'Albarrow'; const g = (S.guide ??= { seen: {}, caught: {} }); g.seen[caught.id] = 1; g.caught[caught.id] = 1; const toBox = S.party.length >= PARTY_MAX; if (!S.party.includes(caught) && !(S.box ?? []).includes(caught)) (toBox ? (S.box ??= []) : S.party).push(caught); r.toBox = toBox; G.bus.emit('caught', { fellkin: caught }); }
    for (const f of S.party) { const c = f.stats?.hp ?? 1; f.hp = clamp(Math.round(f.hp), 0, c); }
    r.evo = outcome === 'lose' ? [] : [...d.levelled].map((i) => core.party[i]).filter((f) => f && f.hp > 0 && canEvolve(f)); const won = outcome === 'win' || outcome === 'caught'; if (won) { G.audio?.music?.('victory', { fade: 0.15 }); if (info.stadium) { G.world?.setCrowd?.(1); G.audio?.crowd?.(1); sfx('crowd_cheer'); } }
    if (outcome === 'win' && info.kind !== 'wild') { const t = stage.trainer, m = stage.me; if (t) { t.anim.setPose(null); t.play('cheer', 1.5); } if (m?.visible) { m.lookT = null; if (t) m.face(t); m.play('cheer', 1.5); } for (const b of [...stage.allies, ...stage.allyPeople]) if (b?.visible) b.play('cheer', 1.4); const s = t && cam.first([() => cam.hero(t, { hh: 0.9, az: 0.5, x: 0.2 }), () => cam.hero(t, { hh: 0.7, az: 1.1 })]); if (s) { s.push = 0.05; cam.cut(s); } if (info.stadium) G.fx?.burst?.('confetti', stage.c, { scale: 4 }); await wait(500); if (stage.rival && info.trainer?.lines?.lose) stage.rival.play('shrug', 1.2); }
    if (info.kind !== 'wild' || outcome === 'caught') { const xp = [...d.xp.values()]; if (won) await ui?.results?.({ outcome, caught, sub: caught && r.toBox ? `${nameOf(caught)} is waiting for you in storage. Your party is full.` : undefined, xp: xp.map((x) => ({ f: x.f, index: x.index, amount: x.amount, from: { pct: x.from }, to: { pct: x.to }, levels: x.levels })), money: d.gains.money, items: d.gains.items, crest: outcome === 'win' ? info.trainer?.crest : undefined }); }
    if (outcome === 'run' && fxOk(r)) { const t = stage.trainer; if (t) { cam.cut(cam.hero(t, { hh: 0.7, az: 2.4, el: 0.2 })); t.yawT += Math.PI; t.anim.setSpeed(6); sfx('step_grass'); const p = t.pos.clone().addScaledVector(stage.f, -3); await t.moveTo(p, 420, { e: 'in' }); } } ui?.end?.(); return { outcome, caught };
  }
  /** Idempotent: everything this fight put into the world comes out again. */
  tidy(r, before) {
    if (r.done) return; r.done = true; const env = G.env; r.director.dead = true; try { G.ui?.battle?.end?.(); G.ui?.battle?.quiet?.(false); } catch (e) { console.error('[battle] ui', e); }
    try { r.surge.dispose(); r.orbs.dispose(); r.fx.dispose(); } finally { r.stage.arena?.setSurge?.(0); r.stage.dispose(); } G.engine.post?.set?.({ blur: 0, flash: 0 }); if ((env?.surgeLevel ?? 1) > 0.01) env?.surge?.(before.surge, 0.8); if (env && before.weather && env.weather !== before.weather) env.setWeather?.(before.weather, 2.5); if (r.info.stadium) G.world?.setCrowd?.(0.35); G.audio?.crowd?.(0);
  }
}
const fxOk = (r) => r.fx.rich && r.info.kind === 'wild';
const meHeight = (f) => CREATURES[f.id]?.height ?? 1;
const weatherChip = (core, info) => { const w = core.state.weather; return w.summoned ? { name: w.name, turns: w.turns } : ['sunny', 'overcast'].includes(info.weather) ? null : { name: info.weather ?? w.name, turns: 0 }; };
