// Save (a matchday ticket that gets stamped) and Settings (every change applies at once and is remembered).
import { G } from '../core/game.js';
import { BINDINGS } from '../core/input.js';
import { clamp } from '../core/math.js';
import { anim, el, esc, icon, keyName, portrait, sfx } from './kit.js';
import { Layer } from './menus.js';
import { itemArt } from './bag.js';
import { clock } from './map.js';
import './settings.css';
export const played = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`; };

/* ── save ── */
export function savePage(m, L) {
  const page = el('div', 'savep'); const S = G.state; let stamped = false, busy = false; const where = (s) => (s.player.space !== 'overworld' ? 'Indoors' : G.world?.zoneAt?.(s.player.x, s.player.z)?.name) || 'Albarrow';
  const paint = () => {
    page.textContent = ''; const old = G.save.peek?.(); const p = G.player?.pos, here = G.world?.space && G.world.space !== 'overworld' ? 'Indoors' : (p && G.world?.zoneAt?.(p.x, p.z)?.name) || where(S);
    const t = el('div', 'ticket', `<div class="tk-main"><div class="tk-face"></div><div class="tk-id"><span class="tk-k">Warden</span><h2>${esc(S.player.name)}</h2><dl><div><dt>Seat</dt><dd>${esc(here)}</dd></div><div><dt>Season</dt><dd class="num">Day ${S.day ?? 1}, ${clock(G.env?.hour ?? S.hour)}</dd></div><div><dt>On the road</dt><dd class="num">${played(S.playtime)}</dd></div><div><dt>Guide</dt><dd class="num">${Object.keys(S.guide.caught).length} caught</dd></div></dl></div></div>
      <div class="tk-team">${S.party.length ? '' : '<em>No fellkin yet</em>'}</div><div class="tk-stub"><span class="tk-v">Albarrow Cup</span><div class="tk-cr">${['moss', 'gale'].map((c) => `<span class="${S.crests.includes(c) ? '' : 'no'}">${itemArt(c + '_crest')}</span>`).join('')}</div><i class="tk-bar"></i></div>`, page);
    t.querySelector('.tk-face').appendChild(portrait(S.player.look ?? 'wren', { kind: 'human', crop: 'bust', size: 150 })); const tm = t.querySelector('.tk-team'); for (const f of S.party) { const d = el('span', '', '', tm); d.appendChild(m.thumb(f.id, { gilded: f.gilded, size: 58, crop: 'face' })); el('b', 'num', `${f.level}`, d); } if (stamped) el('div', 'tk-stamp', '<span>Saved</span>', t);
    const row = el('div', 'save-row', '', page); L.f(el('button', 'cta', `<span>${stamped ? 'Save again' : old ? 'Save over the last one' : 'Save the game'}</span>`, row), { pick: go, mute: true }); el('p', '', stamped ? 'All safe. Carry on.' : old ? `Last save: day ${old.day ?? 1}, ${played(old.playtime)} played, ${old.party.length} fellkin.` : 'Nothing saved yet. One ticket per browser.', row);
  };
  const go = () => {
    if (busy) return; busy = true; const ok = G.save.write(); if (!ok) { busy = false; sfx('ui_error'); paint(); page.querySelector('.save-row p').innerHTML = '<b class="err">That did not save.</b> The browser is not letting us keep anything. Leave private browsing or free up some space, then try again.'; L.focus(page.querySelector('.cta'), { quiet: true }); return; }
    stamped = true; paint(); L.focus(page.querySelector('.cta'), { quiet: true }); sfx('save'); anim(page.querySelector('.tk-stamp'), [{ scale: 2.2, opacity: 0, rotate: '-2deg' }, { scale: 0.94, opacity: 1, offset: 0.7 }, { scale: 1, opacity: 1 }], { duration: 260, easing: 'ease-in' }); anim(page.querySelector('.ticket'), [{ translate: '0 0' }, { translate: '0 4px', offset: 0.75 }, { translate: '0 0' }], { duration: 340, delay: 60 }); m.stage.react('cheer'); setTimeout(() => { busy = false; }, 500);
  };
  return { title: 'Save', el: page, edge: 868, sub: () => 'Your ticket gets you back in, right where you left off.', show() { const f = S.party[0]; m.stage.show(f ? { id: f.id, gilded: f.gilded } : null); f ? m.plateFor(f) : m.plate(null); paint(); }, first: () => page.querySelector('.cta'), hints: () => [['ok', 'Save'], ['back', 'Back'], ['menu', 'Close']] };
}

/* ── settings ── */
const pct = (v) => `${Math.round(v * 100)}%`;
const DEFS = [
  ['Picture'], { k: 'quality', t: 'Detail', o: [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], h: 'Grass, crowds and effects. Turn it down first if things feel slow.' }, { k: 'shadows', t: 'Shadows', o: [['off', 'Off'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], h: 'Sun shadows across the land.' }, { k: 'resolution', t: 'Sharpness', r: [0.5, 1, 0.05], f: pct, h: 'How many pixels are drawn. Lower is faster and softer.' }, { k: 'steady', t: 'Keep it smooth', o: [[true, 'On'], [false, 'Off']], h: 'Softens the picture a little whenever your computer is struggling.' },
  ['Sound'], { k: 'muted', t: 'Sound', o: [[false, 'On'], [true, 'Off']] }, { k: 'master', t: 'Overall volume', r: [0, 1, 0.05], f: pct }, { k: 'music', t: 'Music', r: [0, 1, 0.02], f: pct }, { k: 'sfx', t: 'Effects', r: [0, 1, 0.05], f: pct, demo: 'pickup' },
  ['Camera'], { k: 'sensitivity', t: 'Turning speed', r: [0.3, 2.5, 0.1], f: (v) => `${v.toFixed(1)}×` }, { k: 'invertY', t: 'Invert up and down', o: [[false, 'Off'], [true, 'On']] },
  ['Play'], { k: 'textSpeed', t: 'Text speed', o: [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast'], ['instant', 'Instant']] }, { k: 'battleFx', t: 'Battle effects', o: [[true, 'Full'], [false, 'Brief']], h: 'Brief trims move animations and camera work.' }, { k: 'showHints', t: 'Key hints', o: [[true, 'Show'], [false, 'Hide']], h: 'Which key does what, and a short tip when something new comes up.' },
];
/** Push a changed setting into the running game. Other systems listen for the bus event `settings`. */
export function applySetting(k, v) {
  const S = G.settings, E = G.engine; S[k] = v; if (k === 'master' || k === 'music' || k === 'sfx') G.audio?.volumes?.({ master: S.master, music: S.music, sfx: S.sfx });
  if (k === 'shadows' && E) { const on = v !== 'off'; if (E.renderer.shadowMap.enabled !== on) { E.renderer.shadowMap.enabled = on; E.renderer.shadowMap.needsUpdate = true; E.scene.traverse((o) => { if (o.material) for (const q of Array.isArray(o.material) ? o.material : [o.material]) q.needsUpdate = true; }); } }
  G.save.saveSettings(); if (k === 'resolution') E?.resize();
}
export function settingsPage(m, L) {
  const page = el('div', 'setp scroll'), S = G.settings; const help = 'Changes take effect at once and are remembered.'; let live = help; const say = (h) => { live = h ?? help; const p = L.el.querySelector('.fkm-head p'); if (p) p.textContent = live; };
  for (const d of DEFS) {
    if (Array.isArray(d)) { el('h3', '', d[0], page); continue; } const r = el('div', 'slab set', `<span class="set-t">${d.t}</span>`, page); r.setAttribute('role', d.r ? 'slider' : 'radiogroup'); r.setAttribute('aria-label', d.t);
    if (d.o) { // segmented choice
      const box = el('div', 'seg', '', r); const bs = d.o.map(([v, t]) => { const b = el('button', '', `<span>${t}</span>`, box); b.type = 'button'; b.tabIndex = -1; b.addEventListener('click', (e) => { e.stopPropagation(); L.focus(r, { mouse: true, quiet: true }); put(v); }); return b; });
      const paint = () => bs.forEach((b, i) => b.classList.toggle('sel', d.o[i][0] === S[d.k])); const put = (v) => { if (S[d.k] === v) return; applySetting(d.k, v); sfx('ui_ok'); paint(); }; const step = (n, wrap) => { let i = d.o.findIndex((o) => o[0] === S[d.k]) + n; if (wrap) i = (i + d.o.length) % d.o.length; if (i < 0 || i >= d.o.length) return sfx('ui_error'); put(d.o[i][0]); };
      paint(); L.f(r, { step: (n) => step(n), pick: () => step(1, true), mute: true, focus: () => say(d.h) });
    } else { // slider
      const [a, b, inc] = d.r; el('div', 'sl', '<div class="sl-t"><i></i><b></b></div>', r); const track = r.querySelector('.sl'), out = el('span', 'sl-v num', '', r); const paint = () => { const v = S[d.k]; r.style.setProperty('--v', (v - a) / (b - a)); out.textContent = d.f(v); r.setAttribute('aria-valuenow', v); r.setAttribute('aria-valuetext', d.f(v)); };
      const put = (v, quiet) => { v = +clamp(Math.round(v / inc) * inc, a, b).toFixed(3); if (v === S[d.k]) return false; applySetting(d.k, v); paint(); if (!quiet) sfx(d.demo ?? 'ui_move'); return true; };
      const at = (e) => { const q = track.getBoundingClientRect(); put(a + clamp((e.clientX - q.left) / q.width) * (b - a), d.k === 'resolution'); }; let on = false;
      track.addEventListener('pointerdown', (e) => { if (e.button) return; on = m.dragging = true; track.setPointerCapture(e.pointerId); L.focus(r, { mouse: true, quiet: true }); at(e); }); track.addEventListener('pointermove', (e) => { if (on) at(e); }); const up = () => { on = m.dragging = false; }; track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up); track.addEventListener('lostpointercapture', up);
      paint(); L.f(r, { step: (n) => { if (!put(S[d.k] + n * inc)) sfx('ui_error'); }, focus: () => say(d.h ?? 'Hold left or right to change it.') });
    }
  }
  el('h3', '', 'More', page); L.f(el('button', 'slab set go', `<span class="set-t">Keys and mouse</span>${icon('run')}`, page), { focus: () => say('Everything the keyboard and mouse can do.'), pick: () => m.push(keysLayer(m)) });
  const kept = G.mode === 'title' ? G.save.peek() : G.state; if (kept) L.f(el('button', 'slab set go bad', `<span class="set-t">Start a new game</span>${icon('alert')}`, page), { focus: () => say('Wipes your saved game. Settings are kept.'), pick: wipe });
  async function wipe() {
    if (!(await m.confirm({ title: 'Start again from the very beginning?', text: `${kept.player.name}'s saved game, ${kept.party.length + kept.box.length} fellkin and every crest will be gone for good.`, yes: 'Wipe it', no: 'Keep my game', danger: true }))) return;
    if (!(await m.confirm({ title: 'Last chance', text: 'There is no way back from this one.', yes: 'Yes, start again', no: 'Keep my game', danger: true }))) return; G.save.clear(); G.save.write = () => false; location.reload();
  }
  return { title: 'Settings', el: page, edge: 868, sub: () => live, aside: () => '', show() { const f = G.state.party[0]; m.stage.show(f ? { id: f.id, gilded: f.gilded } : null); f ? m.plateFor(f) : m.plate(null); }, first: () => page.querySelector('[data-f]'), hints: () => { const f = L.cur?.fk; return [...(f?.step ? [['left', 'Less'], ['right', 'More']] : [['ok', 'Open']]), ['back', 'Back'], ['menu', 'Close']]; } };
}
const KEYS = [['Out and about', [[['up', 'left', 'down', 'right'], 'Walk'], [['sprint'], 'Run, while held'], [['jump'], 'Hop'], [['interact'], 'Talk, open, pick up'], [['bike'], 'Bike, once you have it'], [['menu'], 'Menu'], [['map'], 'Map'], [['mute'], 'Sound on or off']]], ['Camera', [[['camLeft', 'camRight', 'camUp', 'camDown'], 'Turn'], ['Drag', 'Turn with the mouse'], ['Wheel', 'Closer or further']]], ['In a match', [[['slot1', 'slot2', 'slot3', 'slot4'], 'Choose a command or move'], [['surge'], 'Surge on or off'], [['orb'], 'Throw an orb'], [['interact'], 'Confirm, next line'], [['back'], 'Step back']]]];
function keysLayer(m) {
  const L = new Layer(m, 'keysl', { edge: 950, label: 'Keys and mouse' }); L.el.innerHTML = `<div class="fkm-head bare"><div class="head-l"><h1>Keys and mouse</h1><p>Menus work with either. Right click steps back.</p></div></div><div class="keyg">${KEYS.map(([h, rows]) => `<section><h3>${h}</h3>${rows.map(([k, t]) => `<div><span>${Array.isArray(k) ? k.filter((a) => BINDINGS[a]).map((a) => `<kbd>${keyName(a)}</kbd>${a === 'interact' || a === 'back' || a === 'menu' ? `<kbd>${a === 'menu' ? 'Esc' : keyName(a, 1)}</kbd>` : ''}`).join('') : `<kbd>${k}</kbd>`}</span>${t}</div>`).join('')}</section>`).join('')}</div>`;
  const b = L.f(el('button', 'cta keyb', '<span>Got it</span>', L.el), { pick: () => L.close() }); L.first = () => b; L.hints = [['back', 'Back']]; return L;
}
