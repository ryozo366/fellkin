// Shared DOM helpers for every screen. Import './tokens.css' happens here once.
import './tokens.css';
import { G } from '../core/game.js';
import { BINDINGS } from '../core/input.js';
import { TYPE_COLORS } from '../data/types.js';
import { SERVICE } from '../world/services.js';
export { portrait } from './portrait.js';
export const root = () => document.getElementById('ui');
const still = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }, SLIDES = ['transform', 'translate', 'rotate', 'scale', 'clipPath', 'height', 'marginBottom', 'filter'];
/** True when the player's system asks for less movement. */
export const calm = () => still.matches;
/** Every script-driven animation goes through here. With less movement asked for, things fade where they stand, and whatever would hold its last frame holds it from the start. */
export function anim(e, frames, o) {
  if (calm()) { const end = frames[frames.length - 1], hold = /forwards|both/.test(o?.fill ?? '') && end.opacity !== 0 ? end : {}; frames = frames.map((f) => { const g = { ...f }; for (const k of SLIDES) { delete g[k]; if (k in hold) g[k] = hold[k]; } return g; }); }
  return e.animate(frames, o);
}
/** Runs a number up or down to its new value; a newer count on the same element takes over. */
export function count(e, from, to, fmt = (v) => v.toLocaleString('en-GB'), ms = 420) {
  const id = e.ticks = (e.ticks ?? 0) + 1, t0 = performance.now(); if (from === to || calm()) { e.textContent = fmt(to); return; }
  const step = () => { if (e.ticks !== id) return; const k = Math.min(1, (performance.now() - t0) / ms); e.textContent = fmt(Math.round(from + (to - from) * (1 - (1 - k) ** 3))); if (k < 1 && e.isConnected) requestAnimationFrame(step); else e.textContent = fmt(to); }; e.textContent = fmt(from); requestAnimationFrame(step);
}
/**
 * Layout scale. Everything is authored at 1280x720 with 1rem = 16px; `--u` (and so rem) grows with the window, so use rem
 * (or calc(px * var(--u))) in screen styles and the whole UI scales together.
 */
export const uiScale = () => Math.max(0.7, Math.min(3, Math.min(innerWidth / 1280, innerHeight / 720)));
const fit = () => document.documentElement.style.setProperty('--u', uiScale().toFixed(4));
if (typeof window !== 'undefined') { fit(); addEventListener('resize', fit); }
/** Game data by table (and two pure odds helpers); empty until those modules exist. DB.CREATURES[id], DB.MOVES[id], DB.SURGE_MOVES[type], DB.ITEMS[id], DB.TRAINERS[id]. */
export const DB = { CREATURES: {}, MOVES: {}, SURGE_MOVES: {}, ITEMS: {}, TRAINERS: {}, surgeFor: null, captureChance: null, orbValue: null };
for (const m of Object.values(import.meta.glob(['../data/creatures.js', '../data/moves.js', '../data/items.js', '../data/trainers.js', '../battle/capture.js'], { eager: true }))) for (const k in DB) if (m[k]) DB[k] = m[k];
/** el('div','card ink','<b>hi</b>', parent) */
export function el(tag, cls = '', html = '', parent = null) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== '') e.innerHTML = html; parent?.appendChild(e); return e; }
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const lum = (h) => { const f = (i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(1) + 0.7152 * f(3) + 0.0722 * f(5); };
const mix = (h, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('');
/** Type colour with a readable text colour (contrast 4.5:1): bright types take ink text, the rest are deepened until chalk text reads. */
const tones = new Map();
export function typeTone(t) {
  if (tones.has(t)) return tones.get(t); let bg = TYPE_COLORS[t] ?? '#6A7080', fg = '#FFFFFF'; const L = lum(bg);
  if (L > 0.27) fg = '#1E2230'; else for (let k = 0; k < 12 && 1.05 / (lum(bg) + 0.05) < 4.6; k++) bg = mix(bg, 0.04);
  const o = { bg, fg }; tones.set(t, o); return o;
}
const T = (d) => `<svg class="ti" viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const TYPE_ICONS = {
  Plain: T('<circle cx="8" cy="8" r="4.5"/>'), Ember: T('<path d="M8.600 1c.4 2.800 4.900 4.400 4.900 8.600A5.300 5.300 0 0 1 8 15a5.300 5.300 0 0 1-5.500-5.400C2.500 7.400 3.700 6 4.500 5c.3 1.300.9 2 1.700 2.200C6.500 4.800 7 2.600 8.600 1zM8 13.200c1.300 0 2.100-.9 2.100-2 0-1.300-1.200-1.900-1.700-3.200-1 1-2.500 2-2.500 3.300 0 1.100.8 1.900 2.100 1.900z" fill="currentColor" fill-rule="evenodd" stroke="none"/>'), Tide: T('<path d="M2 7c2-3 4-3 6 0s4 3 6 0M2 12c2-3 4-3 6 0s4 3 6 0"/>'), Leaf: T('<path d="M3 13C2.500 6 7 3 13 3c0 6-3 10.500-10 10z" fill="currentColor"/>'),
  Volt: T('<path d="M9 1.500 4 9h4l-1 5.500L12 7H8z" fill="currentColor"/>'), Frost: T('<path d="M8 2v12M2.800 5l10.400 6M13.200 5 2.800 11"/>'), Earth: T('<path d="M1.500 13 6 5l2.500 4L10 7l4.500 6z" fill="currentColor"/>'), Gale: T('<path d="M2 6h7a2 2 0 1 0-2-2M2 9.500h10a2 2 0 1 1-2 2.200"/>'),
  Shade: T('<path d="M11.500 11A5.500 5.500 0 1 1 9 2.500 4.500 4.500 0 0 0 11.500 11z" fill="currentColor"/>'), Fae: T('<path d="M8 1.500 9.700 6.300 14.500 8 9.700 9.700 8 14.500 6.300 9.700 1.500 8l4.800-1.700z" fill="currentColor"/>'), Brawl: T('<path d="M4 8V5.500a1.500 1.500 0 0 1 3 0 1.500 1.500 0 0 1 3 0 1.500 1.500 0 0 1 3 0V10a4 4 0 0 1-4 4H7a3 3 0 0 1-3-3z" fill="currentColor" stroke-width="1"/>'), Iron: T('<path d="M5 2.500h6L14 8l-3 5.500H5L2 8z"/><circle cx="8" cy="8" r="1.500"/>'),
};
export const typeChip = (t) => { const c = typeTone(t); return `<span class="chip" style="--c:${c.bg};--t:${c.fg}"><span>${TYPE_ICONS[t] ?? ''}${esc(t)}</span></span>`; };
const KEY_NAMES = { Escape: 'Esc', ShiftLeft: 'Shift', ShiftRight: 'Shift', ArrowLeft: '\u2190', ArrowRight: '\u2192', ArrowUp: '\u2191', ArrowDown: '\u2193' };
/** Printed name of the first key bound to an action, straight from core/input.js so hints can never drift. */
export const keyName = (action, n = 0) => { const k = BINDINGS[action]?.[n] ?? action; return KEY_NAMES[k] ?? k.replace(/^(Key|Digit)/, ''); };
export const kbd = (action, n) => `<kbd>${keyName(action, n)}</kbd>`;
/** hints([['interact','Choose'],['back','Back'],[['left','right'],'Turn']]) → key hint line. */
export const hints = (list) => `<div class="hint">${list.map(([a, t]) => `<span>${(Array.isArray(a) ? a : [a]).map((x) => kbd(x)).join('')} ${esc(t)}</span>`).join('')}</div>`;
/** card('<b>hi</b>', { tone:'ink'|'gold', flip, cut:px, cls }, parent) */
export function card(html = '', { tone = '', flip = false, cut = null, cls = '' } = {}, parent = null) { const e = el('div', `card ${tone} ${flip ? 'flip' : ''} ${cls}`.replace(/\s+/g, ' ').trim(), html, parent); if (cut != null) e.style.setProperty('--cut', `calc(${cut}px * var(--u,1))`); return e; }
/** list({ items:[{label,sub,icon,right,disabled}|string], parent, ctx, start, onPick, onBack, onMove }) → { el, rows, nav, destroy } */
export function list({ items, parent = null, ctx = 'menu', start = 0, onPick, onBack, onMove, cls = '' }) {
  const box = el('div', `list ${cls}`.trim(), '', parent); box.setAttribute('role', 'listbox');
  const rows = items.map((it) => { const o = typeof it === 'string' ? { label: it } : it; const r = el('button', 'row', `${o.icon ? `<span class="row-i">${icon(o.icon)}</span>` : ''}<span class="row-t"><b>${esc(o.label)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span>${o.right != null ? `<span class="row-r num">${o.right}</span>` : ''}`, box); r.type = 'button'; r.tabIndex = -1; r.setAttribute('role', 'option'); if (o.disabled) r.setAttribute('aria-disabled', 'true'); return r; });
  const n = nav({ ctx, items: rows, start, onPick, onBack, onMove }); return { el: box, rows, nav: n, destroy() { n.destroy(); box.remove(); } };
}
/** Shared names: the same thing is called the same thing on every screen. */
export const STATUS = { burn: ['Burned', '#B8431A'], poison: ['Poisoned', '#7A4BA0'], para: ['Numb', '#8A6400'], sleep: ['Asleep', '#56657A'] };
export const STATS = [['hp', 'HP'], ['atk', 'Attack'], ['def', 'Defence'], ['spa', 'Spirit'], ['spd', 'Resolve'], ['spe', 'Speed']];
export const KIND = { phys: ['Body', 'Attack against Defence'], spec: ['Spirit', 'Spirit against Resolve'], status: ['Support', 'No direct damage'] };
export const hpClass = (v) => (v <= 0.2 ? 'low' : v <= 0.5 ? 'mid' : '');
export const hpBar = (v) => `<div class="bar ${hpClass(v)}" style="--v:${Math.max(0, Math.min(1, v))}"><i></i></div>`;
export function setBar(bar, v) { v = Math.max(0, Math.min(1, v)); bar.style.setProperty('--v', v); bar.classList.toggle('low', v <= 0.2); bar.classList.toggle('mid', v > 0.2 && v <= 0.5); }
const mouse = { x: -1, y: -1 }; if (typeof window !== 'undefined') addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
let mute = false;
/** Interface sound. A fault in the audio system is reported once and never blocks a menu. */
export const sfx = (n, o) => { try { return G.audio?.sfx?.(n, o); } catch (e) { if (!mute) console.error('[sfx]', n, e); mute = true; } };
/**
 * Keyboard + mouse focus for a set of elements. Owns nothing but the `.on` class.
 * nav({ ctx, items:[el], cols=1, start=0, onMove(i), onPick(i), onBack(), wrap=true }) → { i, set(i), refresh(items), destroy() }
 */
export function nav({ ctx = 'menu', items, cols = 1, start = 0, onMove, onPick, onBack, wrap = true }) {
  let list = items, i = -1; const offs = []; const ok = (k) => list[k] && list[k].getAttribute('aria-disabled') !== 'skip';
  const set = (k, quiet) => { if (!list.length) return; k = Math.max(0, Math.min(list.length - 1, k)); if (k === i && list[k]?.classList.contains('on')) return; list[i]?.classList.remove('on'); i = k; list[i].classList.add('on'); list[i].scrollIntoView?.({ block: 'nearest' }); if (!quiet) sfx('ui_move'); onMove?.(i); };
  /** One place along, or one row down a grid: rows wrap within their own column, and a short last row takes its last place. */
  const step = (d) => { const N = list.length; if (!N) return; let k = i; for (let n = 0; n < N; n++) { const at = k; k += d; if (k < 0 || k >= N) { if (!wrap) return; if (Math.abs(d) === 1) k = (k + N) % N; else { const col = ((at % cols) + cols) % cols, last = Math.ceil(N / cols) - 1; k = d > 0 ? (Math.floor(at / cols) < last ? N - 1 : col) : Math.min(N - 1, last * cols + col); } } if (ok(k)) return set(k); } };
  const pick = (k = i) => { const e = list[k]; if (!e) return; if (e.getAttribute('aria-disabled') === 'true') return sfx('ui_error'); sfx('ui_ok'); onPick?.(k); };
  const on = (a, f) => offs.push(G.input.on(ctx, a, f)); const horiz = cols > 1;
  for (const a of ['up', 'camUp']) on(a, () => step(-cols)); for (const a of ['down', 'camDown']) on(a, () => step(cols));
  if (horiz) { for (const a of ['left', 'camLeft']) on(a, () => step(-1)); for (const a of ['right', 'camRight']) on(a, () => step(1)); }
  on('interact', (rep) => !rep && pick()); on('jump', (rep) => !rep && pick()); if (onBack) { on('back', (rep) => { if (!rep) { sfx('ui_back'); onBack(); } }); on('menu', (rep) => { if (!rep) { sfx('ui_back'); onBack(); } }); }
  // a list that opens under a resting mouse must not steal the focus: only real movement counts
  const bind = () => list.forEach((e, k) => { e.classList.add('live'); e.onpointermove = (ev) => { if (ev.clientX === mouse.x && ev.clientY === mouse.y) return; if (ok(k) && !(k === i && e.classList.contains('on'))) set(k); }; e.onclick = (ev) => { ev.stopPropagation(); set(k, true); pick(k); }; });
  bind(); set(start, true);
  return { get i() { return i; }, set, step, refresh(n, k = i) { list = n; i = -1; bind(); if (list.length) set(Math.min(Math.max(0, k), list.length - 1), true); }, destroy() { offs.forEach((f) => f()); list.forEach((e) => { e.onclick = e.onpointermove = null; }); } };
}
/** Slide-in/out along the slant. */
export const slideIn = (e, dx = 40, ms = 220) => anim(e, [{ transform: `translateX(${dx}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
export const slideOut = (e, dx = 40, ms = 160) => anim(e, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${dx}px)`, opacity: 0 }], { duration: ms, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
const P = (d, o = '') => `<svg viewBox="0 0 24 24" width="1.4em" height="1.4em" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${o} aria-hidden="true">${d}</svg>`;
export const ICONS = {
  party: P('<path d="M12 20c-4 0-6-2-6-4.500S9 11 12 11s6 2 6 4.500S16 20 12 20z"/><circle cx="6" cy="9" r="1.800"/><circle cx="10" cy="5.500" r="1.800"/><circle cx="14" cy="5.500" r="1.800"/><circle cx="18" cy="9" r="1.800"/>'),
  bag: P('<path d="M5 9h14l-1 11H6z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>'), guide: P('<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>'),
  map: P('<path d="M9 4 3 6.500V20l6-2.500 6 2.500 6-2.500V4l-6 2.500z"/><path d="M9 4v13.500M15 6.500V20"/>'), save: P('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'),
  settings: P('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'), orb: P('<circle cx="12" cy="13" r="7"/><path d="M9.500 4h5M12 4v2M6 10.500h12M6 15.500h12M12 6v14"/>'),
  heal: P('<path d="M12 5v14M5 12h14"/>'), heart: P(`<path d="${SERVICE.heal.path}" fill="currentColor"/>`), coin: P('<circle cx="12" cy="12" r="9"/><path d="M7.500 15.500 7 9l3 2.500L12 8l2 3.500L17 9l-.5 6.500z"/>'), crest: P('<path d="M12 3l7 2.500V12c0 4.500-3.500 7.500-7 9-3.500-1.500-7-4.500-7-9V5.500z"/>'),
  sun: P('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>'), rain: P('<path d="M7 13a4 4 0 1 1 .8-7.900A5 5 0 0 1 17.500 7 3 3 0 0 1 17 13z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>'),
  snow: P('<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/>'), storm: P('<path d="M7 12a4 4 0 1 1 .8-7.900A5 5 0 0 1 17.500 6 3 3 0 0 1 17 12"/><path d="M13 11l-3 5h4l-3 5"/>'), fog: P('<path d="M4 8h16M6 12h14M4 16h12"/>'), cloud: P('<path d="M7 17a4 4 0 1 1 .8-7.900A5 5 0 0 1 17.500 11 3 3 0 0 1 17 17z"/>'),
  clock: P('<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>'), moon: P('<path d="M18 15A7.500 7.500 0 1 1 9.500 5 6 6 0 0 0 18 15z"/>'), check: P('<path d="M5 13l4.500 4.500L19 7"/>'), lock: P('<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>'),
  star: P('<path d="M12 3.500l2.500 5.500 6 .7-4.400 4 1.200 5.900L12 16.600 6.700 19.600l1.200-5.900-4.400-4 6-.7z"/>'), shield: P('<path d="M12 3l7 2.500V12c0 4.500-3.500 7.500-7 9-3.500-1.500-7-4.500-7-9V5.500zM9 11.500l2.500 2.500 4-4.500"/>'), bike: P('<circle cx="6" cy="16" r="3.500"/><circle cx="18" cy="16" r="3.500"/><path d="M6 16l3.500-7h6L18 16M9.500 9l3 7H6M8 7h3M15.500 9 14.500 6H17"/>'), alert: P('<path d="M12 5v9M12 18.500v.5"/>'), swap: P('<path d="M5 9h13l-3.500-3.500M19 15H6l3.500 3.500"/>'),
  phys: P('<path d="M12 3l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z"/>'), spec: P('<circle cx="12" cy="12" r="3"/><path d="M12 4a8 8 0 0 1 8 8M12 20a8 8 0 0 1-8-8"/>'), status: P('<path d="M5 15l7-7 7 7M5 20l7-7 7 7"/>'), dice: P('<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01"/>'), tree: P('<circle cx="12" cy="9" r="6"/><path d="M12 21v-9M12 15.500l3-2.500"/>'), hill: P('<path d="M2.500 19C6 11 9 8.500 12 8.500S18 11 21.500 19z"/><path d="M7.500 14.500c3-1.700 6-1.700 9 0M12 8.500V3.500l4 1.500-4 1.500"/>'),
  surge: P('<path d="M12 12a2 2 0 1 1 2 2 4 4 0 1 1 2-6.500 6.500 6.500 0 1 1-9-2"/>'), run: P('<path d="M4 12h12M12 7l5 5-5 5M20 5v14"/>'), fight: P('<path d="M5 19 19 5M14 5h5v5M5 5l5 5M14 14l5 5"/>'), whistle: P('<path d="M3 9h12.500l5.500-2.500V11h-3.500a5.800 5.800 0 1 1-11-1"/><circle cx="12" cy="13.500" r="1.500"/><path d="M8 5.500 7 3M12 5.500V3"/>'), pin: P('<path d="M12 21s6-6 6-11a6 6 0 0 0-12 0c0 5 6 11 6 11z"/><circle cx="12" cy="10" r="2"/>'),
};
export const icon = (n) => ICONS[n] ?? ICONS.pin;
