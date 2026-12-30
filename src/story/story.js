// G.story: flags, quests, who stands where, and the running order of the whole game. Scenes live in scenes.js, words in cast.js.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { newState } from '../core/state.js';
import { makeRng, clamp } from '../core/math.js';
import { wait } from '../core/tween.js';
import { createFellkin, heal, nameOf } from '../battle/fellkin.js';
import { CREATURES } from '../data/creatures.js';
import { ITEMS, SHOP_STOCK } from '../data/items.js';
import { trainerFor } from '../data/trainers.js';
import { LEGENDS, rollDen } from '../data/encounters.js';
import { el } from '../ui/kit.js';
import { STAGE, stageOf, currentQuest, questById, questLog, SIDE, sideState } from './quests.js';
import { CAST, SIGNS, PICKUPS, BELLS, SPEAKERS, lineFor, placeFor, deg } from './cast.js';
import { Stage, Extra, SCRIPTS, CLUB, GREEN, titleCamera, scatterSet, signMesh, markerMesh, hayCart, orbMesh, groundY, me, has, within, V } from './scenes.js';

const roomLib = import.meta.glob('../world/interiors.js');
const PI = Math.PI, near = (p, x, z, r) => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r;
const clubOf = (id) => (String(id).startsWith('mossgate') ? 'moss' : String(id).startsWith('gullhaven') ? 'gale' : null);
const DEF = new Map(CAST.map((c) => [c.id, c]));
/** Spaces that only exist inside a scene: a save made there reopens at the door. */
const TRANSIENT = { mossgate_pitch: CLUB.moss.door, gullhaven_pitch: CLUB.gale.door, mossgate_maze: CLUB.moss.door, gullhaven_sluice: CLUB.gale.door };

/** Who works in the two challenge yards. */
const CREW = { maze_a: 'villager_b', maze_b: 'villager_a', sluice_a: 'lifeboat_crew', sluice_b: 'lifeboat_crew' };

/** Scenes that start because of where you are. First match wins; each guards itself with flags, so any save resumes correctly. */
const TRIGGERS = [
  { run: 'turnBack', when: (s) => !s.flag('gifts'), at: (p) => p.z < 303 || Math.hypot(p.x, p.z - 330) > 60 },
  { run: 'green', when: (s) => !s.flag('gifts'), at: (p) => near(p, -5, 324, 13) },
  { run: 'nell', when: (s) => !s.flag('nell_met') && !s.flag('wold_open'), at: (p) => near(p, 14, 251, 7.5) },
  { run: 'gate', when: (s) => !s.flag('wold_open'), at: (p) => p.z < 160 && Math.abs(p.x) < 16 },
  { run: 'vista', when: (s) => !s.flag('vista') && !s.flag('brasswick'), at: (p) => p.z < 149.5 && p.z > 100 && Math.abs(p.x) < 30 },
  { run: 'edith', when: (s) => !s.flag('hiker') && !s.flag('brasswick'), at: (p) => near(p, -5.6, 125, 7.5) },
  { run: 'magnus', when: (s) => !s.flag('den_met'), at: (p) => near(p, -38, 114.5, 8) },
  { run: 'hettie', when: (s) => !s.flag('bike') && (s.flag('den_done') || s.flag('brasswick')), at: (p) => near(p, -69.5, 38.2, 9) },
  { run: 'brasswick', when: (s) => !s.flag('brasswick'), at: (p) => p.z < -139.5 && Math.abs(p.x) < 14 },
  { run: 'gullhaven', when: (s) => !s.flag('gullhaven'), at: (p) => near(p, 216, 87, 12) },
  { run: 'jory3', when: (s) => s.hasCrest('moss') && !s.hasCrest('gale') && !s.flag('jory3_met'), at: (p) => near(p, 216, 87, 12) },
];

export class Story {
  constructor() { this.scene = null; this.begun = false; this.models = new Set(); this.override = new Map(); this.tick = 0; this.sets = []; this.offs = []; this.marker = null; this.lost = false; this.fighting = false; this.track = null; this.healShow = null; }
  async init() {
    this.log = questLog; this.syncT = 0; const B = G.bus;
    B.on('zone', () => this.zoneMusic()); B.on('space', () => this.zoneMusic()); B.on('hour', ({ h }) => { this.zoneMusic(); if (h === 0) this.refreshDens(); });
    B.on('mode', ({ mode }) => { if (mode === 'world') this.zoneMusic(true); });
    B.on('battleEnd', (e) => { if (!this.fighting && e?.outcome === 'lose' && this.begun) this.lost = true; });
    B.on('caught', ({ fellkin }) => this.logGuide(fellkin?.id)); B.on('evolved', ({ fellkin }) => this.logGuide(fellkin?.id));
    B.on('beforeSave', (st) => { const p = st?.player, to = p && TRANSIENT[p.space]; if (to) Object.assign(p, { space: to.space, x: to.x, z: to.z, yaw: to.yaw }); else if (p?.space === 'den') { const d = this.lastDen; Object.assign(p, d ? { space: 'overworld', x: d.x + 5, z: d.z + 6, yaw: PI } : { ...st.wayside }); } });
    B.on('challengeExit', (e) => { const c = clubOf(e.id); if (c && !this.hasCrest(c)) { e.handled = true; this.next = () => this.solved(c); } }); B.on('challengeDone', (e) => { const c = clubOf(e.id); if (c) this.setFlag(c + '_challenge', true); });
    B.on('space', ({ id }) => { if (this.begun && (id === 'mossgate_maze' || id === 'gullhaven_sluice')) this.crew(id); });
    await Promise.all([...new Set([...CAST.map((c) => c.model), 'fern', 'nerys'])].map(async (id) => { if (await G.assets.get('humans/' + id)) this.models.add(id); }));
    try { this.healShow = (await roomLib['../world/interiors.js']?.())?.playHeal ?? null; } catch (e) { console.warn('[story] no mending table', e.message); }
    if (has(G.world)) this.dress();
  }

  // ── flags and quests ──────────────────────────────────────────────────────
  flag(name) { return G.state.flags[name]; }
  setFlag(name, value = true) { if (G.state.flags[name] === value) return; G.state.flags[name] = value; G.bus.emit('flag', { name, value }); this.refreshQuest(); }
  hasCrest(id) { return G.state.crests.includes(id); }
  get stage() { return stageOf(G.state); }
  /** Announce a quest step. Without an id, works out the current one from the flags. */
  setQuest(id) { const q = questById(id) ?? currentQuest(G.state); const fresh = this.quest && G.state.quest !== q.id, spot = q.at ? q.at.x + ',' + q.at.z : '', moved = fresh || !this.quest || spot !== this.questSpot; G.state.quest = q.id; this.quest = q; this.questSpot = spot; if (moved || id) { const target = q.at ? { ...q.at } : { x: 0, z: 0, space: 'nowhere' }; G.ui.quest?.(q.text, target); G.bus.emit('quest', { id: q.id, text: q.text, target }); if (fresh) G.audio.sting?.('quest'); } return q; }
  refreshQuest() { if (this.begun) this.setQuest(); }
  award(club) { if (this.hasCrest(club)) return; G.state.crests.push(club); this.give(club + '_crest', 1, true); G.bus.emit('crest', { id: club }); this.refreshQuest(); }

  // ── words ─────────────────────────────────────────────────────────────────
  speciesName(id) { return CREATURES[id]?.name ?? id; }
  fill(t) { const s = G.state, mine = s.party.find((f) => f.uid === this.flag('starter_uid')) ?? s.box.find((f) => f.uid === this.flag('starter_uid')) ?? s.party[0]; return t.replaceAll('{name}', s.player.name).replaceAll('{kin}', mine ? nameOf(mine) : 'your fellkin').replaceAll('{rival}', this.speciesName(trainerFor('jory1', this.flag('starter') || 'clovub')?.team[0].id)); }
  coins(n) { return n.toLocaleString('en-GB') + ' crowns'; }
  modelOf(id) { return DEF.get(id)?.model ?? id; }
  face(who) { if (who === 'player') return null; const id = this.modelOf(who); return this.models.has(id) ? { id, kind: 'human' } : null; }

  // ── things in your satchel ────────────────────────────────────────────────
  give(id, n = 1, quiet = false) { const b = G.state.bag; b[id] = (b[id] ?? 0) + n; G.bus.emit('bag', { id, n }); if (!quiet) { G.audio.sfx?.('item'); G.ui.toast?.(`${ITEMS[id]?.name ?? id}${n > 1 ? ' \u00d7' + n : ''}`, { icon: ITEMS[id]?.kind === 'orb' ? 'orb' : ITEMS[id]?.kind === 'key' ? 'star' : 'bag' }); } }
  /** Hand things over one at a time, so each lands. Bag contents are committed first: skipping can never lose an item. */
  async gift(S, list) { for (const [id, n] of list) { const b = G.state.bag; b[id] = (b[id] ?? 0) + n; } G.bus.emit('bag', {}); for (const [id, n] of list) { G.audio.sfx?.('item'); G.ui.toast?.(`${ITEMS[id]?.name ?? id}${n > 1 ? ' \u00d7' + n : ''}`, { icon: ITEMS[id]?.kind === 'orb' ? 'orb' : ITEMS[id]?.kind === 'key' ? 'star' : 'bag' }); await S.wait(420); } }
  pay(n) { G.state.money = Math.max(0, (G.state.money ?? 0) + n); G.bus.emit('money', { amount: n }); }
  healParty() { for (const f of G.state.party) heal(f); G.bus.emit('party', G.state.party); }
  logGuide(id) { if (!id) return; const g = G.state.guide; g.seen[id] = 1; g.caught[id] = 1; }
  gainStarter(id) { if (this.flag('starter_uid')) return; const f = createFellkin(id, 5, { met: 'Thistlecombe' }); G.state.party.push(f); G.state.flags.starter_uid = f.uid; this.logGuide(id); G.bus.emit('party', G.state.party); }
  nameStarter(name) { const f = G.state.party.find((x) => x.uid === this.flag('starter_uid')); if (f && name && name !== this.speciesName(f.id)) f.nick = name; G.bus.emit('party', G.state.party); }

  // ── music ─────────────────────────────────────────────────────────────────
  music(track, fade = 1) { this.track = track; G.audio.music?.(track, { fade }); }
  zoneMusic(force = false) {
    if (!this.begun || G.mode !== 'world' || (this.scene && !force)) return; const sp = G.world.space, p = G.player.pos; const h = G.state.hour ?? 12, night = h >= 20.5 || h < 5.5; let t = sp === 'mossgate_maze' || sp === 'gullhaven_sluice' ? 'lane' : 'interior';
    if (sp === 'overworld' || typeof sp !== 'string') { const z = has(G.world) && p?.isVector3 ? G.world.zoneAt(p.x, p.z)?.id : 'thistlecombe'; t = { thistlecombe: 'village', lane: 'lane', brasswick: 'city', gullhaven: 'city' }[z] ?? (night ? 'wold_night' : 'wold'); }
    if (force || t !== this.track) this.music(t, 1.6);
  }

  // ── title, new game, continue ─────────────────────────────────────────────
  async title() {
    this.leave(); G.input.setBase('title'); G.setMode('title'); G.ui.hud?.(false); G.ui.letterbox?.(false); G.env.autoWeather = false; G.env.setPreset?.('outdoor', 0); if (has(G.world) && G.world.space !== 'overworld') G.world.show?.('overworld'); G.env.setWeather?.('sunny', 0); G.env.setHour?.(16.2, 0);
    G.env.surge?.(0, 0); const stop = titleCamera(); this.music('title', 1.5); G.audio.ambience?.('wold'); await wait(80); G.ui.loadingDone?.(); G.ui.fade?.(0, 500); let pick = 'new';
    for (;;) { pick = (await G.ui.titleScreen?.()) ?? 'new'; if (pick !== 'settings') break; await G.menus.open?.('settings'); }
    await within(G.ui.fade?.(1, 420), 1500); if (pick === 'continue' && G.save.exists()) { stop(); return this.continueGame(); } return this.newGame(stop);
  }
  async newGame(stop) {
    G.ui.fade?.(0, 300); const who = (await G.ui.newGame?.()) ?? { name: 'Wren', look: 'wren' }; await within(G.ui.fade?.(1, 200), 900); stop?.(); this.leave(); G.state = newState(who.name || 'Wren', who.look || 'wren'); this.restock(); await G.player.setLook?.(G.state.player.look); G.player.teleport?.(24, 344, PI); await wait(60, { raw: true });
    this.begun = true; this.syncCast(true); G.input.setBase('world'); await this.play('prologue', { release: 0, world: false, keep: true }); G.setMode('cutscene'); await this.play('doorstep'); this.enterWorld();
  }
  async continueGame() {
    const s = G.save.load(); if (!s) return this.newGame(); await within(G.ui.fade?.(1, 200), 900); this.leave(); const d = newState(); G.state = { ...d, ...s, player: { ...d.player, ...s.player }, guide: { ...d.guide, ...s.guide }, flags: { ...s.flags } }; const p = G.state.player; this.restock(); await G.player.setLook?.(p.look);
    G.input.setBase('world'); G.camera.release?.(0); const to = TRANSIENT[p.space] ?? { space: p.space, x: p.x, z: p.z, yaw: p.yaw }; await this.go(to); await wait(60, { raw: true }); this.begun = true; this.syncCast(true); if (!this.flag('doorstep')) { await this.play('doorstep'); return this.enterWorld(); } if (p.riding && to.space === 'overworld') G.player.mountUp?.(true);
    this.enterWorld(); await within(G.ui.fade?.(0, 600), 2000); if (this.flag('champion') && !this.flag('legends_open')) await this.play('after');
  }
  /** Reaching a town is enough to be carried to its Wayside after a bad day. */
  checkIn(spot) { const s = G.world.spots?.[spot]; if (Number.isFinite(s?.x)) G.state.wayside = { space: 'overworld', x: s.x, z: s.z, yaw: (s.yaw ?? PI) + PI }; }
  /** Hand over the controls. */
  enterWorld() { this.begun = true; G.env.autoWeather = true; G.input.setBase('world'); G.setMode('world'); G.ui.hud?.(true); this.quest = null; this.refreshQuest(); this.refreshDens(); this.zoneMusic(true); }
  leave() { this.begun = false; this.quest = null; this.lost = false; this.override.clear(); this.stopTimer(); G.npcs.clear?.(); G.roamers.clear?.(); if (has(G.player)) G.player.dismount?.(true); }
  async go(to) { if (has(G.world)) await within(G.world.goto(to, { fade: false }), 8000); else G.player.teleport?.(to.x, to.z, to.yaw); }

  // ── running scenes ────────────────────────────────────────────────────────
  /** Run one of SCRIPTS (or a function) with everything borrowed handed back afterwards. Returns false when another scene is on. */
  async play(name, o = {}, args) {
    if (this.scene) return false; const fn = typeof name === 'function' ? name : SCRIPTS[name]; if (!fn) return false; const S = this.scene = new Stage(this, typeof name === 'string' ? name : o.name ?? 'chat', o); let r;
    try { S.enter(); r = await fn(S, this, args); if (this.lost) { this.lost = false; if (!S.o.film) S.film(); await SCRIPTS.whiteout(S, this); } } catch (e) { console.error(`[story:${S.name}]`, e); }
    finally { this.stageCast = null; if (o.keep) S.black = 0; try { await S.exit(); } catch (e) { console.error('[story] exit', e); } this.scene = null; this.quiet = 0.6; if (G.mode === 'world') { this.zoneMusic(true); this.syncCast(); } } return r ?? true;
  }
  /** Any battle the story starts. soft = losing carries no penalty. boost = rematch: scaled up to the player's own level. */
  async fight({ kind, trainer = null, foes = null, arena = 'field', pos, yaw, music, stars, soft = false, boost = false }) {
    kind ??= trainer ? 'trainer' : 'wild'; const t = trainer ? this.trainer(trainer, boost) : null; let r = null; const P = me().pos; const team = t ? t.team.map((m) => createFellkin(m.id, m.level, { moves: m.moves ?? null })) : (foes ?? []).map((f) => (Array.isArray(f) ? createFellkin(f[0], f[1], f[2] ?? {}) : f));
    this.fighting = true; try { if (has(G.battle)) r = await G.battle.start({ kind, foes: team, trainer: t, arena, pos: pos ?? P.clone(), yaw: yaw ?? G.player.yaw ?? 0, canRun: kind === 'wild', music, ...(stars ? { stars } : {}) }); } catch (e) { console.error('[story] battle', e); } finally { this.fighting = false; }
    r ??= { outcome: 'win' }; if (t && r.outcome === 'win') this.setFlag('beat_' + trainer, G.state.day || 1); if (r.outcome === 'lose' && !soft) this.lost = true; return r;
  }
  trainer(id, boost = false) {
    let t = trainerFor(id, this.flag('starter') || 'clovub'); if (!t) return null; const face = CAST.find((c) => c.trainer === id)?.model ?? CREW[id] ?? t.model; if (face !== t.model) t = { ...t, model: face }; if (!boost) return t; const lv = G.state.party.map((f) => f.level).sort((a, b) => b - a).slice(0, 3), avg = lv.reduce((a, b) => a + b, 0) / Math.max(1, lv.length), top = Math.max(...t.team.map((m) => m.level)); const up = clamp(Math.round(avg) - top, 0, 40);
    return { ...t, team: t.team.map((m) => ({ ...m, level: Math.min(70, m.level + up) })), money: Math.round(t.money * (1 + up * 0.06) * 0.6), prize: undefined };
  }
  /** One rematch per trainer per day. */
  rested(id) { return (G.state.day ?? 1) > (+this.flag('beat_' + id) || 0); }

  // ── saving ────────────────────────────────────────────────────────────────
  autosave(loud = true) { if (!this.begun) return; const ok = G.save.write(); if (ok && loud) { G.ui.toast?.('Progress saved', { icon: 'save' }); G.audio.sfx?.('save', { vol: 0.5 }); } }

  // ── people ────────────────────────────────────────────────────────────────
  placeOf(id) { const p = placeFor(DEF.get(id)?.at ?? [0, 0, 0], this.stage) ?? [0, 0, 0]; return [p[0], p[1], p[2] * deg]; }
  /** A live handle for a cast member; conjured near their usual spot if a scene needs them and they are missing. */
  person(id) { const s = this.stageCast?.[id]; if (s) return s; const n = G.npcs.get?.(id); if (n?.pos) return n; if (!DEF.has(id) || !has(G.npcs)) return this.ghost ??= { pos: V(), actor: null, face() {}, walkTo: async () => {} }; const [x, z, y] = this.placeOf(id); return this.appear(id, x, z, y); }
  /** Standing at the mouth of a barrow, E means the barrow: anyone loitering beside it lets you past, unless you are closer to them. */
  atMouth(q) { if (G.world.space !== 'overworld') return false; const p = me().pos; for (const m of this.mouths ?? []) { const d = (m.x - p.x) ** 2 + (m.z - p.z) ** 2; if (d < 9 && d < (q.x - p.x) ** 2 + (q.z - p.z) ** 2 + 1.5) return true; } return false; }
  spawn(d, x, z, yaw, space = 'overworld') { const n = G.npcs.spawn({ enabled: () => !this.atMouth(n.pos), id: d.id, model: this.modelOf(d.id), name: d.name, label: d.name, space, x, z, yaw, wander: d.wander, pose: d.pose, radius: d.key ? 2.8 : 2.2, trainer: d.trainer ? { id: d.trainer, done: () => !!this.flag('beat_' + d.trainer) } : undefined, talk: (npc) => this.talk(d, npc) }); n.key = d.key; return n; }
  appear(id, x, z, yaw = 0) { const d = DEF.get(id); this.override.set(id, [x, z, yaw]); const n = G.npcs.get?.(id); if (n?.pos && n.space === 'overworld') return n.place(x, z, yaw) ?? n; return this.spawn(d, x, z, yaw, typeof G.world.space === 'string' ? G.world.space : 'overworld'); }
  vanish(id) { this.override.set(id, null); G.npcs.get?.(id)?.remove(); }
  /** Put everyone where the story says. Unforced calls never move anybody the player could be looking at. */
  syncCast(force = false) {
    if (!has(G.npcs) || !this.begun) return; const stage = this.stage, P = me().pos; if (force) this.override.clear(); const far = (x, z) => (x - P.x) ** 2 + (z - P.z) ** 2 > 2500;
    for (const d of CAST) {
      const p = placeFor(d.at, stage), n = G.npcs.get(d.id), space = p?.[3] ?? 'overworld'; if (this.override.has(d.id)) { const o = this.override.get(d.id); if (!(o ? far(o[0], o[1]) : true) || (p && space === 'overworld' && !far(p[0], p[1]))) continue; this.override.delete(d.id); }
      if (!p) { if (n && (force || far(n.pos.x, n.pos.z))) n.remove(); continue; } if (!n) { if (force || space !== 'overworld' || far(p[0], p[1]) || !this.synced) this.spawn(d, p[0], p[1], p[2] * deg, space); continue; }
      if (n.space !== space || Math.hypot(n.home.x - p[0], n.home.z - p[1]) > 0.5) { if (force || (far(n.pos.x, n.pos.z) && (space !== 'overworld' || far(p[0], p[1])))) this.spawn(d, p[0], p[1], p[2] * deg, space); }
    } this.synced = true;
  }

  async talk(d, npc) {
    await this.play(async (S) => {
      if (d.trainer && await this.trainerTalk(S, d, npc)) return; const h = HANDLERS[d.handler]; if (h && (await h(S, this, d, npc)) === true) return; await S.say(d.id, lineFor(d.say, this.stage));
    }, { film: false, name: 'talk:' + d.id });
  }
  /** First match, then a daily rematch. */
  async trainerTalk(S, d, npc) {
    const id = d.trainer, t = this.trainer(id); if (!t) return false; const face = Math.atan2(npc.pos.x - me().pos.x, npc.pos.z - me().pos.z), at = me().pos.clone().lerp(npc.pos, 0.5);
    if (!this.flag('beat_' + id)) { if (!G.state.party.some((f) => f.hp > 0)) return false; await S.say(d.id, t.lines.intro); const r = await S.battle({ trainer: id, pos: at, yaw: face, music: 'battle_trainer' }); await S.say(d.id, r.outcome === 'win' ? t.lines.lose : t.lines.win); return true; }
    await S.say(d.id, lineFor(d.say, this.stage)); if (!this.rested(id)) return true; if (await S.choose('Fancy a rematch?', ['Go on, then', 'Not today'], { cancel: true, who: d.id }) !== 0) return true; const r = await S.battle({ trainer: id, pos: at, yaw: face, music: 'battle_trainer', boost: true }); await S.say(d.id, r.outcome === 'win' ? t.lines.lose : t.lines.win); return true;
  }

  // ── dens ──────────────────────────────────────────────────────────────────
  denById(id) { return (Array.isArray(G.world.dens) ? G.world.dens : []).find((d) => d.id === id) ?? null; }
  /** Who is home today. The same for the whole day, so walking away and back changes nothing. */
  denState(d) {
    const s = G.state, all = s.dens, day = s.day ?? 1; let e = all[d.id]; const L = LEGENDS[d.id]; if (e?.day === day && !(L && this.flag('legends_open') && !e.legend && this.flag('legend_' + L.id) !== 'caught')) return e; const h = [...d.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, day * 7919);
    const legend = L && this.flag('legends_open') && this.flag('legend_' + L.id) !== 'caught'; const r = legend ? { id: L.id, level: L.level } : rollDen(d.stars, makeRng(h)); e = all[d.id] = { species: r.id, level: r.level, stars: d.stars, day, clearedDay: e?.clearedDay ?? 0, ...(legend ? { legend: true, clearedDay: 0 } : {}) }; return e;
  }
  denOpen(d) { if (d.stars >= 5 && !this.flag('legends_open')) return false; return this.denState(d).clearedDay !== (G.state.day ?? 1); }
  refreshDens() { if (!Array.isArray(G.world.dens)) return; for (const d of G.world.dens) d.setActive?.(this.begun && this.denOpen(d)); }
  async den(d) {
    if (typeof d === 'string') d = this.denById(d); if (!d) return;
    await this.play(async (S) => {
      if (!this.flag('den_met') && d.id === 'den_downs') { S.film(); return SCRIPTS.magnus(S, this); } if (!G.state.party.some((f) => f.hp > 0)) return S.say('', ['The barrow hums. Best not to go in empty-handed.'], { face: false });
      if (!this.denOpen(d)) return S.say('', d.stars >= 5 && !this.flag('legends_open') ? ['Cold stone. Something very old is asleep in there, and means to stay so.'] : ['The barrow is quiet now. It will hum again tomorrow.'], { face: false }); const e = this.denState(d);
      const c = CREATURES[e.species]; const known = G.state.guide.seen[e.species]; const i = await S.choose(`${'\u2605'.repeat(d.stars)}  ${e.legend ? 'The stones are glowing. The whole hill is holding its breath.' : known ? `You know that voice. A ${c.name}, about Lv ${e.level}.` : `Something ${c.types.join(' and ')} is stirring. About Lv ${e.level}.`}`, [{ label: 'Go in together', sub: 'With Pip, Dot and Magnus' }, 'Leave it be'], { cancel: true }); if (i === 0) { S.film(); await this.raid(S, d); }
    }, { film: false, name: 'den' });
  }
  /** One raid, start to finish. first = Magnus's lesson. */
  async raid(S, d, first = false) {
    const e = this.denState(d), out = me().pos.clone(), yaw = G.player.yaw ?? 0; this.lastDen = d; await S.fade(1, 350); const go = S.battle({ kind: 'raid', foes: [[e.species, e.level]], arena: 'den', music: 'raid', stars: d.stars, soft: true, pos: out, yaw }); await wait(200, { raw: true }); S.fade(0, 400); const r = await go; S.put('player', out.x, out.z, yaw); this.healParty();
    if (r.outcome === 'win' || r.outcome === 'caught') { e.clearedDay = G.state.day ?? 1; d.setActive?.(false); if (e.legend) this.setFlag('legend_' + e.species, r.outcome === 'caught' ? 'caught' : 'met'); } this.setFlag('den_done', this.flag('den_done') || r.outcome); if (G.state.guide) G.state.guide.seen[e.species] = 1;
    const here = G.npcs.get?.('magnus'); if (here && near(here.pos, out.x, out.z, 25)) { S.look('magnus', 'player'); S.hold(S.two('magnus', 'player', { side: -1, dist: 3 }), 0.08); await S.say('magnus', r.outcome === 'lose' ? ['Out we go! No shame in it. That one\'s got a good arm.', 'Have a biscuit. Try again whenever you like.'] : r.outcome === 'caught' ? ['@cheer You tethered it! In a barrow! First go!', 'My first go, I tethered my own rucksack.'] : ['@cheer Settled, and nobody squashed. That\'s a good day underground.']); if (first) { await S.say('pip', ['@cheer Again! Again!']); this.give('orb_silver', 3); if (!this.flag('bike')) await S.say('magnus', ['The tinker by the Mast Oak wants to see you. Biggest tree in Albarrow. Can\'t miss it.']); } }
    else if (e.legend) { S.cut(S.over('player', { pos: V(d.x, groundY(d.x, d.z), d.z), actor: null }, { back: 3.2, out: 0.9, h: 0.5, fov: 44 })); G.ui.banner?.(CREATURES[e.species].name, r.outcome === 'caught' ? 'walks with you now' : r.outcome === 'lose' ? 'has gone back to sleep. For now.' : 'will be waiting tomorrow'); await S.wait(2400); } this.autosave();
  }

  // ── grounds ───────────────────────────────────────────────────────────────
  /** The steward's desk at either ground. */
  async ground(S, club, who) {
    const C = CLUB[club], done = this.flag(club + '_challenge'), won = this.hasCrest(club), key = C.captain, t = club === 'moss'; if (club === 'gale' && !this.hasCrest('moss')) { await S.say(who, ['No Moss Crest, no entry. Captain\'s orders. Well, Captain\'s shouting.', 'Mossgate Ground, up in Brasswick. Come back with some mud on you.']); return true; }
    if (won) { if (!this.rested(key)) return false; await S.say(who, lineFor(DEF.get(who).say, this.stage)); if (await S.choose(t ? 'Fern\'s mowing. Fancy a rematch?' : 'Nerys heard you from the quay. Rematch?', ['Walk out', 'Another day'], { cancel: true, who }) === 0) { S.film(); await SCRIPTS.captain(S, this, club); } return true; }
    if (!done && this.progress(club)) { await S.say(who, t ? ['You left half a hedge standing. Nobody\'s touched it. Well, I leaned on it.'] : ['Your wheels are how you left them. So are your footprints.']); if (await S.choose('Pick up where you left off?', ['In I go', 'Not yet'], { cancel: true, who }) === 0) this.next = () => this.challenge(club); return true; }
    if (!done) { await S.say(who, t ? ['Captain\'s Challenge? Through the Roller Garden, down the tunnel, onto the pitch.', 'Heave the rollers where the gates want them. And mind the begonias.'] : ['Captain\'s Challenge! Turn the wheels, float the walkways, find the tunnel.', 'Get it wrong and you\'ll get wet. Get it right and you\'ll still get wet.']); if (await S.choose(t ? 'Enter the Roller Garden?' : 'Go into the Sluice Yard?', ['In I go', 'Not yet'], { cancel: true, who }) === 0) this.next = () => this.challenge(club); return true; }
    if (await S.choose(`${t ? 'Fern' : 'Nerys'} is on the pitch. Ready to walk out?`, ['Walk out', 'Not yet'], { cancel: true, who }) === 0) { S.film(); await SCRIPTS.captain(S, this, club); } return true;
  }
  /** Rooms of the challenge yard already behind you, 0 to 2. */
  progress(club) { return Math.min(2, this.flag(club === 'moss' ? 'maze_step' : 'sluice_step') ?? 0); }
  /** Into the challenge yard. world/challenges.js runs the puzzle and tells us when the tunnel door is used. */
  async challenge(club) {
    const space = club === 'moss' ? 'mossgate_maze' : 'gullhaven_sluice'; G.audio.sfx?.('door'); if (!has(G.world) || !G.world.spaces?.[space]) return this.solved(club); const n = this.progress(club), at = n ? G.world.modules?.challenges?.defs?.[space]?.resume?.[Math.min(n, 2) - 1] : null; await within(G.world.goto({ space, ...at }), 9000); this.crew(space);
  }
  /** Two members of the ground staff stand guard inside. */
  crew(space) {
    for (const p of G.world.spaces?.[space]?.trainers ?? []) { const t = this.trainer(p.id); if (!t || G.npcs.get?.(p.id)?.space === space) continue; const d = { id: p.id, name: t.name, trainer: p.id, say: { 0: [t.lines.lose] } }; SPEAKERS[p.id] = t.name; G.npcs.spawn({ id: p.id, model: t.model, name: t.name, label: t.name, space, x: p.x, z: p.z, yaw: p.yaw ?? 0, sight: p.sight, trainer: { id: p.id, range: p.sight, done: () => !!this.flag('beat_' + p.id) }, talk: (npc) => this.talk(d, npc) }); }
  }
  /** Tunnel door opened: straight out to the captain. */
  async solved(club) { this.setFlag(club + '_challenge', true); if (this.hasCrest(club)) return; for (let i = 0; i < 80 && this.scene; i++) await wait(100, { raw: true }); await this.play('captain', {}, club); }

  // ── places dressed by the story ───────────────────────────────────────────
  dress() {
    const W = G.world, scene = G.engine.scene; const cart = hayCart(); const [cx, cz, cy] = GREEN.cart; cart.group.position.set(cx, groundY(cx, cz), cz); cart.group.rotation.y = cy; this.orbs = [-0.82, 0, 0.82].map((u) => { const o = orbMesh(0.12); o.position.set(u, cart.top + 0.13, 0); cart.group.add(o); return o; }); (W.over ?? scene).add(cart.group); W.addCollider?.({ type: 'box', x: cx, z: cz, hx: 1.35, hz: 0.72, yaw: cy }); this.cart = cart;
    const signs = signMesh(SIGNS); (W.over ?? scene).add(signs.group); for (const s of SIGNS) { W.addCollider?.({ type: 'circle', x: s.x, z: s.z, r: 0.16 }); W.addInteractable?.({ pos: V(s.x, groundY(s.x, s.z) + 1.2, s.z), radius: 1.8, label: 'Read the fingerpost', onInteract: () => this.play((S) => S.say('', s.read, { face: false }), { film: false, name: 'sign' }) }); }
    this.marker = markerMesh(); this.marker.visible = false; scene.add(this.marker);
    if (!W.modules?.dens?.interactive) for (const d of W.dens ?? []) { const m = V(d.x + Math.sin(d.yaw ?? 0) * 2.6, groundY(d.x, d.z) + 1, d.z + Math.cos(d.yaw ?? 0) * 2.6); (this.mouths ??= []).push(m); W.addInteractable?.({ pos: m, radius: 3.6, label: () => (this.denOpen(d) ? `Listen at the barrow  ${'\u2605'.repeat(d.stars)}` : 'Touch the cold stone'), onInteract: () => this.den(d) }); }
  }
  cartOrb(i, on) { if (this.orbs?.[i]) this.orbs[i].visible = on; }
  /** Parcels and bells not yet found in this save. */
  restock() {
    for (const s of this.sets) s.dispose(); this.sets.length = 0; for (const f of this.offs) f(); this.offs.length = 0; const f = G.state.flags; if (f.sq_chips === 'on') { delete f.sq_chips; delete f.chips_hot; } for (let i = 0; i < 3; i++) this.cartOrb(i, !f.starter); // a chip run does not survive a reload: they would be cold
    if (!has(G.world)) return; const over = G.world.over ?? G.engine.scene;
    const lay = (kind, all, label, take) => { const left = all.filter((p) => !f[p.id]); if (!left.length) return; const set = scatterSet(kind, left); over.add(set.group); this.sets.push(set); left.forEach((p, i) => { let off = () => {}; off = G.world.addInteractable?.({ pos: V(p.x, groundY(p.x, p.z) + 0.4, p.z), radius: 1.7, label, enabled: () => kind !== 'bell' || sideState(G.state, 'bells') === 'on', onInteract: () => { if (f[p.id]) return; off(); set.pop(i); G.fx.burst?.('star', V(p.x, groundY(p.x, p.z) + 0.5, p.z), { color: '#FFC24A', count: 12 }); this.setFlag(p.id, true); take(p); } }) ?? off; this.offs.push(off); }); return set; };
    lay('parcel', PICKUPS, 'Pick up the parcel', (p) => { G.audio.sfx?.('pickup'); this.give(p.item, p.n); }); this.bells = lay('bell', BELLS, 'Pick up the handbell', () => { G.audio.sfx?.('bike_bell', { pitch: 1.4 }); G.ui.toast?.(SIDE.bells.text(G.state), { icon: 'star' }); }); if (this.bells) this.bells.group.visible = sideState(G.state, 'bells') === 'on';
  }
  side(id, v) { this.setFlag('sq_' + id, v); if (id === 'bells' && this.bells) this.bells.group.visible = v === 'on'; G.audio.sfx?.(v === 'on' ? 'ui_open' : 'item'); G.ui.toast?.(`${v === 'on' ? 'Side quest' : 'Finished'}: ${SIDE[id].title}`, { icon: 'star' }); }
  startTimer(sec) { this.stopTimer(); this.timer = { t: sec, n: sec, box: null, bar: null }; const b = this.timer.box = el('div', 'card ink drop', '<b class="hd" style="font-size:17px">Chips still hot</b><div class="bar" style="--v:1;margin-top:7px"><i style="background:var(--gold)"></i></div>', document.getElementById('ui')); this.timer.bar = b.querySelector('.bar'); b.style.cssText = 'position:absolute;left:50%;top:92px;width:250px;margin-left:-125px;z-index:20'; }
  stopTimer() { this.timer?.box?.remove(); this.timer = null; }

  // ── frame ─────────────────────────────────────────────────────────────────
  /** Until you have Surged once in earnest, a nudge at the moment it pays: their last one is on, or already a giant. */
  coach() { const c = G.battle?.active ? G.battle.core : null; if (!c?.me?.f || !this.flag('surge') || this.flag('surged')) return; if (c.me.surge > 0) return this.setFlag('surged', true); const last = c.foe?.f && (c.foe.surge > 0 || c.foes.filter((f) => f.hp > 0).length === 1); if (!last) return void (this.nudged = null); if (this.nudged !== c && G.ui.battle?.c?.canSurge && !G.ui.battle.c.dead) { this.nudged = c; G.ui.toast?.(`${nameOf(c.foe.f)} is the big one. Press R to Surge`, { icon: 'surge', ms: 9000 }); } }
  update(dt, raw) {
    if (this.scene) this.scene.update(dt, raw); this.pennant(raw); if (this.fighting) this.coach(); if (!this.begun || G.mode !== 'world') return; if (this.quiet > 0) this.quiet -= raw;
    if (this.timer) { const T = this.timer; if (!this.scene) T.t -= dt; T.bar.style.setProperty('--v', clamp(T.t / T.n)); if (T.t <= 0) { this.stopTimer(); delete G.state.flags.sq_chips; delete G.state.flags.chips_hot; G.ui.toast?.('Stone cold chips. Sid will do you another bag.', { icon: 'bag' }); G.audio.sfx?.('ui_error'); } }
    if (this.scene) return; if (this.lost && !G.battle.active) { this.lost = false; this.play('whiteout'); return; } if (this.next) { const f = this.next; this.next = null; f(); return; }
    this.tick -= raw; if (this.tick > 0 || this.quiet > 0) return; this.tick = 0.12; if ((this.syncT -= 0.12) < 0) { this.syncT = 2.5; this.syncCast(); } const P = G.player; if (!P.pos?.isVector3 || P.frozen || P.state === 'hop' || P.afloat || G.input.context !== 'world' || G.world.space !== 'overworld' || G.battle.active) return;
    for (const t of TRIGGERS) if (t.when(this) && t.at(P.pos)) { this.play(t.run, t.run === 'turnBack' ? { film: false } : {}); return; }
  }
  /** A corner-flag pennant bobs over whoever matters next. */
  pennant(raw) {
    const m = this.marker; if (!m) return; const q = this.quest; let on = this.begun && !this.scene && G.mode === 'world' && G.world.space === 'overworld' && !!q && (q.who || q.at); if (on) { const n = q.who ? G.npcs.get?.(q.who) : null, p = me().pos; const at = n?.shown ? n.pos : q.at; const d = at ? Math.hypot(at.x - p.x, at.z - p.z) : 1e9; on = !!at && d > 2.6 && d < 80 && !(n && !n.shown && q.who && d < 25);
      if (on) { this.bob = (this.bob ?? 0) + raw; const y = n?.shown ? n.pos.y + (n.height ?? 1.6) + 0.28 : groundY(at.x, at.z) + 2.1, cam = G.engine.camera.position, k = clamp(Math.hypot(cam.x - at.x, cam.z - at.z) / 16, 0.85, 3.4); m.position.set(at.x, y + Math.sin(this.bob * 2.6) * 0.07 * k, at.z); m.scale.setScalar(k); m.rotation.y = Math.atan2(cam.x - at.x, cam.z - at.z); } } m.visible = on;
  }

  // ── for tests and the dev panel ───────────────────────────────────────────
  /** Rewrites the save state to a point in the story: 'start' 'lane' 'wold' 'city' 'moss' 'gale' 'champion'. */
  jump(to) {
    const order = ['start', 'lane', 'wold', 'city', 'moss', 'gale', 'champion'], n = order.indexOf(to); if (n < 0) return false; const s = G.state, f = s.flags = { doorstep: true }; s.crests = []; const start = 'clovub';
    if (n >= 1) { if (!s.party.length) { s.party.push(createFellkin(start, 5)); } Object.assign(f, { starter: start, starter_uid: s.party[0].uid, jory1: 'win', gifts: true }); s.bag = { orb_copper: 10, tonic: 5, field_guide: 1, ...s.bag }; this.logGuide(s.party[0].id); } if (n >= 2) Object.assign(f, { nell_met: true, wold_open: true, vista: true, hiker: true }); if (n >= 3) Object.assign(f, { den_met: true, den_done: 'win', bike: true, brasswick: true, jory2: 'win' });
    if (n >= 4) { Object.assign(f, { moss_challenge: true, moss_walked: true, surge: true, beat_fern: 1, wayside: true }); s.crests.push('moss'); } if (n >= 5) { Object.assign(f, { gullhaven: true, raft: true, gale_challenge: true, gale_walked: true, beat_nerys: 1, jory3: 'win', jory3_met: true }); s.crests.push('gale'); } if (n >= 6) Object.assign(f, { champion: true, credits: true, legends_open: true });
    const lv = [5, 6, 10, 15, 21, 32, 40][n]; if (n) for (const [i, id] of ['', 'wagfinch', 'tarnlet', 'levervolt', 'grimlet'].entries()) { if (i === 0) s.party[0] = Object.assign(createFellkin(s.party[0].id, Math.max(lv, s.party[0].level)), { uid: f.starter_uid }); else if (i < Math.min(5, n + 1) && !s.party[i]) s.party[i] = createFellkin(id, lv - 1); } G.bus.emit('party', s.party); for (const k of Object.keys(f)) G.bus.emit('flag', { name: k, value: f[k] }); this.restock(); this.begun = true; this.syncCast(true); this.quest = null; this.enterWorld(); return true;
  }
}

/** Field Guide milestones: [kinds caught, prizes]. */
const GUIDE_PRIZES = [[5, [['orb_silver', 5]]], [10, [['orb_gilt', 3], ['xp_m', 2]]], [16, [['orb_dusk', 5], ['xp_l', 2]]], [24, [['full_tonic', 3], ['xp_l', 3]]], [30, [['orb_gilt', 10], ['elixir', 5]]]];
// ── People with more to say than their lines. Return true when the conversation is complete. ────────────────────────────
const HANDLERS = {
  /** The Professor pays out for a filling Field Guide. */
  async prof(S, st) {
    if (st.stage < 1) return; const n = Object.keys(G.state.guide.caught).length, k = st.flag('guide_tier') ?? 0, next = GUIDE_PRIZES[k]; if (!next || n < next[0]) { await S.say('prof', lineFor(DEF.get('prof').say, st.stage)); if (next && k + st.stage > 1) await S.say('prof', [`${n} in the Field Guide so far. Bring me ${next[0]} and I'll find you something nice.`]); return true; }
    await S.say('prof', [`@cheer ${n} kinds in your Field Guide! Look at the state of these margins. Perfect.`, 'Take these. Science has a budget, and I\'ve just spent it.']); st.setFlag('guide_tier', k + 1); await st.gift(S, next[1]); return true;
  },
  async jory(S, st) { if (st.stage === STAGE.GALE) { S.film(); await SCRIPTS.final(S, st); return true; } if (st.stage === STAGE.CHAMPION && st.rested('jory_final')) { await S.say('jory', ['Rematch? You know I can\'t say no. I\'ve tried. Nothing comes out.']); if (await S.choose('One more against Jory?', ['Always', 'Later'], { cancel: true, who: 'jory' }) === 0) { const r = await S.battle({ trainer: 'jory_final', pos: V(0, groundY(0, 336), 336), yaw: 0, music: 'final', boost: true, soft: true }); st.healParty(); await S.say('jory', r.outcome === 'lose' ? ['@cheer YES! Put that in your scrapbook!'] : ['@shrug One day. One day I\'ll have you.']); } return true; } },
  async bea(S, st) { if (st.stage < 1) return; await S.say('bea', lineFor(DEF.get('bea').say, st.stage)); if (G.state.party.some((f) => f.hp < f.stats.hp || f.status || f.moves.some((m) => m.pp < 5))) { await SCRIPTS.rest(S, st); await S.say('bea', ['There. Good as new, and smelling faintly of toast.']); } return true; },
  async sunil(S, st) { if (!st.flag('wold_open')) { await S.say('sunil', ['The Prof\'s asked me to keep the gate till you\'ve got company.']); return true; } },
  async nell(S, st) { if (!st.flag('nell_met') && st.stage >= 1) { S.film(); await SCRIPTS.nell(S, st); return true; } },
  async edith(S, st) { if (!st.flag('hiker')) { S.film(); await SCRIPTS.edith(S, st); return true; } },
  async magnus(S, st) { const d = st.denById('den_downs'); if (!st.flag('den_met')) { S.film(); await SCRIPTS.magnus(S, st); return true; } if (d && !st.flag('den_done')) { if (await S.choose('Ready for the barrow?', ['Lead the way', 'Not just yet'], { cancel: true, who: 'magnus' }) === 0) { S.film(); await st.raid(S, d, true); } return true; } },
  async hettie(S, st) { if (st.flag('bike')) return; if (st.flag('den_done') || st.flag('brasswick')) { S.film(); await SCRIPTS.hettie(S, st); return true; } await S.say('hettie', ['I\'m building something with two wheels for someone brave.', 'Been down a barrow yet? No? Come back when you\'re a bit dusty.']); return true; },
  async kell(S, st) { if (!st.flag('raft') && st.hasCrest('moss')) { S.film(); await SCRIPTS.raft(S, st); return true; } },
  bev: (S, st) => (st.stage === STAGE.GALE ? undefined : st.ground(S, 'moss', 'bev')),
  col: (S, st) => st.ground(S, 'gale', 'col'),
  async keeper(S, st) {
    const first = !st.flag('wayside'); await S.say('keeper', first ? ['@wave Welcome to the Wayside! Kettle\'s on, beds are warm.', 'If it all goes wrong out there, you\'ll wake up here. No charge. House rules.'] : ['@nod Back again? Good. I\'d started to worry.']); const D = G.state.doors?.wayside; G.state.wayside = { space: 'overworld', x: D?.x ?? 30, z: D?.z ?? -197, yaw: D?.yaw ?? 0 }; st.setFlag('wayside', true);
    if (!G.state.party.length || await S.choose('Shall I see to your fellkin?', ['Yes, please', 'We\'re all right'], { cancel: true, who: 'keeper' }) !== 0) { await S.say('keeper', ['Mind how you go, then. The orb cabinet\'s there if you want it.']); return true; } S.film(); await SCRIPTS.rest(S, st); S.cut(S.two('keeper', 'player', { side: 1, dist: 2 })); await S.say('keeper', ['@wave All mended. Off you pop, and wrap up warm.']); st.autosave(); return true;
  },
  async shop(S, st) { await S.say('shop', st.flag('shop_met') ? ['@nod Usual?'] : ['@wave Orbs, tonics, oatcakes. If I haven\'t got it, you don\'t need it.']); st.setFlag('shop_met', true); await G.menus.shop?.(SHOP_STOCK[Math.min(2, G.state.crests.length)]); await S.say('shop', ['Mind the step. Everybody finds the step.']); return true; },
  // side quests
  async tansy(S, st) {
    const q = sideState(G.state, 'bells'); if (q === 'done' || st.stage < 1) return; if (!q) { await S.say('tansy', ['Lost my dancing bells! Three of them, somewhere up Larkrise Lane.', 'Morris without bells is just grown-ups waving hankies.']); if (await S.choose('Look for Tansy\'s bells?', ['I\'ll find them', 'Sorry, busy'], { cancel: true, who: 'tansy' }) === 0) { st.side('bells', 'on'); await S.say('tansy', ['@cheer Bless you! Listen for a jingle and an annoyed Wagfinch.']); } return true; }
    if (!SIDE.bells.ready(G.state)) { await S.say('tansy', ['Any luck? My knees feel ever so quiet.']); return true; } await S.say('tansy', ['@cheer My bells! Oh, listen to that! I\'m seventy-one and I\'m going to leap!']); st.side('bells', 'done'); await st.gift(S, [['honeycomb', 3], ['xp_m', 2], ['orb_silver', 3]]); S.act('tansy', 'cheer'); return true;
  },
  async dot(S, st) {
    const q = sideState(G.state, 'birds'); if (q === 'done') return; if (!q) { await S.say('dot', ['Shh! Oh, you brought it with you. Never mind. I\'m doing the bird survey.', 'Wagfinch, Vanewing, Ptarmigale. If you spot all three, come and tell me.']); if (await S.choose('Help with Dot\'s survey?', ['Count me in', 'Not my thing'], { cancel: true, who: 'dot' }) === 0) { st.side('birds', 'on'); await S.say('dot', ['The snowy one\'s up on Rimefell. Dress like you mean it.']); } return true; }
    if (!SIDE.birds.ready(G.state)) { await S.say('dot', [`${SIDE.birds.text(G.state)}. Keep looking up. Not while cycling.`]); return true; } await S.say('dot', ['@cheer All three? With your own eyes? I\'m putting your name in the journal. In ink!']); st.side('birds', 'done'); await st.gift(S, [['orb_dusk', 5], ['xp_l', 1]]); return true;
  },
  async sue(S, st) {
    const q = sideState(G.state, 'chips'); if (q === 'done') return; if (q === 'on') { await S.say('sue', ['What are you doing here? They\'re going cold! Quarry! Go!']); return true; } await S.say('sue', ['Winnie at the quarry\'s ordered chips. My delivery lad\'s run off to sea.', 'They must get there hot. She sends cold ones back. By catapult.']);
    if (await S.choose('Run chips to Winnie at Slate Teeth?', ['Hand them over', 'I\'m not a waiter'], { cancel: true, who: 'sue' }) === 0) { st.setFlag('chips_hot', true); st.side('chips', 'on'); st.startTimer(SIDE.chips.seconds); await S.say('sue', ['@point North along the coast! RUN! With dignity!']); } return true;
  },
  async winnie(S, st) { if (sideState(G.state, 'chips') !== 'on' || !st.timer) return; st.stopTimer(); delete G.state.flags.chips_hot; await S.say('winnie', ['@cheer Still steaming! You absolute marvel. Put the vinegar down slowly.']); st.side('chips', 'done'); await st.gift(S, [['full_tonic', 1], ['orb_gilt', 3]]); return true; },
  async maud(S, st) { const day = G.state.day ?? 1; if (st.flag('maud_day') === day) return; await S.say('maud', lineFor(DEF.get('maud').say, st.stage)); await S.say('maud', ['Here, have an oatcake. On the house. The pickle\'s extra. Always.']); st.setFlag('maud_day', day); st.give('oatcake', 2); return true; },
};
