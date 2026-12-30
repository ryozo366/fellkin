// Everything outside play: loading, title, name-and-look picker, starter choice, credits. Also owns the drawn art (chalk hare, wordmark).
import './title.css';
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle } from '../core/math.js';
import { toon, glow } from '../gfx/toon.js';
import { Stage3D } from './portrait.js';
import { anim, calm, DB, el, esc, hints, icon, kbd, keyName, nav, portrait, sfx, STATS, typeChip, typeTone } from './kit.js';

/* ── art ── */
// The Long Hare: nine chalk cuts and a haunch spiral, in the order a cutter would dig them. Drawn in a 600 x 290 box.
export const HARE = [
  'M108 168C124 112 190 84 262 94C332 104 394 118 446 90C456 112 442 142 412 153C368 168 318 150 272 148C238 146 218 160 206 188C178 208 116 204 108 168Z',
  'M438 88C460 66 502 70 532 96C544 106 550 116 543 122C520 131 484 134 456 123C443 115 436 102 438 88ZM500 93a6.500 6.500 0 1 0 .1 0Z',
  'M464 73C436 42 390 20 330 18C370 34 406 58 436 86Z', 'M486 70C470 36 432 8 380 -2C414 20 440 48 456 74Z',
  'M426 146C468 168 522 170 582 144C592 150 590 160 581 164C522 196 452 192 398 158Z', 'M396 160C430 194 480 216 542 212C549 219 544 227 536 229C466 238 404 210 366 160Z',
  'M126 184C106 216 64 234 8 230C1 237 4 248 13 250C80 261 144 240 178 200Z', 'M198 190C180 232 138 260 80 267C74 274 78 283 87 285C152 286 212 250 228 172Z', 'M104 158C80 152 64 134 68 112C80 106 96 112 106 124C113 134 112 148 104 158Z',
];
const SWIRL = 'M190 156c6-14-8-29-23-22c-21 9-14 40 9 39c30-1 39-35 18-50';
/** progress 0..1 cuts the figure stroke by stroke. */
export const hareSvg = (cls = '') => `<g class="hare ${cls}">${HARE.map((d, i) => `<path class="cut" pathLength="1" style="--i:${i}" d="${d}"/>`).join('')}<path class="swirl" pathLength="1" style="--i:${HARE.length}" d="${SWIRL}"/></g>`;
const LETTERS = [ // cap height 100; terminals are sliced like a turf spade cut
  [60, 'M0 0H62L56 23H26V41H53L47.500 62H26V100H0Z'], [62, 'M0 0H63L57 23H26V40H54L49 60H26V77H65L59 100H0Z'], [56, 'M0 0H26V77H61L55 100H0Z'], [58, 'M0 0H26V77H61L55 100H0Z'],
  [80, 'M0 0H26V36L50 0H82L50 45L85 100H54L32 65L26 73V100H0Z'], [27, 'M0 0H26V100H0Z'], [80, 'M0 0H25L54 54V0H79V100H55L25 45V100H0Z'],
];
/** The logo: letters cut like chalk cliffs with turf on top, a gold hare clearing them, and the subtitle on a pennant. */
export function wordmark(cls = '') {
  let x = 0; const parts = LETTERS.map(([w, d]) => { const s = `<path d="${d}" transform="translate(${x} 0)"/>`; x += w + 9; return s; }).join(''); const W = x - 9;
  let turf = `M-6 -8H${W + 8}V13`; for (let k = W + 8, i = 0; k > -6; i++) { const s = 7 + ((i * 37) % 9); turf += `q${-s / 2} ${5 + ((i * 53) % 9)} ${-s} ${((i * 29) % 5) - 2}`; k -= s; } turf += 'Z';
  return `<svg class="wordmark ${cls}" viewBox="-34 -72 604 246" role="img" aria-label="FELLKIN, Crown of Albarrow"><defs><linearGradient id="wm-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF6"/><stop offset=".62" stop-color="#F8F0DC"/><stop offset="1" stop-color="#E2D2AE"/></linearGradient><linearGradient id="wm-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A6D65A"/><stop offset="1" stop-color="#5FA63B"/></linearGradient><clipPath id="wm-l">${parts}</clipPath></defs>
  <g transform="skewX(-12) translate(22 0)"><g class="wm-ink" fill="#1E2230" stroke="#1E2230" stroke-width="17" stroke-linejoin="round"><g transform="translate(-2 11)">${parts}</g><g transform="translate(-1 5)">${parts}</g><g>${parts}</g></g>
  <g fill="#C98B2C" transform="translate(-1.500 7)">${parts}</g><g fill="url(#wm-c)">${parts}</g><g clip-path="url(#wm-l)"><path d="${turf}" fill="url(#wm-g)"/><path d="M-6 -8H${W + 8}V3H-6Z" fill="#C5E884" opacity=".75"/><g stroke="#D9C79E" stroke-width="2.400" opacity=".75" fill="none"><path d="M-10 74q60 -9 130 -2t150 -4t240 3"/><path d="M-10 88q90 -7 180 0t320 -5"/></g></g></g>
  <g transform="translate(196 -72) scale(.36 .30) rotate(-7)" fill="#FFB627" stroke="#1E2230" stroke-width="22" stroke-linejoin="round" paint-order="stroke">${HARE.map((d) => `<path d="${d}"/>`).join('')}</g><g transform="translate(196 -72) scale(.36 .30) rotate(-7)" fill="#FFB627">${HARE.map((d) => `<path d="${d}"/>`).join('')}</g>
  <g transform="translate(6 126)"><path d="M8 0H372L364.500 35H.500Z" fill="#1E2230"/><path d="M.500 35H364.500L363.200 41H-.800Z" fill="#FFB627"/><text x="186" y="25.500" text-anchor="middle" letter-spacing="1.500" font-family="Bahnschrift,'Avenir Next Condensed','Arial Narrow',sans-serif" font-weight="700" font-size="27" fill="#FBF8F0">Crown of Albarrow</text></g></svg>`;
}
const HILLS = `<svg class="ld-art" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
<linearGradient id="ls" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4C8FCB"/><stop offset=".55" stop-color="#BFE0EC"/><stop offset="1" stop-color="#FBE3B4"/></linearGradient><linearGradient id="lh" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#9BCB57"/><stop offset=".5" stop-color="#6FAF45"/><stop offset="1" stop-color="#3B7F49"/></linearGradient><linearGradient id="lf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3F8450"/><stop offset="1" stop-color="#1F4A43"/></linearGradient>
<filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="4.500"/></filter></defs>
<rect width="1280" height="720" fill="url(#ls)"/><circle cx="1010" cy="118" r="46" fill="#FFF3CF"/><g fill="#FFFDF6" opacity=".9"><path d="M150 96q10-34 44-26q16-34 54-18q34-14 46 18q34-4 34 26z"/><path d="M690 66q8-22 30-17q12-22 38-10q22-8 30 12q20-2 22 15z" opacity=".8"/></g>
<path d="M0 214Q160 150 330 186T680 160T1010 190T1280 150V400H0Z" fill="#A9C9C9"/><path d="M0 240Q220 178 460 214T900 196T1280 222V420H0Z" fill="#86B58D"/>
<path d="M-20 330C140 214 380 150 640 152S1140 220 1300 340V720H-20Z" fill="url(#lh)"/><g fill="none" stroke="#B9DB77" stroke-width="3" opacity=".45"><path d="M70 330C260 250 460 210 650 210S1040 256 1220 344"/><path d="M-10 460C240 404 420 548 640 560S1060 480 1300 470"/><path d="M-10 512C240 456 420 600 640 612S1060 532 1300 520"/></g>
<g fill="#2F6B45"><path d="M0 356q16-26 34-8q20-22 38 0q22-20 40 6l-6 20H0z"/><path d="M1168 366q16-30 38-10q22-24 42 4q18-16 40 6v26h-126z"/></g><g fill="#FBF8F0"><circle cx="246" cy="300" r="4"/><circle cx="262" cy="306" r="4"/><circle cx="1012" cy="292" r="4"/><circle cx="1030" cy="286" r="3.500"/><circle cx="1050" cy="296" r="4"/></g>
<g transform="translate(268 206) scale(1.240)" filter="url(#rough)">${hareSvg()}</g><path d="M-10 640Q200 566 460 606T900 612T1300 570V730H-10Z" fill="url(#lf)"/></svg>`;
const TIPS = [
  'A strong move against the right type hits twice as hard. The ticket says so once you have met the foe.', 'Fellkin lose their nerve when they are hurt. Tire one out before you throw an orb.', 'The three white ledges on Larkrise Lane are the quick way home. They only go down.',
  'When a crowd roars, the chalk wakes. Save your Surge for the moment you need a giant.', 'Some fellkin only come out after dark, or when it rains. Bring a coat.', 'Wayside Keepers will patch up your whole team, day or night, for nothing.',
  'If something in the Wold is asleep and larger than a shed, leave it asleep.', 'Dusk Orbs burn brightest at night and inside the old barrows.', 'Switching costs you a turn. So does fainting.', 'Your ace leads the line-up. Change the order from the Party page at any time.',
];
const lens = new THREE.Vector3();

export class Title {
  constructor(ui, root) { this.ui = ui; this.root = root; this.load = null; this.tip = 0; }

  /* ── loading ── */
  loading(p, label) {
    if (!this.load) {
      const e = this.load = el('div', 'ld', `${HILLS}<div class="ld-foot"><div class="ld-tip"><b>Touchline tip</b><p></p></div><div class="ld-prog"><span class="ld-label"></span><span class="ld-pc num"></span></div><div class="ld-bar"><i></i></div></div>`, this.root); e.setAttribute('role', 'progressbar');
      this.tip = Math.floor(Math.random() * TIPS.length); this.turnTip(); this.tipTimer = setInterval(() => this.turnTip(), 5200);
    }
    p = clamp(p); this.load.style.setProperty('--p', p); this.load.style.setProperty('--k', (p * (HARE.length + 1)).toFixed(3)); this.load.setAttribute('aria-valuenow', Math.round(p * 100)); if (label) this.load.querySelector('.ld-label').textContent = label; this.load.querySelector('.ld-pc').textContent = Math.round(p * 100) + '%';
  }
  turnTip() { const p = this.load?.querySelector('.ld-tip p'); if (!p) return; p.textContent = TIPS[this.tip++ % TIPS.length]; anim(p, [{ opacity: 0, transform: 'translateX(1rem)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); }
  async loadingDone() { const e = this.load; if (!e) return; this.load = null; clearInterval(this.tipTimer); e.style.setProperty('--p', 1); e.style.setProperty('--k', HARE.length + 1); await anim(e, [{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 620, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {}); e.remove(); }

  /* ── title ── */
  summary() {
    const s = G.save?.peek?.(); if (!s) return null; const t = s.playtime ?? 0, h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; const pl = s.player ?? {}; const z = pl.space === 'overworld' ? G.world?.zoneAt?.(pl.x, pl.z)?.name : null;
    return { name: pl.name ?? 'Warden', time: h ? `${h} h ${m} min` : `${m} min`, crests: s.crests?.length ?? 0, caught: Object.keys(s.guide?.caught ?? {}).length, place: typeof z === 'string' ? z : '', party: s.party ?? [] };
  }
  async titleScreen() {
    const s = this.summary(); this.ui.hud(false); const e = el('div', 'ttl', `<div class="ti-shade"></div><div class="ti-logo">${wordmark()}</div><div class="ti-menu"></div><div class="ti-foot">${hints([[['up', 'down'], 'Choose'], ['interact', 'Select'], ['mute', 'Sound']])}</div>`, this.root); const box = e.querySelector('.ti-menu'); const pop = G.input.push('title');
    const opts = [...(s ? [['continue', 'Continue', `${s.name}${s.place ? ', ' + s.place : ''}`, 'fight']] : []), ['new', 'New Game', s ? 'Start a fresh season' : 'Kick off your first season', 'star'], ['settings', 'Settings', 'Sound, picture and text', 'settings']];
    const rows = opts.map(([, l, sub, ic], i) => { const r = el('button', 'row ti-row', `<span class="row-i">${icon(ic)}</span><span class="row-t"><b>${l}</b><small>${esc(sub)}</small></span>`, box); r.type = 'button'; r.tabIndex = -1; anim(r, [{ transform: 'translateX(-3rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: 260 + i * 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); return r; });
    let card = null;
    if (s) { card = el('div', 'ti-save', `<div class="ti-main"><small>Season so far</small><h2>${esc(s.name)}</h2><div class="ti-faces"></div></div><dl class="ti-stub"><div><dt>Played</dt><dd class="num">${s.time}</dd></div><div><dt>Crests</dt><dd class="num">${s.crests} of 2</dd></div><div><dt>Guide</dt><dd class="num">${s.caught} caught</dd></div></dl>`, e); s.party.slice(0, 6).forEach((f) => card.querySelector('.ti-faces').appendChild(portrait(f.id, { gilded: f.gilded, size: 46, crop: 'face' }))); }
    anim(e.querySelector('.ti-logo'), [{ transform: 'translateX(-4rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
    let out, at = 0; try {
      for (;;) {
        const i = await new Promise((done) => { this.nav = nav({ ctx: 'title', items: rows, start: at, onPick: done, onMove: (k) => card?.classList.toggle('dim', opts[k][0] !== 'continue') }); }); this.nav.destroy(); at = i; out = opts[i][0];
        if (out === 'new' && s) { e.classList.add('back'); const ok = await this.ui.choose(`Start again? ${s.name}\u2019s season stays saved until your next save.`, [{ label: 'Kick off a new season' }, { label: 'Keep my season' }], { cancel: true, start: 1 }); e.classList.remove('back'); if (ok !== 0) continue; } break;
      }
    } finally { pop(); }
    e.style.pointerEvents = 'none'; const gone = anim(e, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-2rem)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}); if (out === 'settings') { gone.then(() => e.remove()); return out; } await gone; e.remove(); return out;
  }

  /* ── name and look ── */
  async newGame() {
    const LOOKS = [['wren', 'Wren', 'Mustard jacket and well-walked boots'], ['rowan', 'Rowan', 'Teal jacket and pockets full of string']];
    const e = el('div', 'ng', `<div class="ng-stage live"></div><div class="ng-form"><div class="ng-head"><small>The Albarrow Cup</small><h1>Season registration</h1></div><div class="ng-step"><span class="num">1</span><b>Who is walking out?</b></div><div class="ng-looks"></div><div class="ng-step two"><span class="num">2</span><b>Name on the team sheet</b></div><form class="ng-name live"><input type="text" maxlength="10" autocomplete="off" spellcheck="false" aria-label="Your name"><button type="submit" class="btn live"><span>Kick off ${kbd('Enter')}</span></button></form></div><div class="ng-foot"></div>`, this.root);
    const pop = G.input.push('dialog'), foot = e.querySelector('.ng-foot'), form = e.querySelector('form'), inp = e.querySelector('input'), step2 = e.querySelector('.two'); let look = 0, name = '', typed = false; const st = new Stage3D({ el: e.querySelector('.ng-stage'), fov: 24, backdrop: true }); const deck = plinth(0.6); st.scene.add(deck.group); st.frameHeight(1.6, { margin: 1.36, pitch: 0.1, y: 0.5 });
    const people = [null, null]; LOOKS.forEach(([id], i) => st.add(id, { kind: 'human' }).then((a) => { people[i] = a; a.anim.setPose('ready'); a.root.position.y = deck.top; a.root.visible = i === look; })); let yaw = 0.35, spin = 0; const drag = this.dragger(e.querySelector('.ng-stage'), (dx) => { yaw += dx * 0.011; spin = 0; });
    st.onFrame = (dt) => { spin += dt; if (spin > 2.5 && !calm()) yaw += dt * 0.35; people.forEach((a, i) => { if (!a) return; a.root.visible = i === look; a.root.rotation.y = yaw; }); deck.spin(yaw); };
    const box = e.querySelector('.ng-looks'); const rows = LOOKS.map(([id, n, sub]) => { const r = el('button', 'row ng-look', `<span class="ng-face"></span><span class="row-t"><b>${n}</b><small>${sub}</small></span>`, box); r.type = 'button'; r.tabIndex = -1; r.querySelector('.ng-face').appendChild(portrait(id, { kind: 'human', crop: 'bust', size: 76 })); return r; });
    slideAll(e.querySelector('.ng-form').children);
    const setLook = (i) => { if (i === look && people[i]?.root.visible) return; look = i; yaw = 0.35; spin = 0; people[i]?.play?.('wave'); if (!typed) inp.value = LOOKS[i][1]; };
    try {
      for (;;) {
        form.classList.add('wait'); step2.classList.add('wait'); inp.disabled = true; foot.innerHTML = hints([[['up', 'down'], 'Choose'], ['interact', 'That\u2019s me']]); if (!typed) inp.value = LOOKS[look][1];
        const n = await new Promise((done) => { const v = nav({ ctx: 'dialog', items: rows, start: look, onMove: setLook, onPick: () => done(v) }); }); n.destroy(); people[look]?.play?.('cheer');
        form.classList.remove('wait'); step2.classList.remove('wait'); inp.disabled = false; inp.focus(); inp.select(); foot.innerHTML = hints([['Enter', 'Kick off'], ['Escape', 'Back']]).replace('>Escape<', '>Esc<'); const offs = [];
        name = await new Promise((done) => {
          for (const a of ['interact', 'jump']) offs.push(G.input.on('dialog', a, (rep) => !rep && inp.focus({ preventScroll: true }))); for (const a of ['back', 'menu']) offs.push(G.input.on('dialog', a, (rep) => !rep && done(null)));   // only heard when a click has taken the pen away
          form.onsubmit = (ev) => { ev.preventDefault(); done(inp.value.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim() || LOOKS[look][1]); }; inp.oninput = () => { typed = true; sfx('text_blip', { vol: 0.5 }); }; inp.onkeydown = (ev) => { if (ev.code === 'Escape' || ((ev.code === 'ArrowUp') && !ev.shiftKey)) { ev.preventDefault(); sfx('ui_back'); done(null); } if (ev.code === 'Tab') ev.preventDefault(); };
          rows.forEach((r, i) => { r.onclick = () => { setLook(i); sfx('ui_move'); rows.forEach((x, k) => x.classList.toggle('on', k === i)); inp.focus(); }; });
        }); offs.forEach((f) => f()); inp.blur(); if (name != null) break;
      }
      sfx('ui_ok'); people[look]?.play?.('cheer'); G.input.canvas?.focus?.({ preventScroll: true }); st.goal = 0; await anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 280, delay: 420, fill: 'forwards' }).finished.catch(() => {});
    } finally { pop(); drag(); deck.dispose(); st.dispose(); e.remove(); }
    return { name, look: LOOKS[look][0] };
  }
  /** Horizontal drag on an element → callback(dx). Returns an unsubscribe. */
  dragger(node, fn) { let on = false; const d = (ev) => { on = true; node.setPointerCapture?.(ev.pointerId); }, m = (ev) => on && fn(ev.movementX), u = () => { on = false; }; node.addEventListener('pointerdown', d); node.addEventListener('pointermove', m); node.addEventListener('pointerup', u); node.addEventListener('pointercancel', u); return () => { node.removeEventListener('pointerdown', d); node.removeEventListener('pointermove', m); node.removeEventListener('pointerup', u); node.removeEventListener('pointercancel', u); }; }

  /* ── starter choice ── */
  async starterPick(ids = ['clovub', 'sootlet', 'tarnlet']) {
    const C = ids.map((id) => DB.CREATURES[id] ?? { id, name: id[0].toUpperCase() + id.slice(1), types: ['Plain'], blurb: '', base: {}, height: 0.5 }); const N = ids.length;
    const e = el('div', 'sp', `<div class="sp-stage live"></div><div class="sp-head"><small>Prof. Penhallow\u2019s hay-cart</small><h1>Choose your first fellkin</h1></div><div class="sp-list"></div><div class="sp-card"><div class="sp-info"></div><div class="sp-ask hide"></div></div><div class="sp-foot"></div>`, this.root); const pop = G.input.push('dialog'); const foot = e.querySelector('.sp-foot'), info = e.querySelector('.sp-info'), ask = e.querySelector('.sp-ask'), cardEl = e.querySelector('.sp-card'), listEl = e.querySelector('.sp-list');
    const st = new Stage3D({ el: e.querySelector('.sp-stage'), fov: 24, backdrop: true }); const decks = [], acts = []; let sel = 0, turn = 0, own = 0.4, spin = 0, picked = false;
    const slot = (i) => i / N * Math.PI * 2; C.forEach((c, i) => { const d = plinth(0.46, typeTone(c.types[0]).bg); st.scene.add(d.group); decks.push(d); st.add(ids[i], { blob: true }).then((a) => { acts[i] = a; const k = 0.62 / Math.max(0.35, a.height); a.setScale(clamp(k, 0.75, 1.35)); st.scene.remove(a.root); d.group.add(a.root); a.root.position.y = d.top; if (i === sel) a.play('cheer'); }); });
    st.camera.position.set(0, 1.2, 5.3); st.camera.lookAt(lens.set(0, 0.34, 0)); const drag = this.dragger(e.querySelector('.sp-stage'), (dx) => { own += dx * 0.012; spin = 0; });
    // The line-up rides an oval: the chosen one comes to the front, the others wait either side behind it.
    st.onFrame = (dt) => { turn = dampAngle(turn, -slot(sel), 7, dt); spin += dt; if (spin > 1.6 && !calm()) own += dt * 0.55; C.forEach((c, i) => { const a = acts[i], d = decks[i], on = i === sel, w = slot(i) + turn; d.group.position.set(Math.sin(w) * 0.58, d.lift * 0.05, Math.cos(w) * 1.15); if (a) a.root.rotation.y = dampAngle(a.root.rotation.y, on ? own : -0.5 * Math.sign(Math.sin(w)), 8, dt); d.lift = damp(d.lift, on ? 1 : 0, 8, dt); d.ring.material.color.set('#FFB627').multiplyScalar(0.42 + d.lift * 0.58); d.group.scale.setScalar(0.84 + d.lift * 0.16); }); };
    const rows = C.map((c, i) => { const r = el('button', 'row sp-row', `<span class="sp-face"></span><span class="row-t"><b>${esc(c.name)}</b><span class="sp-ty">${c.types.map(typeChip).join('')}</span></span><kbd>${keyName('slot' + (i + 1))}</kbd>`, listEl); r.type = 'button'; r.tabIndex = -1; r.querySelector('.sp-face').appendChild(portrait(ids[i], { size: 62, crop: 'face' })); return r; }); slideAll(rows, -40);
    const show = (i, first) => { const c = C[i]; if (!first && i === sel) return; sel = i; own = 0.4; spin = 0; const t = typeTone(c.types[0]); st.back.material.uniforms.uTint.value.set(t.bg); acts[i]?.play?.('cheer'); if (!first) G.audio?.cry?.(c.id); info.innerHTML = `<div class="sp-no num">No. ${String(c.num ?? i + 1).padStart(2, '0')}</div><h2>${esc(c.name)}</h2><div class="sp-chips">${c.types.map(typeChip).join('')}<span>${c.height ? c.height.toFixed(1) + ' m' : ''}${c.weight ? ' \u00b7 ' + c.weight + ' kg' : ''}</span></div><p>${esc(c.blurb)}</p><div class="sp-stats">${STATS.map(([k, n]) => `<span>${n}</span><i style="--v:${clamp((c.base?.[k] ?? 45) / 80)};--c:${t.bg}"></i><b class="num">${c.base?.[k] ?? 45}</b>`).join('')}</div>`; anim(info, [{ transform: 'translateX(1.75rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
    show(0, true); anim(cardEl, [{ transform: 'translateX(4rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
    try {
      while (!picked) {
        foot.innerHTML = hints([[['up', 'down'], 'Compare'], ['interact', 'Choose']]) + `<span class="sp-drag">Drag to turn</span>`; ask.classList.add('hide'); cardEl.classList.remove('asking'); const offs = []; let t0 = performance.now(); const early = (ms) => performance.now() - t0 < ms;   // this one is for good: a key still being hammered from the scene before must not choose
        await new Promise((done) => { const n = nav({ ctx: 'dialog', items: rows, start: sel, onMove: (i) => show(i), onPick: () => !early(500) && done() }); offs.push(() => n.destroy()); for (const [a, d] of [['left', -1], ['camLeft', -1], ['right', 1], ['camRight', 1]]) offs.push(G.input.on('dialog', a, () => n.step(d))); for (let k = 0; k < Math.min(4, N); k++) offs.push(G.input.on('dialog', 'slot' + (k + 1), (rep) => !rep && n.set(k))); }); offs.forEach((f) => f());
        const c = C[sel]; G.audio?.cry?.(c.id); acts[sel]?.play?.('cheer'); ask.innerHTML = `<b class="hd">Set off with ${esc(c.name)}?</b>`; const yn = ['Yes, off we go', 'Let me think'].map((t) => { const r = el('button', 'row', `<span class="row-t"><b>${t}</b></span>`, ask); r.type = 'button'; r.tabIndex = -1; return r; }); ask.classList.remove('hide'); cardEl.classList.add('asking'); foot.innerHTML = hints([['interact', 'Confirm'], ['back', 'Back']]);
        t0 = performance.now(); const a = await new Promise((done) => { const n = nav({ ctx: 'dialog', items: yn, onPick: (i) => { if (early(350)) return; n.destroy(); done(i); }, onBack: () => { n.destroy(); done(1); } }); }); picked = a === 0;
      }
      acts[sel]?.play?.('cheer'); sfx('levelup'); G.audio?.sting?.('starter'); st.goal = 0; await anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 520, fill: 'forwards' }).finished.catch(() => {});
    } finally { pop(); drag(); decks.forEach((d) => d.dispose()); st.dispose(); e.remove(); }
    return ids[sel];
  }

  /* ── credits ── */
  async credits() {
    const S = [['Fellkin', 'Crown of Albarrow'], ['The squad', G.state?.player?.name ?? 'You', 'Jory Ashdown', 'Prof. Marigold Penhallow'], ['Ground Captains', 'Fern Hathersage, Mossgate', 'Nerys Gale, Gullhaven'], ['On the touchline', 'Pip', 'Dot', 'Magnus', 'The Wayside Keepers', 'The lifeboat crew of Gullhaven'],
      ['Grounds and hedgerows', 'The turf cutters of the Long Hare', 'The Brasswick canal volunteers', 'Whoever keeps moving the stile'], ['Fellkin', 'Thirty kinds, all of them good sorts'], ['Music and noise', 'Every note made fresh, in your browser'], ['With thanks', 'To everyone who stands behind a goal in the rain', 'And to you, for playing']];
    const e = el('div', 'cr', `<svg class="cr-hare" viewBox="-20 -20 640 330" aria-hidden="true">${hareSvg()}</svg><div class="cr-roll"><div class="cr-logo">${wordmark()}</div>${S.slice(1).map(([h, ...l]) => `<section><h3>${h}</h3>${l.map((x) => `<p>${esc(x)}</p>`).join('')}</section>`).join('')}<div class="cr-end"><h1>Full time</h1><p>The gates stay open. Albarrow is yours to wander.</p></div></div><div class="cr-foot">${hints([['jump', 'Faster'], ['back', 'Skip']])}</div>`, this.root);
    const pop = G.input.push('dialog'); const roll = e.querySelector('.cr-roll'), hare = e.querySelector('.cr-hare'); let y = 0, over; const done = new Promise((r) => { over = r; }); const offs = [G.input.on('dialog', 'back', (rep) => !rep && over()), G.input.on('dialog', 'menu', (rep) => !rep && over())]; const len = () => roll.offsetHeight - e.offsetHeight * 0.36;
    this.roll = (dt) => { y += dt * e.offsetHeight * (G.input.isHeld('jump') || G.input.isHeld('interact') ? 0.42 : 0.082); const L = len(); hare.style.setProperty('--k', (clamp(y / L * 1.15) * (HARE.length + 1)).toFixed(3)); if (y >= L) { y = L; this.hold = (this.hold ?? 0) + dt; if (this.hold > 4.5) over(); } roll.style.transform = `translate3d(0,${-y.toFixed(1)}px,0)`; };
    anim(e, [{ opacity: 0 }, { opacity: 1 }], 500); await done; this.roll = null; this.hold = 0; offs.forEach((f) => f()); await anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).finished.catch(() => {}); pop(); e.remove();
  }
  update(raw) { this.roll?.(raw); }
}
const slideAll = (list, dx = -36) => [...list].forEach((c, i) => anim(c, [{ transform: `translateX(${dx / 16}rem)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: 60 + i * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));

/** A chalk turntable: turf collar, chalk top with a cut spiral, and a brass ring that lights when chosen. */
function plinth(r, tint = '#1F6E70') {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#F6F1E4'; x.fillRect(0, 0, 512, 512); x.translate(256, 256); x.lineCap = 'round'; x.strokeStyle = '#D8CDB2'; x.lineWidth = 9; for (const k of [0, 1, 2]) { x.rotate(Math.PI * 2 / 3); x.beginPath(); for (let a = 0; a < 7.6; a += 0.1) { const q = 20 + a * 21; x[a ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } x.stroke(); } x.lineWidth = 14; x.strokeStyle = tint; x.globalAlpha = 0.85; x.beginPath(); x.arc(0, 0, 232, 0, 7); x.stroke();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const group = new THREE.Group(), h = r * 0.16; const mk = (g, m) => { const o = new THREE.Mesh(g, m); group.add(o); return o; };
  const base = mk(new THREE.CylinderGeometry(r * 1.1, r * 1.2, h, 56), toon({ color: '#46506E', rim: 0.6 })); base.position.y = h / 2; const ring = mk(new THREE.TorusGeometry(r * 1.05, r * 0.028, 10, 72), glow({ color: '#FFB627', strength: 1 })); ring.rotation.x = Math.PI / 2; ring.position.y = h; const top = mk(new THREE.CylinderGeometry(r, r, h * 0.35, 56), [toon({ color: '#E9E0CB' }), toon({ map, rim: 0 }), toon({ color: '#E9E0CB' })]); top.position.y = h * 1.12;
  return { group, ring, lift: 0, top: h * 1.3, spin(a) { top.rotation.y = a; }, dispose() { map.dispose(); group.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach((m) => m.dispose()); } }); group.removeFromParent(); } };
}
