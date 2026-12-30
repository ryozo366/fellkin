// Coaching: one short line the first time each thing matters, and never again on that save. Silent during scenes, and when key hints are off.
import { G } from '../core/game.js';
import { el, icon, kbd } from './kit.js';

const flag = (k) => !!G.state?.flags?.[k], hurt = () => (G.state?.party ?? []).some((f) => f.hp < f.stats.hp * 0.45), outdoors = () => (G.world?.space ?? 'overworld') === 'overworld';
/** In order of need. when: it matters now. done: they have worked it out, so never mention it. match: belongs to the command row of a battle. */
const TIPS = [
  { id: 'move', text: 'Walk with {up}{left}{down}{right}', when: () => true, done: (c) => c.walked > 3 },
  { id: 'look', text: 'Drag the mouse, or press {camLeft}{camRight}, to look around', when: (c) => c.walked > 3, done: (c) => c.turned > 0.6 },
  { id: 'talk', text: 'Press {interact} to talk to people and open doors', when: (c) => !!c.ui.hudView.label, done: (c) => c.talked },
  { id: 'star', text: 'The gold star on the compass shows where to go next', when: (c) => c.walked > 8 && c.ui.hudView.goalOn, done: () => flag('gifts') },
  { id: 'run', text: 'Hold {sprint} to run', when: (c) => c.walked > 18, done: (c) => c.ran > 0.8 || flag('bike') },
  { id: 'map', text: 'It is a fair walk. Press {map} for the map', when: () => flag('gifts'), done: (c) => c.mapped || Object.keys(G.state.visited ?? {}).length > 1 },
  { id: 'wild', text: 'Walk up to a wild fellkin to start a match', when: (c) => flag('gifts') && c.zone !== 'thistlecombe' && outdoors(), done: (c) => c.fought || Object.keys(G.state.guide?.caught ?? {}).length > 1 },
  { id: 'heal', text: 'Someone is hurt. Open the bag with {menu}, or follow the red heart to a place that heals', when: hurt, done: () => false },
  { id: 'bike', text: 'Press {bike} to hop on your bike', when: () => flag('bike') && outdoors() && !G.player?.riding, done: () => !!G.player?.riding },
  { id: 'raft', text: 'Your bike floats now. Ride it straight into the water', when: () => flag('raft') && outdoors(), done: () => !!G.player?.afloat },
  { id: 'catch', match: true, text: 'Wild ones can join you. Tire it out, then press {orb} for an orb', when: (c, b) => b.kind === 'wild' && c.ui.battle.orbs().length > 0, done: () => Object.keys(G.state.guide?.caught ?? {}).length > 1 },
  { id: 'surge', match: true, text: 'Hear that roar? Press {surge} to Surge, once a match', when: (c, b) => !!b.canSurge, done: (c, b) => !!b?.surge },
];
const HOLD = 9, SEEN = 1.6, GAP = 1.4;

export class Coach {
  constructor(ui, root) {
    this.ui = ui; this.el = el('div', 'coach off', `<div class="co-in"><span class="co-ic">${icon('whistle')}</span><p></p></div>`, root); this.el.setAttribute('role', 'status'); this.line = this.el.querySelector('p'); this.reset();
    G.bus.on('zone', (z) => { this.zone = z.id; }); G.bus.on('battleStart', (b) => { if (b.kind === 'wild') this.fought = true; });
    G.input.on('world', 'interact', () => { if (ui.hudView.label) this.talked = true; });
  }
  reset() { this.save = G.state; this.tip = null; this.t = 0; this.rest = 1.2; this.walked = this.turned = this.ran = 0; this.at = this.yaw = null; this.talked = this.fought = this.mapped = false; this.zone = ''; }
  get seen() { return (G.state.tips ??= {}); }
  /** The match command row, a walk in the open, or nowhere to speak. */
  place() {
    if (G.settings?.showHints === false || G.story?.scene || G.menus?.isOpen === true) return null; const B = this.ui.battle, view = B.el.dataset.view;
    if (B.active) return (view === 'root' || view === 'fight' && this.tip?.id === 'surge') && B.c && !B.c.dead ? 'match' : null; return G.mode === 'world' && G.input.context === 'world' && this.ui.hudView.shown && !(G.player?.frozen > 0) ? 'world' : null;
  }
  update(raw) {
    if (!G.state || G.mode === 'title' || G.mode === 'boot') return this.hide(); if (this.save !== G.state) { this.hide(); this.reset(); } if (G.menus?.isOpen === true && G.menus.tab === 'map') this.mapped = true;
    const p = G.player?.pos, cam = G.camera?.yaw, where = this.place(); if (where === 'world' && p?.isVector3) { const d = this.at ? Math.hypot(p.x - this.at.x, p.z - this.at.z) : 0; if (d < 2) this.walked += d; if (G.input.isHeld('sprint') && d > 0.02) this.ran += raw; if (this.yaw !== null && (G.input.mouse.dragging || G.input.isHeld('camLeft') || G.input.isHeld('camRight'))) this.turned += Math.abs(cam - this.yaw); (this.at ??= {}).x = p.x; this.at.z = p.z; this.yaw = cam; } else this.at = this.yaw = null;
    const b = this.ui.battle.c, T = this.tip;
    if (T) { this.t += raw; const known = T.done(this, b); if (!where || (where === 'match') !== !!T.match || known && this.t > SEEN || this.t > HOLD) { if (this.t > SEEN || known) this.seen[T.id] = 1; this.hide(); } return; }
    if (!where || (this.rest -= raw) > 0) return; for (const q of TIPS) { if (this.seen[q.id] || !!q.match !== (where === 'match') || !q.when(this, b)) continue; if (q.done(this, b)) { this.seen[q.id] = 1; continue; } return this.show(q); }
  }
  show(tip) { this.tip = tip; this.t = 0; this.line.innerHTML = tip.text.replace(/\{(\w+)\}/g, (_, a) => kbd(a)); this.el.classList.toggle('match', !!tip.match); this.el.classList.remove('off'); }
  hide() { if (!this.tip) return; this.tip = null; this.rest = GAP; this.el.classList.add('off'); }
}
