// The chalk ribbon: spoken lines with a typewriter, choices and text entry. One ribbon, one queue.
import './dialogue.css';
import { G } from '../core/game.js';
import { anim, DB, el, esc, hints, kbd, keyName, nav, portrait, sfx } from './kit.js';

export const CPS = { slow: 26, normal: 48, fast: 95, instant: 1e9 };
export const textSpeed = () => CPS[G.settings?.textSpeed] ?? CPS.normal;
const PAGE = 168;
/** Break an over-long line into ribbon-sized pages, at sentence ends when possible. */
export function paginate(text, max = PAGE) {
  const out = []; let s = String(text ?? '').trim();
  while (s.length > max) { const cut = s.slice(0, max + 1); let k = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '), cut.lastIndexOf('\u2026 ')); k = k > max * 0.4 ? k + 1 : cut.lastIndexOf(' '); if (k < 1) k = max; out.push(s.slice(0, k).trim()); s = s.slice(k).trim(); }
  out.push(s); return out;
}
/** Typewriter over a DOM node. *stars* mark emphasis. All letters are laid out from the start, so words never jump lines. */
export class Typer {
  constructor(node) { this.node = node; this.chars = []; this.n = 0; this.t = 0; this.done = true; this.pitch = 1; }
  set(text, pitch = 1) {
    this.pitch = pitch; this.n = 0; this.t = 0; this.node.textContent = ''; this.chars = []; this.node.setAttribute('aria-label', text.replace(/\*/g, '')); const f = document.createDocumentFragment(); let strong = false;
    for (const word of text.split(/(\s+)/)) { const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true'); for (const ch of word) { if (ch === '*') { strong = !strong; continue; } const s = document.createElement('span'); s.textContent = ch; s.className = strong ? 'c em' : 'c'; w.appendChild(s); this.chars.push(s); } f.appendChild(w); }
    this.node.appendChild(f); this.done = !this.chars.length; if (textSpeed() > 1e6) this.finish();
  }
  finish() { while (this.n < this.chars.length) this.chars[this.n++].classList.add('v'); this.done = true; }
  update(dt, k = 1) {
    if (this.done) return; this.t += dt * textSpeed() * k;
    while (this.t >= 1 && this.n < this.chars.length) { const c = this.chars[this.n++], ch = c.textContent; c.classList.add('v'); this.t -= 1; if (/[.!?\u2026]/.test(ch) && this.n < this.chars.length) this.t -= 11; else if (/[,;:\u2014]/.test(ch)) this.t -= 5; if (this.n % 3 === 1 && /\w/.test(ch)) sfx('text_blip', { pitch: this.pitch * (0.95 + (ch.charCodeAt(0) % 7) * 0.018), vol: 0.5 }); }
    if (this.n >= this.chars.length) this.done = true;
  }
}
const voice = (name) => { let h = 7; for (const c of String(name ?? '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 0.82 + (h % 40) / 100; };

export class Dialogue {
  constructor(ui, root) {
    this.ui = ui; this.chain = Promise.resolve(); this.busy = 0; this.cur = null; this.hold = 0; this.face = '';
    this.el = el('div', 'dlg off', `<div class="dlg-face"></div><div class="dlg-rib live"><p class="dlg-text"></p><div class="dlg-next">${kbd('interact')}<i></i></div></div><div class="dlg-tab"><span class="hd"></span></div><div class="dlg-side"></div>`, root); this.el.setAttribute('role', 'dialog');
    const q = (s) => this.el.querySelector(s); this.rib = q('.dlg-rib'); this.text = q('.dlg-text'); this.next = q('.dlg-next'); this.tab = q('.dlg-tab'); this.name = q('.dlg-tab span'); this.side = q('.dlg-side'); this.faceEl = q('.dlg-face'); this.text.setAttribute('aria-live', 'polite'); this.typer = new Typer(this.text);
    this.rib.addEventListener('click', () => { if (G.input.context === 'dialog') this.advance(); });
    for (const a of ['interact', 'jump', 'click']) G.input.on('dialog', a, (rep) => !rep && this.advance());
  }
  get open() { return this.busy > 0; }
  queue(job) { this.busy++; const p = this.chain.then(async () => { G.input.push('dialog'); clearTimeout(this.closing); this.ui.onDialog(true); try { return await job(); } finally { G.input.pop('dialog'); this.cur = null; this.busy--; if (!this.busy) this.closing = setTimeout(() => this.close(), 90); } }); this.chain = p.catch(() => {}); return p; }
  close() { if (this.busy) return; this.el.classList.add('off'); this.next.classList.remove('on'); this.ui.onDialog(false); }
  /** Dress the ribbon for a line and start typing it. */
  begin(text, speaker, face) {
    const who = speaker && typeof speaker === 'object' ? speaker.name ?? speaker.label ?? '' : speaker ?? ''; const was = this.el.classList.contains('off'); this.el.classList.remove('off');
    if (this.name.textContent !== who) { this.name.textContent = who; if (who) anim(this.tab, [{ transform: 'translateX(-1rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' }); } this.tab.classList.toggle('hide', !who); this.setFace(face);
    if (was) anim(this.rib, [{ transform: 'translateX(-3rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
    this.next.classList.remove('on'); this.typer.set(text, voice(who)); this.age = 0;
  }
  setFace(face) {
    let id = face && typeof face === 'object' && !(face instanceof Element) ? face.id : face; if (id === true) id = null; const key = id instanceof Element ? 'node' : id ?? ''; if (key === this.face && key !== 'node') return; this.face = key; this.faceEl.innerHTML = ''; this.el.classList.remove('faced'); if (!id) return;
    if (id instanceof Element) { this.faceEl.appendChild(id); this.el.classList.add('faced'); return; }
    const human = face.kind === 'human' || !DB.CREATURES[id]; const c = portrait(id, { size: 168, kind: human ? 'human' : 'creature', crop: human ? 'bust' : 'face', gilded: !!face.gilded }); this.faceEl.appendChild(c); c.ready.then(() => { if (this.face === key && c.classList.contains('done') && !c.missing) this.el.classList.add('faced'); });
  }
  advance() { const c = this.cur; if (!c) return; if (!this.typer.done) { this.typer.finish(); return; } if (this.age < 0.06) return; if (c.kind === 'say') { sfx('ui_ok', { vol: 0.5 }); c.done(); } }
  /** say('Hello') | say(['One','Two'], { speaker, portrait, auto:true|ms, onLine(i) }). A line may also be { text, speaker, portrait, auto }. */
  say(lines, { speaker = null, portrait: face = null, auto = false, onLine = null } = {}) {
    const pages = []; (Array.isArray(lines) ? lines : [lines]).forEach((l, i) => { if (l == null || l === '') return; const o = typeof l === 'object' ? l : { text: l }; paginate(o.text).forEach((t, k) => pages.push({ text: t, line: k ? -1 : i, speaker: o.speaker ?? speaker, face: o.portrait ?? face, auto: o.auto ?? auto })); });
    if (!pages.length) return Promise.resolve();
    return this.queue(async () => { for (const p of pages) { if (p.line >= 0) onLine?.(p.line); this.begin(p.text, p.speaker, p.face); await new Promise((done) => { this.cur = { kind: 'say', done, auto: p.auto === true ? 1100 + p.text.length * 34 : +p.auto || 0 }; }); } });
  }
  choose(prompt, options, { cancel = false, speaker = null, portrait: face = null, start = 0 } = {}) {
    return this.queue(async () => {
      this.side.innerHTML = ''; if (prompt) { this.begin(prompt, speaker, face); await new Promise((done) => { this.cur = { kind: 'ask', done }; }); } else { this.el.classList.remove('off'); this.rib.classList.add('hide'); this.tab.classList.add('hide'); this.setFace(null); }
      const box = el('div', 'dlg-opts', '', this.side); const rows = options.map((o, i) => { const v = typeof o === 'string' ? { label: o } : o; const r = el('button', 'row', `<span class="row-t"><b>${esc(v.label)}</b>${v.sub ? `<small>${esc(v.sub)}</small>` : ''}</span>${i < 4 && options.length > 1 ? `<kbd>${keyName('slot' + (i + 1))}</kbd>` : ''}`, box); r.type = 'button'; r.tabIndex = -1; if (v.disabled) r.setAttribute('aria-disabled', 'true'); anim(r, [{ transform: 'translateX(2.5rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, delay: i * 35, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); return r; });
      el('div', 'dlg-keys', hints([['interact', 'Choose'], ...(cancel ? [['back', typeof cancel === 'string' ? cancel : 'Back']] : [])]), this.side); this.cur = { kind: 'wait' }; const offs = [], t0 = performance.now(), fresh = () => performance.now() - t0 < 180;   // a press meant for the line before must not answer the question
      const i = await new Promise((done) => { const n = nav({ ctx: 'dialog', items: rows, start, onPick: (k) => !fresh() && done(k), onBack: cancel ? () => done(-1) : null }); offs.push(() => n.destroy()); for (let k = 0; k < Math.min(4, rows.length); k++) offs.push(G.input.on('dialog', 'slot' + (k + 1), (rep) => { if (!rep) { n.set(k); rows[k].click(); } })); });
      offs.forEach((f) => f()); this.side.innerHTML = ''; this.rib.classList.remove('hide'); return i;
    });
  }
  ask(prompt, def = '', max = 12) {
    return this.queue(async () => {
      this.side.innerHTML = ''; this.begin(prompt, null, null); await new Promise((done) => { this.cur = { kind: 'ask', done }; }); this.cur = { kind: 'wait' };
      const box = el('form', 'dlg-ask live', `<input type="text" autocomplete="off" spellcheck="false" maxlength="${max}" aria-label="${esc(prompt)}"><button class="btn on live" type="submit"><span>Done ${kbd('Enter')}</span></button>`, this.side); const inp = box.querySelector('input'); inp.value = def; inp.focus(); inp.select();
      const offs = [], again = () => { inp.focus({ preventScroll: true }); }; for (const a of ['interact', 'jump']) offs.push(G.input.on('dialog', a, (rep) => !rep && again()));   // clicked away: any press brings the pen back
      const v = await new Promise((done) => { for (const a of ['menu', 'back']) offs.push(G.input.on('dialog', a, (rep) => { if (!rep) { sfx('ui_back'); done(def); } })); box.onsubmit = (e) => { e.preventDefault(); sfx('ui_ok'); done(inp.value); }; inp.onkeydown = (e) => { if (e.code === 'Escape') { e.preventDefault(); sfx('ui_back'); done(def); } if (e.code === 'Tab') e.preventDefault(); }; inp.oninput = () => sfx('text_blip', { vol: 0.5 }); });
      offs.forEach((f) => f()); inp.blur(); this.side.innerHTML = ''; G.input.canvas?.focus?.({ preventScroll: true }); return v.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim() || def;
    });
  }
  update(raw) {
    const c = this.cur; if (!c || c.kind === 'wait') return; this.age += raw; const held = this.age > 0.35 && (G.input.isHeld('interact') || G.input.isHeld('jump')); this.typer.update(raw, held ? 3 : c.kind === 'ask' ? 1.8 : 1); if (!this.typer.done) { this.hold = 0; return; }
    if (c.kind === 'ask') { this.hold += raw; if (this.hold > 0.1) c.done(); return; }
    this.next.classList.add('on'); if (c.auto) { this.hold += raw * 1000; if (this.hold >= c.auto) { this.hold = 0; c.auto = 0; c.done(); } }
  }
}
