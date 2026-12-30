// The match broadcast: scorebugs, match strip, team-sheet commands, move tickets, orb tray, damage popups, versus and results cards.
import './battlehud.css';
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp } from '../core/math.js';
import { tween, wait } from '../core/tween.js';
import { effect } from '../data/types.js';
import { anim, count, DB, el, esc, hints, hpBar, icon, kbd, keyName, KIND, nav, portrait, setBar, sfx, STATUS, TYPE_ICONS, typeChip, typeTone } from './kit.js';
import { Typer } from './dialogue.js';
import { HARE } from './title.js';

const WEATHER = { sunny: ['sun', 'Bright sun'], clear: ['sun', 'Fair'], overcast: ['cloud', 'Overcast'], rain: ['rain', 'Rain'], fog: ['fog', 'Fog'], storm: ['storm', 'Storm'], snow: ['snow', 'Snow'] };
const EASE = 'cubic-bezier(.2,.8,.2,1)';
const species = (id) => DB.CREATURES[id];
const nameOf = (f) => f?.nick || species(f?.id)?.name || f?.name || 'Fellkin';
const maxHp = (f) => Math.max(1, f?.stats?.hp ?? f?.max ?? f?.hp ?? 1);
const statusTag = (s) => { const [n, c] = STATUS[s] ?? [String(s ?? ''), '#56657A']; return `<span class="stt" style="--c:${c}">${esc(n)}</span>`; };
const num = (v) => Math.max(0, Math.round(v)).toLocaleString('en-GB');
/** Drawn tether orb: a lattice lantern with an amber heart, tinted per orb. */
export const orbArt = (c = '#C77B45') => `<svg class="orb-art" viewBox="0 0 48 56" aria-hidden="true"><path d="M19 7a5 5 0 0 1 10 0" fill="none" stroke="${c}" stroke-width="3"/><circle cx="24" cy="31" r="20" fill="#FFC65C" stroke="#1E2230" stroke-width="2.500"/><circle cx="24" cy="31" r="9" fill="#FFF1C4"/><g fill="none" stroke="${c}" stroke-width="3.600"><path d="M24 11c-13 10-13 30 0 40M24 11c13 10 13 30 0 40M6 23q18 9 36 0M6 40q18-9 36 0"/></g><circle cx="24" cy="31" r="20" fill="none" stroke="${c}" stroke-width="3.500"/><path d="M17 9h14l2 4H15z" fill="${c}" stroke="#1E2230" stroke-width="2"/><path d="M11 24q3-7 9-9" stroke="#fff" stroke-width="2.500" stroke-linecap="round" fill="none"/></svg>`;
const MENHIR = 'polygon(18% 6%,46% 0,78% 5%,92% 34%,100% 100%,0 100%,5% 42%)';
const KNOT = `<svg class="knot" viewBox="0 0 160 40" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 30C10 0 30 0 50 20S90 40 110 20 150 0 170 20M-10 10C10 40 30 40 50 20S90 0 110 20 150 40 170 20"/></svg>`;
const eff = (m) => (m >= 4 ? ['strong', 'Very strong', '\u25B2\u25B2'] : m > 1 ? ['strong', 'Strong', '\u25B2'] : m === 0 ? ['none', 'No effect', '\u00D7'] : m <= 0.25 ? ['weak', 'Very weak', '\u25BC\u25BC'] : m < 1 ? ['weak', 'Weak', '\u25BC'] : ['even', 'Even', '\u2013']);
const V = new THREE.Vector3();

export class BattleHud {
  constructor(ui, root) {
    this.ui = ui; this.active = false; this.info = {}; this.side = {}; this.foe = null; this.last = 0; this.lastMove = 0; this.pops = []; this.job = null; this.cancel = null;
    const e = this.el = el('div', 'bt off', `<div class="bt-strip"><div class="st-c st-turn"><small>Turn</small><b class="num">1</b></div><div class="st-c st-sky"><span></span><b></b></div><div class="st-c st-surge"><span class="st-sp">${icon('surge')}</span><i class="st-m">${'<u></u>'.repeat(8)}</i><b></b></div></div><div class="bt-shield"></div><div class="bt-allies"></div><div class="bt-msg live"><p></p><div class="dlg-next">${kbd('interact')}<i></i></div></div><div class="bt-cmd"></div><div class="bt-pops"></div>`, root);
    const q = (s) => e.querySelector(s); this.stripEl = q('.bt-strip'); this.shieldEl = q('.bt-shield'); this.alliesEl = q('.bt-allies'); this.msg = q('.bt-msg'); this.next = q('.dlg-next'); this.cmdEl = q('.bt-cmd'); this.popEl = q('.bt-pops'); this.typer = new Typer(q('.bt-msg p')); this.msg.setAttribute('role', 'log');
    this.msg.addEventListener('click', () => G.input.context === 'battle' && this.poke()); for (const a of ['interact', 'jump', 'click']) G.input.on('battle', a, (rep) => !rep && this.poke());
  }
  /** quiet(true) clears the whole broadcast for a cinematic; dialog(true) only tucks the lower half away under a spoken line. */
  quiet(on) { this.el.classList.toggle('hush', !!on); }
  dialog(on) { this.el.classList.toggle('quiet', !!on); }

  /* ── set-up and tear-down ── */
  /** info: { kind, trainer, foes, allies:[{name,id,f,hp,max}], stars, surge, canRun, maxTurns, foeKnown } (all optional). */
  begin(info = {}) {
    this.finishMessage(); this.cancel?.(); this.info = info ?? {}; this.active = true; this.last = 0; this.lastMove = 0; this.foe = null; this.known = new Set([...Object.keys(G.state?.guide?.seen ?? {}), ...Object.keys(G.state?.guide?.caught ?? {}), ...(G.state?.party ?? []).map((f) => f.id)]); this.el.classList.remove('hush'); for (const k in this.side) this.side[k].el.remove(); this.side = {}; this.alliesEl.innerHTML = ''; this.shieldEl.innerHTML = ''; this.shield(null); this.cmdEl.innerHTML = ''; this.el.dataset.view = 'watch'; this.el.classList.remove('off', 'me-surge', 'foe-surge'); this.hideMessage();
    this.stripD = { turn: 1, weather: null, surge: null, maxTurns: this.info.maxTurns ?? (this.info.kind === 'raid' ? 10 : null) }; this.strip({}); if (!this.pop) this.pop = G.input.push('battle'); (this.info.allies ?? []).forEach((a, i) => this.bars('ally' + i, { ...a, name: a.name ?? nameOf(a.f ?? a) }));
  }
  end() {
    this.active = false; this.finishMessage(); this.cancel?.(); this.el.classList.add('off'); this.pop?.(); this.pop = null; clearTimeout(this.wipe); this.wipe = setTimeout(() => { if (this.active) return; for (const k in this.side) this.side[k].el.remove(); this.side = {}; this.alliesEl.innerHTML = ''; this.shieldEl.innerHTML = ''; this.cmdEl.innerHTML = ''; this.pops.forEach((p) => p.e.remove()); this.pops = []; }, 260);
  }

  /* ── scorebugs ── */
  makeBug(side) {
    const ally = side.startsWith('ally'); const b = el('div', `bug ${ally ? 'ally' : side} ${side === 'me' ? '' : 'ink'}`, `<div class="bug-knot">${KNOT}</div><div class="bug-face"></div><div class="bug-main"><div class="bug-top"><b class="bug-name"></b><span class="bug-tag"></span><span class="bug-lv num"></span></div><div class="bug-bar"><u></u>${hpBar(1)}</div><div class="bug-low"><span class="bug-types"></span><span class="bug-st"></span><span class="bug-hp num"></span></div></div>${side === 'me' ? '<div class="bug-xp"><i></i></div>' : ''}`, ally ? this.alliesEl : this.el);
    const q = (s) => b.querySelector(s); const o = { el: b, face: q('.bug-face'), name: q('.bug-name'), tag: q('.bug-tag'), lv: q('.bug-lv'), bar: q('.bar'), ghost: q('.bug-bar u'), types: q('.bug-types'), st: q('.bug-st'), hp: q('.bug-hp'), xp: q('.bug-xp i'), d: {} }; anim(b, [{ transform: `translateX(${ally ? 4 : -4}rem)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: EASE }); return o;
  }
  /** Create or refresh a scorebug. side: 'me' | 'foe' | 'ally0'..'ally2'. Only the fields you pass change. d.f or d.id gives the face. */
  bars(side, d = {}) {
    if (d === null) { this.side[side]?.el.remove(); delete this.side[side]; return; } const s = (this.side[side] ??= this.makeBug(side)); const p = s.d; const f = d.f; if (f) d = { name: nameOf(f), id: f.id, level: f.level, hp: f.hp, max: maxHp(f), status: f.status ?? null, types: species(f.id)?.types, gilded: f.gilded, ...d };
    const name = d.name ?? p.name; if (!d.id && d.name && d.name !== p.name) d = { ...d, id: Object.values(DB.CREATURES).find((c) => c.name === d.name)?.id }; const n = { ...p, ...Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)) }; const swap = n.id !== p.id || name !== p.name; s.d = n;
    if (swap) { s.name.textContent = name ?? ''; s.face.innerHTML = ''; if (n.id) s.face.appendChild(portrait(n.id, { gilded: !!n.gilded, size: side.startsWith('ally') ? 44 : 84, crop: 'face' })); if (p.name) anim(s.el.querySelector('.bug-main'), [{ transform: 'translateX(-1.5rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: EASE }); }
    if (side === 'foe') { this.foe = { ...n }; const got = n.id && G.state?.guide?.caught?.[n.id]; s.tag.innerHTML = (got && this.info.kind !== 'trainer' ? `<span class="got" title="Already in your guide">${icon('orb')}</span>` : '') + (n.gilded ? `<span class="gil">${icon('star')}</span>` : ''); if (d.shield !== undefined) this.shield(d.shield); } else s.tag.innerHTML = n.gilded ? `<span class="gil">${icon('star')}</span>` : '';
    if (n.level != null) s.lv.innerHTML = `<small>Lv</small>${n.level}`; if (d.types || swap) s.types.innerHTML = (n.types ?? species(n.id)?.types ?? []).map(typeChip).join(''); s.st.innerHTML = n.status ? statusTag(n.status) : '';
    if (n.max != null) this.setHp(s, n.hp ?? n.max, n.max, swap); if (n.xp != null && s.xp) { const v = typeof n.xp === 'object' ? (n.xp.pct ?? (n.xp.into ?? n.xp.from ?? 0) / Math.max(1, n.xp.need ?? n.xp.max ?? 1)) : n.xp; s.xp.style.transition = swap ? 'none' : ''; s.xp.style.transform = `scaleX(${clamp(v)})`; }
    const su = n.surge; s.el.classList.toggle('surge', !!su); if (side === 'me' || side === 'foe') this.el.classList.toggle(side + '-surge', !!su); if (su) s.st.innerHTML = `<span class="stt sg">${icon('surge')}<span>Surge</span>${typeof su === 'number' && su > 0 ? ' ' + su : ''}</span>` + s.st.innerHTML; const team = n.team ?? (side === 'foe' ? this.info.team : null); if (Array.isArray(team)) { let t = s.el.querySelector('.bug-team'); t ??= el('div', 'bug-team', '', s.el); t.innerHTML = team.map((x) => `<i class="${x === false || x === 0 || x?.hp === 0 ? 'out' : ''}"></i>`).join(''); }
  }
  setHp(s, hp, max, snap = false) { const v = clamp(hp / Math.max(1, max)); setBar(s.bar, hp > 0 ? Math.max(0.012, v) : 0); if (snap) { s.ghost.style.transition = 'none'; s.ghost.style.transform = `scaleX(${v})`; s.ghost.offsetWidth; s.ghost.style.transition = ''; } else s.ghost.style.transform = `scaleX(${v})`; s.el.classList.toggle('danger', v > 0 && v <= 0.2); s.hp.textContent = s.el.classList.contains('me') ? `${num(hp)} / ${num(max)}` : ''; }
  /** Slide a health bar. The pale ghost behind it catches up a beat later so the size of the hit reads. */
  async hp(side, from, to, max, ms = 620) {
    const s = this.side[side]; if (!s) return; s.d.hp = to; s.d.max = max ?? s.d.max; if (side === 'foe' && this.foe) { if (to < from && this.foe.id) this.known?.add(this.foe.id); this.foe.hp = to; this.foe.max = s.d.max; } max = s.d.max; s.ghost.classList.toggle('up', to > from);
    if (to < from && !side.startsWith('ally')) anim(s.el, [{ translate: '0 0' }, { translate: '-.5rem .125rem' }, { translate: '.375rem -.125rem' }, { translate: '-.1875rem 0' }, { translate: '0 0' }], { duration: 260 });
    const go = clamp(ms, 60, 2000); await tween(go, (k) => { const p = from + (to - from) * k; setBar(s.bar, clamp(p / Math.max(1, max))); if (side === 'me') s.hp.textContent = `${num(p)} / ${num(max)}`; }, 'out'); this.setHp(s, to, max);
  }
  shield(v) {
    const left = v == null ? 0 : typeof v === 'number' ? v : v.left ?? 0, total = v == null ? 0 : typeof v === 'number' ? Math.max(v, this.shieldN ?? 0) : v.total ?? left; if (total !== this.shieldN) { this.shieldN = total; this.shieldEl.innerHTML = total ? `<span class="sh-l">${icon('shield')}</span>` + Array.from({ length: total }, () => `<i style="clip-path:${MENHIR}"></i>`).join('') : ''; }
    [...this.shieldEl.querySelectorAll('i')].forEach((s, i) => { const out = i >= left; if (out && !s.classList.contains('out') && total && this.shieldLeft > i) anim(s, [{ transform: 'none', filter: 'brightness(2.2)' }, { transform: 'translateY(.375rem) rotate(9deg) scale(1.12)', filter: 'brightness(1.4)', offset: 0.35 }, { transform: 'none', filter: 'none' }], { duration: 360, easing: 'ease-out' }); s.classList.toggle('out', out); }); this.shieldLeft = left; this.shieldEl.setAttribute('aria-label', total ? `Shield ${left} of ${total}` : '');
  }
  /** strip({ turn, weather:'rain'|{name,turns}, surge:0..1|boolean, maxTurns }) — pass only what changed. */
  strip(d = {}) {
    const s = Object.assign(this.stripD ??= {}, d); const q = (x) => this.stripEl.querySelector(x); const t = q('.st-turn b'), tx = s.maxTurns ? `${s.turn ?? 1}<small> / ${s.maxTurns}</small>` : String(s.turn ?? 1); if (t.innerHTML !== tx) { t.innerHTML = tx; anim(t, [{ transform: 'translateY(-.625rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], 200); }
    const w = s.weather && typeof s.weather === 'object' ? s.weather : { name: s.weather }; const wn = w.name && w.name !== 'none' ? WEATHER[w.name] ?? ['cloud', w.name] : null; q('.st-sky').classList.toggle('hide', !wn); if (wn) { q('.st-sky span').innerHTML = icon(wn[0]); q('.st-sky b').textContent = wn[1] + (w.turns ? ` ${w.turns}` : ''); }
    const has = s.surge !== null && s.surge !== undefined && s.surge !== false; const v = s.surge === true ? 1 : +s.surge || 0, c = q('.st-surge'); c.classList.toggle('hide', !has); c.classList.toggle('full', v >= 0.999); if (has) { [...c.querySelectorAll('u')].forEach((u, i) => u.classList.toggle('on', v * 8 >= i + 0.99)); c.querySelector('b').textContent = v >= 0.999 ? 'Ready' : ''; }
  }

  /* ── message ribbon ── */
  /** Types a line. wait:true holds for a key press; wait:ms holds that long; wait:false resolves as soon as it is typed; default holds briefly. */
  message(text, { wait: w } = {}) {
    this.finishMessage(); if (!text) { this.hideMessage(); return Promise.resolve(); } this.msg.classList.remove('gone'); this.next.classList.remove('on'); this.typer.set(String(text), 1); return new Promise((done) => { this.job = { done, w, held: 0, age: 0 }; });
  }
  hideMessage() { this.msg.classList.add('gone'); }
  finishMessage() { const j = this.job; if (!j) return; this.job = null; this.next.classList.remove('on'); this.typer.finish(); j.done(); }
  poke() { const j = this.job; if (!j || this.el.classList.contains('quiet')) return; if (!this.typer.done) this.typer.finish(); else if (j.age > 0.05) { if (j.w === true) sfx('ui_ok', { vol: 0.4 }); this.finishMessage(); } }
  /** Quiet helper line used while choosing; no waiting. */
  note(html) { this.finishMessage(); this.msg.classList.remove('gone'); this.next.classList.remove('on'); this.typer.set('', 1); this.typer.node.innerHTML = html; this.typer.node.removeAttribute('aria-label'); }

  /* ── commands ── */
  /**
   * command({ f, foe, actions, canSurge, kind, canRun, party, catchChance(id) }) → Promise<Action>. Only `f` is required.
   * `actions` may be the array of legal actions from BattleCore or an object keyed by type.
   */
  async command(o = {}) {
    this.finishMessage(); this.cancel?.(); const c = this.c = { surge: false, dead: false, ...o }; c.f ??= G.state?.party?.find((x) => x.hp > 0) ?? { id: 'clovub', moves: [], stats: { hp: 1 }, hp: 1 }; c.foe ??= this.foe ?? {}; c.party ??= G.state?.party ?? []; c.kind ??= this.info.kind ?? 'wild'; const A = c.actions && !Array.isArray(c.actions) ? c.actions : null; c.canRun ??= A?.canRun ?? this.info.canRun ?? c.kind === 'wild'; c.canSurge ??= !!A?.canSurge; c.phase ??= A?.phase; c.itemsLeft ??= A?.itemsLeft;
    let view = c.phase === 'catch' && this.orbs().length ? 'orbs' : 'root', act = null; this.last = view === 'orbs' ? 1 : 0;   // every turn opens on Fight, so mashing the key never runs away
    this.cancel = () => { c.dead = true; c.leave?.(null); }; const views = { root: () => this.vRoot(c), fight: () => this.vFight(c), orbs: () => this.vOrbs(c), bag: () => this.vBag(c), team: () => this.vTeam(c, {}) };
    while (!act && !c.dead) { const r = await views[view](); if (!r) break; if (r.act) act = r.act; else view = r.to; }
    this.cancel = null; this.el.dataset.view = 'watch'; this.cmdEl.innerHTML = ''; this.hideMessage(); return act ?? { type: 'run' };
  }
  /** Is this kind of action legal? Reads BattleCore.actions(), a plain list of actions, or nothing at all (then yes). */
  can(c, type, index = null) {
    const A = c.actions; if (!A || typeof A !== 'object') return true; if (Array.isArray(A)) return A.some((a) => a.type === type && (index == null || a.index == null || a.index === index) && !a.disabled);
    const many = A[type + 's'] ?? A[type + 'es']; if (index != null && Array.isArray(many)) return many.some((x) => (typeof x === 'object' ? x.index === index && x.ok !== false : x === index)); return type in A ? !!A[type] : Array.isArray(many) ? many.length > 0 : true;
  }
  /** Mounts one view and waits. `keys` are extra battle-context bindings that leave the view. */
  mount(c, name, build) {
    this.cmdEl.innerHTML = ''; this.el.dataset.view = name; const box = el('div', `cmd-${name}`, '', this.cmdEl); const offs = [];
    return new Promise((done) => { const leave = (r) => { if (c.leave !== leave) return; c.leave = null; offs.forEach((f) => f()); done(r); }; c.leave = leave; build(box, { leave, on: (a, f) => offs.push(G.input.on('battle', a, (rep) => { if (!rep) f(); })), off: (f) => offs.push(f) }); });
  }
  foot(box, list) { el('div', 'cmd-keys', hints(list), box); }
  orbs() { const b = G.state?.bag ?? {}; return Object.keys(b).filter((id) => DB.ITEMS[id]?.kind === 'orb' && b[id] > 0).map((id) => ({ ...DB.ITEMS[id], n: b[id] })).sort((a, z) => a.price - z.price); }
  items() { const b = G.state?.bag ?? {}; return Object.keys(b).filter((id) => ['heal', 'cure'].includes(DB.ITEMS[id]?.kind) && DB.ITEMS[id].battle !== false && b[id] > 0).map((id) => ({ ...DB.ITEMS[id], n: b[id] })); }

  vRoot(c) {
    return this.mount(c, 'root', (box, { leave, on, off }) => {
      const orbs = this.orbs(), nOrb = orbs.reduce((a, x) => a + x.n, 0), ready = c.party.filter((x) => x.hp > 0 && x !== c.f && x.uid !== c.f.uid).length, have = this.items().reduce((a, x) => a + x.n, 0), items = Number.isFinite(c.itemsLeft) ? Math.min(have, c.itemsLeft) : have; const who = nameOf(c.f);
      const wildOnly = c.kind === 'trainer' ? 'That fellkin already has a warden. No orbs in a match.' : c.kind === 'raid' && !this.can(c, 'orb') ? 'Break its nerve first. You get one throw at the end.' : '';
      const no = (short, long) => [short, long], match = c.kind === 'trainer';
      const cells = [['fight', 'Fight', 'fight', '', c.phase === 'catch' ? no('It has settled', 'It has settled. This is the moment for an orb.') : null, ''],
        ['orbs', 'Orbs', 'orb', '\u00D7' + nOrb, match ? no('Not in a match', wildOnly) : wildOnly ? no('At the end', wildOnly) : !this.can(c, 'orb') ? no('Not just now', 'You cannot throw an orb just now.') : !nOrb ? no('None left', 'You are out of tether orbs.') : null, 'Throw an orb and hope it holds. The more tired it is, the better.'],
        ['bag', 'Bag', 'bag', '\u00D7' + items, c.itemsLeft === 0 ? no('None left to use', 'No more items this match.') : !this.can(c, 'item') ? no('Not just now', 'No time for the bag just now.') : !items ? no('Nothing useful', 'Nothing in the bag would help here.') : null, 'Use a tonic or a balm. It takes your turn.'],
        ['team', 'Team', 'party', ready + ' fit', !ready ? no('Nobody else fit', 'Nobody else is fit to come on.') : !this.can(c, 'switch') ? (c.actions?.held ? no('Held fast', 'It is held fast. No changes this turn.') : no('Not just now', 'No changes just now.')) : null, 'Bring someone else on. It takes your turn.'],
        ['run', 'Run', 'run', '', !c.canRun || !this.can(c, 'run') ? (match ? no('Not in a match', 'You cannot walk off in the middle of a match.') : no('No way out', 'There is no way out of this one.')) : null, 'Leave it be and slip away.']];
      const row = el('div', 'sheet', '', box); const ask = () => `What will <b>${esc(who)}</b> do?`; const tell = (i) => (cells[i][4] ? esc(cells[i][4][1]) : cells[i][5] || ask()); const els = cells.map(([id, l, ic, sub, shut], i) => { const e = el('button', `cell c-${id}`, `<span class="ce"><kbd>${i < 4 ? keyName('slot' + (i + 1)) : keyName('back')}</kbd><span class="ce-i">${icon(ic)}</span><b>${l}</b><small class="num">${shut ? shut[0] : sub}</small></span>`, row); e.type = 'button'; e.tabIndex = -1; if (shut) e.setAttribute('aria-disabled', 'true'); anim(e, [{ transform: 'translateX(3rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, delay: i * 28, easing: EASE, fill: 'backwards' }); return e; });
      this.note(tell(this.last)); const go = (i) => { this.last = i; const id = cells[i][0]; if (id === 'run') return leave({ act: { type: 'run' } }); leave({ to: id }); };
      const n = nav({ ctx: 'battle', items: els, cols: 5, start: this.last, onMove: (i) => { this.last = i; this.note(tell(i)); }, onPick: go, onBack: () => n.set(4) }); off(() => n.destroy()); for (let k = 0; k < 4; k++) on('slot' + (k + 1), () => { n.set(k, true); els[k].click(); });
      on('orb', () => { n.set(1, true); els[1].click(); }); if (c.canSurge) on('surge', () => { c.surge = true; sfx('ui_ok'); leave({ to: 'fight' }); }); this.foot(box, [[['left', 'right'], 'Choose'], ['interact', 'Confirm'], ...(cells[1][4] ? [] : [['orb', 'Throw an orb']]), ...(c.canSurge ? [['surge', 'Surge']] : [])]);
    });
  }
  foeKnown(c) { const id = c.foe?.id ?? this.foe?.id; const g = G.state?.guide ?? {}; return c.foeKnown ?? this.info.foeKnown ?? !!(id && (this.known ? this.known.has(id) : g.seen?.[id])); }
  foeTypes(c) { return c.foe?.types ?? species(c.foe?.id)?.types ?? this.foe?.types ?? species(this.foe?.id)?.types ?? null; }
  /**
   * One move as a paper ticket. moveCard('bramble_lash' | move, { pp, max, foeTypes, known, key, surge, disabled }) → <button class="tk">
   * Leave foeTypes out (menus) and the ticket shows the move's accuracy instead of a match-up.
   */
  moveCard(move, { pp = null, max = null, foeTypes = null, known = true, key = null, surge = false, disabled = false, match = null } = {}) {
    const base = typeof move === 'string' ? DB.MOVES[move] : DB.MOVES[move?.id] ?? move; const b = base ?? { name: '\u2014', type: 'Plain', kind: 'status', power: 0 }; const m = surge && typeof surge === 'object' ? surge : surge ? DB.surgeFor?.(b.id) ?? (b.kind === 'status' ? b : { ...b, ...DB.SURGE_MOVES[b.type] }) : b; const t = typeTone(m.type), kind = KIND[m.kind] ? m.kind : 'status', aim = m.acc && m.acc <= 100 ? `Aim ${m.acc}%` : 'Never misses'; max ??= b.pp ?? pp;
    const hint = m.kind === 'status' ? ['sup', aim, '\u002B'] : !foeTypes ? ['even', aim, '\u25CE'] : known ? eff(match ?? (m.typeless ? 1 : effect(m.type, foeTypes))) : ['unk', 'New to you', '?'];
    const e = document.createElement('button'); e.type = 'button'; e.tabIndex = -1; e.className = `tk ${surge ? 'sg' : ''}`; e.style.setProperty('--c', t.bg); e.style.setProperty('--t', t.fg); if (disabled) e.setAttribute('aria-disabled', 'true');
    e.innerHTML = `<span class="tk-in">${surge ? KNOT : ''}<span class="tk-band">${TYPE_ICONS[m.type] ?? ''}<b>${esc(m.type)}</b>${key ? `<kbd>${key}</kbd>` : ''}</span><b class="tk-name">${surge && m.name !== b.name ? `<small>${esc(b.name)}</small>` : ''}<span>${esc(m.name)}</span></b><span class="tk-meta k-${kind}">${icon(kind)}<span>${KIND[kind][0]}</span>${m.power ? `<b class="num">${m.power}</b>` : ''}</span><span class="tk-eff ${hint[0]}"><i>${hint[2]}</i>${hint[1]}</span><span class="tk-stub"><span>Goes</span><b class="num ${pp === 0 ? 'zero' : pp != null && max && pp / max <= 0.25 ? 'few' : ''}">${pp ?? max ?? '\u2013'}</b><small class="num">/ ${max ?? '\u2013'}</small></span></span>`; return e;
  }
  vFight(c) {
    return this.mount(c, 'fight', (box, { leave, on, off }) => {
      const legal = !Array.isArray(c.actions) && Array.isArray(c.actions?.moves) && c.actions.moves.length ? c.actions.moves : null; const own = legal ?? (c.f.moves ?? []).map((m, index) => ({ ...m, index, ok: (m.pp ?? 1) > 0 && this.can(c, 'move', index) })); const list = own.some((m) => m.ok !== false) ? own : [{ id: 'last_legs', index: 0, pp: 1, ok: true }]; const ft = this.foeTypes(c), known = this.foeKnown(c); const fan = el('div', 'fan', '', box); let n = null, sb = null;
      const blurb = (i) => { const b = DB.MOVES[list[i]?.id]; const m = c.surge ? list[i]?.surge ?? DB.surgeFor?.(list[i]?.id) ?? DB.SURGE_MOVES[b?.type] ?? b : b; const r = list[i]?.pp === 0 ? 'No goes left for that one.' : m?.blurb; this.note(r ? esc(r) : esc(m?.name ?? '')); };
      const draw = (first) => { const els = list.map((m, i) => { const e = this.moveCard(m, { pp: m.pp, max: m.max ?? DB.MOVES[m.id]?.pp, foeTypes: ft, known, key: keyName('slot' + (i + 1)), surge: c.surge ? m.surge ?? true : false, disabled: m.ok === false, match: c.surge ? null : m.eff }); const k = i - (list.length - 1) / 2; e.style.setProperty('--r', (k * 0.7).toFixed(2) + 'deg'); if (first) anim(e, [{ transform: `translate(${(6 - k * 4).toFixed(1)}rem,7rem) rotate(${k * 9}deg)`, opacity: 0 }, { opacity: 1 }], { duration: 260, delay: i * 30, easing: EASE, fill: 'backwards' }); else anim(e.firstElementChild, [{ transform: 'rotateY(80deg)' }, { transform: 'none' }], { duration: 200, delay: i * 25, easing: 'ease-out', fill: 'backwards' }); return e; }); fan.replaceChildren(...els); return els; };
      const pick = (i) => { this.lastMove = i; const e = fan.children[i]; e?.classList.add('torn'); leave({ act: { type: 'move', index: list[i].index ?? i, surge: !!c.surge } }); };
      n = nav({ ctx: 'battle', items: draw(true), cols: Math.max(2, list.length), start: Math.min(this.lastMove, list.length - 1), onMove: blurb, onPick: pick, onBack: () => leave({ to: 'root' }) }); off(() => n.destroy()); for (let k = 0; k < Math.min(4, list.length); k++) on('slot' + (k + 1), () => { n.set(k, true); fan.children[k].click(); });
      const flip = () => { if (!c.canSurge) return; c.surge = !c.surge; sfx(c.surge ? 'ui_open' : 'ui_back'); sb.classList.toggle('on', c.surge); sb.setAttribute('aria-pressed', c.surge); this.el.classList.toggle('arming', c.surge); const i = n.i; n.refresh(draw(false), i); };
      if (c.canSurge) { sb = el('button', 'surge-btn live', `<span class="sb-glow"></span><span class="sb-stone" style="clip-path:${MENHIR}"><svg viewBox="0 0 48 48" aria-hidden="true"><path pathLength="1" d="M24 25a3 3 0 1 1 4 3 8 8 0 1 1 3-12 14 14 0 1 1-20 1"/></svg></span><b>Surge</b>${kbd('surge')}`, box); sb.type = 'button'; sb.tabIndex = -1; sb.classList.toggle('on', c.surge); sb.onclick = flip; on('surge', flip); this.el.classList.toggle('arming', c.surge); }
      off(() => this.el.classList.remove('arming')); this.foot(box, [[['left', 'right'], 'Choose'], ['interact', 'Play it'], ['back', 'Back'], ...(c.canSurge ? [['surge', 'Surge']] : [])]);
    });
  }
  /** Odds that an orb would hold right now, 0..1, or null when there is nothing to base it on. */
  odds(c, id) {
    const own = c.catchChance?.(id) ?? G.battle?.core?.catchChance?.(id); if (typeof own === 'number') return clamp(own); const s = this.side.foe?.d ?? {}, sp = species(c.foe?.id ?? s.id); if (!sp || !DB.captureChance) return null; const h = +(G.env?.hour ?? G.state?.hour ?? 12), den = c.kind === 'raid' || this.info.arena === 'den'; const best = Math.max(1, ...c.party.map((f) => f.level ?? 1));
    return clamp(DB.captureChance({ catchRate: sp.catchRate, hp: s.hp ?? 1, max: s.max ?? 1, status: s.status, orb: DB.orbValue?.(id, { night: h < 5.5 || h > 20, den }) ?? DB.ITEMS[id]?.value ?? 1, bonus: den ? 3 : 1, levelGap: (s.level ?? 1) - best }));
  }
  vOrbs(c) {
    return this.mount(c, 'orbs', (box, { leave, on, off }) => {
      const list = this.orbs(), tray = el('div', 'tray', '', box); const word = (p) => (p == null ? ['Hard to say', 0] : p > 0.85 ? ['Near certain', 5] : p > 0.6 ? ['Good chance', 4] : p > 0.38 ? ['Fair chance', 3] : p > 0.18 ? ['Long shot', 2] : ['Slim', 1]);
      const els = list.map((it, i) => { const p = this.odds(c, it.id), [w, k] = word(p); const e = el('button', 'orb', `<span class="orb-in"><span class="orb-n num">\u00D7${it.n}</span>${orbArt(it.color)}<b>${esc(it.name)}</b><span class="odds o${k}">${'<i></i>'.repeat(5)}</span><small>${w}${p != null ? `, ${Math.max(1, Math.round(p * 100))}%` : ''}</small></span>`, tray); e.type = 'button'; e.tabIndex = -1; anim(e, [{ transform: 'translateY(4rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, delay: i * 30, easing: EASE, fill: 'backwards' }); return e; });
      if (!els.length) { this.note('You are out of tether orbs.'); wait(700, { raw: true }).then(() => leave({ to: 'root' })); return; } const pick = (i) => { this.lastOrb = list[i].id; leave({ act: { type: 'orb', id: list[i].id } }); }; const start = Math.max(0, list.findIndex((x) => x.id === this.lastOrb));
      const n = nav({ ctx: 'battle', items: els, cols: Math.max(2, els.length), start, onMove: (i) => this.note(esc(list[i].blurb)), onPick: pick, onBack: () => leave({ to: 'root' }) }); off(() => n.destroy()); for (let k = 0; k < Math.min(4, els.length); k++) on('slot' + (k + 1), () => n.set(k)); on('orb', () => els[n.i].click()); this.foot(box, [[['left', 'right'], 'Choose'], ['orb', 'Throw'], ['back', 'Back']]);
    });
  }
  async vBag(c) {
    const it = await this.mount(c, 'bag', (box, { leave, off }) => {
      const list = this.items(); const pan = el('div', 'panel', '<h3>Bag</h3><div class="pan-list"></div>', box); const rows = list.map((x) => { const r = el('button', 'row', `<span class="row-i">${icon(x.kind === 'cure' ? 'guide' : 'heal')}</span><span class="row-t"><b>${esc(x.name)}</b></span><span class="row-r num">\u00D7${x.n}</span>`, pan.lastElementChild); r.type = 'button'; r.tabIndex = -1; return r; }); slide(pan);
      if (!rows.length) { this.note('Nothing in the bag would help here.'); wait(700, { raw: true }).then(() => leave({ to: 'root' })); return; }
      const n = nav({ ctx: 'battle', items: rows, onMove: (i) => this.note(esc(list[i].blurb)), onPick: (i) => leave(list[i]), onBack: () => leave({ to: 'root' }) }); off(() => n.destroy()); this.foot(box, [[['up', 'down'], 'Choose'], ['interact', 'Use'], ['back', 'Back']]);
    });
    if (!it || it.to) return it; const r = await this.vTeam(c, { item: it }); return r?.to ? { to: 'bag' } : r;
  }
  useful(it, f) { if (it.revive) return f.hp <= 0 ? '' : 'Not fainted'; if (f.hp <= 0) return 'Fainted'; if (it.pp) return (f.moves ?? []).some((m) => m.pp < (DB.MOVES[m.id]?.pp ?? 0)) ? '' : 'Every move is fresh'; if (it.kind === 'cure') return f.status ? '' : 'Nothing to cure'; return f.hp < maxHp(f) ? '' : 'Already fit'; }
  vTeam(c, { item = null, forced = false, title = null } = {}) {
    return this.mount(c, 'team', (box, { leave, off }) => {
      const P = c.party.slice(0, 6); const pan = el('div', 'panel wide', `<h3>${esc(title ?? (item ? `Use ${item.name} on` : 'Team sheet'))}</h3><div class="squad"></div>`, box); slide(pan); const here = (f) => f === c.f || (f.uid && f.uid === c.f?.uid);
      const why = P.map((f, i) => (item ? this.useful(item, f) : f.hp <= 0 ? 'Fainted' : here(f) ? 'On the pitch' : !this.can(c, 'switch', i) && !forced ? 'Cannot come on' : '')); const els = P.map((f, i) => { const v = f.hp / maxHp(f); const e = el('button', 'row mate', `<span class="mt-f"></span><span class="mt-m"><span class="mt-t"><b>${esc(nameOf(f))}</b><span class="num"><small>Lv</small> ${f.level ?? ''}</span></span>${hpBar(v)}<span class="mt-l">${f.status ? statusTag(f.status) : (species(f.id)?.types ?? []).map(typeChip).join('')}<span class="num">${num(f.hp)} / ${num(maxHp(f))}</span></span></span>`, pan.lastElementChild); e.type = 'button'; e.tabIndex = -1; if (why[i]) e.setAttribute('aria-disabled', 'true'); if (f.hp <= 0) e.classList.add('out'); if (here(f)) e.classList.add('here'); e.querySelector('.mt-f').appendChild(portrait(f.id, { gilded: f.gilded, size: 56, crop: 'face' })); return e; });
      const start = Math.max(0, why.findIndex((w) => !w)); const n = nav({ ctx: 'battle', items: els, cols: 2, start, onMove: (i) => this.note(why[i] ? `<b>${esc(nameOf(P[i]))}</b>: ${why[i].toLowerCase()}.` : item ? esc(item.blurb) : `Bring on <b>${esc(nameOf(P[i]))}</b>?`), onPick: (i) => leave({ act: item ? { type: 'item', id: item.id, target: i } : { type: 'switch', index: i } }), onBack: forced ? null : () => leave({ to: 'root' }) }); off(() => n.destroy()); this.foot(box, [[['up', 'down', 'left', 'right'], 'Choose'], ['interact', item ? 'Use' : 'Bring on'], ...(forced ? [] : [['back', 'Back']])]);
    });
  }
  /** Extra: the same team panel on its own, for replacing a fainted fellkin. → index, or -1 if cancelled. */
  async pickTeam({ title = 'Who comes on?', forced = true, f = null, party = null } = {}) { const c = this.c = { f, party: party ?? G.state?.party ?? [], kind: this.info.kind, actions: null }; this.finishMessage(); this.cancel?.(); this.cancel = () => c.leave?.(null); const r = await this.vTeam(c, { forced, title }); this.cancel = null; this.el.dataset.view = 'watch'; this.cmdEl.innerHTML = ''; this.hideMessage(); return r?.act?.index ?? -1; }

  /* ── popups ── */
  /** popup(worldPos, 42, 'strong') kinds: hit strong weak crit heal miss none stat status info. The anchor follows the camera. */
  popup(pos, text, kind = 'hit') {
    if (!pos) return; const label = { strong: 'Strong', weak: 'Weak', crit: 'Full force', none: 'No effect', miss: '' }[kind]; const isNum = typeof text === 'number' || /^[-+]?\d+$/.test(String(text)); if (isNum && kind === 'heal' && !String(text).startsWith('+')) text = '+' + text;
    const e = el('div', `pop p-${kind} ${isNum ? 'n' : 'w'}`, `<span class="pp"><b class="num">${esc(text)}</b>${label && String(text) !== label ? `<small>${label}</small>` : ''}</span>`, this.popEl); const p = { e, x: pos.x, y: pos.y, z: pos.z, t: 0, life: isNum ? 1.05 : 1.35, h: isNum ? (label ? 5.4 : 3.4) : 2.1, up: this.pops.reduce((a, q) => (Math.hypot(q.x - pos.x, q.z - pos.z) < 0.8 && q.t < 0.8 ? Math.max(a, q.up + q.h) : a), 0) }; this.pops.push(p); this.placePop(p);
    const big = kind === 'crit' || kind === 'strong'; anim(e.firstElementChild, isNum ? [{ transform: `scale(${big ? 2.1 : 1.5})`, opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: 0.13 }, { transform: 'scale(1)', offset: 0.22 }, { transform: 'translateY(-.375rem)', opacity: 1, offset: 0.72 }, { transform: 'translateY(-2.25rem)', opacity: 0 }] : [{ transform: 'translateX(-1.25rem)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.14 }, { transform: 'none', opacity: 1, offset: 0.8 }, { transform: 'translateX(1rem)', opacity: 0 }], { duration: p.life * 1000, easing: 'ease-out', fill: 'forwards' });
  }
  placePop(p) { const E = G.engine; if (!E?.camera) return; V.set(p.x, p.y, p.z).project(E.camera); const off = V.z > 1; const x = clamp((V.x * 0.5 + 0.5) * E.width, E.width * 0.07, E.width * 0.93), y = clamp((-V.y * 0.5 + 0.5) * E.height, E.height * 0.14, E.height * 0.86); p.e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translateY(${-p.up}rem)`; p.e.style.visibility = off ? 'hidden' : 'visible'; }

  update(dt, raw) {
    for (let i = this.pops.length - 1; i >= 0; i--) { const p = this.pops[i]; p.t += raw; if (p.t > p.life) { p.e.remove(); this.pops.splice(i, 1); } else this.placePop(p); }
    const j = this.job; if (!j || this.el.classList.contains('quiet')) return; const step = raw * Math.max(1, G.engine?.timeScale ?? 1); j.age += step; const held = j.age > 0.3 && (G.input.isHeld('interact') || G.input.isHeld('jump')); this.typer.update(step, held ? 3 : 1); if (!this.typer.done) return;
    if (j.w === true) { this.next.classList.add('on'); return; } if (j.w === false) return this.finishMessage(); j.held += step * 1000 * (held ? 3 : 1); if (j.held >= (typeof j.w === 'number' ? j.w : 520)) this.finishMessage();
  }

  /* ── big cards ── */
  /** Pre-match card. Skippable; resolves when it has cleared the screen. Accepts a trainer record or id. */
  async versus(trainer) {
    const t = typeof trainer === 'string' ? DB.TRAINERS[trainer] ?? { name: trainer } : trainer ?? {}; const pl = G.state?.player ?? {}; const crew = (n, k) => `<div class="vs-team">${Array.from({ length: Math.min(6, n) }, () => '<i></i>').join('')}<span>${n} ${k}</span></div>`; const mine = (G.state?.party ?? []).filter((f) => f.hp > 0).length, theirs = t.team?.length ?? 0;
    const e = el('div', 'vs', `<div class="vs-l"><div class="vs-pic"></div></div><div class="vs-r"><div class="vs-pic"></div></div><svg class="vs-hare" viewBox="-10 -10 620 310" aria-hidden="true">${HARE.map((d) => `<path d="${d}"/>`).join('')}</svg><div class="vs-n l"><small>${pl.crests?.length || G.state?.crests?.length ? 'Cup contender' : 'Warden'}</small><h1>${esc(pl.name ?? 'You')}</h1>${mine ? crew(mine, 'fit to play') : ''}</div><div class="vs-mid"><span>versus</span></div><div class="vs-n r"><small>${esc(t.title ?? 'Challenger')}</small><h1>${esc(t.name ?? 'Challenger')}</h1>${theirs ? crew(theirs, 'on the sheet') : ''}</div>`, this.ui.root);
    const [L, R] = e.querySelectorAll('.vs-pic'); const faces = [[L, pl.look ?? 'wren'], [R, t.model]].map(([b, id]) => { if (!id) return null; const c = portrait(id, { kind: 'human', crop: 'bust', size: 400 }); b.appendChild(c); return c.ready.then(() => { if (c.missing) c.remove(); }); }); await Promise.race([Promise.all(faces), new Promise((r) => setTimeout(r, 900))]);
    sfx('whistle'); G.audio?.crowd?.(0.7); e.classList.add('go'); const pop = G.input.push('battle'); let skip; const done = new Promise((r) => { skip = r; }); const offs = ['interact', 'jump', 'click', 'back'].map((a) => G.input.on('battle', a, (rep) => !rep && skip())); const tm = setTimeout(() => skip(), 2700); await done; clearTimeout(tm); offs.forEach((f) => f()); pop(); e.classList.add('out'); await new Promise((r) => setTimeout(r, 300)); e.remove();
  }
  /**
   * Full-time card. results({ outcome:'win'|'lose'|'run'|'caught', title, sub, caught:fellkin, xp:[{ f|index, amount, from, to, level, levels }], money, items:{id:n}|[{id,n}], crest }) → Promise once dismissed.
   */
  async results(r = {}) {
    if (typeof r === 'string') r = { outcome: r, ...(arguments[1] ?? {}) }; const o = r.outcome ?? 'win'; const T = { win: ['Full time', 'That\u2019s the match.'], lose: ['Beaten today', 'Dust off. There is always next week.'], caught: ['New signing', ''], run: ['Match abandoned', 'Nobody saw. Probably.'] }[o] ?? ['Full time', '']; const cf = r.caught && typeof r.caught === 'object' ? r.caught : null; const items = Array.isArray(r.items) ? r.items.map((x) => (typeof x === 'string' ? { id: x, n: 1 } : { id: x.id, n: x.n ?? x.count ?? 1 })) : Object.entries(r.items ?? {}).map(([id, n]) => ({ id, n }));
    const xp = (Array.isArray(r.xp) ? r.xp : []).map((x) => ({ ...x, f: x.f ?? G.state?.party?.[x.index] })).filter((x) => x.f); const e = el('div', 'rs', `<div class="rs-card ${o}"><div class="rs-head"><h1>${esc(r.title ?? T[0])}</h1><p>${esc(r.sub ?? (cf ? `${nameOf(cf)} joins the squad at level ${cf.level}.` : T[1]))}</p></div><div class="rs-body"></div><div class="rs-foot">${hints([['interact', 'Carry on']])}</div></div>`, this.ui.root); const body = e.querySelector('.rs-body');
    if (cf) { const b = el('div', 'rs-new', `<span class="rs-pic"></span><span><b class="hd">${esc(nameOf(cf))}</b><span class="rs-ty">${(species(cf.id)?.types ?? []).map(typeChip).join('')}</span><small>${esc(species(cf.id)?.habitat ?? '')}</small></span>`, body); b.firstElementChild.appendChild(portrait(cf.id, { gilded: cf.gilded, size: 132 })); }
    if (xp.length) { const g = el('div', 'rs-xp', '', body); xp.slice(0, 6).forEach((x, i) => { const up = (x.levels?.length ?? 0) || (x.level && x.oldLevel && x.level > x.oldLevel); const row = el('div', 'rs-row', `<span class="mt-f"></span><b>${esc(nameOf(x.f))}${up ? '<em>Level up</em>' : ''}</b><span class="num rs-lv"><small>Lv</small> ${x.f.level}</span><i class="xpb"><u></u></i><span class="num rs-am">+${num(x.amount ?? 0)} XP</span>`, g); row.firstElementChild.appendChild(portrait(x.f.id, { gilded: x.f.gilded, size: 44, crop: 'face' })); count(row.querySelector('.rs-am'), 0, x.amount ?? 0, (v) => `+${num(v)} XP`, 760); const pct = (v) => (v == null ? null : typeof v === 'object' ? v.pct : v <= 1 ? v : null); const a = pct(x.from) ?? 0, b = pct(x.to) ?? 1; anim(row.querySelector('u'), [{ transform: `scaleX(${up ? 0 : a})` }, { transform: `scaleX(${b})` }], { duration: 620, delay: 260 + i * 80, easing: 'ease-out', fill: 'both' }); }); }
    if (r.money || items.length || r.crest) { const g = el('div', 'rs-loot', '', body); if (r.crest) el('span', 'loot crest', `${icon('crest')}<b>${esc(DB.ITEMS[r.crest + '_crest']?.name ?? r.crest)}</b>`, g); if (r.money) count(el('span', 'loot', `${icon('coin')}<b class="num"></b>`, g).lastElementChild, 0, r.money, num, 760); for (const it of items) el('span', 'loot', `${icon(DB.ITEMS[it.id]?.kind === 'orb' ? 'orb' : 'bag')}<b>${esc(DB.ITEMS[it.id]?.name ?? it.id)}</b><span class="num">\u00D7${it.n}</span>`, g); }
    if (!body.children.length) body.remove(); this.finishMessage(); this.hideMessage(); this.quiet(true); /* the broadcast stays down until the next begin() */ const card = e.firstElementChild; anim(card, [{ transform: 'translateX(-5rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: EASE }); const pop = G.input.push('battle'); await new Promise((r2) => setTimeout(r2, 240));
    await new Promise((done) => { const offs = ['interact', 'jump', 'click', 'back', 'menu'].map((a) => G.input.on('battle', a, (rep) => { if (!rep) { offs.forEach((f) => f()); done(); } })); e.classList.add('live'); e.onclick = () => { offs.forEach((f) => f()); done(); }; }); sfx('ui_ok'); pop(); await anim(card, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(5rem)', opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}); e.remove();
  }
}
const slide = (e) => anim(e, [{ transform: 'translateX(4rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: EASE });
