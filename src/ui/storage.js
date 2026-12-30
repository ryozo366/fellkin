// The orb cabinet at every Wayside: thirty to a shelf. Drag, or pick up and put down with the keys.
import { G } from '../core/game.js';
import { DB, el, esc, hpBar, icon, sfx, slideIn, typeChip } from './kit.js';
import { Layer } from './menus.js';
import { summaryLayer } from './party.js';
import './storage.css';
const PER = 30, NAMES = ['Top shelf', 'Window shelf', 'Copper shelf', 'Clock shelf', 'Corner shelf', 'Teapot shelf', 'Lamplit shelf', 'Attic shelf'];
export function storageLayer(m) {
  const L = new Layer(m, 'store', { edge: 1000, label: 'Orb cabinet' }); const P = G.state.party, X = G.state.box; let pg = 0, held = null, drag = null;   // held: { f, from:'party'|'box' }
  L.el.innerHTML = '<div class="fkm-head bare"><div class="head-l"><h1>Orb cabinet</h1><p></p></div><div class="st-nav head-r"></div></div><div class="st-p"><h3>With you</h3><div class="st-pl"></div></div><div class="st-b"></div>'; const line = L.el.querySelector('.head-l p'), nav = L.el.querySelector('.st-nav'), pl = L.el.querySelector('.st-pl'), bx = L.el.querySelector('.st-b'); pl.dataset.k = 'party'; bx.dataset.k = 'box';
  const pages = () => Math.max(1, Math.ceil((X.length + 1) / PER)); const ghost = el('div', 'st-ghost hide', '', m.root);
  const well = (gone) => P.filter((f) => f !== gone && f.hp > 0).length;
  const tell = (f) => { if (!f) { m.stage.show(null); return m.plate(null); } m.stage.show({ id: f.id, gilded: f.gilded }); m.plateFor(f, `<span class="num">${f.hp}/${f.stats.hp} HP</span>`); };
  function cell(box, f, k, i) {
    const e = L.f(el('button', `slab st${f ? '' : ' none'}${held && held.f === f ? ' held' : ''}`, f ? `<span class="st-pic"></span><span class="num st-l">${f.level}</span>${f.gilded ? '<i class="st-g"></i>' : ''}${k === 'party' ? `<span class="st-i"><b class="hd">${esc(m.nm(f))}</b>${hpBar(f.hp / f.stats.hp)}</span>` : ''}` : '', box), { f, k, i, focus: () => tell(f ?? held?.f), pick: () => (held ? put(k, i, f) : f ? menu(f, k, e) : (sfx('ui_error'), m.note('Nobody in there.'))), alt: () => { if (held) put(k, i, f); else if (f) lift(f, k); }, mute: true });
    e.dataset.k = `${k}${i}`; e.setAttribute('aria-label', f ? `${m.nm(f)}, level ${f.level}` : 'Empty place'); if (f) e.querySelector('.st-pic').appendChild(m.thumb(f.id, { gilded: f.gilded, size: 60, crop: 'face' })); e.style.setProperty('--r', k === 'box' ? Math.floor(i / 6) : i); return e;
  }
  function paint(focusOn) {
    pg = Math.min(pg, pages() - 1); const key = L.cur?.dataset?.k, back = focusOn ?? null; line.textContent = held ? `Where shall ${m.nm(held.f)} go?` : X.length ? `${X.length} resting. Pick one up to move it.` : 'Nobody in here yet. Anyone you leave gets a warm shelf and a view.'; nav.textContent = ''; const n = pages();
    const mk = (d, g, l) => { const b = L.f(el('button', 'arrow', g, nav), { pick: () => flip(d), mute: true, off: n < 2 ? 'There is only the one shelf so far.' : false }); b.setAttribute('aria-label', l); b.dataset.k = 'n' + d; }; mk(-1, '‹', 'Previous shelf'); el('span', 'st-name hd', `${NAMES[pg % NAMES.length]}<small class="num">${pg + 1}/${n}</small>`, nav); mk(1, '›', 'Next shelf');
    pl.textContent = ''; for (let i = 0; i < 6; i++) cell(pl, P[i], 'party', i); bx.textContent = ''; for (let i = 0; i < PER; i++) cell(bx, X[pg * PER + i], 'box', i);
    const t = (back && [...L.el.querySelectorAll('.st')].find((e) => e.fk.f === back)) || (key && L.el.querySelector(`[data-k="${key}"]`)) || pl.firstElementChild; L.cur = null; L.focus(t, { quiet: true }); m.hint(true);
  }
  const flip = (d) => { const n = pages(); if (n < 2) return; pg = (pg + d + n) % n; sfx('ui_move'); paint(); slideIn(bx, d * 28, 180); };
  const lift = (f, k) => { held = { f, from: k }; sfx('pickup'); paint(f); }; const cancel = () => { const f = held?.f; held = null; sfx('ui_back'); paint(f); };
  /** Put the held fellkin at a place: swaps with whoever is there, or joins the end of that row. */
  function put(k, i, to) {
    const { f, from } = held, A = from === 'party' ? P : X, D = k === 'party' ? P : X, a = A.indexOf(f); if (to === f) return cancel();
    if (from === 'party' && k === 'box' && !(to ? to.hp > 0 || well(f) : well(f))) { sfx('ui_error'); return m.note(P.length < 2 ? 'Somebody has to stay with you.' : 'Keep at least one fit fellkin with you.', 'bad'); }
    if (from === 'box' && k === 'party' && to && !(f.hp > 0 || well(to))) { sfx('ui_error'); return m.note('Keep at least one fit fellkin with you.', 'bad'); }
    if (to) { const b = D.indexOf(to); A[a] = to; D[b] = f; } else { A.splice(a, 1); D.push(f); }
    held = null; sfx('ui_ok'); if (k === 'box') pg = Math.floor(X.indexOf(f) / PER); G.bus.emit('party', P); paint(f);
  }
  async function menu(f, k, e) {
    sfx('ui_ok'); const acts = [{ label: 'Move', icon: 'swap' }, k === 'party' ? { label: 'Leave in the cabinet', icon: 'orb', off: well(f) ? false : 'Keep at least one fit fellkin with you.' } : { label: 'Bring along', icon: 'party', off: P.length < 6 ? false : 'Six is the limit. Use Move to swap two over.' }, { label: 'Summary', icon: 'guide' }, { label: 'Let it go', icon: 'run', tone: 'bad', off: k === 'party' && !well(f) ? 'Keep at least one fit fellkin with you.' : false }];
    const c = await m.choose(acts, { at: e, title: m.nm(f) }); if (c === 0) lift(f, k); if (c === 1) { held = { f, from: k }; put(k === 'party' ? 'box' : 'party', 0, null); } if (c === 2) { const g = await m.push(summaryLayer(m, f)); paint(g); }
    if (c === 3 && (await m.confirm({ title: `Let ${m.nm(f)} go?`, text: `It goes back to the wild near ${DB.CREATURES[f.id].habitat}. You will not see this one again.`, yes: 'Let it go', no: 'Keep it', danger: true }))) { const A = k === 'party' ? P : X; A.splice(A.indexOf(f), 1); G.audio?.cry?.(f.id); m.note(`${m.nm(f)} looks back once, then trots off.`); G.bus.emit('party', P); paint(); }
  }
  // drag and drop
  L.el.addEventListener('pointerdown', (e) => { const t = e.target.closest('.st'); if (e.button || !t?.fk.f || held || m.top !== L) return; drag = { t, x: e.clientX, y: e.clientY, id: e.pointerId, on: false }; });
  L.el.addEventListener('pointermove', (e) => {
    if (!drag) return; if (!drag.on) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7 * m.scale) return; drag.on = m.dragging = true; held = { f: drag.t.fk.f, from: drag.t.fk.k }; drag.t.classList.add('held'); ghost.textContent = ''; ghost.appendChild(m.thumb(held.f.id, { gilded: held.f.gilded, size: 84, crop: 'face' })); ghost.classList.remove('hide'); tell(held.f); sfx('pickup'); L.el.setPointerCapture(drag.id); }
    ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; const h = document.elementsFromPoint(e.clientX, e.clientY).map((q) => q.closest?.('.st, .arrow')).find(Boolean); if (h !== drag.over) { drag.over?.classList.remove('drop'); h?.classList.add('drop'); drag.over = h; clearTimeout(drag.w); if (h?.classList.contains('arrow') && pages() > 1) drag.w = setTimeout(() => { if (drag?.over === h) { flip(h.getAttribute('aria-label')[0] === 'P' ? -1 : 1); drag.over = null; } }, 450); }
  });
  const drop = (e) => { if (!drag) return; const d = drag; drag = null; clearTimeout(d.w); if (!d.on) return; m.dragging = false; ghost.classList.add('hide'); L.eat = true; setTimeout(() => { L.eat = false; }, 0); d.over?.classList.remove('drop'); const o = d.over?.classList.contains('st') ? d.over.fk : null; if (e.type === 'pointerup' && o) { put(o.k, o.i, o.f); if (held) { held = null; paint(); } } else cancel(); }; L.el.addEventListener('pointerup', drop); L.el.addEventListener('pointercancel', drop);
  L.onKey = (a, rep) => { if (!rep && held && (a === 'back' || a === 'menu') && !m.dragging) { cancel(); return true; } return !!m.dragging; };
  L.exit = (z, dir) => { if (L.cur?.classList.contains('st') && L.cur.fk.k === 'box' && dir === 'right') { flip(1); return true; } return false; };
  L.hints = () => (held ? [['ok', 'Put down here'], ['back', 'Cancel']] : [['ok', 'Choose'], ['alt', 'Pick up'], ['back', 'Leave']]); L.first = () => pl.querySelector('.st'); L.enter = () => paint(); L.leave = () => { ghost.remove(); clearTimeout(drag?.w); m.dragging = false; }; return L;
}
