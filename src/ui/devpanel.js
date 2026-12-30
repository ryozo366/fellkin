// Developer panel. F2 opens it, and F2 is the only key it ever listens to. The game keeps running and keeps its keys;
// input context 'dev' is held only while one of the panel's own fields has focus.
import { G } from '../core/game.js';
import { clamp } from '../core/math.js';
import { CREATURES } from '../data/creatures.js';
import { LEGENDS } from '../data/encounters.js';
import * as fk from '../battle/fellkin.js';
import { QUESTS, currentQuest } from '../story/quests.js';
import { anim, DB, el, esc, root } from './kit.js';
import './devpanel.css';
const scenes = import.meta.glob('../battle/evolution.js');
const PLACES = [['village', 'Starter Village'], ['wold', 'Wild Area'], ['city', 'Main City'], ['gym1', 'Gym 1'], ['gym2', 'Gym 2'], ['den', 'Raid Den']];
const SKIES = [['sunny', 'Sunny'], ['overcast', 'Overcast'], ['rain', 'Rain'], ['fog', 'Fog'], ['storm', 'Storm'], ['snow', 'Snow']], HOURS = [[6, 'Dawn'], [12.5, 'Noon'], [18.2, 'Golden Hour'], [22.5, 'Night']];
const hhmm = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`, n0 = (v) => Math.round(v || 0).toLocaleString('en-GB'), has = (o) => !!o && !o.missing;
/** What finishing each quest step leaves behind, for the skip button. */
const SKIP = {
  start: (s) => { if (!s.flag('starter_uid') && !G.state.party.length) s.gainStarter?.('clovub'); s.setFlag('doorstep', true); s.setFlag('starter', G.state.flags.starter ?? 'clovub'); },
  jory1: (s) => { for (const [k, n] of [['orb_copper', 10], ['tonic', 5], ['field_guide', 1]]) put(k, (G.state.bag[k] ?? 0) + n); s.setFlag('jory1', 'win'); s.setFlag('gifts', true); },
  lane: ['nell_met', 'wold_open'], wold: ['vista'], hiker: ['hiker'], den: ['den_met', ['den_done', 'win']], bike: (s) => { put('bike', 1); s.setFlag('bike', true); }, brasswick: [['jory2', 'win'], 'brasswick'], moss_challenge: ['moss_challenge'],
  moss: (s) => { s.setFlag('moss_walked', true); s.setFlag('beat_fern', G.state.day ?? 1); put('surge_band', 1); s.setFlag('surge', true); crest('moss'); }, raft: (s) => { put('raft_kit', 1); s.setFlag('gullhaven', true); s.setFlag('raft', true); }, gale_challenge: ['gale_challenge'],
  gale: (s) => { s.setFlag('gale_walked', true); s.setFlag('beat_nerys', G.state.day ?? 1); s.setFlag('jory3', 'win'); crest('gale'); }, final: ['champion', 'credits', 'legends_open'], legends: [['legend_maelmare', 'met'], ['legend_chalkanoth', 'met']],
};
function put(id, n) { G.state.bag[id] = Math.min(999, n); G.bus.emit('bag', G.state.bag); }
function crest(id) { if (G.state.crests.includes(id)) return; if (G.story?.award) G.story.award(id); else { G.state.crests.push(id); put(id + '_crest', 1); G.bus.emit('crest', { id }); } }
function flag(name, value) { if (typeof G.story?.setFlag === 'function' && !G.story.missing) G.story.setFlag(name, value); else { G.state.flags[name] = value; G.bus.emit('flag', { name, value }); } }

export class DevPanel {
  constructor() { this.on = false; this.syncs = []; this.t = 0; this.frozen = false; this.ring = new Float32Array(150); this.at = 0; this.last = 0; this.stats = false; this.busy = false; }
  init() {
    addEventListener('keydown', (e) => { if (e.code !== 'F2') return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) this.toggle(); }, true);
    const p = this.el = el('aside', 'fkd live off', '', root()); p.setAttribute('aria-label', 'Developer panel'); p.innerHTML = '<header><b>Dev</b><span class="d-live"></span></header><div class="d-body"></div><footer role="status">F2 closes this. Keys still play the game.</footer>'; this.live = p.querySelector('.d-live'); this.body = p.querySelector('.d-body'); this.foot = p.querySelector('footer');
    // fields borrow the keyboard, buttons never take focus
    p.addEventListener('focusin', () => { if (!this.held) { this.held = true; G.input.push('dev'); } }); p.addEventListener('focusout', (e) => { if (!p.contains(e.relatedTarget)) this.release(); }); p.addEventListener('keydown', (e) => e.stopPropagation()); p.addEventListener('pointerdown', (e) => { if (!e.target.closest('input,select')) { e.preventDefault(); document.activeElement?.blur?.(); } }); p.addEventListener('contextmenu', (e) => e.preventDefault());
    this.hud = el('div', 'fkd-hud off', '<canvas width="300" height="88"></canvas><div class="num"></div>', root()); this.cx = this.hud.querySelector('canvas').getContext('2d'); this.txt = this.hud.querySelector('div'); this.build();
  }
  release() { if (this.held) { this.held = false; G.input.pop('dev'); } }
  toggle(on = !this.on) { this.on = on; if (!on && this.el.contains(document.activeElement)) document.activeElement.blur(); if (!on) this.release(); this.el.classList.toggle('off', !on); if (on) this.sync(); }
  say(t, bad = false) { this.foot.textContent = t; this.foot.classList.toggle('bad', bad); anim(this.foot, [{ backgroundColor: bad ? '#B3264A' : '#33743F' }, {}], { duration: 700 }); }
  /** Only when the player is free to be moved about. */
  async act(fn, { world = true } = {}) {
    if (world && (G.mode !== 'world' || G.battle?.active === true)) return this.say(`Not while in ${G.mode === 'world' ? 'battle' : G.mode} mode.`, true); if (world && G.story?.scene) return this.say('A scene is playing. Try again after it.', true); if (this.busy) return this.say('Still doing the last thing.', true); this.busy = true;
    try { if (world) G.menus?.closeAll?.(); const r = await fn(); if (typeof r === 'string') this.say(r); } catch (e) { console.error('[dev]', e); this.say(String(e?.message ?? e), true); } finally { this.busy = false; this.sync(); }
  }

  /* widgets */
  section(t) { const s = el('section', '', `<h4>${t}</h4>`, this.body); return s; }
  btns(box, list, cols = 2) { const g = el('div', `d-g${cols > 3 ? ' fit' : ''}`, '', box); g.style.setProperty('--n', cols); return list.map(([t, fn, on]) => { const b = el('button', 'd-b', `<span>${t}</span>`, g); b.type = 'button'; b.tabIndex = -1; b.addEventListener('click', () => fn(b)); if (on) this.syncs.push(() => { const v = !!on(); b.classList.toggle('sel', v); b.setAttribute('aria-pressed', v); }); return b; }); }
  range(box, t, [a, b, st], get, set, fmt) { const r = el('label', 'd-r', `<span>${t}</span><input type="range" min="${a}" max="${b}" step="${st}"><output class="num"></output>`, box), i = r.querySelector('input'), o = r.querySelector('output'); i.addEventListener('input', () => { set(+i.value); o.textContent = fmt(+i.value); }); i.addEventListener('change', () => i.blur()); i.addEventListener('pointerup', () => i.blur()); this.syncs.push(() => { const v = +get() || 0; if (document.activeElement !== i) i.value = v; o.textContent = fmt(document.activeElement === i ? +i.value : v); }); return i; }
  select(box, t, opts, val) { const r = el('label', 'd-r', `<span>${t}</span><select>${opts.map(([v, n]) => `<option value="${v}"${v === val ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`, box), s = r.querySelector('select'); s.addEventListener('change', () => s.blur()); return s; }
  number(box, t, v, a, b) { const r = el('label', 'd-r', `<span>${t}</span><input type="number" min="${a}" max="${b}" value="${v}">`, box), i = r.querySelector('input'); i.addEventListener('change', () => { i.value = clamp(Math.round(+i.value) || a, a, b); i.blur(); }); return i; }
  value(box, get) { const e = el('p', 'd-v num', '', box); this.syncs.push(() => { const v = get(); if (e.textContent !== v) e.textContent = v; }); return e; }

  build() {
    const species = Object.values(CREATURES).sort((a, b) => a.num - b.num).map((c) => [c.id, `${String(c.num).padStart(2, '0')} ${c.name}`]); const C = G.cheats; let s;
    s = this.section('Go to'); this.btns(s, PLACES.map(([id, t]) => [t, () => this.act(async () => { const sp = G.world?.spots?.[id]; if (!sp) throw new Error(`No spot called ${id}.`); await G.world.goto(sp); return `Welcome to ${sp.label ?? t}.`; })]), 3); this.value(s, () => { const p = G.player?.pos; if (!p?.isVector3) return 'No player yet'; const z = G.world?.zoneAt?.(p.x, p.z); return `x ${p.x.toFixed(1)}  y ${p.y.toFixed(1)}  z ${p.z.toFixed(1)}   ${G.world?.space !== 'overworld' ? G.world?.space : z?.subName ?? z?.name ?? ''}`; });
    s = this.section('Weather'); this.btns(s, SKIES.map(([id, t]) => [t, () => { G.env.autoWeather = false; G.env.setWeather(id, 1.5); this.sync(); }, () => G.env?.weather === id]), 3); this.btns(s, [['Changes by itself', () => { G.env.autoWeather = !G.env.autoWeather; this.sync(); }, () => G.env?.autoWeather === true]], 1);
    s = this.section('Time'); this.range(s, 'Hour', [0, 23.95, 0.05], () => G.env?.hour, (v) => this.hour(v), hhmm); this.btns(s, HOURS.map(([h, t]) => [t, () => { this.hour(h); this.sync(); }, () => Math.abs((G.env?.hour ?? 0) - h) < 0.2]), 4); this.btns(s, [['Freeze the clock', () => { this.freeze(!this.frozen); this.sync(); }, () => this.frozen]], 1);
    s = this.section('Wild fellkin'); const sp = this.select(s, 'Species', species, 'clovub'), lv = this.number(s, 'Level', 20, 1, 100); let gild = false; this.btns(s, [['Gilded', () => { gild = !gild; this.sync(); }, () => gild], ['Spawn nearby', () => this.act(() => { const p = G.player.pos, y = G.player.yaw ?? 0, d = 5 + (CREATURES[sp.value].height ?? 1) * 1.5; const r = G.roamers.spawn(sp.value, { level: +lv.value, gilded: gild, x: p.x + Math.sin(y) * d, z: p.z + Math.cos(y) * d }); if (r === null) throw new Error('No room for one just there.'); return `${CREATURES[sp.value].name}, level ${lv.value}, dead ahead.`; })], ['Battle it', () => this.act(async () => { if (!G.state.party.some((f) => f.hp > 0)) throw new Error('Nobody in your party is fit to fight.'); const r = await G.battle.start({ kind: 'wild', foes: [fk.createFellkin(sp.value, +lv.value, { gilded: gild })], arena: 'field', pos: G.player.pos.clone(), yaw: G.player.yaw, canRun: true }); return `Battle over: ${r?.outcome ?? 'no result'}.`; })]], 3);
    s = this.section('Raid boss'); const rs = this.select(s, 'Boss', species, 'barghast'); let stars = 3; this.btns(s, [1, 2, 3, 4, 5].map((n) => ['★'.repeat(n), () => { stars = n; this.sync(); }, () => stars === n]), 5); this.btns(s, [['Wake nearest barrow', () => this.act(() => `${this.den(rs.value, stars).id}: ${CREATURES[rs.value].name}, ${stars} star.`)], ['Wake it and go there', () => this.act(async () => { const d = this.den(rs.value, stars), y = d.yaw ?? 0; await G.world.goto({ space: 'overworld', x: d.x + Math.sin(y) * 5.5, z: d.z + Math.cos(y) * 5.5, yaw: y + Math.PI }); return `${CREATURES[rs.value].name} is waiting inside.`; })]]); this.value(s, () => { const a = (Array.isArray(G.world?.dens) ? G.world.dens : []).filter((d) => d.active); return a.length ? `Awake: ${a.map((d) => `${d.id.replace('den_', '')} ${d.stars}★`).join(', ')}` : 'No barrows awake'; });
    s = this.section('Unlocks'); const tog = (k, item) => [() => { const v = !G.state.flags[k]; if (v && item && !G.state.bag[item]) put(item, 1); flag(k, v); this.sync(); }, () => !!G.state.flags[k]]; this.btns(s, [['Bike', ...tog('bike', 'bike')], ['Raft', ...tog('raft', 'raft_kit')], ['Surge everywhere', () => { C.surgeAnywhere = !C.surgeAnywhere; if (C.surgeAnywhere) { flag('surge', true); if (!G.state.bag.surge_band) put('surge_band', 1); } this.sync(); }, () => C.surgeAnywhere]], 3); this.btns(s, [['Grant all Crests', () => { crest('moss'); crest('gale'); this.say('Both Crests are yours.'); this.sync(); }, () => G.state.crests.length >= 2]], 1);
    s = this.section('Party'); this.btns(s, [['Heal everyone', () => { G.state.party.forEach(fk.heal); this.party(); this.say('All mended.'); }]], 1); const pl = this.number(s, 'Level', 30, 1, 100); this.btns(s, [['Set party level', () => { if (!G.state.party.length) return this.say('The party is empty.', true); G.state.party.forEach((f) => this.level(f, +pl.value)); this.party(); this.say(`Everyone is level ${pl.value}.`); }]], 1);
    const who = this.select(s, 'Member', [['0', '–']], '0'); let sig = ''; this.syncs.push(() => { const k = G.state.party.map((f) => `${f.uid}${f.id}${f.level}${f.nick ?? ''}`).join(); if (k === sig || document.activeElement === who) return; sig = k; const v = who.value; who.innerHTML = G.state.party.map((f, i) => `<option value="${i}">${esc(fk.nameOf(f))}, Lv ${f.level}</option>`).join('') || '<option value="0">Nobody</option>'; if (G.state.party[v]) who.value = v; });
    this.btns(s, [['Evolve this one now', () => this.act(() => this.evolve(G.state.party[+who.value]))], ['Add species above', () => { if (G.state.party.length >= 6) return this.say('Six is the limit.', true); const f = fk.createFellkin(sp.value, +lv.value, { gilded: gild, met: 'the dev panel' }); G.state.party.push(f); G.state.guide.seen[f.id] = G.state.guide.caught[f.id] = 1; this.party(); this.say(`${fk.nameOf(f)} joined.`); }]]);
    s = this.section('Pockets'); const fill = (t, kinds) => { for (const i of Object.values(DB.ITEMS)) if (kinds.includes(i.kind)) G.state.bag[i.id] = 99; G.bus.emit('bag', G.state.bag); this.say(`99 of all ${t}.`); this.sync(); }; this.btns(s, [['Max money', () => { G.state.money = 9999999; G.bus.emit('money', G.state.money); this.sync(); }], ['99× all orbs', () => fill('orbs', ['orb'])], ['99× tonics', () => fill('tonics and balms', ['heal', 'cure'])], ['99× sweets', () => fill('sweets', ['xp'])]]); this.value(s, () => `${n0(G.state.money)} crowns   ${n0(Object.values(G.state.bag).reduce((a, b) => a + b, 0))} items`);
    s = this.section('Rules'); this.btns(s, [['100% catch', () => { C.catchAlways = !C.catchAlways; this.sync(); }, () => C.catchAlways], ['No encounters', () => { C.noEncounters = !C.noEncounters; this.sync(); }, () => C.noEncounters], ['God mode', () => { C.godMode = !C.godMode; this.sync(); }, () => C.godMode]], 3); this.range(s, 'Speed', [0.5, 4, 0.25], () => C.speed, (v) => { C.speed = v; G.engine.timeScale = v; }, (v) => `${v.toFixed(2)}×`); this.btns(s, [0.5, 1, 2, 4].map((v) => [`${v}×`, () => { C.speed = v; G.engine.timeScale = v; this.sync(); }, () => C.speed === v]), 4);
    s = this.section('Performance'); this.btns(s, [['Show frame graph', () => { this.stats = !this.stats; this.hud.classList.toggle('off', !this.stats); this.sync(); }, () => this.stats]], 1); this.value(s, () => { const q = G.engine.stats; return `${q.fps} fps   ${q.ms} ms   ${n0(q.calls)} calls   ${(q.tris / 1e6).toFixed(2)} M tris`; });
    s = this.section('Game'); this.btns(s, [['Quick save', () => { const ok = G.mode === 'world' && G.save.write(); this.say(ok ? `Saved at ${hhmm(G.env?.hour ?? 0)}, day ${G.state.day}.` : 'Could not save just now.', !ok); }], ['Quick load', () => this.act(async () => { if (!G.save.exists()) throw new Error('Nothing saved yet.'); await G.story.continueGame(); return 'Back to the last save.'; })]]);
    this.quest = this.value(s, () => `Now: ${currentQuest(G.state).text}`); this.quest.classList.add('d-q'); this.btns(s, [['Complete current quest step', () => this.act(() => this.skip())]], 1);
  }

  /* things that take more than a line */
  hour(v) { G.env.setHour(v, 0); }
  /** The clock runs at 24 / dayLength, so an endless day stands still. */
  freeze(on) { if (on === this.frozen) return; this.frozen = on; if (on) { this.dayLength = G.env.dayLength; G.env.dayLength = Infinity; } else G.env.dayLength = Number.isFinite(this.dayLength) ? this.dayLength : 24; }
  party() { G.bus.emit('party', G.state.party); this.sync(); }
  level(f, l) { f.level = l; f.xp = fk.xpFor(l, CREATURES[f.id].growth); for (const m of fk.movesAt(f.id, l)) if (f.moves.length < 4) fk.teach(f, m); fk.heal(f); }
  /** Puts this boss in the nearest ordinary barrow, for today. */
  den(id, stars) {
    const L = Array.isArray(G.world?.dens) ? G.world.dens : [], p = G.player.pos; const d = L.filter((x) => !LEGENDS[x.id]).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!d) throw new Error('The barrows are not built yet.');
    if (stars >= 5) flag('legends_open', true); d.stars = stars; G.state.dens[d.id] = { species: id, level: [11, 18, 27, 35, 44][stars - 1], stars, day: G.state.day ?? 1, clearedDay: 0 }; d.setActive(false); d.setActive(true); return d;
  }
  async evolve(f) {
    if (!f) throw new Error('The party is empty.'); const e = CREATURES[f.id].evolve; if (!e) throw new Error(`${fk.nameOf(f)} has nothing left to become.`); if (f.level < e.level) this.level(f, e.level); if (f.hp <= 0) fk.heal(f); const from = f.id; const m = await scenes['../battle/evolution.js']?.(); await m?.evolveScene?.(f);
    if (f.id === from) { fk.evolve(f, { force: true }); G.bus.emit('evolved', { fellkin: f, from }); } G.state.guide.seen[f.id] = G.state.guide.caught[f.id] = 1; G.bus.emit('party', G.state.party); return `${CREATURES[from].name} became ${CREATURES[f.id].name}.`;
  }
  skip() {
    const q = currentQuest(G.state), f = SKIP[q.id]; if (!f) return 'The story is finished. Nothing left to skip.'; if (typeof f === 'function') f({ flag: (k) => G.state.flags[k], setFlag: flag, gainStarter: (id) => (G.story?.gainStarter && !G.story.missing ? G.story.gainStarter(id) : G.state.party.push(fk.createFellkin(id, 5)) && this.party()) }); else for (const k of f) Array.isArray(k) ? flag(k[0], k[1]) : flag(k, true);
    if (!G.story?.setQuest || G.story.missing) { const n = currentQuest(G.state); G.state.quest = n.id; G.bus.emit('quest', { id: n.id, text: n.text }); } else G.story.refreshQuest?.(); G.story?.refreshDens?.(); G.story?.syncCast?.(true); return QUESTS.indexOf(currentQuest(G.state)) > QUESTS.indexOf(q) ? `Done: ${q.text}.` : 'That step would not budge.';
  }

  sync() { for (const f of this.syncs) f(); const q = G.engine.stats; this.live.textContent = `${q.fps} fps  ${hhmm(G.env?.hour ?? 0)}  ${G.env?.weather ?? ''}  ${G.mode}`; }
  update() {
    const now = performance.now(), ms = Math.min(100, now - this.last); this.last = now; if (this.on && (this.t -= ms) <= 0) { this.t = 200; this.sync(); } if (!this.stats) return;
    this.ring[this.at] = ms; this.at = (this.at + 1) % this.ring.length; const x = this.cx, n = this.ring.length; x.clearRect(0, 0, 300, 88); let worst = 0; for (let i = 0; i < n; i++) { const v = this.ring[(this.at + i) % n], h = Math.min(88, v * 2.2); if (v > worst) worst = v; x.fillStyle = v > 34 ? '#F27A98' : v > 17.5 ? '#FFB627' : '#86D494'; x.fillRect(i * 2, 88 - h, 2, h); }
    x.fillStyle = 'rgba(251,248,240,.55)'; x.fillRect(0, 88 - 36.7, 300, 1); if ((this.hudT = (this.hudT ?? 0) - ms) <= 0) { this.hudT = 250; const q = G.engine.stats; this.txt.innerHTML = `<b>${q.fps}</b> fps <b>${q.ms}</b> ms <i>worst ${worst.toFixed(0)}</i><br><b>${n0(q.calls)}</b> calls <b>${n0(q.tris)}</b> tris`; }
  }
}
