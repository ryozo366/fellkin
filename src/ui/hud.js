// World HUD: compass strip, quest line, party pips, key hints, interact prompt, location pennant, toasts and banners.
import './hud.css';
import { G } from '../core/game.js';
import { clamp, wrapAngle } from '../core/math.js';
import { SERVICE } from '../world/services.js';
import { anim, DB, el, esc, hpBar, icon, ICONS, kbd, portrait, setBar, sfx, typeTone } from './kit.js';

const DEG = 180 / Math.PI, K = 0.17, EDGE = 51;                         // K: rem of compass tape per degree; EDGE: where the star stops at the end of the tape
/** What the gold star stands for, in as few words as the quest card allows. */
const GOAL = { start: 'Prof. Penhallow', jory1: 'Jory', lane: 'Wold gate', wold: 'The Wide Wold', hiker: 'The walker', den: 'Magnus', bike: 'The tinker', brasswick: 'Brasswick', moss_challenge: 'Mossgate Ground', moss: 'Mossgate Ground', raft: 'Lifeboat crew', gale_challenge: 'Gullhaven Ground', gale: 'Gullhaven Ground', final: 'Mossgate Ground', legends: 'Glowing barrow' };
const metres = (d) => (d < 30 ? Math.max(1, Math.round(d)) : Math.round(d / 10) * 10) + ' m';
const ZONES = {
  thistlecombe: 'Where every season starts', lane: 'Mind the stiles', wold: 'Wild fellkin roam free', brasswick: 'Brick, brass and brass bands', gullhaven: 'Last harbour before the weather',
  mereside: 'By the still water', hobwood: 'Keep to the lamplit path', abbey: 'The bells still ring some nights', slateteeth: 'Quarry workings, hard hats on', rimefell: 'Wrap up warm', mastoak: 'Older than the maps',
};
const WEATHER = { sunny: ['sun', 'Sunny'], overcast: ['cloud', 'Overcast'], rain: ['rain', 'Rain'], fog: ['fog', 'Fog'], storm: ['storm', 'Storm'], snow: ['snow', 'Snow'] };
const LAND_ICON = { heal: 'heal', wayside: 'heal', rest: 'heal', shop: 'bag', provisions: 'bag', gym: 'crest', stadium: 'crest', den: 'surge', barrow: 'surge', oak: 'tree', wood: 'tree', town: 'pin', village: 'pin', home: 'pin' };

export class Hud {
  constructor(ui, root) {
    this.ui = ui; this.wanted = true; this.shown = false; this.covers = 0; this.idle = 0; this.still = 0; this.heading = 999; this.label = null; this.sig = ''; this.tick = 0; this.clock = ''; this.target = null; this.goalName = ''; this.strap = null; this.toasts = []; this.pins = []; this.pinSrc = null; this.near = '';
    const h = this.el = el('div', 'hud off', '', root);
    this.compass = el('div', 'hud-compass', `<div class="cmp-win"><div class="cmp-tape"></div><div class="cmp-pins"></div></div><i class="cmp-mark"></i><div class="cmp-goal hide">${icon('star')}</div><div class="cmp-sky"><span class="cmp-ic"></span><b class="num"></b></div><div class="cmp-tag hide"><span class="tg-goal">${icon('star')}<b></b><span class="num"></span></span><span class="tg-near"><b></b><span class="num"></span></span></div>`, h);
    this.tape = this.compass.querySelector('.cmp-tape'); this.pinBox = this.compass.querySelector('.cmp-pins'); this.goal = this.compass.querySelector('.cmp-goal'); this.tag = this.compass.querySelector('.cmp-tag'); this.goalEl = this.tag.querySelector('.tg-goal'); this.nearEl = this.tag.querySelector('.tg-near'); this.skyIcon = this.compass.querySelector('.cmp-ic'); this.skyText = this.compass.querySelector('.cmp-sky b');
    const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']; let t = '';
    for (let d = -105; d <= 465; d += 15) { const m = ((d % 360) + 360) % 360, n = m % 45 === 0 ? names[m / 45] : ''; t += `<span class="${n ? (n.length === 1 ? 'maj' : 'min') : 'tk'}" style="left:${(d * K).toFixed(2)}rem">${n}</span>`; } this.tape.innerHTML = t;
    this.questEl = el('div', 'hud-quest gone', `<span class="q-tab">${icon('star')}Next fixture</span><p></p>`, h); this.pips = el('div', 'hud-pips', '', h); this.keys = el('div', 'hud-keys', '', h);
    this.promptEl = el('div', 'hud-prompt off', `<div class="pr-in">${kbd('interact')}<span></span></div>`, root); this.promptText = this.promptEl.querySelector('span');
    this.pennant = el('div', 'hud-pennant', '<div class="pn-crest"></div><div class="pn-body"><h2></h2><p></p><i></i></div>', root); this.toastBox = el('div', 'hud-toasts', '', root); this.bannerEl = el('div', 'hud-banner', '', root); this.toastBox.setAttribute('role', 'status');
    const on = (e, f) => G.bus.on(e, f); const wake = () => this.wake();
    on('mode', () => { this.sync(); this.wake(); if (G.mode !== 'world') this.dropPennant(); }); on('settings', () => this.refreshKeys()); on('zone', (z) => this.zone(z)); on('space', wake); on('weather', wake); on('flag', () => this.refreshKeys());
    on('quest', (q) => { if (!q?.text) return; this.goalName = q.goal ?? q.target?.name ?? GOAL[q.id] ?? 'Next fixture'; this.quest(q.text, q.target); }); for (const e of ['party', 'level', 'battleEnd', 'caught', 'evolved']) on(e, () => { this.sig = ''; this.wake(); });
    this.refreshKeys();
  }
  show(on) { this.wanted = !!on; this.sync(); if (on) this.wake(); }
  /** cover(true) while a full-screen page is up; nests. */
  cover(on) { this.covers = Math.max(0, this.covers + (on ? 1 : -1)); this.sync(); if (on) this.dropPennant(); }
  /** The world HUD belongs to free roaming only: never over a battle, a cutscene or the title. */
  sync() { const s = this.wanted && !this.covers && G.mode === 'world'; if (s !== this.shown) { this.shown = s; this.el.classList.toggle('off', !s); } this.promptEl.classList.toggle('mute', G.mode !== 'world' || this.covers > 0); }
  wake() { this.idle = 0; this.el.classList.remove('rest'); }
  quiet(on) { this.el.classList.toggle('quiet', on); this.promptEl.classList.toggle('quiet', on); if (on) this.dropPennant(); }
  refreshKeys() {
    const f = G.state?.flags ?? {}; const k = [['menu', 'Menu'], ['map', 'Map']]; if (f.bike) k.push(['bike', 'Bike']); k.push(['sprint', 'Run']);
    this.keys.innerHTML = k.map(([a, t]) => `<span>${kbd(a)}${t}</span>`).join(''); this.keys.classList.toggle('hide', G.settings?.showHints === false);
  }
  quest(text, target = null) {
    this.target = target; this.dirty = true; text = text ?? ''; if (text === this.questText) return; this.questText = text; this.questEl.classList.toggle('gone', !text); if (!text) return;
    this.questEl.querySelector('p').textContent = text; anim(this.questEl, [{ transform: 'translateX(-1.5rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }); this.wake();
  }
  prompt(label) {
    label = label || null; if (label === this.label) return; this.label = label; if (label) { this.promptText.textContent = label; this.promptEl.classList.remove('off'); } else this.promptEl.classList.add('off');
  }
  /** Names the place you have walked into, unless a scene has only just announced it. */
  zone(z) { if (!z?.name || G.mode !== 'world' || this.covers || this.el.classList.contains('quiet')) return; if (this.strap?.title === z.name && performance.now() - this.strap.at < 40000) return; const p = G.player?.pos; const sub = z.sub ?? (p?.isVector3 ? G.world?.zoneAt?.(p.x, p.z)?.sub : null); const key = typeof sub === 'string' ? sub.toLowerCase().replace(/[^a-z]/g, '') : ''; this.showPennant(z.name, ZONES[key] ?? ZONES[z.id] ?? '', z.id); this.wake(); }
  showPennant(name, sub = '', id = '') {
    const p = this.pennant; p.querySelector('h2').textContent = name; p.querySelector('p').textContent = sub; p.querySelector('.pn-crest').innerHTML = icon({ brasswick: 'crest', gullhaven: 'crest', wold: 'hill', lane: 'map', thistlecombe: 'tree' }[id] ?? 'pin');
    p.getAnimations({ subtree: true }).forEach((a) => a.cancel()); const E = 'cubic-bezier(.2,.8,.2,1)', T = 3400, on = { opacity: 1, transform: 'none', visibility: 'visible' };
    this.pnRun = anim(p, [{ opacity: 0, transform: 'translateX(-2.5rem)', visibility: 'visible' }, { ...on, offset: 0.065 }, { ...on, offset: 0.95, easing: 'ease-in' }, { opacity: 0, transform: 'translateX(-1.25rem)', visibility: 'visible' }], { duration: T, easing: E });   // fades as it moves, so no blank slab is ever left at the edge
    anim(p.querySelector('i'), [{ transform: 'skewX(-12deg) scaleX(0)' }, { transform: 'skewX(-12deg) scaleX(1)' }], { duration: 520, delay: 160, easing: E, fill: 'backwards' });
    anim(p.querySelector('.pn-body'), [{ opacity: 0, transform: 'translateX(1.25rem)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 120, easing: E, fill: 'backwards' });
  }
  /** Takes the zone card away at once when a scene, a battle or a page needs the screen. */
  dropPennant() { if (this.pnRun?.playState !== 'running') return; const p = this.pennant, o = getComputedStyle(p).opacity; p.getAnimations({ subtree: true }).forEach((a) => a.cancel()); anim(p, [{ opacity: o, visibility: 'visible' }, { opacity: 0, visibility: 'visible' }], 120); }
  toast(text, { icon: ic = null, tone = '', ms = 3400 } = {}) {
    const same = this.toasts.find((t) => t.text === text && !t.gone);
    if (same) { same.n++; same.left = ms; same.count.textContent = '\u00d7' + same.n; same.count.classList.remove('hide'); anim(same.count, [{ transform: 'scale(1.5)' }, { transform: 'none' }], 160); return; }
    const e = el('div', `toast ${tone}`, `<span class="to-ic">${ICONS[ic] ?? (typeof ic === 'string' && ic.startsWith('<') ? ic : ICONS.star)}</span><span class="to-t"></span><b class="num hide"></b>`, this.toastBox); e.querySelector('.to-t').textContent = text;
    anim(e, [{ transform: 'translateX(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }); const t = { e, text, left: ms, n: 1, gone: false, count: e.querySelector('b') }; this.toasts.push(t);
    const live = this.toasts.filter((x) => !x.gone); if (live.length > 4) this.dropToast(live[0]);
  }
  dropToast(t) { if (t.gone) return; t.gone = true; const h = t.e.offsetHeight; anim(t.e, [{ transform: 'none', opacity: 1, height: h + 'px' }, { transform: 'translateX(40%)', opacity: 0, height: h + 'px', offset: 0.6 }, { transform: 'translateX(40%)', opacity: 0, height: 0, marginBottom: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}).then(() => { t.e.remove(); this.toasts = this.toasts.filter((x) => x !== t); }); }
  /** Full-width broadcast strap for big moments. Resolves when it has left the screen. */
  banner(title, sub = '') {
    this.strap = { title, at: performance.now() }; this.dropPennant();
    const b = this.bannerEl; b.innerHTML = `<div class="bn-band"></div><div class="bn-in"><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`; const E = 'cubic-bezier(.2,.8,.2,1)'; this.bnId = (this.bnId ?? 0) + 1; const id = this.bnId;
    const o = { duration: 2800, easing: E }; b.classList.add('on'); anim(b.children[0], [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)', offset: 0.09 }, { clipPath: 'inset(0 0 0 0)', offset: 0.92 }, { clipPath: 'inset(0 0 0 100%)' }], o);
    return anim(b.children[1], [{ transform: 'translateX(-4rem)', opacity: 0 }, { transform: 'translateX(-.5rem)', opacity: 1, offset: 0.12 }, { transform: 'translateX(.5rem)', opacity: 1, offset: 0.9 }, { transform: 'translateX(4rem)', opacity: 0 }], o).finished.catch(() => {}).then(() => { if (id === this.bnId) { b.classList.remove('on'); b.innerHTML = ''; } });
  }
  refreshParty() {
    const party = G.state?.party ?? []; let s = ''; for (const f of party) s += `${f.uid}|${f.id}|${f.hp}|${f.stats?.hp}|${f.status ?? ''}|${f.gilded ? 1 : 0};`; if (s === this.sig) return; const ids = party.map((f) => `${f.uid}|${f.id}|${f.gilded ? 1 : 0}`).join(); this.sig = s;
    if (ids !== this.pipIds) {
      this.pipIds = ids; this.pips.innerHTML = '';
      party.slice(0, 6).forEach((f, i) => { const t = typeTone(DB.CREATURES[f.id]?.types?.[0]); const p = el('div', 'pip' + (i ? '' : ' lead'), `<div class="pip-bg" style="--c:${t.bg}"></div><div class="pip-img"></div>${hpBar(1)}`, this.pips); p.querySelector('.pip-img').appendChild(portrait(f.id, { gilded: f.gilded, size: i ? 44 : 60, crop: 'face' })); });
    }
    party.slice(0, 6).forEach((f, i) => { const p = this.pips.children[i], m = Math.max(1, f.stats?.hp ?? f.hp ?? 1); setBar(p.querySelector('.bar'), (f.hp ?? m) / m); p.classList.toggle('out', (f.hp ?? 1) <= 0); p.classList.toggle('ill', !!f.status); });
  }
  buildPins() {
    const L = G.world?.landmarks, V = G.world?.services ?? []; if (!Array.isArray(L) || L === this.pinSrc && L.length + V.length === this.pins.length) return; this.pinSrc = L; this.pinBox.innerHTML = '';
    this.pins = L.map((l) => ({ l, on: false, e: el('span', 'cmp-pin hide', icon(LAND_ICON[l.icon] ?? (ICONS[l.icon] ? l.icon : 'pin')), this.pinBox) }));
    for (const s of V) this.pins.push({ l: { x: s.x, z: s.z, name: SERVICE[s.kind].word }, s, on: false, e: el('span', `cmp-pin k-${s.kind} hide`, icon(s.kind === 'heal' ? 'heart' : 'bag'), this.pinBox) });
  }
  update(dt, raw) {
    for (const t of this.toasts) if (!t.gone && (t.left -= raw * 1000) <= 0) this.dropToast(t);
    if (!this.shown) return; this.tick += raw; this.idle += raw;
    const sp = +G.player?.speed || 0; if (sp > 0.3) this.still = 0; else { const b = this.still; this.still += raw; if (b < 1.4 && this.still >= 1.4 && this.idle > 12) this.wake(); }
    if (this.idle > 8) this.el.classList.add('rest');
    if (this.tick > 0.4) { this.tick = 0; this.refreshParty(); this.buildPins(); this.sky(); this.scanPins(); }
    this.turn();
  }
  sky() {
    const h = +(G.env?.hour ?? G.state?.hour ?? 12), w = String(G.env?.weather ?? G.state?.weather ?? 'sunny'); if (!Number.isFinite(h)) return; const m = Math.floor((h % 1) * 6) * 10, s = `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}|${w}`; if (s === this.clock) return; this.clock = s;
    this.skyText.textContent = s.split('|')[0]; const night = h < 5.5 || h > 20.5; this.skyIcon.innerHTML = icon(night && w === 'sunny' ? 'moon' : (WEATHER[w] ?? WEATHER.sunny)[0]);
  }
  scanPins() { const p = G.player?.pos; if (!p?.isVector3) return; const sp = G.world?.space, out = typeof sp !== 'string' || sp === 'overworld', T = this.target, there = T ? T.space ?? 'overworld' : 'nowhere'; this.goalOn = there === (out ? 'overworld' : sp); this.goalOut = !this.goalOn && !out && there === 'overworld'; for (const q of this.pins) { q.d = Math.hypot(q.l.x - p.x, q.l.z - p.z); q.on = out && q.d > 24 && q.d < 240 && !(this.goalOn && Math.hypot(q.l.x - T.x, q.l.z - T.z) < 24); } this.pins.filter((q) => q.on && !q.s).sort((a, b) => a.d - b.d).slice(7).forEach((q) => { q.on = false; }); /* the nearest place to heal and the nearest shop, always */ const best = {}; for (const q of this.pins) if (q.s) { q.on = false; if (out && q.d > 5 && q.d < 260 && (!q.s.when || q.s.when()) && !(best[q.s.kind]?.d < q.d)) best[q.s.kind] = q; } for (const k in best) best[k].on = true; this.dirty = true; }
  turn() {
    const cam = G.engine?.camera; if (!cam) return; const e = cam.matrixWorld.elements; const h = Math.atan2(-e[8], e[10]) * DEG; const head = (h + 360) % 360;   // forward = -Z column, north = -z, east = +x
    if (!this.dirty && Math.abs(wrapAngle((head - this.heading) / DEG)) * DEG < 0.12) return; this.heading = head; this.dirty = false; this.tape.style.transform = `translate3d(${(-head * K).toFixed(2)}rem,0,0)`;
    const p = G.player?.pos; if (!p?.isVector3) return; const at = (o) => wrapAngle(Math.atan2(o.x - p.x, -(o.z - p.z)) - head / DEG) * DEG; let best = null, bd = 7, g = 999;
    // the star is always on the strip: past either end it waits there and points the way round
    if (this.goalOn) { const d = at(this.target); g = clamp(d, -EDGE, EDGE); this.goal.style.transform = `translate3d(${(g * K).toFixed(2)}rem,0,0)`; this.goal.dataset.turn = d < -EDGE ? 'l' : d > EDGE ? 'r' : ''; } this.goal.classList.toggle('hide', !this.goalOn);
    for (const q of this.pins) { let d = q.on ? at(q.l) : 999; if (Math.abs(d - g) < (q.s ? 6 : 9)) d = 999; this.place(q.e, d); if (Math.abs(d) < bd) { bd = Math.abs(d); best = q; } }
    const far = this.goalOn ? metres(Math.hypot(this.target.x - p.x, this.target.z - p.z)) : this.goalOut ? 'outside' : '', n = `${far && this.goalName}|${far}|${best ? best.l.name + '|' + metres(best.d) : ''}`; if (n === this.near) return; this.near = n;
    const put = (e, name, dist) => { e.classList.toggle('hide', !name); if (name) { e.children[e.children.length - 2].textContent = name; e.lastElementChild.textContent = dist; } }; put(this.goalEl, far && this.goalName, far); put(this.nearEl, best?.l.name, best && metres(best.d)); this.tag.classList.toggle('hide', !far && !best);
  }
  place(e, d) { const v = Math.abs(d) < 62; e.classList.toggle('hide', !v); if (v) { e.style.transform = `translate3d(${(d * K).toFixed(2)}rem,0,0)`; } }
}
