// Shared helpers for the battle tests: a simple human-like player, a match runner and an event-order referee.
import { BattleCore } from '../../src/battle/core.js';
import { canEvolve, createFellkin, evolve, gainXp, heal } from '../../src/battle/fellkin.js';
import { bestHit, matchup } from '../../src/battle/ai.js';
import { getMove, surgeFor } from '../../src/data/moves.js';
import { makeRng } from '../../src/core/math.js';
export const team = (list, rng, opts = {}) => list.map(([id, level, ...moves]) => createFellkin(id, level, { rng, moves: moves.length ? moves : null, ...opts }));

/** Picks the move that hurts most, drinks a tonic when low, Surges its strongest when it can, and swaps out of a plainly bad match-up now and then. */
export function simplePlayer(core, { tonic = 'tonic', swaps = true } = {}) {
  const s = core.state, { me, foe } = s, o = core.actions();
  if (s.phase === 'replace') { let best = o.switches[0], top = -Infinity; for (const i of o.switches) { const v = matchup(core, core.party[i], foe); if (v > top) { top = v; best = i; } } return { type: 'switch', index: best }; }
  if (s.phase === 'catch') return { type: 'run' };
  const surging = me.surge > 0; const pick = (sg) => { let b = null, v = -1; for (const m of o.moves) { if (!m.ok) continue; const x = core.expected(me, foe, sg ? surgeFor(m.id) : getMove(m.id)); if (x > v) { v = x; b = m; } } return b; };
  const m = pick(surging), dmg = core.expected(me, foe, surging ? surgeFor(m.id) : getMove(m.id)), take = bestHit(core, foe, me);
  if (tonic && o.canItem && me.pct < 0.35 && dmg < foe.hp && take < me.hp + 40 && take < me.max * 0.6) return { type: 'item', id: tonic, target: me.index };
  if (swaps && !surging && o.switches.length && me.turns === 0 && me.pct > 0.5 && dmg < foe.hp * 0.25 && take > me.hp * 0.45) { let best = -1, top = matchup(core, me.f, foe) + 0.5; for (const i of o.switches) { const v = matchup(core, core.party[i], foe); if (v > top) { top = v; best = i; } } if (best >= 0) return { type: 'switch', index: best }; }
  if (o.canSurge && (foe.surge || !o.switches.length || core.foes.filter((f) => f.hp > 0).length === 1)) return { type: 'move', index: pick(true).index, surge: true };
  return { type: 'move', index: m.index };
}
export function randomPlayer(core) {
  const o = core.actions(), r = core.rng; if (core.state.phase === 'replace') return { type: 'switch', index: r.pick(o.switches) };
  if (r() < 0.06) return { type: 'item', id: r.pick(['tonic', 'balm', 'strong_tonic', 'revive_bell', 'elixir', 'orb_copper', 'nonsense']), target: r.int(0, core.party.length - 1) };
  if (core.kind === 'wild' && r() < 0.05) return { type: 'orb', id: 'orb_copper' }; const l = o.list.filter((a) => !a.open && (a.type !== 'run' || r() < 0.1)); return l.length ? r.pick(l) : { type: 'orb', id: 'orb_gilt' };
}
/** Plays to the end. check(events, core) runs on every batch. */
export function play(core, player, { check = null, limit = 600, each = null } = {}) {
  const all = []; const take = (ev) => { check?.(ev, core); all.push(...ev); }; take(core.begin()); let n = 0;
  while (!core.over && n++ < limit) { each?.(core); const a = player(core); take(core.state.phase === 'replace' ? core.replace(a.index) : core.turn(a)); }
  return { outcome: core.state.outcome, turns: core.state.turn, steps: n, events: all };
}
/** Win rate over n seeded matches. mine(rng) and theirs(rng) build fresh teams. */
export function winRate(n, make, player = simplePlayer) { let w = 0, t = 0, left = 0; for (let i = 0; i < n; i++) { const core = make(makeRng(1000 + i * 7919)); const r = play(core, player); if (r.outcome === 'win') { w++; left += core.party.filter((f) => f.hp > 0).length; } t += r.turns; } return { rate: w / n, turns: t / n, left: left / Math.max(1, w) }; }

/** Throws on anything the presenter could not play: wrong order, wrong sums, NaN, HP out of range, acts by the fallen. */
export function referee() {
  const on = { me: null, foe: null }; let ended = false, begun = false, awaiting = false;
  const say = (m, e) => { throw new Error(m + ' ' + JSON.stringify(e, (k, v) => (k === 'f' ? v?.id : v))); };
  const watch = (events, core) => {
    for (let i = 0; i < events.length; i++) { const e = events[i]; const last = i === events.length - 1; if (ended) say('event after end', e);
      for (const [k, v] of Object.entries(e)) if (typeof v === 'number' && !Number.isFinite(v)) say('not finite: ' + k, e);
      const b = e.side ? on[e.side] : null; const live = () => { if (!b) say('nobody on that side', e); if (b.down) say('acting on the fallen', e); };
      switch (e.type) {
        case 'text': if (!e.text || /undefined|NaN|null|\[object/.test(e.text)) say('bad text', e); break;
        case 'send': if (b && !b.down && !b.recalled) say('send onto an occupied spot', e); if (!(e.f.hp > 0) || !(e.hp > 0) || e.hp > e.max) say('sent out unfit', e); on[e.side] = { hp: e.hp, max: e.max, down: false, surge: false, index: e.index }; break;
        case 'recall': live(); if (b.surge) say('recall while Surging', e); b.recalled = true; break;
        case 'move': if (e.ally === undefined) live(); if (!e.move) say('no move', e); break;
        case 'miss': break;
        case 'damage': live(); if (e.from !== b.hp || e.max !== b.max || e.to < 0 || e.to > e.from || e.amount !== e.from - e.to) say(`damage does not add up (had ${b.hp}/${b.max})`, e); b.hp = e.to; break;
        case 'heal': live(); if (e.from !== b.hp || e.max !== b.max || e.to < e.from || e.to > e.max || b.hp <= 0) say(`heal does not add up (had ${b.hp}/${b.max})`, e); b.hp = e.to; break;
        case 'stage': live(); if (!e.delta || Math.abs(e.delta) > 12) say('empty stage change', e); break;
        case 'status': live(); if (!['burn', 'poison', 'para', 'sleep'].includes(e.status) || b.status) say('bad status', e); break;
        case 'cure': live(); break;
        case 'weather': if (!['sunny', 'rain', 'storm', 'snow', 'fog'].includes(e.weather) || e.turns < 0) say('bad weather', e); break;
        case 'surge': live(); if (e.on === b.surge) say('Surge toggled twice', e); b.surge = e.on; b.hp = e.hp; b.max = e.max; if (e.hp > e.max || (e.hp <= 0 && e.on)) say('Surge HP', e); break;
        case 'shield': if (e.left < 0 || e.left > e.total || e.broken < 0) say('shield', e); break;
        case 'faint': live(); if (b.hp !== 0) say('fainted with HP left', e); if (b.surge) say('fainted while Surging', e); b.down = true; break;
        case 'xp': if (!(e.amount > 0) || e.to - e.from !== e.amount) say('xp', e); break;
        case 'level': if (e.index === on.me?.index && !on.me.down) { on.me.hp = e.hp; on.me.max = e.max; } if (!(e.hp > 0) || e.hp > e.max) say('level hp', e); break;
        case 'need': if (e.what === 'replace') { if (!last) say('need replace must be last', e); if (!on.me.down) say('replace without a faint', e); awaiting = true; } break;
        case 'orb': case 'reward': break;
        case 'end': if (!last) say('end must be last', e); ended = true; break;
        default: say('unknown event', e);
      }
    }
    begun = true; const s = core.state;
    for (const b of [s.me, s.foe]) if (b.f) { if (!(b.hp >= 0) || b.hp > b.max || !Number.isInteger(b.hp) || !Number.isInteger(b.max)) say('state hp', { hp: b.hp, max: b.max }); for (const v of Object.values(b.stages)) if (Math.abs(v) > 6) say('stage range', b.stages); }
    for (const f of [...core.party, ...core.foes]) { if (!(f.hp >= 0) || f.hp > f.stats.hp || !Number.isInteger(f.hp)) say('fellkin hp', { id: f.id, hp: f.hp, max: f.stats.hp }); if (f.moves.length > 4 || f.moves.some((m) => m.pp < 0)) say('moves', f.moves); }
    if (!core.over && on.me && !on.me.down && on.me.hp !== s.me.hp) say(`shown HP ${on.me.hp} is not real HP ${s.me.hp}`, {}); if (!core.over && s.phase !== 'catch' && on.foe && !on.foe.down && on.foe.hp !== s.foe.hp) say(`shown foe HP ${on.foe.hp} is not real HP ${s.foe.hp}`, {});
    if (ended !== core.over) say('end event and state disagree', {});
  };
  /** After a test edits HP by hand. */
  watch.sync = (core) => { for (const s of ['me', 'foe']) if (on[s] && !on[s].down) { on[s].hp = core[s].hp; on[s].max = core[s].max; } }; return watch;
}

/** Sensible teams: your starter at the right stage plus random picks from what lives nearby by then. level = [starter, others]. */
const EARLY = ['wagfinch', 'bumbell', 'conkit', 'cottagail', 'tupstone', 'grimlet'], MID = ['vanewing', 'morrisbee', 'levervolt', 'tupstone', 'grimlet', 'jackolume', 'cottagail', 'kettlaw', 'conkit', 'selkit'];
const LATE = ['vanewing', 'morrisbee', 'levervolt', 'slateram', 'barghast', 'jackolume', 'cottagail', 'kettlaw', 'conkeror', 'selkora', 'ptarmigale'], END = [...LATE, 'maylord', 'rimehart'];
export const DRAFTS = {
  jory1: { level: [5, 5], n: 0, pool: EARLY, tonic: '' }, lane_kit: { level: [6, 4], n: 1, pool: EARLY }, lane_bram: { level: [7, 6], n: 1, pool: EARLY }, lane_dilys: { level: [8, 7], n: 2, pool: EARLY },
  jory2: { level: [14, 12], n: 2, pool: EARLY }, wold_tom: { level: [13, 12], n: 2, pool: EARLY }, wold_ivy: { level: [14, 13], n: 2, pool: EARLY }, wold_owen: { level: [15, 14], n: 3, pool: MID }, wold_hesper: { level: [16, 15], n: 3, pool: MID },
  city_joss: { level: [16, 15], n: 3, pool: MID }, city_petra: { level: [16, 15], n: 3, pool: MID }, maze_a: { level: [16, 15], n: 3, pool: MID }, maze_b: { level: [17, 16], n: 3, pool: MID }, fern: { level: [18, 17], n: 3, pool: MID, surge: true },
  wold_ada: { level: [21, 20], n: 3, pool: MID }, wold_rafe: { level: [21, 20], n: 3, pool: MID }, coast_finn: { level: [23, 22], n: 3, pool: MID }, jory3: { level: [24, 23], n: 3, pool: MID },
  sluice_a: { level: [25, 24], n: 4, pool: LATE, tonic: 'strong_tonic' }, sluice_b: { level: [26, 25], n: 4, pool: LATE, tonic: 'strong_tonic' }, nerys: { level: [28, 27], n: 4, pool: LATE, surge: true, tonic: 'strong_tonic' },
  jory_final: { level: [35, 34], n: 5, pool: END, surge: true, tonic: 'strong_tonic' },
};
const FORMS = { clovub: ['clovub', 'brambrock', 'thornbarrow'], sootlet: ['sootlet', 'flumarten', 'chimneral'], tarnlet: ['tarnlet', 'lochorn', 'tarnabull'] };
export function draftTeam(cfg, starter, rng) {
  const [a, b] = cfg.level, pool = [...cfg.pool], list = [[FORMS[starter][a >= 34 ? 2 : a >= 16 ? 1 : 0], a]];
  for (let i = 0; i < cfg.n; i++) list.push([pool.splice(Math.floor(rng() * pool.length), 1)[0], b]); return team(list, rng);
}

/** A whole season at a brisk pace: story matches, a handful of wild ones, one den per stretch. Returns the level of the team at each milestone. */
export function season(starter, rng, { TRAINERS, rollEncounter, rollDen }) {
  const party = [createFellkin(starter, 5, { rng })], log = {}; let crests = 0;
  const rest = () => party.forEach((f) => { while (evolveIf(f)); heal(f); }); const mean = () => party.map((f) => f.level).sort((a, b) => b - a).slice(0, 4);
  const go = (o) => { rest(); const core = new BattleCore({ party, rng, stars: o.stars, ...o, surge: { player: (crests > 0 || o.trainer?.id === 'fern') && o.kind !== 'wild', foe: !!o.trainer?.surge } }); feed(play(core, simplePlayer).events); if (core.state.outcome === 'lose') (log.losses ??= []).push(`${o.trainer?.id ?? o.kind + ' ' + core.foes[0].id + core.foes[0].level} vs ${party.map((f) => f.id.slice(0, 5) + f.level).join(' ')}`); for (const f of party) for (const m of f.moves) if (!m.id) throw new Error('move'); };
  const feed = (events) => { for (const e of events) if (e.type === 'reward') for (const [id, n] of Object.entries(e.items)) if (SWEETS[id]) for (let i = 0; i < n; i++) gainXp([...party].sort((a, b) => a.level - b.level)[0], SWEETS[id]); };
  const wild = (biome, n) => { for (let i = 0; i < n; i++) { const e = rollEncounter(biome, { rng, crests }); go({ kind: 'wild', foes: [{ id: e.id, level: e.level }] }); } }; const meet = (...ids) => ids.forEach((id) => { const t = TRAINERS[id] && Object.keys(TRAINERS).includes(id) ? TRAINERS[id] : TRAINERS[`${id}_${starter}`]; go({ kind: 'trainer', trainer: t, foes: t.team }); });
  const den = (stars) => { const d = rollDen(stars, rng); go({ kind: 'raid', foes: [{ id: d.id, level: d.level }], stars }); }; const join = (biome) => { const e = rollEncounter(biome, { rng, crests }); party.push(createFellkin(e.id, e.level, { rng })); };
  meet('jory1'); wild('lane', 2); join('lane'); meet('lane_kit'); wild('lane', 1); meet('lane_bram'); log.gate = mean();
  wild('meadow', 2); join('meadow'); den(1); wild('meadow', 1); meet('wold_tom'); wild('lakeshore', 1); meet('wold_ivy'); join('wood'); log.city = mean(); meet('maze_a', 'maze_b'); log.fern = mean(); meet('fern'); crests = 1; log.afterFern = mean();
  wild('ruins', 2); den(2); meet('wold_ada'); wild('quarry', 2); wild('coast', 1); meet('sluice_a', 'sluice_b'); log.nerys = mean(); meet('nerys'); crests = 2; log.afterNerys = mean(); wild('snow', 2); den(3); wild('coast', 1); log.final = mean(); meet('jory_final'); log.end = mean(); return log;
}
const SWEETS = { xp_s: 300, xp_m: 1000, xp_l: 3500 };
const evolveIf = (f) => canEvolve(f) && evolve(f);
