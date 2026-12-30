// The rules of a match. Pure logic: takes fellkin and a choice, returns a list of events to be played strictly in order.
//
//   const core = new BattleCore({ kind:'wild'|'trainer'|'raid', party, foes, trainer, weather, surge:{player,foe}, rng, cheats, allies, stars, night, canRun, itemLimit });
//   play(core.begin()); while (!core.over) play(core.state.phase === 'replace' ? core.replace(i) : core.turn(action));
//
// party holds live fellkin: HP, PP, ailments, XP, levels and freely learned moves are written straight onto them. foes may be fellkin or {id, level, moves}.
// allies: true, or [{ name, model, id, level }]; left out, a raid brings Pip, Dot and Magnus by itself.
// phase: 'choose' → turn(action) · 'replace' → replace(index) · 'catch' (raid boss is down: one orb, or {type:'run'} to leave) → turn(action) · 'over'.
//
// EVENTS (type + fields)
//   text{text, speaker?}   every line the player should read, including "Clovub used Twig Flick!" (always just before its `move`)
//   send{side,index,f,hp,max}   f is a snapshot taken at that moment, safe to read when the event is played (f.uid identifies the live one)
//   recall{side}   move{side,move,name,surge,ally?}   move = id in MOVES (surge moves resolve there too); ally = 0|1|2 when a raid partner acts
//   miss{side}   side whose move missed      damage{side,amount,from,to,max,eff,crit,cause?,ally?}   side = who is hurt; cause: burn poison trap recoil hazard shield
//   heal{side,from,to,max}   stage{side,stat,delta}   status{side,status}   cure{side}   weather{weather,turns}  (turns 0 = here to stay)
//   faint{side}   surge{side,on,hp,max}   an active Surge always ends with surge{on:false} before a recall or faint
//   shield{broken,left,total}   broken = stones lost by this blow; 0 when a new ring rises      orb{id,wobbles,caught}
//   xp{index,amount,from,to,pct:[a,b],active}   totals; then one level{index,level,stats,learn,learned,hp,max} per level (learned = already in a free slot)
//   need{what:'learn',index,move}   four moves already: ask, then core.learn(index, move, slot|-1). Never blocks the rules.
//   need{what:'replace'}   always last: call replace(index)      reward{money,items:{id:n}}      end{outcome:'win'|'lose'|'run'|'caught'}   always last
// After turn(): state.used = id of the item or orb to take out of the bag, or null. A refused choice returns just its text and costs nothing (state.refused is true).
import { effect } from '../data/types.js';
import { CREATURES } from '../data/creatures.js';
import { MOVES, getMove, surgeFor } from '../data/moves.js';
import { ITEMS } from '../data/items.js';
import { DENS } from '../data/encounters.js';
import { raidAllies } from '../data/trainers.js';
import { makeRng, clamp } from '../core/math.js';
import { STAT_NAMES, applyItem, buildTeam, createFellkin, gainXp, nameOf, teach, xpProgress, xpYield } from './fellkin.js';
import { attempt, captureChance, orbValue } from './capture.js';
import { chooseAction, chooseAllyMove, chooseNext } from './ai.js';

export const SURGE_TURNS = 3, SURGE_HP = 1.6, RAID_HP = 4, RAID_TURNS = 10, ITEM_LIMIT = 4, STAGE_CAP = 6;
/** Damage multipliers by weather. Natural sunshine is just a nice day; only a summoned sun counts. */
export const WEATHER_POWER = { sunny: { Ember: 1.3, Tide: 0.7 }, rain: { Tide: 1.3, Ember: 0.7 }, storm: { Volt: 1.3, Gale: 1.2 }, snow: { Frost: 1.3 }, fog: { Shade: 1.2, Fae: 1.2 } };
const WEATHER_TEXT = { sunny: 'The sun blazes down!', rain: 'Rain sweeps across the pitch.', storm: 'Thunder rolls in overhead.', snow: 'Snow begins to settle.', fog: 'A thick fog creeps in.' };
const WEATHER_END = { sunny: 'The glare softens.', rain: 'The rain eases off.', storm: 'The storm grumbles away.', snow: 'The snow stops falling.', fog: 'The fog lifts.' };
const IMMUNE = { burn: 'Ember', poison: 'Iron', para: 'Volt' };
const STATUS_TEXT = { burn: 'was burned!', poison: 'was poisoned!', para: 'has gone numb!', sleep: 'fell fast asleep!' };
const mulOf = (s) => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s)), accOf = (s) => (s >= 0 ? (3 + s) / 3 : 3 / (3 - s));
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const snap = (f) => ({ ...f, stats: { ...f.stats }, ivs: { ...f.ivs }, moves: f.moves.map((m) => ({ ...m })) });
const noStages = () => ({ atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0 });

/** Whoever is standing on the pitch for one side. hp/max include the Surge or raid multiplier; f.hp is kept in step at normal scale. */
class Battler {
  constructor(side, ally = null) { this.side = side; this.ally = ally; this.index = -1; this.f = null; this.hp = this.max = 0; this.mul = 1; this.stages = noStages(); this.clear(); }
  clear() { this.stages = noStages(); this.surge = 0; this.trap = 0; this.flinch = false; this.guard = false; this.guardRun = 0; this.moved = false; this.down = false; this.turns = 0; this.lastMove = null; }
  enter(index, f) { this.clear(); this.index = index; this.f = f; this.setMul(1); return this; }
  setMul(m) { this.mul = m; this.max = Math.round(this.f.stats.hp * m); this.hp = this.f.hp <= 0 ? 0 : clamp(Math.round(this.f.hp * m), 1, this.max); }
  setHp(v) { this.hp = clamp(Math.round(v), 0, this.max); this.f.hp = this.hp <= 0 ? 0 : clamp(Math.round(this.hp / this.mul), 1, this.f.stats.hp); }
  get types() { return CREATURES[this.f.id].types; }
  get status() { return this.f?.status ?? null; }
  get pct() { return this.max ? this.hp / this.max : 0; }
}

export class BattleCore {
  constructor({ kind = 'wild', party = [], foes = [], trainer = null, weather = 'sunny', surge = null, rng = makeRng(), cheats = {}, allies = null, stars = 0, night = false, canRun = kind === 'wild', itemLimit = null } = {}) {
    this.rng = rng.int ? rng : Object.assign(() => rng(), { int: (a, b) => a + Math.floor(rng() * (b - a + 1)), pick: (a) => a[Math.floor(rng() * a.length)], chance: (p) => rng() < p });
    this.kind = kind; this.party = party; this.foes = buildTeam(foes, { rng: this.rng }); this.trainer = trainer; this.cheats = cheats ?? {}; this.night = night; this.runAllowed = canRun && kind !== 'trainer';
    this.ai = trainer?.ai ?? (kind === 'raid' ? 1 : (this.foes[0]?.level ?? 0) >= 30 ? 1 : 0); this.bag = { ...(trainer?.bag ?? {}) }; this.short = shortName(trainer?.name ?? 'The Warden');
    this.den = kind === 'raid' ? (DENS[stars] ?? DENS[clamp(Math.round(((this.foes[0]?.level ?? 10) - 2) / 8), 1, 5)]) : null;
    this.natural = weather === 'overcast' || !weather ? 'sunny' : weather;
    this.state = {
      kind, phase: 'choose', turn: 0, me: new Battler('me'), foe: new Battler('foe'), weather: { name: this.natural, turns: 0, summoned: false }, used: null, refused: false, outcome: null, caught: null,
      surge: { me: !!(surge?.player), foe: surge ? !!surge.foe : !!trainer?.surge }, surgeUsed: { me: false, foe: false }, itemsLeft: itemLimit ?? (kind === 'wild' ? Infinity : ITEM_LIMIT),
      ground: { me: { molehills: false, clover: 0, ring: 0 }, foe: { molehills: false, clover: 0, ring: 0 } }, shield: null, turnsLeft: this.den ? this.den.turns : null,
    };
    this.allies = !this.den ? [] : (Array.isArray(allies) && allies.length ? allies : raidAllies(this.den.stars, this.foes[0]?.level ?? this.den.level[0])).map((a, i) => { const f = a.f ?? (a.uid ? a : createFellkin(a.id, a.level, { rng: this.rng })); const b = new Battler('me', i).enter(i, f); b.name = a.name ?? nameOf(f); b.model = a.model ?? null; return b; });
    this.fights = new Map(); this.naps = new Map(); this.runs = 0; this.shieldsDone = 0; this.foeSwitches = 0; this.ev = []; this.begun = false;
  }
  get over() { return this.state.phase === 'over'; }
  get me() { return this.state.me; }
  get foe() { return this.state.foe; }
  other(b) { return b.side === 'me' ? this.state.foe : this.state.me; }
  emit(type, o) { this.ev.push({ type, ...o }); }
  text(text, speaker) { this.ev.push(speaker ? { type: 'text', text, speaker } : { type: 'text', text }); }
  flush() { const e = this.ev; this.ev = []; return e; }
  /** "Clovub", "the wild Clovub", "Fern's Clovub". */
  who(b) { const n = nameOf(b.f); return b.ally !== null ? `${b.name}'s ${n}` : b.side === 'me' ? n : this.kind === 'trainer' ? `${this.short}'s ${n}` : this.kind === 'raid' ? `the great ${n}` : `the wild ${n}`; }
  Who(b) { return cap(this.who(b)); }

  // ───────── what can be done ─────────
  /**
   * Everything the command menu needs: { phase, moves:[{index,id,pp,max,ok,eff,surge}], switches:[partyIndex], canItem, canOrb, canRun, canSurge, itemsLeft, held, list }.
   * `list` holds the same choices as actions; {type:'item'|'orb', open:true} means "allowed, you choose which". move / switch / item / orb / run are plain yes or no.
   */
  actions() { const o = this.options(); o.move = o.moves.some((m) => m.ok); o.switch = o.switches.length > 0; o.item = o.canItem; o.orb = o.canOrb; o.run = o.canRun; return o; }
  options() {
    const s = this.state, me = s.me, ph = s.phase; const alive = this.party.map((f, i) => i).filter((i) => this.party[i].hp > 0);
    const out = { phase: ph, moves: [], switches: [], canItem: false, canOrb: false, canRun: false, canSurge: false, itemsLeft: s.itemsLeft, held: false, list: [] };
    if (ph === 'over') return out;
    if (ph === 'replace') { out.switches = alive; out.list = alive.map((index) => ({ type: 'switch', index })); return out; }
    if (ph === 'catch') { out.canOrb = out.canRun = true; out.list = [{ type: 'orb', open: true }, { type: 'run' }]; return out; }
    out.canSurge = this.canSurge('me'); out.moves = this.moveOptions(me); out.held = me.trap > 0; out.switches = out.held ? [] : alive.filter((i) => i !== me.index);
    out.canItem = s.itemsLeft > 0; out.canOrb = this.kind === 'wild'; out.canRun = this.runAllowed;
    for (const m of out.moves) if (m.ok) { out.list.push({ type: 'move', index: m.index }); if (out.canSurge) out.list.push({ type: 'move', index: m.index, surge: true }); }
    for (const index of out.switches) out.list.push({ type: 'switch', index }); if (out.canRun) out.list.push({ type: 'run' }); if (out.canOrb) out.list.push({ type: 'orb', open: true }); if (out.canItem) out.list.push({ type: 'item', open: true });
    return out;
  }
  /** [{ index, id, pp, max, ok, eff, surge }] : eff against the current foe, surge = the move it turns into. */
  moveOptions(b) {
    const foe = this.other(b), all = b.f.moves.map((m, index) => { const mv = getMove(m.id); return { index, id: m.id, pp: m.pp, max: mv.pp, ok: m.pp > 0, eff: mv.kind === 'status' || !foe.f ? 1 : effect(mv.type, foe.types), surge: surgeFor(m.id) }; });
    return all.some((m) => m.ok) ? all : [{ index: 0, id: 'last_legs', pp: 1, max: 1, ok: true, eff: 1, surge: surgeFor('last_legs') }];
  }
  canSurge(side) { const s = this.state; return s.phase === 'choose' && !s.surgeUsed[side] && !s[side].down && (s.surge[side] || (side === 'me' && !!this.cheats.surgeAnywhere)); }
  /** Why a choice is not allowed, or null. */
  refuse(a) {
    const s = this.state, me = s.me; if (!a || !a.type) return 'Take your time.';
    switch (a.type) {
      case 'move': { const m = this.moveOptions(me); const o = m[0].id === 'last_legs' ? m[0] : m[a.index]; return !o ? 'It does not know that one.' : !o.ok ? 'No puff left for that move!' : null; }
      case 'switch': { const f = this.party[a.index]; return !f ? 'There is nobody in that spot.' : a.index === me.index ? `${nameOf(f)} is already out there.` : f.hp <= 0 ? `${nameOf(f)} is in no state to play.` : me.trap > 0 ? `${nameOf(me.f)} is held fast and cannot leave!` : null; }
      case 'item': { const it = ITEMS[a.id]; if (!it || !['heal', 'cure'].includes(it.kind)) return 'Not in the middle of a match.'; if (s.itemsLeft <= 0) return `Cup rules: ${ITEM_LIMIT} items a match, and that is your lot.`; const f = this.party[a.target ?? me.index]; if (!f) return 'Nobody there to give it to.';
        const live = (a.target ?? me.index) === me.index; return (live && it.hp && f.hp > 0 ? me.hp < me.max : applyItem(snap(f), it).ok) ? null : 'It would not do any good just now.'; }
      case 'orb': return ITEMS[a.id]?.kind !== 'orb' ? 'That is not an orb.' : this.kind === 'trainer' ? 'You cannot tether another Warden\'s fellkin!' : this.kind === 'raid' ? 'It is far too big to tether. Bring it down first!' : null;
      case 'run': return this.kind === 'trainer' ? 'You cannot walk off the pitch mid-match!' : !this.runAllowed ? 'There is nowhere to run to!' : me.trap > 0 && !this.cheats.godMode ? `${nameOf(me.f)} is held fast!` : null;
      default: return 'Take your time.';
    }
  }

  // ───────── flow ─────────
  begin() {
    const s = this.state; if (this.begun) return []; this.begun = true;
    const first = this.party.findIndex((f) => f.hp > 0), f0 = this.foes.findIndex((f) => f.hp > 0);
    if (first < 0 || f0 < 0) { this.finish(first < 0 ? 'lose' : 'win', true); return this.flush(); }
    if (this.kind === 'trainer') this.text(this.trainer?.crest ? `Captain ${this.trainer.name} steps onto the pitch!` : `${this.trainer?.name ?? 'A Warden'} wants a match!`);
    this.sendOut(s.foe, f0, true);
    if (this.kind === 'wild') this.text(`A wild ${nameOf(s.foe.f)} appears!${s.foe.f.gilded ? ' It glints like gold leaf!' : ''}`);
    if (this.den) { s.foe.surge = Infinity; s.foe.setMul(this.den.hp ?? RAID_HP); this.emit('surge', { side: 'foe', on: true, hp: s.foe.hp, max: s.foe.max }); this.text(`The old chalk wakes. ${this.Who(s.foe)} towers over the barrow!`); }
    this.sendOut(s.me, first, true);
    if (this.allies.length) this.text(`${this.allies.map((a) => a.name).join(', ').replace(/, ([^,]*)$/, ' and $1')} ${this.allies.length > 1 ? 'are' : 'is'} right beside you.`);
    if (WEATHER_POWER[this.natural] && this.natural !== 'sunny') { this.emit('weather', { weather: this.natural, turns: 0 }); this.text(WEATHER_TEXT[this.natural]); }
    return this.flush();
  }
  sendOut(b, index, quiet = false) {
    const f = (b.side === 'me' ? this.party : this.foes)[index]; b.enter(index, f); this.other(b).trap = 0;
    if (b.side === 'foe') { if (this.kind === 'trainer') { const last = this.foes.every((x, i) => i === index || x.hp <= 0) && this.foes.length > 1; if (last && this.trainer?.lines?.ace) this.text(this.trainer.lines.ace, this.trainer.name); this.text(`${this.short} sends out ${nameOf(f)}!`); } }
    else { this.text(quiet ? `Go on, ${nameOf(f)}!` : this.rng.pick([`Your turn, ${nameOf(f)}!`, `On you go, ${nameOf(f)}!`, `Up and at them, ${nameOf(f)}!`])); }
    this.emit('send', { side: b.side, index, f: snap(f), hp: b.hp, max: b.max }); this.faceOff();
    if (this.state.ground[b.side].molehills && !b.types.includes('Gale')) { this.hurt(b, Math.max(1, Math.floor(f.stats.hp / 10)), { cause: 'hazard' }); this.text(`${this.Who(b)} trips over a molehill!`); this.checkFaints(); }
  }
  /** Remembers who has stood against whom, for XP. */
  faceOff() { const { me, foe } = this; if (!me.f || !foe.f || me.down || foe.down) return; if (!this.fights.has(foe.f.uid)) this.fights.set(foe.f.uid, new Set()); this.fights.get(foe.f.uid).add(me.f.uid); }
  recall(b) { if (b.surge && !(this.den && b === this.foe)) this.endSurge(b); this.text(b.side === 'me' ? `${nameOf(b.f)}, take a breather!` : `${this.short} calls back ${nameOf(b.f)}.`); this.emit('recall', { side: b.side }); }
  turn(a) {
    const s = this.state; s.used = null; s.refused = false; this.ev = [];
    if (!this.begun) this.begin(); if (s.phase === 'over') return this.flush();
    if (s.phase === 'replace') return this.replace(a?.index);
    if (s.phase === 'catch') return this.lastChance(a);
    const no = this.refuse(a); if (no) { s.refused = true; this.text(no); return this.flush(); }
    s.turn++; const { me, foe } = s; me.moved = foe.moved = me.flinch = foe.flinch = me.guard = foe.guard = false;
    const fa = chooseAction(this, 'foe');
    // 1. leaving, swapping, bag
    if (a.type === 'run' && this.tryRun()) return this.flush();
    if (a.type === 'switch') { this.recall(me); this.sendOut(me, a.index); }
    if (fa.type === 'switch') { this.foeSwitches++; this.recall(foe); this.sendOut(foe, fa.index); }
    if (a.type === 'item') this.useItem(a);
    if (fa.type === 'item') this.foeItem(fa.id);
    if (a.type === 'orb' && this.throwOrb(a.id)) return this.flush();
    if (s.phase === 'over') return this.flush();
    // 2. Surges, then moves
    const acts = []; const slot = a.type === 'move' ? this.moveOptions(me)[a.index] ?? this.moveOptions(me)[0] : null;
    if (slot && !me.down) { if (a.surge && this.canSurge('me')) this.startSurge(me); acts.push({ b: me, m: slot }); }
    if (fa.type === 'move' && !foe.down) { if (fa.surge && this.canSurge('foe')) this.startSurge(foe); acts.push({ b: foe, m: this.moveOptions(foe)[fa.index] ?? this.moveOptions(foe)[0] }); }
    for (const x of acts) { x.mv = this.moveFor(x.b, x.m.id); x.order = x.mv.prio * 1e4 + this.speed(x.b) + this.rng() * 0.5; }
    acts.sort((p, q) => q.order - p.order);
    let allied = !this.allies.length; const partners = () => { if (allied) return; allied = true; for (const al of this.allies) { if (s.phase !== 'choose' || foe.down) break; this.allyTurn(al); } };
    for (const x of acts) { if (s.phase !== 'choose') break; if (!x.b.down && !this.other(x.b).down) { this.useMove(x.b, x.mv, x.m); this.checkFaints(); } x.b.moved = true; if (x.b === me) partners(); }
    partners();
    // 3. the big ones are not finished after one swing
    if (this.den && this.den.stars >= 4 && s.phase === 'choose' && (this.den.stars > 4 || s.turn % 2 === 0) && !foe.down && !me.down) { const again = chooseAction(this, 'foe'); if (again.type === 'move') { this.text(`${this.Who(foe)} is not finished!`); const o = this.moveOptions(foe)[again.index] ?? this.moveOptions(foe)[0]; this.useMove(foe, getMove(o.id), o); this.checkFaints(); } }
    if (s.phase === 'choose') this.endOfTurn();
    return this.flush();
  }
  replace(index) {
    const s = this.state; s.used = null; s.refused = false; this.ev = []; if (s.phase !== 'replace') return this.flush();
    const f = this.party[index]; if (!f || f.hp <= 0 || index === s.me.index) { s.refused = true; if (f) this.text(`${nameOf(f)} is in no state to play.`); this.emit('need', { what: 'replace' }); return this.flush(); }
    s.phase = 'choose'; this.sendOut(s.me, index); this.settle(); return this.flush();
  }
  /** Answer to need{what:'learn'}: slot 0..3 to overwrite, anything else to skip. Returns the forgotten move id or null. */
  learn(index, move, slot) { const f = this.party[index]; return f && slot >= 0 && slot < 4 ? teach(f, move, slot) : null; }

  /** The move a slot turns into right now. A raid boss draws on the chalk every third turn; a Surging fellkin always does. */
  moveFor(b, id) { const m = getMove(id); return !b.surge ? m : this.den && b === this.foe ? (this.state.turn % 3 === 0 && m.kind !== 'status' ? surgeFor(id) : m) : surgeFor(id); }

  // ───────── numbers ─────────
  stat(b, k, crit = 0) { // crit > 0: attacker ignores its own drops; crit < 0: ignore the defender's boosts
    let st = b.stages[k]; if (crit > 0) st = Math.max(0, st); if (crit < 0) st = Math.min(0, st); let v = b.f.stats[k] * mulOf(st);
    if (k === 'def' && this.state.weather.name === 'snow' && b.types.includes('Frost')) v *= 1.3; return Math.max(1, v);
  }
  speed(b) { return b.f.stats.spe * mulOf(b.stages.spe) * (b.status === 'para' ? 0.5 : 1); }
  weatherPower(type) { const w = this.state.weather; return w.name === 'sunny' && !w.summoned ? 1 : WEATHER_POWER[w.name]?.[type] ?? 1; }
  accuracy(b, t, mv) { if (mv.acc === null || mv.effect?.sureIn?.includes(this.state.weather.name)) return 1; const fog = this.state.weather.name === 'fog' && !b.types.some((x) => x === 'Shade' || x === 'Fae') ? 0.9 : 1; return clamp((mv.acc / 100) * accOf(b.stages.acc) * fog, 0.1, 1); }
  effOn(mv, t) { return mv.typeless ? 1 : effect(mv.type, t.types); }
  /** One hit, before the dice: roll 0.86..1, crit true/false. */
  rawDamage(b, t, mv, roll, crit) {
    const phys = mv.kind === 'phys', A = this.stat(b, phys ? 'atk' : 'spa', crit ? 1 : 0), D = this.stat(t, phys ? 'def' : 'spd', crit ? -1 : 0);
    let p = mv.power; if (mv.effect?.lowHp && b.hp * 3 <= b.max) p *= 2;
    let d = ((0.4 * b.f.level + 2) * p * (A / D)) / 50 + 2; d *= roll * (crit ? 1.5 : 1) * this.effOn(mv, t) * this.weatherPower(mv.typeless ? null : mv.type);
    if (!mv.typeless && b.types.includes(mv.type)) d *= 1.5; if (phys && b.status === 'burn') d *= 0.6; if (b.ally !== null) d *= 0.5;
    return d;
  }
  /** Average damage of a move id, misses and extra hits included. What the opponents (and hints) reason with. */
  expected(b, t, mv) { if (mv.kind === 'status' || !mv.power) return 0; const h = mv.effect?.hits; return this.effOn(mv, t) === 0 ? 0 : this.rawDamage(b, t, mv, 0.93, false) * (h ? (h[0] + h[1]) / 2 : 1) * this.accuracy(b, t, mv); }

  // ───────── one move ─────────
  useMove(b, mv, slot) {
    const t = this.other(b), e = mv.effect ?? {}; b.turns++;
    if (b.ally === null) {
      if (b.flinch) { this.text(`${this.Who(b)} was knocked off its stride!`); b.guardRun = 0; return; }
      if (b.status === 'sleep') { const n = (this.naps.get(b.f.uid) ?? this.rng.int(1, 2)) - 1; this.naps.set(b.f.uid, n); if (n >= 0) { this.text(`${this.Who(b)} is fast asleep.`); b.guardRun = 0; return; } this.cure(b, 'woke up!'); }
      if (b.status === 'para' && this.rng() < 0.2) { this.text(`${this.Who(b)} is too numb to move!`); b.guardRun = 0; return; }
      const own = b.f.moves[slot.index]; if (own && own.id === slot.id) own.pp = Math.max(0, own.pp - 1); else if (slot.id === 'last_legs') this.text(`${this.Who(b)} has nothing left but heart!`);
    }
    this.text(`${this.Who(b)} used ${mv.name}!`); this.emit('move', { side: b.side, move: mv.id, name: mv.name, surge: !!mv.surge, ...(b.ally !== null ? { ally: b.ally } : {}) });
    if (!e.protect) b.guardRun = 0; b.lastMove = mv.id;
    const aims = mv.kind !== 'status' || !!e.status || !!e.foe || !!e.trap; let guarded = 1;
    if (aims) {
      if (t.guard) { if (!mv.surge) { this.text(`${this.Who(t)} stands firm!`); return; } guarded = 0.25; this.text(`${this.Who(t)} braces against the Surge!`); }
      if (this.rng() >= this.accuracy(b, t, mv)) { this.emit('miss', { side: b.side, ...(b.ally !== null ? { ally: b.ally } : {}) }); this.text(this.rng.pick(['Just wide!', 'It missed!', 'Over the bar!'])); return; }
      if (this.effOn(mv, t) === 0 && (mv.kind !== 'status' || e.status)) { this.text(`It does nothing to ${this.who(t)}.`); return; }
    }
    if (mv.kind !== 'status') this.strike(b, t, mv, e, guarded); else this.trick(b, t, mv, e);
    if (mv.surge && !this.over) this.wake(b, t, e);
  }
  strike(b, t, mv, e, guarded) {
    const eff = this.effOn(mv, t), n = !e.hits ? 1 : e.hits[0] === e.hits[1] ? e.hits[0] : this.rng.int(e.hits[0], Math.min(e.hits[1], e.hits[0] + (this.rng() < 0.5 ? 1 : 3)));
    if (t === this.foe && this.state.shield) { this.chip(1 + (mv.surge ? 1 : 0) + (eff > 1 ? 1 : 0), b.ally); return; }
    const odds = [0.06, 0.2, 0.5][Math.min(2, e.crit ?? 0)]; let total = 0, hits = 0, anyCrit = false;
    for (let i = 0; i < n && t.hp > 0 && !(t === this.foe && this.state.shield); i++) {
      const crit = this.rng() < odds; const d = Math.max(1, Math.floor(this.rawDamage(b, t, mv, 0.86 + this.rng() * 0.14, crit) * guarded));
      total += this.hurt(t, d, { eff, crit, ally: b.ally }); hits++; anyCrit ||= crit;
    }
    if (anyCrit) this.text(this.rng.pick(['Right in the top corner! A critical hit!', 'What a strike! A critical hit!']));
    if (eff !== 1) { const why = t.types.filter((x) => (eff > 1 ? effect(mv.type, [x]) > 1 : effect(mv.type, [x]) < 1)).join(' and '); this.text(eff > 1 ? `${eff > 2 ? 'A thumping blow!' : 'A telling blow!'} ${mv.type} is strong against ${why}.` : `${eff < 0.5 ? 'It barely tickled.' : 'It hardly left a mark.'} ${why} ${why.includes(' ') ? 'shrug' : 'shrugs'} off ${mv.type}.`); }
    if (n > 1) this.text(hits === 1 ? 'It hit once.' : `It hit ${hits} times!`);
    if (e.drain && b.ally === null && total > 0 && b.hp > 0 && b.hp < b.max) { this.mend(b, Math.max(1, Math.floor(total * e.drain))); this.text(`${this.Who(b)} soaked up some strength.`); }
    if (e.recoil && b.ally === null && total > 0 && !(b.side === 'me' && this.cheats.godMode)) { const r = Math.max(1, Math.floor(Math.min(total * e.recoil, mv.typeless ? b.f.stats.hp / 4 : Infinity))); const hit = t.hp <= 0 ? Math.min(r, b.hp - 1) : r; if (hit > 0) { this.hurt(b, hit, { cause: 'recoil' }); this.text(`${this.Who(b)} felt that one too.`); } }
    if (t.hp <= 0 || t.down) { if (e.self && b.ally === null) this.stages(b, e.self, e.stageChance ?? 1); return; }
    if (this.state.shield && t === this.foe) return;
    if (e.status && this.rng() < (e.chance ?? 1)) this.inflict(t, e.status, false);
    if (e.foe && this.rng() < (e.stageChance ?? 1)) this.stages(t, e.foe, 1, true);
    if (e.self && b.ally === null) this.stages(b, e.self, e.stageChance ?? 1);
    if (e.trap && !t.trap && b.ally === null && !(this.den && t === this.foe)) { t.trap = this.rng.int(e.trap[0], e.trap[1]); this.text(`${this.Who(t)} is held fast!`); }
    if (e.flinch && !t.moved && !(this.den && t === this.foe) && this.rng() < e.flinch) t.flinch = true;
  }
  trick(b, t, mv, e) {
    let did = false; const g = this.state.ground;
    if (e.protect) { const p = 1 / 3 ** b.guardRun; if (this.rng() < p) { b.guard = true; b.guardRun++; this.text(`${this.Who(b)} digs its heels in.`); } else { b.guardRun = 0; this.text('But its footing slipped!'); } return; }
    if (e.heal) { if (b.hp < b.max) { did = true; this.mend(b, Math.max(1, Math.floor(b.f.stats.hp * e.heal * (this.den && b === this.foe ? 0.25 : 1)))); this.text(`${this.Who(b)} feels much better.`); } }
    if (e.cure && b.status) { did = true; this.cure(b, 'shook it off!'); }
    if (e.self) { did = this.stages(b, e.self, 1) || did; }
    if (e.foe) { did = true; this.stages(t, e.foe, 1, true); }
    if (e.status) { did = true; this.inflict(t, e.status, true); }
    if (e.weather) { did = this.setWeather(e.weather, 5); }
    if (e.hazard) { const side = t.side; if (!g[side].molehills) { did = g[side].molehills = true; this.text(`Molehills pop up all over ${side === 'me' ? 'your' : 'the other'} half!`); } }
    if (!did) this.text('Nothing came of it.');
  }
  /** What a Surge move leaves behind on the pitch. (Stage effects are handled by strike.) */
  wake(b, t, e) {
    if (e.weather && !(this.den && this.foe.down)) this.setWeather(e.weather, 5);
    if (e.terrain === 'clover') { this.state.ground[b.side].clover = 4; this.text('Clover springs up underfoot.'); }
    if (e.terrain === 'ring') { this.state.ground[b.side].ring = 4; this.text('A ring of light settles on the turf.'); }
  }

  // ───────── changes to a battler ─────────
  hurt(b, amount, { eff = 1, crit = false, cause = null, ally = null } = {}) {
    if (b.side === 'me' && this.cheats.godMode) amount = 0; const from = b.hp; let to = Math.max(0, from - Math.max(0, Math.round(amount)));
    const at = this.den && b === this.foe ? this.den.shieldAt?.[this.shieldsDone] : undefined; const wall = at !== undefined ? Math.ceil(b.max * at) : -1; const rise = wall > 0 && from > wall && to <= wall; if (rise) to = wall;
    b.setHp(to); const o = { side: b.side, amount: from - b.hp, from, to: b.hp, max: b.max, eff, crit }; if (cause) o.cause = cause; if (ally !== null) o.ally = ally; this.emit('damage', o);
    if (rise) this.raiseShield(); return from - b.hp;
  }
  mend(b, amount) { const from = b.hp; b.setHp(from + amount); this.emit('heal', { side: b.side, from, to: b.hp, max: b.max }); return b.hp - from; }
  cure(b, text) { b.f.status = null; this.naps.delete(b.f.uid); this.emit('cure', { side: b.side }); this.text(`${this.Who(b)} ${text}`); }
  /** Returns true if anything moved. */
  stages(b, map, chance = 1, hostile = false) {
    if (chance < 1 && this.rng() >= chance) return false; if (hostile && this.state.ground[b.side].ring) { this.text('The ring of light turns it aside.'); return false; } let any = false;
    for (const k of Object.keys(map)) { const was = b.stages[k], now = clamp(was + map[k], -STAGE_CAP, STAGE_CAP), d = now - was; const n = STAT_NAMES[k], w = this.who(b);
      if (!d) { this.text(`${n} will not go any ${map[k] > 0 ? 'higher' : 'lower'} for ${w}.`); continue; }
      any = true; b.stages[k] = now; this.emit('stage', { side: b.side, stat: k, delta: d }); this.text(`${n} ${d >= 2 ? 'shot up' : d > 0 ? 'went up' : d <= -2 ? 'plummeted' : 'went down'} for ${w}${d > 0 ? '!' : '.'}`); }
    return any;
  }
  canCatchStatus(b, st) { return !b.status && b.hp > 0 && !b.types.includes(IMMUNE[st]) && !this.state.ground[b.side].ring && !(b.side === 'me' && this.cheats.godMode) && !(this.state.shield && b === this.foe); }
  inflict(b, st, loud) {
    if (!this.canCatchStatus(b, st)) { if (loud) this.text(this.state.ground[b.side].ring ? 'The ring of light keeps it off.' : b.status ? `${this.Who(b)} has quite enough to deal with.` : `It does not bother ${this.who(b)}.`); return false; }
    b.f.status = st; if (st === 'sleep') this.naps.set(b.f.uid, this.den && b === this.foe ? 1 : this.rng.int(1, 3)); this.emit('status', { side: b.side, status: st }); this.text(`${this.Who(b)} ${STATUS_TEXT[st]}`); return true;
  }
  setWeather(name, turns) {
    const w = this.state.weather; if (w.name === name && (w.summoned || name !== 'sunny')) { if (w.summoned) w.turns = Math.max(w.turns, turns); return false; }
    this.state.weather = { name, turns, summoned: true }; this.emit('weather', { weather: name, turns }); this.text(WEATHER_TEXT[name]); return true;
  }
  startSurge(b) {
    const s = this.state; s.surgeUsed[b.side] = true; b.surge = SURGE_TURNS; b.setMul(SURGE_HP);
    this.text(b.side === 'me' ? `The crowd roars! ${nameOf(b.f)}, SURGE!` : `The chalk answers! ${this.Who(b)} is Surging!`); this.emit('surge', { side: b.side, on: true, hp: b.hp, max: b.max });
  }
  endSurge(b) { if (!b.surge) return; b.surge = 0; b.setMul(1); this.emit('surge', { side: b.side, on: false, hp: b.hp, max: b.max }); if (b.hp > 0) this.text(`The chalk fades. ${this.Who(b)} is back to its own size.`); }
  raiseShield() { const n = this.den.shields; this.shieldsDone++; this.state.shield = { left: n, total: n }; this.emit('shield', { broken: 0, left: n, total: n }); this.text(`Standing stones rise and circle ${this.who(this.foe)}!`); }
  chip(n, ally) {
    const sh = this.state.shield, broken = Math.min(n, sh.left); sh.left -= broken; this.emit('shield', { broken, left: sh.left, total: sh.total, ...(ally !== null ? { ally } : {}) });
    if (sh.left > 0) { this.text(broken > 1 ? `${broken} stones crack at once!` : 'A stone takes the blow and cracks.'); return; }
    this.state.shield = null; this.text('The ring of stones shatters!'); this.hurt(this.foe, Math.round(this.foe.max * 0.05), { cause: 'shield' }); if (this.foe.hp > 0 && !this.state.shield) this.stages(this.foe, { def: -1, spd: -1 });
  }
  allyTurn(al) {
    const me = this.me; const help = this.rng();
    if (!me.down && me.pct < 0.45 && help < 0.45) { this.text(al.name === 'Magnus' ? 'Magnus passes the flask along.' : `${al.name} throws you a tonic!`); this.mend(me, Math.floor(me.f.stats.hp * 0.3)); return; }
    if (!me.down && help > 0.92 && me.stages.atk < 2 && me.stages.spa < 2) { this.text(`${al.name} cheers you on!`); this.stages(me, { atk: 1, spa: 1 }); return; }
    const id = chooseAllyMove(this, al); this.useMove(al, getMove(id), { index: -1, id }); this.checkFaints();
  }

  // ───────── bag, orbs, running ─────────
  useItem(a) {
    const s = this.state, me = s.me, i = a.target ?? me.index, f = this.party[i], it = ITEMS[a.id]; s.used = a.id; s.itemsLeft--; this.text(`You used ${/^[aeiou]/i.test(it.name) ? 'an' : 'a'} ${it.name}.`);
    if (i !== me.index) { const r = applyItem(f, it); if (r.ok && !f.status) this.naps.delete(f.uid); this.text(r.text); return; }
    if (it.hp) { this.mend(me, it.hp >= 9999 ? me.max : it.hp); this.text(`${nameOf(f)} perks right up.`); } else if (it.kind === 'cure') this.cure(me, 'feels right as rain.'); else this.text(applyItem(f, it).text);
  }
  foeItem(id) { const it = ITEMS[id], foe = this.foe; if (!it || !this.bag[id]) return; this.bag[id]--; this.text(`${this.short} used ${/^[aeiou]/i.test(it.name) ? 'an' : 'a'} ${it.name}!`); if (it.hp) this.mend(foe, it.hp); else if (foe.status) this.cure(foe, 'feels right as rain.'); }
  tryRun() {
    if (this.kind === 'raid') { this.finish('run'); return true; }
    this.runs++; const r = this.speed(this.me) / Math.max(1, this.speed(this.foe)); if (this.cheats.godMode || this.me.f.level >= this.foe.f.level + 6 || this.rng() < 0.45 + 0.3 * r + 0.2 * (this.runs - 1)) { this.finish('run'); return true; }
    this.text('You could not get away!'); return false;
  }
  catchOdds(id, bonus = 1) { const { f, hp, max } = this.foe; const best = Math.max(...this.party.map((p) => p.level)); return { catchRate: CREATURES[f.id].catchRate, hp, max, status: f.status, orb: orbValue(id, { night: this.night, den: !!this.den }), bonus, levelGap: this.den ? 0 : f.level - best }; }
  /** Odds (0..1) that this orb would hold if thrown right now. */
  catchChance(id) { return this.cheats.catchAlways ? 1 : captureChance(this.state.phase === 'catch' ? { ...this.catchOdds(id, this.den.catchBonus), hp: 0, status: null } : this.catchOdds(id)); }
  throwOrb(id) {
    const s = this.state, foe = s.foe; s.used = id; const it = ITEMS[id]; this.text(`You threw a ${it.name}!`);
    const odds = this.catchOdds(id), r = attempt(odds, this.rng, this.cheats.catchAlways); this.emit('orb', { id, wobbles: r.wobbles, caught: r.caught });
    if (!r.caught) { this.text(odds.levelGap > 20 ? `${this.Who(foe)} is far too wild to listen to you yet.` : ['It would not even look at it!', 'Oh! It slipped the lattice.', 'So close! The light nearly held.', 'Off the post! One more wobble would have done it.'][r.wobbles]); return false; }
    this.caughtIt(foe.f); this.awardXp(foe.f); this.finish('caught'); return true;
  }
  caughtIt(f) { this.state.caught = f; this.caught = f; this.text(`Tethered! ${f.gilded ? 'A gilded ' : ''}${CREATURES[f.id].name} is coming with you.`); }
  /** The one throw after a raid. */
  lastChance(a) {
    const s = this.state, foe = s.foe; s.used = null; s.refused = false; this.ev = [];
    if (a?.type === 'run') { this.text(`${this.Who(foe)} bows its head, and pads away into the dark.`); this.finish('win'); return this.flush(); }
    if (a?.type !== 'orb' || ITEMS[a.id]?.kind !== 'orb') { s.refused = true; this.text('Throw an orb, or let it go.'); return this.flush(); }
    s.used = a.id; this.text(`You threw a ${ITEMS[a.id].name}!`); foe.f.status = null; const r = attempt({ ...this.catchOdds(a.id, this.den.catchBonus), hp: 0 }, this.rng, this.cheats.catchAlways); this.emit('orb', { id: a.id, wobbles: r.wobbles, caught: r.caught });
    if (r.caught) { foe.f.hp = foe.f.stats.hp; this.caughtIt(foe.f); this.finish('caught'); } else { this.text(`${this.Who(foe)} slips free, and is gone between the stones.`); this.finish('win'); }
    return this.flush();
  }

  // ───────── fainting, XP, endings ─────────
  checkFaints() {
    const s = this.state; if (s.phase === 'over' || s.phase === 'catch') return;
    for (const b of [s.foe, s.me]) { if (!b.f || b.down || b.hp > 0 || s.phase === 'over' || s.phase === 'catch') continue; b.down = true;
      if (this.den && b === s.foe) { this.raidWon(); continue; }
      if (b.surge) this.endSurge(b); this.emit('faint', { side: b.side }); this.text(`${this.Who(b)} ${b.side === 'me' ? this.rng.pick(['is out of puff!', 'can do no more!']) : 'is beaten!'}`); b.f.status = null; this.other(b).trap = 0;
      if (b.side === 'foe') { this.awardXp(b.f); if (this.foes.every((f) => f.hp <= 0)) this.finish('win'); }
      else { if (this.party.every((f) => f.hp <= 0)) this.finish('lose'); }
    }
  }
  awardXp(foeF) {
    const raid = !!this.den, fought = this.fights.get(foeF.uid); let quiet = false;
    const rank = (i) => (i === this.me.index ? 0 : fought?.has(this.party[i].uid) ? 1 : 2), order = this.party.map((f, i) => i).sort((a, b) => rank(a) - rank(b) || a - b);
    for (const index of order) {
      const f = this.party[index]; if (f.hp <= 0) continue; const own = !!fought?.has(f.uid); const amount = xpYield(foeF, f.level, { trainer: this.kind === 'trainer', raid, share: own ? 1 : 0.6 }); const from = f.xp, a = xpProgress(f).pct, me = this.me, active = index === me.index;
      const ups = gainXp(f, amount); if (f.xp === from) continue;
      if (own) this.text(`${nameOf(f)} gained ${f.xp - from} XP.`); else if (!quiet) { quiet = true; this.text('The bench were taking notes.'); }
      this.emit('xp', { index, amount: f.xp - from, from, to: f.xp, pct: [a, xpProgress(f).pct], active });
      if (ups.length && active) { const hurtBy = me.max - me.hp; me.max = Math.round(f.stats.hp * me.mul); me.setHp(Math.max(1, me.max - hurtBy)); }
      for (const u of ups) {
        this.emit('level', { index, level: u.level, stats: u.stats, learn: u.learn, learned: u.learned, hp: active ? me.hp : f.hp, max: active ? me.max : f.stats.hp }); if (active || u === ups.at(-1)) this.text(`${nameOf(f)} reached level ${u.level}!`);
        for (const m of u.learned) this.text(`${nameOf(f)} learned ${MOVES[m].name}!`); for (const move of u.learn) this.emit('need', { what: 'learn', index, move });
      }
    }
  }
  raidWon() {
    const s = this.state, foe = s.foe; this.state.shield = null; foe.surge = 0; foe.mul = 1; foe.max = foe.f.stats.hp; foe.hp = 0; this.emit('surge', { side: 'foe', on: false, hp: 0, max: foe.max }); this.text(`The chalk goes quiet. ${this.Who(foe)} sinks to its knees!`);
    this.awardXp(foe.f); this.reward(this.den.money ?? 0, this.den.rewards); s.phase = 'catch'; this.text('One orb, one chance. Make it count!');
  }
  reward(money, items) { if (money || Object.keys(items ?? {}).length) this.emit('reward', { money: money || 0, items: { ...(items ?? {}) } }); }
  finish(outcome, quiet = false) {
    const s = this.state; if (s.phase === 'over') return; const me = s.me; if (me.f && me.surge && !me.down) this.endSurge(me); if (s.foe.f && s.foe.surge && !this.den && !s.foe.down) this.endSurge(s.foe);
    s.phase = 'over'; s.outcome = outcome;
    if (!quiet) {
      if (outcome === 'win' && this.kind === 'trainer') { this.text(this.trainer?.crest ? `You beat Captain ${this.trainer.name}!` : `You beat ${this.trainer?.name ?? 'the Warden'}!`); this.reward(this.trainer?.money ?? 0, this.trainer?.prize); }
      if (outcome === 'lose') this.text(this.party.some((f) => f.hp > 0) ? 'The chalk gutters out, and the barrow shuts its doors.' : 'You have nobody left to send on.');
      if (outcome === 'run') this.text('Got away safely!');
    }
    this.emit('end', { outcome });
  }

  // ───────── end of the turn ─────────
  endOfTurn() {
    const s = this.state;
    for (const b of [s.foe, s.me]) {
      if (s.phase !== 'choose') return; if (b.down) continue; const unit = b.f.stats.hp, big = this.den && b === s.foe; const g = s.ground[b.side];
      if (b.status === 'burn') { this.hurt(b, Math.max(1, Math.floor(unit / 16)), { cause: 'burn' }); this.text(`${this.Who(b)} is smarting from its burn.`); }
      else if (b.status === 'poison') { this.hurt(b, Math.max(1, Math.floor(unit / (big ? 8 : 10))), { cause: 'poison' }); this.text(`${this.Who(b)} looks rather green.`); }
      if (b.trap > 0 && b.hp > 0) { this.hurt(b, Math.max(1, Math.floor(unit / 14)), { cause: 'trap' }); if (--b.trap <= 0) { b.trap = 0; this.text(`${this.Who(b)} wriggled free!`); } else this.text(`${this.Who(b)} is still held fast.`); }
      if (g.clover > 0) { g.clover--; if (b.hp > 0 && b.hp < b.max) { this.mend(b, Math.max(1, Math.floor(unit / 10))); this.text(`The clover does ${this.who(b)} good.`); } }
      if (g.ring > 0 && --g.ring === 0) this.text('The ring of light fades.');
      this.checkFaints();
    }
    if (s.phase !== 'choose') return;
    const w = s.weather; if (w.turns > 0 && --w.turns === 0) { this.text(WEATHER_END[w.name]); s.weather = { name: this.natural, turns: 0, summoned: false }; this.emit('weather', { weather: this.natural, turns: 0 }); }
    for (const b of [s.foe, s.me]) if (!b.down && b.surge && !(this.den && b === s.foe) && --b.surge <= 0) { b.surge = 1; this.endSurge(b); }
    if (this.den && --s.turnsLeft <= 0) { this.finish('lose'); return; }
    if (this.den && s.turnsLeft === 3) this.text('The chalk light is fading. Three turns left!');
    if (this.den && !s.foe.down && (s.turn + 1) % 3 === 0) this.text(`${this.Who(s.foe)} is drawing on the chalk...`);
    this.settle();
  }
  /** Fills empty places: the opponent sends the next one on, and you are asked for yours. */
  settle() {
    const s = this.state; let guard = 0;
    while (s.phase === 'choose' && s.foe.down && guard++ < 12) { const i = chooseNext(this); if (i < 0) { this.finish('win'); return; } this.sendOut(s.foe, i); }
    if (s.phase === 'choose' && s.me.down) { s.phase = 'replace'; this.emit('need', { what: 'replace' }); }
  }
}
/** "Under-gardener Wilf" → "Wilf", "Fern Hathersage" → "Fern". */
export function shortName(n) { const w = n.split(' '); return /^(Under-gardener|Deckhand|Steward|Brother|Captain|Old|The|A)$/.test(w[0]) && w[1] ? w[1] : w[0]; }
export default BattleCore;
