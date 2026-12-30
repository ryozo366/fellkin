// Tether Orbs: the odds, and the three wobbles.
import { ITEMS } from '../data/items.js';
const ST = { sleep: 2, para: 1.5, burn: 1.5, poison: 1.5 };
/** Multiplier of an orb where it is thrown. Dusk Orbs only shine at night or in a den. */
export const orbValue = (id, { night = false, den = false } = {}) => { const o = ITEMS[id]; if (!o || o.kind !== 'orb') return 1; return o.dayValue && !night && !den ? o.dayValue : o.value; };
/**
 * rate = catchRate · orb · status · (1 − ⅔ · hp%) · bonus. Each of three wobbles then holds with probability (rate / 255) ^ ¼.
 * levelGap: how far the fellkin outlevels your best one. Beyond 8 levels it stops listening, down to a tenth of the odds.
 */
export function captureRate({ catchRate, hp, max, status = null, orb = 1, bonus = 1, levelGap = 0 }) {
  const wary = levelGap <= 8 ? 1 : Math.max(0.1, 1 - (levelGap - 8) * 0.07);
  return Math.max(0.5, catchRate * orb * (ST[status] ?? 1) * (1 - (2 / 3) * Math.max(0, Math.min(1, hp / Math.max(1, max)))) * bonus * wary);
}
export const wobbleChance = (rate) => (rate >= 255 ? 1 : Math.pow(rate / 255, 0.25));
/** Chance that all three checks hold, 0..1. For the odds hint in the orb picker. */
export const captureChance = (o) => wobbleChance(captureRate(o)) ** 3;
/** → { wobbles 0..3, caught } */
export function attempt(o, rng, always = false) {
  if (always) return { wobbles: 3, caught: true };
  const p = wobbleChance(captureRate(o)); let n = 0; while (n < 3 && rng() < p) n++;
  // The last check decides between "so close" and "tethered": two good wobbles and a third failure still shows three.
  return n === 3 ? { wobbles: 3, caught: true } : { wobbles: n === 2 ? (rng() < 0.5 ? 3 : 2) : n, caught: false };
}
