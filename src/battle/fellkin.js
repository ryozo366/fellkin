// One fellkin as plain data (survives JSON), and everything that changes it outside a battle turn.
//   { uid, id, nick, level, xp, hp, stats:{hp,atk,def,spa,spd,spe}, ivs, moves:[{id,pp}], status:null|'burn'|'poison'|'para'|'sleep', gilded, met }
import { CREATURES } from '../data/creatures.js';
import { MOVES } from '../data/moves.js';
export const MAX_LEVEL = 100, MAX_IV = 15, MAX_MOVES = 4;
export const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
/** Player-facing names. */
export const STAT_NAMES = { hp: 'HP', atk: 'Attack', def: 'Defence', spa: 'Spirit', spd: 'Resolve', spe: 'Speed', acc: 'Aim' };
export const STATUS_NAMES = { burn: 'burned', poison: 'poisoned', para: 'numbed', sleep: 'asleep' };
const GROWTH = { quick: 1.26, steady: 1.48, slow: 1.8 };
let serial = 0;
const newUid = () => `fk${Date.now().toString(36)}${(++serial).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
const speciesOf = (id) => CREATURES[id] ?? CREATURES.wagfinch;

/** Total XP a fellkin has when it reaches `level`. */
export const xpFor = (level, growth = 'steady') => (level <= 1 ? 0 : Math.round((GROWTH[growth] ?? GROWTH.steady) * level ** 2.7 + 2 * level));
/** Progress through the current level → { into, need, pct }. pct is 1 at the level cap. */
export function xpProgress(f) { const g = speciesOf(f.id).growth, a = xpFor(f.level, g), b = xpFor(f.level + 1, g); return f.level >= MAX_LEVEL ? { into: 0, need: 0, pct: 1 } : { into: f.xp - a, need: b - a, pct: Math.max(0, Math.min(1, (f.xp - a) / (b - a))) }; }
export const nameOf = (f) => f.nick || speciesOf(f.id).name;
export const isFainted = (f) => !(f.hp > 0);
export const maxPP = (id) => MOVES[id]?.pp ?? 1;

/** Works out the six stats from species, level and ivs. Returns them; does not touch f. */
export function calcStats(f) {
  const b = speciesOf(f.id).base, L = f.level, iv = f.ivs ?? {}; const v = (k) => Math.floor(((2 * b[k] + (iv[k] ?? 0) * 2) * L) / 100);
  return { hp: v('hp') + L + 12, atk: v('atk') + 5, def: v('def') + 5, spa: v('spa') + 5, spd: v('spd') + 5, spe: v('spe') + 5 };
}
/** The four most recent moves a species knows at a level, always with at least one that does damage. */
export function movesAt(id, level) {
  const known = []; for (const [l, m] of speciesOf(id).learn) if (l <= level && !known.includes(m)) known.push(m);
  const four = known.slice(-MAX_MOVES); if (!four.some((m) => MOVES[m].power > 0)) { const hit = known.filter((m) => MOVES[m].power > 0).at(-1); if (hit) four[0] = hit; }
  return four;
}
/** createFellkin('clovub', 5, { gilded, moves:[ids], ivs, rng, nick, met }) */
export function createFellkin(id, level, { gilded = false, moves = null, ivs = null, rng = Math.random, nick = null, met = null } = {}) {
  if (!CREATURES[id]) { console.warn('[fellkin] unknown species', id); id = 'wagfinch'; }
  level = Math.max(1, Math.min(MAX_LEVEL, Math.round(level) || 1)); const roll = () => Math.floor(rng() * (MAX_IV + 1));
  const f = { uid: newUid(), id, nick, level, xp: xpFor(level, CREATURES[id].growth), hp: 1, stats: null, ivs: ivs ?? { hp: roll(), atk: roll(), def: roll(), spa: roll(), spd: roll(), spe: roll() },
    moves: (moves?.length ? moves.filter((m) => MOVES[m]).slice(0, MAX_MOVES) : movesAt(id, level)).map((m) => ({ id: m, pp: maxPP(m) })), status: null, gilded: !!gilded, met };
  f.stats = calcStats(f); f.hp = f.stats.hp; return f;
}
/** Re-reads stats after a level or species change, keeping the damage taken. A fainted fellkin stays fainted. */
export function refresh(f) { const old = f.stats?.hp ?? 0; f.stats = calcStats(f); if (f.hp > 0) f.hp = Math.max(1, Math.min(f.stats.hp, f.hp + f.stats.hp - old)); return f.stats; }
export const knows = (f, id) => f.moves.some((m) => m.id === id);
/** Puts a move in a slot (or the next free one). Returns the forgotten move id, or null. */
export function teach(f, id, slot = f.moves.length) { if (knows(f, id) || slot < 0 || slot >= MAX_MOVES) return null; const old = f.moves[slot]?.id ?? null; f.moves[Math.min(slot, f.moves.length)] = { id, pp: maxPP(id) }; return old; }
/**
 * Adds XP and applies every level gained. Returns [{ level, learn, learned, stats }] in order:
 *   learned = moves that went straight into a free slot (already done) · learn = moves that still need a choice because all four slots are full.
 */
export function gainXp(f, amount) {
  const out = []; const c = speciesOf(f.id), cap = xpFor(MAX_LEVEL, c.growth); if (!(amount > 0) || f.level >= MAX_LEVEL) return out;
  f.xp = Math.min(cap, f.xp + Math.round(amount));
  while (f.level < MAX_LEVEL && f.xp >= xpFor(f.level + 1, c.growth)) {
    f.level++; const stats = refresh(f); const learn = [], learned = [];
    for (const [l, m] of c.learn) if (l === f.level && !knows(f, m)) { if (f.moves.length < MAX_MOVES) { teach(f, m); learned.push(m); } else learn.push(m); }
    out.push({ level: f.level, learn, learned, stats: { ...stats } });
  }
  return out;
}
/** Species id it is ready to become, or null. */
export const canEvolve = (f) => { const e = speciesOf(f.id).evolve; return e && f.level >= e.level ? e.to : null; };
/** Changes species in place. Returns { from, to, learn, learned } (same meaning as gainXp) or null if it is not ready. */
export function evolve(f, { force = false } = {}) {
  const e = speciesOf(f.id).evolve; if (!e || (!force && f.level < e.level)) return null;
  const from = f.id; const frac = xpProgress(f).pct; f.id = e.to; const g = CREATURES[e.to].growth; f.xp = Math.max(f.xp, Math.round(xpFor(f.level, g) + frac * (xpFor(f.level + 1, g) - xpFor(f.level, g)) * 0.999)); f.xp = Math.min(f.xp, xpFor(f.level + 1, g) - 1); refresh(f);
  const learn = [], learned = []; for (const [l, m] of CREATURES[e.to].learn) if (l > 1 && l >= e.level && l <= f.level && !knows(f, m)) { if (f.moves.length < MAX_MOVES) { teach(f, m); learned.push(m); } else learn.push(m); }
  return { from, to: e.to, learn, learned };
}
/** Full rest: HP, PP and ailments. */
export function heal(f) { f.stats = calcStats(f); f.hp = f.stats.hp; f.status = null; for (const m of f.moves) m.pp = maxPP(m.id); return f; }
/**
 * Uses a bag item on a fellkin, in or out of battle. Returns { ok, text, levels? }; nothing changes and nothing should be spent when ok is false.
 * (In battle, let BattleCore do it so that the events come out right.)
 */
export function applyItem(f, item) {
  const n = nameOf(f), no = { ok: false, text: 'It would not do any good just now.' }; if (!item) return no;
  if (item.revive) { if (f.hp > 0) return no; f.hp = Math.max(1, Math.floor(f.stats.hp * item.revive)); f.status = null; return { ok: true, text: `${n} is back on its feet!` }; }
  if (item.kind === 'xp') { if (f.level >= MAX_LEVEL) return no; return { ok: true, text: `${n} gained ${item.value} XP.`, levels: gainXp(f, item.value) }; }
  if (item.pp) { if (!f.moves.some((m) => m.pp < maxPP(m.id))) return no; for (const m of f.moves) m.pp = Math.min(maxPP(m.id), m.pp + item.pp); return { ok: true, text: `${n}'s moves feel fresh again.` }; }
  if (isFainted(f)) return no;
  if (item.hp) { if (f.hp >= f.stats.hp) return no; const a = f.hp; f.hp = Math.min(f.stats.hp, f.hp + item.hp); return { ok: true, text: `${n} recovered ${f.hp - a} HP.` }; }
  if (item.kind === 'cure') { if (!f.status) return no; f.status = null; return { ok: true, text: `${n} feels right as rain.` }; }
  return no;
}
/** XP for beating `foe` ({id, level}). share: 1 for those who fought, less for the rest. Lower-level fellkin catch up, higher ones slow down. */
export function xpYield(foe, level, { trainer = false, raid = false, share = 1 } = {}) {
  const base = (speciesOf(foe.id).xpYield * foe.level * (1 + foe.level / 140)) / 5; const gap = Math.max(0.35, Math.min(2.2, 1 + (foe.level - level) * 0.09));
  return Math.max(1, Math.round(base * gap * (trainer ? 1.5 : raid ? 2 : 1) * share));
}
/** Builds a trainer's team, or any [{id, level, moves?}] list. */
export const buildTeam = (team, opts = {}) => team.map((m) => (m.uid ? m : createFellkin(m.id, m.level, { moves: m.moves, gilded: m.gilded, ...opts })));
