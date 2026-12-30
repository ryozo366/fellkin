// The bag: shelves by category, hand-drawn item art, and the one place that knows what using an item outside battle does.
import { G } from '../core/game.js';
import { DB, el, esc, icon, sfx, slideIn, STATS } from './kit.js';
import { Layer } from './menus.js';
import { evolveFlow, pickLayer } from './party.js';
import './bag.css';
const SHELVES = [['orb', 'Orbs', 'orb', ['orb']], ['heal', 'Remedies', 'heal', ['heal', 'cure']], ['xp', 'Sweets', 'star', ['xp']], ['treat', 'Treats', 'party', ['treat']], ['key', 'Key items', 'lock', ['key']]];
const EMPTY = { orb: ['No orbs left', 'Provisions in Brasswick keeps them behind the counter.'], heal: ['Nothing for bumps and bruises', 'Tonics and balms are sold at Provisions. Any Wayside will patch you up for free.'], xp: ['No sweets', 'Raids in the barrow dens are the best place to earn them.'], treat: ['No treats', 'Oatcakes cost next to nothing at Provisions.'], key: ['Nothing important yet', 'Things worth keeping turn up as you travel.'] };
const count = (id) => G.state.bag[id] ?? 0;
export function addItem(id, n) { const b = G.state.bag; b[id] = Math.max(0, Math.min(999, (b[id] ?? 0) + n)); if (!b[id]) delete b[id]; G.bus.emit('bag', b); }

/* ── item art: flat inks, two tones and a highlight, 64x64 ── */
const K = '#1E2230';
const art = (d) => `<svg class="art" viewBox="0 0 64 64" fill="none" stroke="${K}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const orb = (m, d, glass = '#FFC760', core = '#FFF1C4') => art(`<path d="M27 9a5 5 0 0 1 10 0" stroke-width="3"/><rect x="25" y="9" width="14" height="6" rx="1.500" fill="${d}"/><circle cx="32" cy="36" r="21" fill="${glass}"/><circle cx="32" cy="37" r="9" fill="${core}" stroke="none"/><path d="M32 15c-9 6-9 36 0 42M32 15c9 6 9 36 0 42" stroke="${m}" stroke-width="4"/><path d="M13 28c8 5 30 5 38 0M13 45c8-5 30-5 38 0" stroke="${m}" stroke-width="4"/><circle cx="32" cy="36" r="21"/><path d="M8 36h7M49 36h7" stroke="${K}" stroke-width="7"/><path d="M8.500 36h6M49.500 36h6" stroke="${m}" stroke-width="3.500"/><path d="M20 24c2-3 5-5 8-6" stroke="#fff" stroke-width="3"/>`);
const bottle = (c, d, h = 0, mark = '') => art(`<rect x="27" y="${10 - h}" width="10" height="7" rx="1.500" fill="#C9985B"/><path d="M27 ${17 - h}h10v7c7 3 10 7 10 13v15a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4V${37}c0-6 3-10 10-13z" fill="#EAF6F2"/><path d="M18.500 36h27v15a3.500 3.500 0 0 1-3.500 3.500H22a3.500 3.500 0 0 1-3.500-3.500z" fill="${c}" stroke="none"/><path d="M36 36h9.500v15a3.500 3.500 0 0 1-3.500 3.500h-6z" fill="${d}" stroke="none"/><path d="M27 ${17 - h}h10v7c7 3 10 7 10 13v15a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4V37c0-6 3-10 10-13z"/><rect x="21" y="40" width="22" height="11" fill="#FBF8F0" stroke-width="2"/>${mark}<path d="M22 33c0-3 2-5 4-6" stroke="#fff" stroke-width="2.600"/>`);
const sweet = (a, b, n) => art(`<path d="M17 32 5 24l2 9-3 7 13-2M47 32l12-8-2 9 3 7-13-2" fill="${b}"/><circle cx="32" cy="33" r="16" fill="${a}"/><path d="${n === 1 ? 'M24 19c6 8 6 20 2 29' : n === 2 ? 'M22 21c5 7 5 18 1 25M36 17c6 9 6 22 2 31' : 'M20 23c4 6 4 14 1 20M29 17c5 9 5 22 1 31M39 19c5 8 5 19 1 28'}" stroke="${b}" stroke-width="5"/><circle cx="32" cy="33" r="16"/><path d="M22 26c1-2 3-4 6-5" stroke="#fff"/>`);
const crest = (c, d, g) => art(`<path d="M32 5l21 8v18c0 14-10 22-21 28C21 53 11 45 11 31V13z" fill="${c}"/><path d="M32 5l21 8v18c0 14-10 22-21 28z" fill="${d}" stroke="none"/><path d="M32 5l21 8v18c0 14-10 22-21 28C21 53 11 45 11 31V13z"/>${g}`);
const ART = {
  orb_copper: () => orb('#C77B45', '#9B5A2E'), orb_silver: () => orb('#C6D0DA', '#8E9BAA', '#FFD98A'), orb_gilt: () => orb('#FFB627', '#C98A0C', '#FFE8B0', '#fff'), orb_dusk: () => orb('#8C74C4', '#4A3A70', '#3D3260', '#B9A2F2'),
  tonic: () => bottle('#6CB87A', '#4E9E5D', 0, '<path d="M32 42v7M28.500 45.500h7" stroke="#33743F"/>'), strong_tonic: () => bottle('#3FA9C4', '#1A8F90', 3, '<path d="M28 42v7M24.500 45.500h7M37 42v7M33.500 45.500h7" stroke="#12696A"/>'), full_tonic: () => bottle('#E0657F', '#B3264A', 5, '<path d="M32 41l1.600 3.200 3.400.5-2.500 2.400.6 3.400-3.100-1.600-3.100 1.600.6-3.400-2.500-2.400 3.400-.5z" fill="#B3264A" stroke="none"/>'), elixir: () => bottle('#D9C3F0', '#A98AD6', 2, '<path d="M32 49v-7M32 45c-3 0-4-2-4-3 3 0 4 1 4 3zM32 47c3 0 4-2 4-3-3 0-4 1-4 3z" stroke="#5B4B7A" stroke-width="1.800"/>'),
  revive_bell: () => art('<path d="M27 6h10v11H27z" fill="#8C5A34"/><path d="M32 16c11 0 14 9 15 20l5 10H12l5-10c1-11 4-20 15-20z" fill="#FFB627"/><path d="M36 17c8 2 10 10 11 19l5 10H40c0-10 0-20-4-29z" fill="#D98E00" stroke="none"/><path d="M32 16c11 0 14 9 15 20l5 10H12l5-10c1-11 4-20 15-20z"/><circle cx="32" cy="51" r="5" fill="#8C5A34"/><path d="M23 26c1-2 2-4 4-5" stroke="#fff"/>'),
  balm: () => art('<path d="M10 28h44v18c0 5-9 9-22 9s-22-4-22-9z" fill="#6CB87A"/><path d="M36 54c11-1 18-4 18-8V30H40c0 9-1 17-4 24z" fill="#4E9E5D" stroke="none"/><path d="M10 28h44v18c0 5-9 9-22 9s-22-4-22-9z"/><ellipse cx="32" cy="27" rx="22" ry="9" fill="#FBF8F0"/><path d="M24 29c1-6 7-8 15-7-1 6-7 9-15 7zM24 29l9-4" fill="#A6D65A" stroke-width="2"/>'),
  xp_s: () => sweet('#FFD98A', '#E0861A', 1), xp_m: () => sweet('#D99A5B', '#8C5A34', 2), xp_l: () => sweet('#FBF8F0', '#1E2230', 3),
  oatcake: () => art('<circle cx="32" cy="34" r="21" fill="#E3B877"/><path d="M40 15c10 5 14 18 8 29-4 7-10 10-16 11 9-9 12-25 8-40z" fill="#C9985B" stroke="none"/><circle cx="32" cy="34" r="21"/><path d="M24 26h.1M35 23h.1M29 35h.1M40 34h.1M23 43h.1M35 45h.1" stroke="#8C5A34" stroke-width="4.500"/>'),
  honeycomb: () => art('<path d="M20 8h14l7 12-7 12H20l-7-12z" fill="#FFC74A"/><path d="M34 32h14l7 12-7 12H34l-7-12z" fill="#F2A51E"/><path d="M41 20l7 12M13 36h14l7 12" stroke="none"/><path d="M9 32h11l7 12-6 10H10l-6-10z" fill="#FFD98A"/><path d="M34 22c0 5 5 5 5 10s-5 5-5 0" fill="#D98E00" stroke-width="2"/><path d="M20 13h7" stroke="#fff"/>'),
  field_guide: () => art('<path d="M12 10h36a4 4 0 0 1 4 4v40H16a4 4 0 0 1-4-4z" fill="#1A8F90"/><path d="M12 50a4 4 0 0 1 4-4h36v8H16a4 4 0 0 1-4-4z" fill="#FBF8F0"/><path d="M20 10v36" /><path d="M29 27a7 7 0 1 1 7 7 10 10 0 0 1-9-9" stroke="#FFD98A" stroke-width="3"/>'),
  tether_kit: () => art('<path d="M8 24h48v28H8z" fill="#8C5A34"/><path d="M8 24l6-12h36l6 12z" fill="#C9985B"/><path d="M27 24v10h10V24" fill="#FFB627"/><path d="M14 42h36" stroke-width="2"/>'),
  surge_band: () => art('<ellipse cx="32" cy="34" rx="23" ry="17" fill="#FBF8F0"/><ellipse cx="32" cy="30" rx="16" ry="9.500" fill="#465070"/><path d="M13 42c5 6 11 9 19 9s14-3 19-9" stroke="#FFB627" stroke-width="4"/><path d="M29 45a3 3 0 1 1 3 3" stroke-width="2.400"/>'),
  bike: () => art('<circle cx="16" cy="43" r="11" fill="#ECE6D6"/><circle cx="48" cy="43" r="11" fill="#ECE6D6"/><path d="M16 43l9-19h16l7 19M25 24l7 19H16M41 24 32 43" stroke="#B3264A" stroke-width="4"/><path d="M21 21h9M41 24l-3-9h8" stroke-width="3.600"/>'),
  raft_kit: () => art('<path d="M6 40c6 5 10-3 16 2s10-3 16 2 10-3 20 0v12H6z" fill="#2F8FE0" stroke="none"/><rect x="8" y="26" width="48" height="13" rx="6.500" fill="#F2B705"/><path d="M20 26v13M32 26v13M44 26v13" stroke-width="4"/><path d="M6 46c6 5 10-3 16 2s10-3 16 2 10-3 20 0" stroke="#FBF8F0"/>'),
  moss_crest: () => crest('#6CB85A', '#4A9A39', '<path d="M32 46V26M32 34c-8 0-11-5-11-11 8 0 11 4 11 11zM32 30c6 0 10-4 10-10-7 0-10 4-10 10z" fill="#FBF8F0" stroke-width="2.200"/>'), gale_crest: () => crest('#5FA9EA', '#2F73C4', '<path d="M17 28h20a5 5 0 1 0-5-5M17 36h27a5 5 0 1 1-5 5M21 44h12" stroke="#FBF8F0" stroke-width="4"/>'),
};
export const itemArt = (id) => (ART[id] ?? ART[DB.ITEMS[id]?.kind === 'orb' ? 'orb_copper' : DB.ITEMS[id]?.kind === 'xp' ? 'xp_s' : DB.ITEMS[id]?.kind === 'key' ? 'tether_kit' : 'tonic'])();
export const itemPlate = (id, extra = '') => { const it = DB.ITEMS[id]; return `<div class="plate item-plate">${itemArt(id)}<div><h2>${esc(it.name)}</h2><p>${esc(it.blurb)}</p>${extra}</div></div>`; };

/* ── what an item does to a fellkin ── */
/** true, or the reason it would be wasted. */
export function canUse(it, f) {
  if (it.revive) return f.hp <= 0 || 'Only for a fellkin that has fainted.'; if (f.hp <= 0) return 'It has fainted. Ring a Rousing Bell first.';
  if (it.kind === 'xp') return f.level < 100 || 'Already fully grown.'; if (it.kind === 'cure') return !!f.status || 'Nothing to cure.'; if (it.kind === 'treat') return true;
  if (it.pp) return f.moves.some((v) => v.pp < (DB.MOVES[v.id]?.pp ?? 0)) || 'Every move is fresh already.'; return f.hp < f.stats.hp || 'Already at full health.';
}
export async function useOn(m, id, f) {
  const it = DB.ITEMS[id], who = m.nm(f), ok = canUse(it, f); if (ok !== true) { sfx('ui_error'); m.note(ok, 'bad'); return false; } if (count(id) < 1) return false;
  const from = { level: f.level, stats: { ...f.stats } }; let text, levels;
  if (it.kind === 'treat') { f.bond = Math.min(20, (f.bond ?? 0) + (it.value ?? 1)); text = `${who} loved that.`; } else { const r = m.fk.applyItem(f, it); if (!r.ok) { sfx('ui_error'); m.note(r.text, 'bad'); return false; } ({ text, levels } = r); }
  addItem(id, -1); sfx(it.kind === 'xp' ? 'xp' : 'heal'); m.note(text, 'good'); m.stage.react('cheer'); m.plateFor(f); G.bus.emit('party', G.state.party); if (!levels?.length) return true;
  sfx('level'); G.bus.emit('level', { fellkin: f }); await m.push(levelLayer(m, f, from));
  for (const u of levels) { for (const v of u.learned ?? []) m.note(`${who} learned ${DB.MOVES[v].name}!`, 'good'); for (const v of u.learn ?? []) await teach(m, f, v); }
  if (m.fk.canEvolve(f)) await evolveFlow(m, f); G.bus.emit('party', G.state.party); return true;
}
/** A move it could know now: straight into a free slot, or a choice of what to forget. */
export async function teach(m, f, id) { if (m.fk.knows(f, id) || !DB.MOVES[id]) return; const s = await m.learnMove(f, id); if (s < 0) return; m.fk.teach(f, id, s); m.note(`${m.nm(f)} learned ${DB.MOVES[id].name}!`, 'good'); }
function levelLayer(m, f, from) {
  const L = new Layer(m, 'ask', { modal: true, label: 'Level up' }); const b = el('div', 'askbox lvl', `<h2>${esc(m.nm(f))} is now level ${f.level}</h2><div class="lvl-g">${STATS.map(([k, t]) => `<div><span>${t}</span><b class="num">${f.stats[k]}</b><em class="num">+${f.stats[k] - from.stats[k]}</em></div>`).join('')}</div><div class="askrow"></div>`, L.el); L.f(el('button', 'cta', '<span>Smashing</span>', b.querySelector('.askrow')), { pick: () => L.close() }); L.hints = [['ok', 'Carry on']]; L.enter = () => slideIn(b, 30, 180); return L;
}

/* ── list rows shared by the bag, the shop and the item picker ── */
export const itemRow = (id, right) => `${itemArt(id)}<span class="it-n hd">${esc(DB.ITEMS[id]?.name ?? id)}</span>${right ?? `<span class="it-c num">× ${count(id)}</span>`}`;
/** Category strip: click to change, or left/right from anywhere in the list. */
export function shelfTabs(L, defs, onSet) {
  const box = el('div', 'shelves'); box.dataset.zone = 'cats'; let k = 0; const tabs = defs.map(([, name, ic], i) => L.f(el('button', 'shelf', `${icon(ic)}<span>${name}</span>`, box), { pick: () => set(i, true) }));
  const set = (i, user) => { k = i; tabs.forEach((t, j) => t.classList.toggle('sel', j === i)); onSet(defs[i][0], user); };
  return { box, set, get i() { return k; }, step(d) { if (k + d < 0 || k + d >= defs.length) return false; sfx('ui_move'); set(k + d, true); return true; } };
}
export function bagPage(m, L) {
  const page = el('div', 'bag'); let shelf = 'orb'; const list = el('div', 'it-list scroll'); const lead = G.state.party[0];
  const tabs = shelfTabs(L, SHELVES, (k, user) => { shelf = k; paint(); if (user) { L.zones.page = null; const f = list.querySelector('[data-f]'); f ? L.focus(f, { quiet: true }) : L.focus(tabs.box.children[tabs.i], { quiet: true }); } }); page.append(tabs.box, list);
  const all = (k) => Object.values(DB.ITEMS).filter((i) => SHELVES.find((s) => s[0] === k)[3].includes(i.kind) && count(i.id) > 0);
  function paint(keep) {
    list.textContent = ''; const a = all(shelf); if (!a.length) { const [t, p] = EMPTY[shelf]; L.zones.page = null; el('div', 'blank', `${icon('bag')}<h2>${t}</h2><p>${p}</p>`, list); if (lead) m.plateFor(lead); return; }
    a.forEach((it) => { const r = L.f(el('button', 'slab it', itemRow(it.id, it.kind === 'key' ? '' : undefined), list), { focus: () => m.plate(itemPlate(it.id)), pick: () => use(it) }); r.dataset.id = it.id; if (it.id === keep) L.focus(r, { quiet: true }); }); if (keep && !L.cur?.isConnected) L.focus(list.querySelector('[data-f]'), { quiet: true });
  }
  async function use(it) {
    if (it.kind === 'orb') { sfx('ui_error'); return m.note('Orbs are for throwing. Save it for a wild fellkin.'); } if (it.id === 'field_guide') return L.setTab('guide', true); if (it.kind === 'key') return m.note(it.id === 'bike' ? 'Press B outdoors to hop on.' : it.id === 'raft_kit' ? 'Clipped on. Ride your bike straight into the water.' : it.id === 'surge_band' ? 'It only hums where the chalk can hear a crowd.' : 'Best kept safe.');
    if (!G.state.party.length) return m.note('There is nobody to give it to yet.', 'bad');
    const i = await m.push(pickLayer(m, { title: it.kind === 'treat' ? `Give ${it.name} to` : `Use ${it.name} on`, text: `You have ${count(it.id)}.`, filter: (f) => canUse(it, f) })); if (i < 0) return; const f = G.state.party[i]; m.stage.show({ id: f.id, gilded: f.gilded }); await useOn(m, it.id, f); paint(it.id);
  }
  return {
    title: 'Bag', el: page, edge: 860, sub: () => { const n = Object.values(G.state.bag).reduce((a, b) => a + b, 0); return n ? `${n.toLocaleString('en-GB')} thing${n === 1 ? '' : 's'}, neatly packed.` : 'Light as a feather.'; },
    show() { if (lead) m.stage.show({ id: lead.id, gilded: lead.gilded }); else m.stage.show(null); m.plate(null); if (lead) m.plateFor(lead); tabs.set(Math.max(0, SHELVES.findIndex((s) => all(s[0]).length))); }, wake: () => paint(L.cur?.dataset?.id), first: () => list.querySelector('[data-f]') ?? tabs.box.children[tabs.i],
    onKey(a) { const z = L.zone(L.cur); if (z === 'rail') return false; if (a === 'right') { tabs.step(1); return true; } if (a === 'left') return tabs.step(-1); if (z === 'cats' && (a === 'up' || a === 'down')) { L.focus(list.querySelector('[data-f]')); return true; } return false; },
    hints: () => [['ok', shelf === 'treat' ? 'Give' : shelf === 'orb' || shelf === 'key' ? 'Look at' : 'Use'], ['right', 'Next shelf'], ['back', 'Back'], ['menu', 'Close']],
  };
}
/** Pick something useful for one fellkin → Promise id | null. */
export function itemPicker(m, f) {
  const L = new Layer(m, 'items', { cancel: null, label: 'Use an item' }); L.el.innerHTML = `<div class="fkm-head bare"><div class="head-l"><h1>Something for ${esc(m.nm(f))}?</h1><p>${f.hp}/${f.stats.hp} HP, level ${f.level}.</p></div></div>`; const list = el('div', 'it-list scroll bare', '', L.el);
  const a = Object.values(DB.ITEMS).filter((i) => ['heal', 'cure', 'xp', 'treat'].includes(i.kind) && count(i.id) > 0).sort((x, y) => (canUse(y, f) === true) - (canUse(x, f) === true));
  if (!a.length) el('div', 'blank', `${icon('bag')}<h2>Nothing that would help</h2><p>Tonics, balms and sweets are sold at Provisions. Any Wayside will patch you up for free.</p>`, list);
  for (const it of a) { const w = canUse(it, f); L.f(el('button', 'slab it', itemRow(it.id), list), { focus: () => m.plate(itemPlate(it.id)), pick: () => L.close(it.id), off: w === true ? false : w }); } L.hints = a.length ? [['ok', 'Use'], ['back', 'Back']] : [['back', 'Back']]; L.leave = () => m.plateFor(f); return m.push(L);
}
