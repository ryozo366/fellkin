// Keyboard/mouse → actions, delivered to the top input context only.
// F2 is reserved for the dev panel and must never appear in BINDINGS.
export const BINDINGS = {
  up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
  camLeft: ['ArrowLeft'], camRight: ['ArrowRight'], camUp: ['ArrowUp'], camDown: ['ArrowDown'],
  sprint: ['ShiftLeft', 'ShiftRight'], jump: ['Space'], interact: ['KeyE', 'Enter'],
  back: ['KeyQ', 'Backspace'], menu: ['Tab', 'Escape'], bike: ['KeyB'], mute: ['KeyM'], map: ['KeyN'],
  surge: ['KeyR'], orb: ['KeyT'], slot1: ['Digit1'], slot2: ['Digit2'], slot3: ['Digit3'], slot4: ['Digit4'],
};
const ACTION_OF = new Map(); for (const [a, ks] of Object.entries(BINDINGS)) for (const k of ks) ACTION_OF.set(k, [...(ACTION_OF.get(k) ?? []), a]);
export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.held = new Set(); this.stack = ['boot']; this.handlers = new Map(); this.global = new Map();
    this.mouse = { dx: 0, dy: 0, wheel: 0, dragging: false, x: 0, y: 0 };
    addEventListener('keydown', (e) => {
      if (e.code === 'F2') return;                                   // dev panel owns it
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
      const acts = ACTION_OF.get(e.code); if (!acts || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault(); this.held.add(e.code); if (!e.repeat) acts.forEach((a) => this.press(a));
      else acts.forEach((a) => this.press(a, true));
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => { this.held.clear(); this.mouse.dragging = false; });
    canvas.addEventListener('pointerdown', (e) => { if (e.button === 0 || e.button === 2) { this.mouse.dragging = true; this.mouse.moved = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} } canvas.focus({ preventScroll: true }); });
    canvas.addEventListener('pointermove', (e) => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (this.mouse.dragging) { this.mouse.dx += e.movementX; this.mouse.dy += e.movementY; this.mouse.moved += Math.abs(e.movementX) + Math.abs(e.movementY); } });
    const up = () => { if (this.mouse.dragging && (this.mouse.moved ?? 0) < 4) this.press('click'); this.mouse.dragging = false; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { this.mouse.dragging = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => { this.mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  }
  get context() { return this.stack[this.stack.length - 1]; }
  push(ctx) { this.stack.push(ctx); return () => this.pop(ctx); }
  pop(ctx) { const i = this.stack.lastIndexOf(ctx); if (i > 0) this.stack.splice(i, 1); }
  setBase(ctx) { this.stack[0] = ctx; }
  /** on('dialog','interact',(isRepeat)=>...) ; ctx '*' = every context. Returns an unsubscribe. */
  on(ctx, action, fn) { const k = ctx + ':' + action; (this.handlers.get(k) ?? this.handlers.set(k, new Set()).get(k)).add(fn); return () => this.handlers.get(k)?.delete(fn); }
  press(action, repeat = false) { const c = this.context; for (const k of [c + ':' + action, '*:' + action]) for (const fn of [...(this.handlers.get(k) ?? [])]) { try { fn(repeat); } catch (e) { console.error('[input]', k, e); } } }
  isHeld(action) { return BINDINGS[action]?.some((k) => this.held.has(k)) ?? false; }
  /** Movement vector; zero unless ctx is on top. */
  axis(ctx = 'world') { if (this.context !== ctx) return { x: 0, y: 0 }; const x = this.isHeld('right') - this.isHeld('left'), y = this.isHeld('up') - this.isHeld('down'); const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; }
  endFrame() { this.mouse.dx = this.mouse.dy = this.mouse.wheel = 0; }
}
