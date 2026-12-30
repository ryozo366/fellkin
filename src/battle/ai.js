// How the other side thinks. chooseAction works for either side, so tests and auto-play can use it too.
//   0 cheerful: mostly random, leaning towards what hurts · 1 sensible: type-aware with a wobble · 2 shrewd: finishes, sets up, heals, swaps out of trouble, Surges its ace
import { getMove, surgeFor } from '../data/moves.js';
import { ITEMS } from '../data/items.js';
const IS_WEATHER_FOR = { sunny: 'Ember', rain: 'Tide', storm: 'Volt', snow: 'Frost', fog: 'Shade' };

/** Best average damage b can do to t with what it has. */
export function bestHit(core, b, t, surging = false) { let best = 0; for (const m of core.moveOptions(b)) if (m.ok) best = Math.max(best, core.expected(b, t, surging ? surgeFor(m.id) : getMove(m.id))); return best; }
/** Scores one move in "percent of the target's health", with useful effects converted to the same scale. */
export function scoreMove(core, b, t, id, { surging = false, clever = true, incoming = null } = {}) {
  const mv = surging ? surgeFor(id) : getMove(id), e = mv.effect ?? {}, s = core.state; const boss = !!core.den && b === core.foe;
  if (mv.kind !== 'status') {
    if (core.effOn(mv, t) === 0) return 0; const dmg = core.expected(b, t, mv), pct = Math.min(1.05, dmg / Math.max(1, t.hp)) * 100; let v = pct;
    if (clever && pct >= 100) v += 30 + (mv.prio > 0 ? 25 : 0); if (e.recoil) v -= clever ? 6 : 0; if (e.drain && b.pct < 0.8) v += 6; if (e.status && !t.status) v += 10 * (e.chance ?? 1); if (e.foe) v += 6 * (e.stageChance ?? 1); if (e.self) v += Object.values(e.self)[0] > 0 ? 6 : -6; if (e.trap && !t.trap) v += 6;
    return Math.max(1, v);
  }
  if (mv.surge) return 4; if (e.heal && b.lastMove && getMove(b.lastMove).effect?.heal) return 6;
  const hit = incoming ?? bestHit(core, t, b); const danger = hit / Math.max(1, b.hp), first = core.speed(b) >= core.speed(t); const safe = danger < (first ? 0.55 : 0.4);
  if (e.heal && b.hp < b.max * 0.6) return boss ? 5 : (danger < 1 || first) && hit < b.f.stats.hp * (e.heal + 0.1) ? 48 + (1 - b.pct) * 40 : 14;
  if (e.heal && !e.self) return e.cure && b.status ? 30 : 0;
  if (e.protect) return b.guardRun ? 1 : t.status === 'poison' || t.status === 'burn' || t.surge ? 26 : 7;
  if (e.status) { if (!core.canCatchStatus(t, e.status) || core.effOn(mv, t) === 0) return 0; const base = { sleep: 46, para: first ? 24 : 38, burn: t.f.stats.atk > t.f.stats.spa ? 36 : 24, poison: 32 }[e.status]; return base * ((mv.acc ?? 100) / 100) * (t.pct > 0.4 ? 1 : 0.4); }
  if (e.foe) { const k = Object.keys(e.foe)[0]; return t.stages[k] <= -2 ? 2 : (safe ? 20 : 9) * (t.pct > 0.5 ? 1 : 0.3); }
  if (e.self) { let v = 0; for (const [k, d] of Object.entries(e.self)) { const phys = b.f.stats.atk >= b.f.stats.spa; if (b.stages[k] >= 2) continue; v += d * (k === 'spe' ? (first ? 2 : 14) : k === 'atk' ? (phys ? 17 : 3) : k === 'spa' ? (phys ? 3 : 17) : 10); } return v * (safe ? 1 : 0.35) * (b.pct > 0.55 ? 1 : 0.4) + (e.heal && b.pct < 0.8 ? 12 : 0); }
  if (e.weather) return s.weather.name === e.weather && (s.weather.summoned || e.weather !== 'sunny') ? 0 : b.f.moves.some((m) => getMove(m.id).power && getMove(m.id).type === IS_WEATHER_FOR[e.weather]) && safe ? 24 : 6;
  if (e.hazard) { const team = t.side === 'me' ? core.party : core.foes; return s.ground[t.side].molehills || team.filter((f) => f.hp > 0).length < 2 ? 0 : safe ? 30 : 10; }
  return 3;
}
const others = (core, side) => (side === 'foe' ? core.foes : core.party).map((f, i) => i).filter((i) => i !== core.state[side].index && (side === 'foe' ? core.foes : core.party)[i].hp > 0);
/** How well a benched fellkin would do against t: damage dealt minus damage taken, in health bars. */
export function matchup(core, f, t) {
  const b = Object.create(Object.getPrototypeOf(core.me)); b.side = t.side === 'me' ? 'foe' : 'me'; b.ally = null; b.stages = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0 }; b.index = -1; b.f = f; b.mul = 1; b.max = f.stats.hp; b.hp = f.hp; b.surge = 0; b.trap = 0;
  const give = bestHit(core, b, t) / Math.max(1, t.hp), take = bestHit(core, t, b) / Math.max(1, b.hp); return Math.min(1.2, give) - Math.min(1.5, take) * 0.9 + (core.speed(b) > core.speed(t) ? 0.1 : 0);
}
export function chooseAction(core, side = 'foe', tier = core.ai) {
  const b = core.state[side], t = core.other(b), rng = core.rng; const opts = core.moveOptions(b).filter((m) => m.ok); if (!b.f || b.down || !opts.length) return { type: 'move', index: 0 };
  const bench = others(core, side), ace = !bench.length, boss = !!core.den && side === 'foe';
  const surge = core.canSurge(side) && ace && !b.surge && b.status !== 'sleep' && (tier < 2 || b.pct > 0.3 || core.speed(b) > core.speed(t)); const surging = !boss && (surge || b.surge > 0);
  if (tier <= 0 && !surging) { const w = opts.map((m) => { const mv = getMove(m.id); return mv.kind === 'status' ? (b.turns < 3 ? (core.trainer ? 34 : 20) : 6) : 8 + Math.min(70, scoreMove(core, b, t, m.id, { clever: false })); }); let k = rng() * w.reduce((p, c) => p + c, 0); for (let i = 0; i < opts.length; i++) { k -= w[i]; if (k <= 0) return { type: 'move', index: opts[i].index }; } return { type: 'move', index: opts[0].index }; }
  const incoming = bestHit(core, t, b); let best = opts[0], top = -Infinity;
  for (const m of opts) { const wob = tier >= 2 ? 0.92 + rng() * 0.16 : 0.7 + rng() * 0.6; const v = scoreMove(core, b, t, m.id, { surging, clever: tier >= 2, incoming }) * wob + rng() * 0.5; if (v > top) { top = v; best = m; } }
  if (side === 'foe' && !boss && !surging && tier >= 1) {
    const kit = Object.keys(core.bag).find((id) => core.bag[id] > 0 && ITEMS[id]?.hp); if (kit && b.pct < 0.35 && b.hp > 1 && top < 100 && (ace || tier < 2 || bench.length < 2)) return { type: 'item', id: kit };
  }
  if (tier >= 2 && !boss && !b.surge && !b.trap && bench.length && core.foeSwitches < 2 && b.turns > 0 && b.pct > 0.35 && top < 22 && incoming > b.hp * 0.45) {
    const last = bench.length > 1 ? bench.filter((i) => i !== core.foes.length - 1) : []; let pick = -1, m = matchup(core, b.f, t) + 0.5; for (const i of last) { const v = matchup(core, core.foes[i], t); if (v > m) { m = v; pick = i; } } if (pick >= 0) return { type: 'switch', index: pick };
  }
  return surge ? { type: 'move', index: best.index, surge: true } : { type: 'move', index: best.index };
}
/** Who comes on next: in order for most, the best match for shrewd ones. The ace (last in the team) always waits. */
export function chooseNext(core) {
  const alive = core.foes.map((f, i) => i).filter((i) => core.foes[i].hp > 0); if (!alive.length) return -1; if (alive.length === 1) return alive[0]; const pool = alive.filter((i) => i !== core.foes.length - 1);
  if (core.ai < 2 || core.me.down) return pool[0]; let pick = pool[0], m = -Infinity; for (const i of pool) { const v = matchup(core, core.foes[i], core.me); if (v > m) { m = v; pick = i; } } return pick;
}
export function chooseAllyMove(core, al) { let best = null, top = -1; for (const m of al.f.moves) { const mv = getMove(m.id); if (mv.kind === 'status') continue; const v = core.expected(al, core.foe, mv) * (0.7 + core.rng() * 0.6); if (v > top) { top = v; best = m.id; } } return best ?? 'shoulder_barge'; }
