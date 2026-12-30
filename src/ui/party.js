// Party team sheet, fellkin summary, party picker and the learn-a-move comparison.
import { G } from '../core/game.js';
import { TYPES, effect } from '../data/types.js';
import { count, DB, el, esc, hpBar, icon, KIND, setBar, sfx, slideIn, STATS, typeChip } from './kit.js';
import { Layer } from './menus.js';
import { itemPicker, teach, useOn } from './bag.js';
import './party.css';
const PENCIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19zM13.500 6.500l4 4"/></svg>';
const ROW = 86; const n = (v) => Number(v ?? 0).toLocaleString('en-GB');
export const fit = (f) => f.hp > 0;
const kindMark = (k) => `<span class="kind k-${k}">${KIND[k]?.[0] ?? k}</span>`;
/** The strip of facts shared by the summary, learn-move and move lists. */
export function moveFacts(mv) { if (!mv) return ''; return `<dl class="facts"><div><dt>Power</dt><dd class="num">${mv.power || '–'}</dd></div><div><dt>Accuracy</dt><dd class="num">${mv.acc && mv.acc <= 100 ? mv.acc + '%' : 'Always'}</dd></div><div><dt>Goes</dt><dd class="num">${mv.pp}</dd></div><div><dt>Kind</dt><dd title="${KIND[mv.kind]?.[1] ?? ''}">${KIND[mv.kind]?.[0] ?? '–'}</dd></div></dl>`; }
const ready = (m, f) => f.hp > 0 && !!m.fk.canEvolve(f);

/* ── team sheet ── */
function rowHtml(m, f, i) {
  return `<span class="mate-no num">${i + 1}</span><span class="mate-pic"></span><span class="mate-id"><span class="mate-name hd">${esc(m.nm(f))}</span><span class="mate-types">${(DB.CREATURES[f.id]?.types ?? []).map(typeChip).join('')}${ready(m, f) ? `<span class="tag evo">${icon('surge')}Can evolve</span>` : ''}</span></span>
  <span class="mate-lv num"><small>Lv</small>${f.level}</span><span class="mate-hp">${hpBar(f.hp / f.stats.hp)}<span class="mate-hn">${m.status(f)}<span class="num"><b>${f.hp}</b><i>/${f.stats.hp}</i></span></span></span>${i === 0 ? '<span class="armband">Goes in first</span>' : ''}`;
}
function sheet(m, L, o) { // rows for the party page and the picker
  const box = el('div', 'tsheet'), was = new Map(); let rows = [];
  const paint = () => {
    const P = G.state.party, old = L.cur?.dataset?.uid; box.textContent = ''; rows = [];
    for (let i = 0; i < 6; i++) {
      const f = P[i]; const r = el(f ? 'button' : 'div', f ? `mate${f.hp <= 0 ? ' out' : ''}` : 'mate empty', f ? rowHtml(m, f, i) : `<span class="mate-no num">${i + 1}</span><span class="empty-t">Open place</span>`, box); r.style.setProperty('--i', i); if (!f) continue;
      r.dataset.uid = f.uid; r.querySelector('.mate-pic').appendChild(m.thumb(f.id, { gilded: f.gilded, size: 74, crop: 'face' })); rows.push(r); L.f(r, { ...o(f, i, r), f }); r.setAttribute('aria-label', `${m.nm(f)}, level ${f.level}, ${f.hp} of ${f.stats.hp} HP`); if (old && String(f.uid) === old) L.focus(r, { quiet: true });
      const h = was.get(f.uid); if (h != null && h !== f.hp) { const b = r.querySelector('.bar'); setBar(b, h / f.stats.hp); b.offsetWidth; setBar(b, f.hp / f.stats.hp); count(r.querySelector('.mate-hn b'), h, f.hp); } was.set(f.uid, f.hp);   // a tonic is seen to work
    }
  };
  return { box, paint, get rows() { return rows; }, order() { rows.forEach((r) => { const i = G.state.party.indexOf(r.fk.f); r.style.setProperty('--i', i); r.querySelector('.mate-no').textContent = i + 1; r.querySelector('.armband')?.remove(); if (i === 0) el('span', 'armband', 'Goes in first', r); }); } };
}
const look = (m, f) => { m.stage.show({ id: f.id, gilded: f.gilded }); m.plateFor(f); };
export function partyPage(m, L) {
  const P = () => G.state.party; const page = el('div', 'party'); let lift = null, was = null;
  const S = sheet(m, L, (f, i, r) => ({ focus: () => look(m, f), pick: () => (lift ? drop() : actions(f, r)), alt: () => (lift ? drop() : grab(r)) })); page.appendChild(S.box);
  const none = () => { if (P().length) return; S.box.textContent = ''; el('div', 'blank', `${icon('party')}<h2>No fellkin with you yet</h2><p>Professor Penhallow has three waiting on the green in Thistlecombe. Go and say hello.</p>`, S.box); m.stage.show(null); m.plate(null); };
  const repaint = () => { S.paint(); none(); L.header?.(); };
  const grab = (r) => { if (P().length < 2) return m.note('You need two fellkin to change the order.', 'bad'); lift = r; was = [...P()]; r.classList.add('lift'); sfx('pickup'); m.hint(true); };
  const drop = (undo) => { if (!lift) return; if (undo) P().splice(0, 6, ...was); lift.classList.remove('lift', 'drag'); lift.style.top = ''; lift = null; S.order(); sfx(undo ? 'ui_back' : 'ui_ok'); if (!undo) G.bus.emit('party', P()); L.header?.(); m.hint(true); };
  const shift = (to) => { const a = P(), i = a.indexOf(lift.fk.f); to = Math.max(0, Math.min(a.length - 1, to)); if (to === i) return; a.splice(to, 0, a.splice(i, 1)[0]); S.order(); sfx('ui_move'); };
  async function actions(f, r) {
    const evo = ready(m, f); const acts = [evo && { k: 'evo', label: 'Evolve', icon: 'surge', tone: 'gold' }, { k: 'sum', label: 'Summary', icon: 'guide' }, { k: 'item', label: 'Use an item', icon: 'bag' }, P().length > 1 && { k: 'move', label: 'Change order', icon: 'swap' }, P().length > 1 && P()[0] !== f && { k: 'cap', label: 'Send in first', icon: 'crest' }, { k: 'name', label: 'Rename', icon: PENCIL }].filter(Boolean);
    const k = acts[await m.choose(acts, { at: r, title: m.nm(f) })]?.k;
    if (k === 'sum') { const g = await m.push(summaryLayer(m, f)); const t = S.rows.find((x) => x.fk.f === g); if (t) L.focus(t, { quiet: true }); }
    if (k === 'item') { const id = await itemPicker(m, f); if (id) { await useOn(m, id, f); repaint(); } }
    const row = S.rows.find((x) => x.fk.f === f) ?? r;   // the sheet was redrawn when the list closed
    if (k === 'move') grab(row); if (k === 'cap') { lift = row; was = [...P()]; shift(0); drop(); }
    if (k === 'name') { const v = await m.askText({ title: `A name for ${m.nm(f)}`, value: f.nick ?? '', max: 12 }); if (v !== null) { f.nick = v === DB.CREATURES[f.id]?.name ? '' : v; G.bus.emit('party', P()); repaint(); m.plateFor(f); } }
    if (k === 'evo') { await evolveFlow(m, f); repaint(); }
  }
  // drag a card up or down the sheet with the mouse
  let down = null; const z = (e) => (e.clientY - S.box.getBoundingClientRect().top) / m.scale;
  S.box.addEventListener('pointerdown', (e) => { const r = e.target.closest('.mate[data-f]'); if (!r || e.button || lift || m.top !== L) return; down = { r, y: z(e), off: z(e) - P().indexOf(r.fk.f) * ROW, id: e.pointerId }; });
  S.box.addEventListener('pointermove', (e) => { if (!down) return; const y = z(e); if (!m.dragging) { if (Math.abs(y - down.y) < 7 || P().length < 2) return; m.dragging = true; S.box.setPointerCapture(down.id); L.focus(down.r, { mouse: true, quiet: true }); grab(down.r); down.r.classList.add('drag'); } down.r.style.top = Math.max(-20, Math.min(5 * ROW + 20, y - down.off)) / 16 + 'rem'; shift(Math.round((y - down.off) / ROW)); });
  const end = () => { if (!down) return; down = null; if (m.dragging) { m.dragging = false; L.eat = true; setTimeout(() => { L.eat = false; }, 0); drop(); } }; S.box.addEventListener('pointerup', end); S.box.addEventListener('pointercancel', end);
  return {
    title: 'Party', el: page, edge: 860, sub: () => { const a = P(), k = a.filter(fit).length; return !a.length ? 'Nobody on the sheet yet.' : k === a.length ? `${a.length === 1 ? 'One fellkin' : `All ${a.length}`} fit to play.` : `${k} of ${a.length} fit to play.`; },
    show: () => { repaint(); if (P().length) look(m, P()[0]); }, wake: repaint, first: () => S.rows[0], leave: () => drop(true),
    onKey(a) { if (!lift || m.dragging) return m.dragging; if (a === 'up' || a === 'down') { shift(P().indexOf(lift.fk.f) + (a === 'up' ? -1 : 1)); return true; } if (a === 'back' || a === 'menu') { drop(true); return true; } return a === 'left' || a === 'right'; },
    hints: () => (lift ? [['ok', 'Put down'], ['back', 'Undo']] : P().length ? [['ok', 'Choose'], ['alt', 'Reorder'], ['back', 'Back'], ['menu', 'Close']] : [['back', 'Back'], ['menu', 'Close']]),
  };
}
/** G.menus.pickParty({title, filter}) : filter(f, i) → true, false, or a short reason it cannot be chosen. */
export function pickLayer(m, { title = 'Choose a fellkin', text = '', filter = null } = {}) {
  const L = new Layer(m, 'pick', { cancel: -1, label: title }); L.el.innerHTML = `<div class="fkm-head bare"><div class="head-l"><h1>${esc(title)}</h1><p>${esc(text)}</p></div></div>`; const b = el('div', 'fkm-body bare', '', L.el);
  const S = sheet(m, L, (f, i) => { const v = filter ? filter(f, i) : true; return { focus: () => look(m, f), pick: () => L.close(i), off: v === true ? false : typeof v === 'string' ? v : 'Not this one.' }; }); b.appendChild(S.box); S.paint(); if (!G.state.party.length) el('div', 'blank', `${icon('party')}<h2>No fellkin with you</h2><p>There is nobody to choose from.</p>`, S.box);
  L.first = () => S.rows.find((r) => !r.fk.off) ?? S.rows[0]; L.hints = [['ok', 'Choose'], ['back', 'Cancel']]; return L;
}
export async function evolveFlow(m, f) {
  if (!(await m.confirm({ title: `${m.nm(f)} is ready to evolve`, text: 'It will change shape for good, and grow stronger for it. Shall we?', yes: 'Evolve', no: 'Not yet' }))) return false;
  const from = f.id; await m.aside(() => m.evolveScene(f)); let r = null; if (f.id === from) { r = m.fk.evolve(f); if (!r) return false; G.bus.emit('evolved', { fellkin: f, from }); }   // the scene applies the change and offers new moves itself
  G.state.guide.seen[f.id] = G.state.guide.caught[f.id] = 1; G.bus.emit('party', G.state.party); m.stage.show({ id: f.id, gilded: f.gilded }); m.plateFor(f); m.note(`Welcome, ${m.nm(f)}!`, 'good'); for (const id of r?.learn ?? []) await teach(m, f, id); return true;
}

/* ── summary ── */
export function summaryLayer(m, f) {
  const list = G.state.party.includes(f) ? G.state.party : G.state.box.includes(f) ? G.state.box : [f]; const L = new Layer(m, 'summary', { edge: 950, cancel: f, label: 'Summary' }); let held = null;
  const go = (d) => { if (list.length < 2) return; f = L.cancel = list[(list.indexOf(f) + d + list.length) % list.length]; sfx('ui_move'); held = null; draw(); slideIn(L.el.querySelector('.sum-cols'), d * 26, 180); };
  function draw() {
    const s = DB.CREATURES[f.id] ?? { types: [], base: {} }, fk = m.fk; look(m, f); const keep = L.cur?.dataset?.k; L.cur = null;
    const x = fk.xpProgress(f), p = x.pct;
    const top = () => 3 * f.level + 5, /* a full bar: species base 135 */ best = Math.max(...STATS.slice(1).map(([k]) => f.stats[k]));
    const weak = TYPES.filter((t) => effect(t, s.types) > 1), res = TYPES.filter((t) => effect(t, s.types) < 1);
    L.el.innerHTML = `<div class="sum-head"><div><h1>${esc(m.nm(f))}</h1><div class="sum-line">${s.types.map(typeChip).join('')}${m.status(f)}<span>${f.nick && f.nick !== s.name ? esc(s.name) + ' · ' : ''}No. ${String(s.num ?? 0).padStart(2, '0')}</span></div></div>
      <div class="sum-lv"><span class="num big"><small>Level</small> ${f.level}</span><div class="bar xp" style="--v:${p}"><i></i></div><span class="num">${f.level >= 100 ? 'Fully grown' : `${n(x.need - x.into)} XP to Lv ${f.level + 1}`}</span></div><div class="sum-nav"></div></div>
      <div class="sum-cols"><section class="sum-stats"><h3>Stats</h3>${STATS.map(([k, t]) => { const hp = k === 'hp'; return `<div class="stat${!hp && f.stats[k] === best ? ' best' : ''}"><span>${t}</span><b class="num">${hp ? `${f.hp}<i>/${f.stats.hp}</i>` : f.stats[k]}</b>${hp ? hpBar(f.hp / f.stats.hp) : `<div class="bar" style="--v:${Math.min(1, f.stats[k] / top(k)).toFixed(3)}"><i></i></div>`}</div>`; }).join('')}
      <h3>In a match</h3><div class="mu"><span>Hurt by</span><div>${weak.map(typeChip).join('') || '<em>Nothing in particular</em>'}</div></div><div class="mu"><span>Shrugs off</span><div>${res.map(typeChip).join('') || '<em>Nothing in particular</em>'}</div></div></section>
      <section class="sum-moves"><h3>Moves</h3><div class="mv-list"></div><div class="mv-info"></div></section></div><p class="sum-met">${esc(metText(m, f))}</p>`;
    const nav = L.el.querySelector('.sum-nav'); if (list.length > 1) { const mk = (d, g, l) => L.f(el('button', 'arrow', g, nav), { pick: () => go(d), mute: true }).setAttribute('aria-label', l); mk(-1, '‹', 'Previous'); el('span', 'num', `${list.indexOf(f) + 1}/${list.length}`, nav); mk(1, '›', 'Next'); }
    const ml = L.el.querySelector('.mv-list'), info = L.el.querySelector('.mv-info');
    for (let i = 0; i < 4; i++) { const v = f.moves[i], mv = v && DB.MOVES[v.id]; if (!mv) { el('div', 'mv empty', '<span>No move learned</span>', ml); continue; }
      const e = L.f(el('button', `mv${held === i ? ' held' : ''}`, `${typeChip(mv.type)}<span class="mv-n hd">${esc(mv.name)}</span><span class="num mv-pp${v.pp === 0 ? ' dry' : ''}">${v.pp}<i>/${mv.pp}</i></span>`, ml), { focus: () => { info.innerHTML = `${moveFacts(mv)}<p>${esc(mv.blurb ?? '')}</p>`; }, pick: () => { if (held === null) { held = i; draw(); return; } if (held !== i) { [f.moves[held], f.moves[i]] = [f.moves[i], f.moves[held]]; G.bus.emit('party', G.state.party); } held = null; draw(); } }); e.dataset.k = 'm' + i; }
    L.focus(L.el.querySelector(`[data-k="${keep}"]`) ?? L.el.querySelector('.mv[data-f]') ?? L.first(), { quiet: true });
  }
  L.onKey = (a, rep) => { if (a === 'alt' && !rep && list.length > 1) { go(1); return true; } if (a === 'back' && !rep && held !== null) { held = null; sfx('ui_back'); draw(); return true; } return false; };
  L.hints = () => (held !== null ? [['ok', 'Swap with this'], ['back', 'Cancel']] : [['ok', 'Move this up or down the list'], ...(list.length > 1 ? [['alt', 'Next fellkin']] : []), ['back', 'Back']]);
  L.enter = draw; return L;
}
function metText(m, f) { return metLine(m, f) + (f.bond >= 8 ? ' Would follow you anywhere.' : f.bond >= 3 ? ' Rather fond of you.' : ''); }
function metLine(m, f) { const t = f.met; if (!t) return `${m.nm(f)} is glad to be on the team.`; if (typeof t === 'string') return `Met ${/^(at|in|on|near|by) /i.test(t) ? t : 'at ' + t}.`; const w = t.where ?? t.zone ?? t.place, lv = t.level; return `Met${w ? ` ${/^(at|in|on|near|by) /i.test(w) ? w : 'at ' + w}` : ''}${lv ? ` at level ${lv}` : ''}${t.day ? `, day ${t.day}` : ''}.`; }

/* ── learn a move ── */
export function learnLayer(m, f, id) {
  const N = DB.MOVES[id] ?? { name: id, type: 'Plain', kind: 'phys', pp: 0 }; const L = new Layer(m, 'learn', { edge: 950, cancel: -1, label: 'Learn a move' }); look(m, f); const who = m.nm(f);
  L.el.innerHTML = `<div class="fkm-head bare"><div class="head-l"><h1>${esc(who)} can learn ${esc(N.name)}</h1><p>It already knows four moves. Pick one to forget, or keep them all.</p></div></div><div class="lm"><div class="lm-list"></div><div class="lm-vs"></div></div>`; const list = L.el.querySelector('.lm-list'), vs = L.el.querySelector('.lm-vs');
  const val = (mv, k) => (k === 'acc' ? (mv.acc && mv.acc <= 100 ? mv.acc : 101) : mv[k] ?? 0), txt = (mv, k) => (k === 'acc' ? (val(mv, k) > 100 ? 'Always' : mv.acc + '%') : mv[k] || '–');
  const cmp = (o) => { const line = (t, k) => { const a = o ? val(o, k) : null, b = val(N, k), d = o ? Math.sign(b - a) : 0; return `<tr class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}"><td class="num">${o ? txt(o, k) : ''}</td><th>${t}</th><td class="num">${txt(N, k)}${d ? `<b>${d > 0 ? '▲' : '▼'}</b>` : ''}</td></tr>`; };
    vs.innerHTML = `<div class="vs-heads"><div>${o ? `<small>Forget</small>${typeChip(o.type)}<h3>${esc(o.name)}</h3>` : '<small>Forget</small><h3>Nothing</h3>'}</div><div class="new"><small>Learn</small>${typeChip(N.type)}<h3>${esc(N.name)}</h3></div></div><table>${line('Power', 'power')}${line('Accuracy', 'acc')}${line('Goes', 'pp')}<tr><td>${o ? KIND[o.kind]?.[0] : ''}</td><th>Kind</th><td>${KIND[N.kind]?.[0]}</td></tr></table><div class="vs-blurb"><p>${esc(o?.blurb ?? '')}</p><p>${esc(N.blurb ?? '')}</p></div>`; };
  f.moves.forEach((v, i) => { const mv = DB.MOVES[v.id]; if (mv) L.f(el('button', 'mv', `${typeChip(mv.type)}<span class="mv-n hd">${esc(mv.name)}</span>${kindMark(mv.kind)}`, list), { focus: () => cmp(mv), pick: async () => { if (await m.confirm({ title: `Forget ${mv.name}?`, text: `${who} will learn ${N.name} in its place.`, yes: `Learn ${N.name}`, no: 'Wait' })) { sfx('level'); L.close(i); } } }); });
  const quit = async () => { if (await m.confirm({ title: `Give up on ${N.name}?`, text: `${who} keeps its four moves.`, yes: 'Keep them all', no: 'Go back' })) L.close(-1); };
  L.f(el('button', 'mv keep', `<span class="mv-n hd">Keep all four</span>`, list), { focus: () => cmp(null), pick: quit }); L.back = quit; L.hints = [['ok', 'Forget this move'], ['back', 'Keep all four']]; return L;
}
