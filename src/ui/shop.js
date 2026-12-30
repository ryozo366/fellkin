// Provisions: buy and sell, with a stepper that always shows what you will have left.
import { G } from '../core/game.js';
import { clamp } from '../core/math.js';
import { anim, count, DB, el, esc, icon, sfx, slideIn } from './kit.js';
import { Layer } from './menus.js';
import { addItem, itemArt, itemPlate, itemRow, shelfTabs } from './bag.js';
import './shop.css';
const gbp = (n) => n.toLocaleString('en-GB'), purse = (n) => `${icon('coin')}${gbp(n)}`, have = (id) => G.state.bag[id] ?? 0;
/** stock: item ids, or { id, price } to override the usual price. */
export function shopLayer(m, stock) {
  const L = new Layer(m, 'shop', { edge: 880, label: 'Shop' }); const goods = stock.map((s) => (typeof s === 'string' ? { id: s, price: DB.ITEMS[s]?.price ?? 0 } : { price: DB.ITEMS[s.id]?.price ?? 0, ...s })).filter((s) => DB.ITEMS[s.id]); let sell = false; const lead = G.state.party[0];
  L.el.innerHTML = '<div class="fkm-head bare"><div class="head-l"><h1>Provisions</h1><p></p></div><div class="head-r"><span class="purse num"></span></div></div>'; const line = L.el.querySelector('p'), coin = L.el.querySelector('.purse'); const list = el('div', 'it-list scroll bare shopl');
  const tabs = shelfTabs(L, [['buy', 'Buy', 'bag'], ['sell', 'Sell', 'coin']], (k, user) => { sell = k === 'sell'; paint(); if (user) L.focus(list.querySelector('[data-f]') ?? tabs.box.children[tabs.i], { quiet: true }); }); tabs.box.classList.add('bare'); L.el.append(tabs.box, list);
  const mine = () => Object.values(DB.ITEMS).filter((i) => i.price > 0 && i.kind !== 'key' && have(i.id) > 0).map((i) => ({ id: i.id, price: Math.floor(i.price / 2) }));
  function paint(keep) {
    const had = coin.money ?? G.state.money; coin.money = G.state.money; coin.innerHTML = `${icon('coin')}<span></span>`; count(coin.lastElementChild, had, G.state.money, gbp); line.textContent = sell ? 'Half price for anything in good nick.' : 'Fresh in this morning. Mind the step.'; list.textContent = ''; const a = sell ? mine() : goods;
    if (!a.length) { el('div', 'blank', sell ? `${icon('bag')}<h2>Nothing to sell</h2><p>Your bag has nothing in it that the shop would want.</p>` : `${icon('bag')}<h2>Shelves are bare</h2><p>The delivery cart is late again. Try later.</p>`, list); m.plate(null); return; }
    for (const g of a) { const short = !sell && g.price > G.state.money, full = !sell && have(g.id) >= 999; const r = L.f(el('button', 'slab it', itemRow(g.id, `<span class="it-h">${have(g.id) ? `have ${gbp(have(g.id))}` : ''}</span><span class="it-p num${short ? ' short' : ''}">${purse(g.price)}</span>`), list), { focus: () => m.plate(itemPlate(g.id)), pick: () => deal(g), off: short ? `You are ${gbp(g.price - G.state.money)} crowns short.` : full ? 'Your bag cannot hold any more of those.' : false }); if (g.id === keep) L.focus(r, { quiet: true }); }
    if (keep && !L.cur?.isConnected) L.focus(list.querySelector('[data-f]'), { quiet: true });
  }
  async function deal(g) {
    const max = sell ? have(g.id) : Math.min(999 - have(g.id), Math.floor(G.state.money / Math.max(1, g.price))); const q = await m.push(countLayer(m, g, max, sell)); if (!q) return; G.state.money = Math.min(9999999, G.state.money + (sell ? 1 : -1) * q * g.price); addItem(g.id, sell ? -q : q); G.bus.emit('money', G.state.money); sfx('money');
    m.note(sell ? `Sold ${q} for ${gbp(q * g.price)} crowns.` : `${q} × ${DB.ITEMS[g.id].name}. Pleasure doing business.`, 'good'); m.stage.react('cheer'); paint(g.id); anim(coin, [{ scale: 1.18 }, { scale: 1 }], { duration: 220 });
  }
  L.onKey = (a) => { if (a === 'left' || a === 'right') { tabs.step(a === 'left' ? -1 : 1); return true; } if (L.zone(L.cur) === 'cats' && (a === 'up' || a === 'down')) { L.focus(list.querySelector('[data-f]')); return true; } return false; };
  L.first = () => list.querySelector('[data-f]') ?? tabs.box.children[0]; L.hints = () => [['ok', sell ? 'Sell' : 'Buy'], [sell ? 'left' : 'right', sell ? 'Buy instead' : 'Sell instead'], ['back', 'Leave']];
  L.enter = () => { if (lead) m.stage.show({ id: lead.id, gilded: lead.gilded }); else m.stage.show(null); tabs.set(0); L.focus(L.first(), { quiet: true }); }; return L;
}
function countLayer(m, g, max, sell) {
  const L = new Layer(m, 'ask', { modal: true, cancel: 0, label: 'How many?' }); let n = 1; const it = DB.ITEMS[g.id]; const b = el('div', 'askbox count', `<div class="ct-h">${itemArt(g.id)}<h2>${sell ? 'Sell' : 'Buy'} ${esc(it.name)}</h2></div><div class="ct-s"><button type="button" tabindex="-1" class="arrow" aria-label="Fewer">−</button><div class="ct-n"><b class="num"></b><small>of ${gbp(max)}</small></div><button type="button" tabindex="-1" class="arrow" aria-label="More">+</button><button type="button" tabindex="-1" class="ct-m">Most</button></div><dl><div><dt>${sell ? 'You get' : 'To pay'}</dt><dd class="num t"></dd></div><div><dt>You will have</dt><dd class="num l"></dd></div></dl><div class="askrow"></div>`, L.el); const q = (s) => b.querySelector(s);
  const paint = () => { q('.ct-n b').textContent = n; q('.t').innerHTML = purse(n * g.price); q('.l').innerHTML = purse(G.state.money + (sell ? 1 : -1) * n * g.price); }; const set = (v) => { v = clamp(v, 1, max); if (v === n) return sfx('ui_error'); n = v; sfx('ui_move'); paint(); };
  const [less, more] = b.querySelectorAll('.arrow'); let hold = 0; const press = (e, d) => { e.addEventListener('pointerdown', (ev) => { if (ev.button) return; set(n + d); let w = 340; const again = () => { set(n + d); w = Math.max(45, w * 0.8); hold = setTimeout(again, w); }; hold = setTimeout(again, w); }); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) e.addEventListener(t, () => clearTimeout(hold)); }; press(less, -1); press(more, 1); q('.ct-m').addEventListener('click', () => set(n === max ? 1 : max));
  L.f(el('button', 'cta', `<span>${sell ? 'Sell' : 'Buy'}</span>`, q('.askrow')), { pick: () => L.close(n), mute: true }); L.f(el('button', 'cta quiet', '<span>Never mind</span>', q('.askrow')), { pick: () => L.close(0) });
  L.onKey = (a) => { if (L.cur?.classList.contains('quiet') ? false : a === 'right' || a === 'left') { set(n + (a === 'right' ? 1 : -1)); return true; } if (a === 'up' || a === 'down') { set(n + (a === 'up' ? 10 : -10)); return true; } if (a === 'alt') { set(n === max ? 1 : max); return true; } return false; };
  L.hints = [['right', 'One more'], ['up', 'Ten more'], ['alt', 'Most'], ['ok', sell ? 'Sell' : 'Buy'], ['back', 'Never mind']]; L.leave = () => clearTimeout(hold); L.enter = () => { paint(); slideIn(b, 30, 180); }; return L;
}
