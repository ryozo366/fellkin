// Tweens and timed waits driven by the game clock, so hitstop / speed multiplier / pause affect them.
import { ease } from './math.js';
const live = new Set();
/** tween(ms, t => ..., easeName|fn, {raw:true ignores timeScale}) -> Promise ; .cancel() available */
export function tween(ms, fn, e = 'inOut', { raw = false } = {}) {
  const f = typeof e === 'function' ? e : ease[e]; let done;
  const job = { t: 0, ms: Math.max(1, ms), fn, f, raw };
  const p = new Promise((r) => { done = r; }); job.done = done; live.add(job); fn(f(0), 0);
  p.cancel = () => { if (live.delete(job)) done(false); };
  p.finish = () => { if (live.delete(job)) { fn(f(1), 1); done(true); } };
  return p;
}
export const wait = (ms, o) => tween(ms, () => {}, 'linear', o);
export function updateTweens(dt, rawDt) {
  for (const j of [...live]) { j.t += (j.raw ? rawDt : dt) * 1000; const k = Math.min(1, j.t / j.ms);
    try { j.fn(j.f(k), k); } catch (e) { console.error('[tween]', e); live.delete(j); j.done(false); continue; }
    if (k >= 1) { live.delete(j); j.done(true); } }
}
