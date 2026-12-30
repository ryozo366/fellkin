// Quest line and side quests. Pure data plus tiny helpers (no DOM, no three): the current step is always derived from flags,
// so a save made at any moment resumes at the right place.
export const STAGE = { MORNING: 0, LANE: 1, WOLD: 2, CITY: 3, MOSS: 4, GALE: 5, CHAMPION: 6 };
/** How far along the story is, 0..6. Drives where people stand and what they say. */
export function stageOf(state) {
  const f = state.flags, c = state.crests;
  return f.champion ? 6 : c.includes('gale') ? 5 : c.includes('moss') ? 4 : f.brasswick ? 3 : f.wold_open ? 2 : f.gifts ? 1 : 0;
}
const crest = (id) => (f, s) => s.crests.includes(id);
/** A flag that also counts as done once the first crest is won, for players who take the high road past it. */
const step = (...names) => (f, s) => names.some((n) => !!f[n]) || s.crests.length > 0;
/** done(flags, state): first entry that is not done is the current quest. at: where it points on the map; who: cast member to mark. */
export const QUESTS = [
  { id: 'start', text: 'Meet Prof. Penhallow on the village green', done: (f) => !!f.starter, at: { x: -8, z: 318 }, who: 'prof' },
  { id: 'jory1', text: 'Give Jory a proper match on the green', done: (f) => !!f.gifts, at: { x: -8, z: 318 }, who: 'jory' },
  { id: 'lane', text: 'Follow Larkrise Lane north to the Wold gate', done: step('wold_open'), at: { x: 0, z: 154 }, who: 'sunil' },
  { id: 'wold', text: 'Step through the gate onto the Wide Wold', done: step('vista', 'brasswick'), at: { x: 0, z: 138 } },
  { id: 'hiker', text: 'Say hello to the walker by the path', done: step('hiker', 'den_done', 'brasswick'), at: { x: -5.6, z: 125 }, who: 'edith' },
  { id: 'den', text: 'Find Magnus beside the humming barrow', done: step('den_done', 'brasswick'), at: { x: -39.4, z: 114.5 }, who: 'magnus' },
  { id: 'bike', text: 'See the tinker under the Mast Oak', done: step('bike'), at: { x: -69.5, z: 38.2 }, who: 'hettie' },
  { id: 'brasswick', text: 'Cross the Wold to Brasswick', done: step('brasswick'), at: { x: 0, z: -138 } },
  { id: 'moss_challenge', text: 'Find a way through the Roller Garden at Mossgate Ground', done: (f, s) => !!f.moss_challenge || crest('moss')(f, s), at: { x: 0, z: -281 }, who: 'bev' },
  { id: 'moss', text: 'Win the Moss Crest from Fern Hathersage', done: crest('moss'), at: { x: 0, z: -281 }, who: 'bev' },
  { id: 'raft', text: 'Ask the lifeboat crew at Gullhaven about the water', done: (f) => !!f.raft, at: { x: 246, z: 87 }, who: 'kell' },
  { id: 'gale_challenge', text: 'Drain the Sluice Yard at Gullhaven Ground', done: (f, s) => !!f.gale_challenge || crest('gale')(f, s), at: { x: 225, z: 90 }, who: 'col' },
  { id: 'gale', text: 'Win the Gale Crest from Nerys Gale', done: crest('gale'), at: { x: 225, z: 90 }, who: 'col' },
  { id: 'final', text: 'Cup Final day. Jory is waiting at Mossgate Ground', done: (f) => !!f.champion, at: { x: 0, z: -281 }, who: 'jory' },
  { id: 'legends', text: 'Two old barrows are glowing: by the Mere and under the Long Hare', done: (f) => !!f.legend_maelmare && !!f.legend_chalkanoth, at: { x: 70, z: 95 }, where: (f) => (f.legend_maelmare ? { x: 40, z: -90 } : { x: 70, z: 95 }) },
  { id: 'free', text: 'Albarrow is yours to wander', done: () => false },
];
export const questById = (id) => QUESTS.find((q) => q.id === id) ?? null;
export const currentQuest = (state) => { const q = QUESTS.find((x) => !x.done(state.flags, state)) ?? QUESTS[QUESTS.length - 1]; if (q.where) q.at = q.where(state.flags); return q; };

/** Side quests: flag `sq_<id>` is undefined → 'on' → 'done'. */
export const SIDE = {
  bells: { title: 'Lost Bells', who: 'tansy', need: 3, text: (s) => `Find Tansy's bells along Larkrise Lane (${count(s, 'bell_')}/3)`, ready: (s) => count(s, 'bell_') >= 3 },
  birds: { title: "Dot's Survey", who: 'dot', need: 3, species: ['wagfinch', 'vanewing', 'ptarmigale'], text: (s) => `Spot three birds for Dot (${birds(s)}/3)`, ready: (s) => birds(s) >= 3 },
  chips: { title: 'Hot Chips', who: 'sue', need: 1, seconds: 95, text: () => 'Get the chips to Winnie at the quarry while they are hot', ready: (s) => !!s.flags.chips_hot },
};
const count = (s, p) => Object.keys(s.flags).filter((k) => k.startsWith(p) && s.flags[k]).length;
const birds = (s) => SIDE.birds.species.filter((id) => s.guide?.seen?.[id] || s.guide?.caught?.[id]).length;
export const sideState = (s, id) => s.flags['sq_' + id];
/** Every quest that belongs in a log: [{id,title,text,done}] */
export function questLog(state) {
  const cur = currentQuest(state); const log = [{ id: cur.id, title: 'The Albarrow Cup', text: cur.text, done: false, at: cur.at ?? null }];
  for (const [id, q] of Object.entries(SIDE)) { const st = sideState(state, id); if (st) log.push({ id, title: q.title, text: st === 'done' ? 'Finished' : q.ready(state) ? 'Head back with the good news' : q.text(state), done: st === 'done' }); }
  return log;
}
