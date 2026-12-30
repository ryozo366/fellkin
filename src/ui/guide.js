// Prof. Penhallow's Field Guide: thirty places to fill, silhouettes until you have met them.
import { G } from '../core/game.js';
import { TYPES, effect, matchups } from '../data/types.js';
import { familyOf } from '../data/creatures.js';
import { DB, el, esc, icon, portrait, sfx, slideIn, typeChip } from './kit.js';
import { Layer } from './menus.js';
import './guide.css';
const BIOME = { lane: 'Larkrise Lane', meadow: 'Wold meadows', lakeshore: 'Mere shore', wood: 'Hobwood', ruins: 'Abbey ruins', quarry: 'Slate Teeth', coast: 'East coast', snow: 'Rimefell', water: 'Open water' };
const WHEN = { day: ['sun', 'by day'], night: ['moon', 'by night'], rain: ['rain', 'in rain'], fog: ['fog', 'in fog'], storm: ['storm', 'in storms'], snow: ['snow', 'in snow'], sunny: ['sun', 'in sunshine'], overcast: ['cloud', 'under cloud'] };
const seen = (id) => !!(G.state.guide.seen[id] || G.state.guide.caught[id]), caught = (id) => !!G.state.guide.caught[id]; const no = (s) => String(s.num).padStart(2, '0');
/** Where a species can be met, strongest places first → [{biome, when}] */
export function haunts(m, id) {
  const out = new Map(); for (const [b, list] of Object.entries(m.encounters)) for (const e of list) if (e.id === id && BIOME[b]) { const k = e.time ?? e.weather ?? '', o = out.get(b) ?? { b, w: 0, any: false, when: new Set() }; o.w += e.w; if (k) o.when.add(k); else o.any = true; out.set(b, o); }
  return [...out.values()].sort((a, b) => b.w - a.w).map((o) => ({ biome: BIOME[o.b], when: o.any ? [] : [...o.when].slice(0, 2) }));
}
export function guidePage(m, L) {
  const page = el('div', 'guide'); const tiles = m.roster.map((s, i) => {
    const k = seen(s.id), c = caught(s.id); const t = L.f(el('button', `slab gt${k ? '' : ' un'}${c ? ' got' : ''}`, `<span class="gt-no num">${no(s)}</span><span class="gt-pic"></span><span class="gt-n hd">${k ? esc(s.name) : '· · ·'}</span>${c ? `<span class="gt-c" title="Caught">${icon('orb')}</span>` : ''}`, page), { focus: () => face(m, s), pick: () => m.push(entryLayer(m, s)).then((id) => { const x = tiles[m.roster.findIndex((r) => r.id === id)]; if (x) L.focus(x, { quiet: true }); }), off: k ? false : 'You have not met this one yet.' });
    t.style.setProperty('--r', Math.floor(i / 6)); t.setAttribute('aria-label', k ? `${s.name}, ${c ? 'caught' : 'seen'}` : `Number ${s.num}, not met yet`); t.querySelector('.gt-pic').appendChild(m.thumb(s.id, { size: 64, sil: !k })); return t;
  });
  const n = (o) => m.roster.filter((s) => o(s.id)).length; const total = m.roster.length || 30;
  return {
    title: 'Field Guide', el: page, edge: 868, sub: () => (n(caught) === total ? 'Every last one. The Professor is speechless.' : n(seen) ? 'Pick one to read what the Professor made of it.' : 'Blank pages. Go and meet somebody.'),
    aside: () => `<div class="gc"><span><b class="num">${n(seen)}</b>/${total} seen</span><div class="bar" style="--v:${n(seen) / total}"><i></i></div></div><div class="gc own"><span><b class="num">${n(caught)}</b>/${total} caught</span><div class="bar" style="--v:${n(caught) / total}"><i></i></div></div>`,
    show() { const s = m.roster.find((x) => x.id === G.state.party[0]?.id) ?? m.roster.find((x) => seen(x.id)) ?? m.roster[0]; if (s) { L.zones.page = tiles[m.roster.indexOf(s)]; face(m, s); } }, first: () => tiles[0], hints: () => [['ok', 'Read'], ['back', 'Back'], ['menu', 'Close']],
  };
}
function face(m, s) {
  const k = seen(s.id); m.stage.show({ id: s.id, sil: !k }); if (!k) return m.plate(`<div class="plate"><div class="plate-top"><h2>Not met yet</h2><span class="num plate-lv">No. ${no(s)}</span></div><p>${s.boss ? 'Only old stories. Something big, under a hill.' : `The Professor has scribbled “${esc(s.habitat)}?” in the margin.`}</p></div>`, 'g' + s.id);
  m.plate(`<div class="plate"><div class="plate-top"><h2>${esc(s.name)}</h2><span class="num plate-lv">No. ${no(s)}</span></div><div class="plate-sub">${s.types.map(typeChip).join('')}<span>${esc(s.habitat)}</span></div></div>`, 'g' + s.id);
}
/** One species in full. Size and family stay blank until one has been caught. */
export function entryLayer(m, s) {
  const L = new Layer(m, 'entry', { edge: 930, cancel: s.id, label: 'Field Guide entry' }); const list = m.roster.filter((x) => seen(x.id));
  const go = (d) => { if (list.length < 2) return; s = list[(list.indexOf(s) + d + list.length) % list.length]; L.cancel = s.id; sfx('ui_move'); draw(d); slideIn(L.el.querySelector('.en-body'), d * 26, 180); };
  function draw(d) {
    const c = caught(s.id), t = s.types; face(m, s); m.plate(null); const strong = TYPES.filter((x) => t.some((y) => matchups(y).strong.includes(x))), weak = TYPES.filter((x) => effect(x, t) > 1), res = TYPES.filter((x) => effect(x, t) < 1); const H = haunts(m, s.id), fam = familyOf(s.id); L.cur = null;
    const row = (h, a, e) => `<div class="mu"><span>${h}</span><div>${a.map(typeChip).join('') || `<em>${e}</em>`}</div></div>`;
    L.el.innerHTML = `<div class="sum-head en-head"><div><h1>${esc(s.name)}</h1><div class="sum-line">${t.map(typeChip).join('')}<span>No. ${no(s)}</span>${c ? '<span class="tag good">Caught</span>' : '<span class="tag">Seen</span>'}</div></div><div class="sum-nav"></div></div>
      <div class="en-body"><p class="en-blurb">${esc(s.blurb)}</p><div class="en-cols"><section><h3>Where to look</h3><ul class="en-h">${H.length ? H.slice(0, 4).map((h) => `<li>${icon('pin')}<b>${h.biome}</b>${h.when.map((w) => `<span>${icon(WHEN[w]?.[0])}${WHEN[w]?.[1] ?? w}</span>`).join('')}</li>`).join('') : `<li>${icon(s.boss ? 'surge' : 'star')}<b>${s.boss ? 'Five-star barrow dens' : s.evolve || fam[0] !== s.id ? 'Raise one from its first shape' : 'Barrow dens'}</b></li>`}</ul>
      <h3>In a match</h3>${row('Strong against', strong, 'Nobody in particular')}${row('Hurt by', weak, 'Nothing in particular')}${row('Shrugs off', res, 'Nothing in particular')}</section>
      <section class="en-r"><h3>Size</h3><div class="en-size">${c ? '' : '<p>Catch one and the Professor will fetch her tape measure.</p>'}</div>${fam.length > 1 ? '<h3>Family</h3><div class="en-fam"></div>' : ''}</section></div></div>`;
    const nav = L.el.querySelector('.sum-nav'); let next; if (list.length > 1) { const mk = (dd, g, l) => { const b = L.f(el('button', 'arrow', g, nav), { pick: () => go(dd), mute: true }); b.setAttribute('aria-label', l); return b; }; const a = mk(-1, '‹', 'Previous'); el('span', 'num', `${list.indexOf(s) + 1}/${list.length}`, nav); next = mk(1, '›', 'Next'); if (d) L.focus(d < 0 ? a : next, { quiet: true }); }
    const cry = L.f(el('button', 'cta quiet en-cry', `<span>Hear it call</span>`, L.el.querySelector('.en-head>div')), { pick: () => m.stage.poke(), mute: true }); if (!d) L.focus(next ?? cry, { quiet: true });
    if (c) size(s, L.el.querySelector('.en-size'));
    const fb = L.el.querySelector('.en-fam'); fam.forEach((id, i) => { if (i) el('span', 'en-ev num', `<i>▸</i>Lv ${DB.CREATURES[fam[i - 1]].evolve.level}`, fb); const k = seen(id); const b = el('div', `en-f${id === s.id ? ' me' : ''}`, '', fb); b.appendChild(m.thumb(id, { size: 62, sil: !k })); el('span', 'hd', k ? DB.CREATURES[id].name : '· · ·', b); });
  }
  L.onKey = (a, rep) => { if (a === 'left' || a === 'right') { go(a === 'left' ? -1 : 1); return true; } if (a === 'alt' && !rep) { m.stage.poke(); return true; } return false; };
  L.hints = () => [...(list.length > 1 ? [['right', 'Next page']] : []), ['alt', 'Hear it call'], ['back', 'Back']]; L.enter = () => draw(0); return L;
}
/** Height chart: both figures are measured from their own pictures, so they stand to the same scale. */
function size(s, box) {
  const top = Math.max(2, s.height * 1.12), px = 132; box.innerHTML = `<div class="hc">${Array.from({ length: Math.floor(top) }, (_, i) => `<i style="bottom:${(i + 1) / top * 100}%"><span class="num">${i + 1} m</span></i>`).join('')}<div class="hc-f"></div></div><div class="hc-t"><b class="num">${s.height} m</b><b class="num">${s.weight} kg</b></div>`; const f = box.querySelector('.hc-f');
  const stand = async (c, h, cls) => { c.classList.add(cls); f.appendChild(c); await c.ready; const w = c.width, d = c.getContext('2d').getImageData(0, 0, w, w).data; let a = w, b = 0, l = w, r = 0; for (let y = 0; y < w; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 60) { a = Math.min(a, y); b = Math.max(b, y); l = Math.min(l, x); r = Math.max(r, x); } if (b <= a) return; const k = (h / top * px) / (b - a) / 16; c.style.cssText = `width:${w * k}rem;height:${w * k}rem;margin:0 ${-(w - r) * k}rem ${-(w - b) * k}rem ${-l * k}rem;opacity:1`; };
  stand(portrait(G.state.player.look ?? 'wren', { kind: 'human', crop: 'stand', size: 150 }), 1.6, 'hc-me'); stand(portrait(s.id, { size: 150 }), s.height, 'hc-it');
}
