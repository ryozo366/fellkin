// G.ui: owns every layer outside the menus and hands work to the screen that draws it.
import { G } from '../core/game.js';
import { anim, el, root, uiScale } from './kit.js';
import { Hud } from './hud.js';
import { Dialogue } from './dialogue.js';
import { Title } from './title.js';
import { BattleHud } from './battlehud.js';
import { Coach } from './coach.js';

export class UI {
  constructor() {
    const r = this.root = root(); this.bars = el('div', 'ui-bars', '<i></i><i></i>', r); this.shade = el('div', 'ui-fade', '', r); this.shadeA = 0;
    this.hudView = new Hud(this, r); this.battle = new BattleHud(this, r); this.dialogue = new Dialogue(this, r); this.titles = new Title(this, r); this.coach = new Coach(this, r);
    const hints = () => r.classList.toggle('nohints', G.settings?.showHints === false); hints(); G.bus.on('settings', hints);
  }
  init() {}
  update(dt, raw) { this.hudView.update(dt, raw); this.dialogue.update(raw * Math.max(1, G.engine?.timeScale ?? 1)); this.battle.update(dt, raw); this.titles.update(raw); this.coach.update(raw); }

  loading(p, label) { this.titles.loading(p, label); }
  loadingDone() { return this.titles.loadingDone(); }
  titleScreen() { return this.titles.titleScreen(); }
  starterPick(ids) { return this.page(() => this.titles.starterPick(ids)); }
  newGame() { return this.page(() => this.titles.newGame()); }
  credits() { return this.page(() => this.titles.credits()); }
  async page(show) { this.hudView.cover(true); try { return await show(); } finally { this.hudView.cover(false); } }

  prompt(label) { this.hudView.prompt(label); }
  toast(text, o) { this.hudView.toast(text, o); }
  banner(title, sub) { return this.hudView.banner(title, sub); }
  hud(on) { this.hudView.show(on); }
  quest(text, target) { this.hudView.quest(text, target); }

  say(lines, o) { return this.dialogue.say(lines, o); }
  choose(prompt, options, o) { return this.dialogue.choose(prompt, options, o); }
  ask(prompt, def, max) { return this.dialogue.ask(prompt, def, max); }
  onDialog(on) { this.hudView.quiet(on); this.battle.dialog(on); }

  /** Fade the whole screen towards `color` (alpha 1) or back to the picture (alpha 0). */
  fade(alpha, ms = 450, color = null) {
    const s = this.shade, from = this.shadeNow(); if (color) s.style.background = color; else if (from < 0.02) s.style.background = '#12141F'; this.shadeAnim?.cancel(); this.shadeA = alpha; s.style.opacity = alpha; s.classList.toggle('on', alpha > 0.5);
    if (ms <= 0 || from === alpha) return Promise.resolve(); const a = this.shadeAnim = anim(s, [{ opacity: from }, { opacity: alpha }], { duration: ms, easing: 'ease-in-out' }); return a.finished.then(() => {}, () => {});
  }
  shadeNow() { return +getComputedStyle(this.shade).opacity || 0; }
  letterbox(on) { this.bars.classList.toggle('on', !!on); }
  get scale() { return uiScale(); }
}
