// Everyone who will give you a match.
// { id, name, title, model, team:[{id, level, moves?}], lines:{ intro, win, lose, ace }, ai: 0 cheerful | 1 sensible | 2 shrewd, money, surge?, crest?, bag?, prize? }
//   lines.win  = said when the TRAINER wins · lines.lose = said when YOU win · lines.ace = spoken in battle as the last fellkin comes on (BattleCore emits it)
//   bag   = what they may use during the match { itemId: n } · prize = items handed over with the money { itemId: n }
//   The last team member is the ace, and the one that Surges.
// Jory's teams depend on the player's starter: use trainerFor('jory1' | 'jory2' | 'jory3' | 'jory_final', playerStarter), or the ready-made ids 'jory1_clovub', 'jory1_sootlet', ...
//   (suffix = the PLAYER's starter). TRAINERS.jory1 etc. also exist unresolved, with '$rival' '$rival2' '$rival3' standing for the three forms of Jory's starter.
import { STARTER_BEATEN_BY, familyOf } from './creatures.js';
export const TRAINERS = {};
const t = (id, name, title, model, ai, money, team, intro, win, lose, extra = {}) => {
  const { ace, ...rest } = extra;
  return (TRAINERS[id] = { id, name, title, model, ai, money, team: team.split(',').map((s) => { const [k, l, ...mv] = s.trim().split(' '); return mv.length ? { id: k, level: +l, moves: mv } : { id: k, level: +l }; }), lines: { intro, win, lose, ace: ace ?? null }, ...rest });
};
// ── Larkrise Lane
t('lane_kit', 'Kit Marlow', 'Keen Beginner', 'trainer_kid', 0, 240, 'wagfinch 4, conkit 5', 'You looked at me! That\'s how it works, isn\'t it?', 'I won? I WON!', 'Right. Back to the drawing board. Literally, I draw them.', { prize: { orb_copper: 2 } });
t('lane_bram', 'Bram Stott', 'Hedge-layer', 'villager_b', 0, 300, 'bumbell 6, tupstone 7', 'Nobody passes my hedge without a match.', 'Trimmed!', 'Well laid, that.', { prize: { tonic: 1 } });
t('lane_dilys', 'Dilys Penny', 'Parish Rambler', 'villager_a', 0, 320, 'cottagail 7', 'Six miles before lunch, and now you. Splendid.', 'Mind how you go, dear.', 'Oh, well struck! I shall write to my sister.', { prize: { tonic: 1 } });
// ── The Wide Wold
t('wold_tom', 'Tom Pike', 'Angler', 'trainer_angler', 1, 520, 'selkit 11, kettlaw 11', 'You\'re scaring the fish. Battle me quietly.', 'Hook, line and winner.', 'You should\'ve seen the one that got away. It was you.', { prize: { orb_silver: 2 } });
t('wold_ivy', 'Ivy Thicket', 'Forager', 'hiker', 1, 560, 'jackolume 11, conkit 12, grimlet 12', 'Found mushrooms. Found nettles. Found you.', 'Into the basket!', 'Rooted. Uprooted.', { prize: { balm: 2 } });
t('wold_owen', 'Owen Splint', 'Quarryman', 'villager_b', 1, 640, 'cottagail 15, tupstone 16', 'Hard hat on? Good. It won\'t help.', 'Solid as you like.', 'Well, that\'s me split down the grain.', { prize: { xp_s: 2 } });
t('wold_hesper', 'Hesper Vane', 'Night Walker', 'hiker', 1, 680, 'grimlet 17, jackolume 17', 'The abbey\'s nicer after dark. Quieter. Until now.', 'Sleep well.', 'You\'ve let all the light in.', { prize: { orb_dusk: 2 } });
t('wold_ada', 'Ada Snell', 'Snow Walker', 'hiker', 1, 900, 'ptarmigale 21, tupstone 22, ptarmigale 22', 'It\'s too cold to stand still. Shall we?', 'Brisk!', 'Now I\'m cold and beaten. Refreshing.', { prize: { strong_tonic: 1 } });
t('wold_rafe', 'Rafe Tarrant', 'Kite Flyer', 'trainer_kid', 1, 880, 'vanewing 20, morrisbee 21', 'Wind\'s up! Best day of the week for it.', 'Right over the top of you!', 'And there goes my string.', { prize: { orb_silver: 3 } });
// ── Brasswick and Gullhaven
t('city_joss', 'Joss Teller', 'Season-ticket Holder', 'fan_moss', 1, 620, 'levervolt 16, vanewing 16', 'Forty years I\'ve sat in the same seat. Watch and learn.', 'Mossgate till I die!', 'I\'ve seen worse. I\'ve supported worse.', { prize: { tonic: 2 } });
t('city_petra', 'Petra Loom', 'Mill Mechanic', 'steward', 1, 700, 'kettlaw 17, levervolt 18', 'Everything\'s a machine if you listen to it. Even you.', 'Ticking over nicely.', 'You\'ve thrown a spanner in, and I\'m rather impressed.', { prize: { orb_silver: 2 } });
t('coast_finn', 'Finn Shingle', 'Beachcomber', 'trainer_angler', 1, 960, 'selkit 22, kettlaw 22, vanewing 23', 'Found a boot this morning. Now I\'ve found you. Better day than most.', 'Washed up!', 'That\'s the tide for you. In, out, flat on your back.', { prize: { orb_gilt: 1 } });
// ── Mossgate Ground: the hedge maze
t('maze_a', 'Under-gardener Wilf', 'Mossgate Crew', 'villager_b', 1, 600, 'bumbell 14, clovub 15', 'Wrong turn! Well, right turn, wrong gardener.', 'Pruned!', 'Mind the edging on your way past.', { prize: { tonic: 2 } });
t('maze_b', 'Under-gardener Peg', 'Mossgate Crew', 'trainer_keeper', 1, 640, 'cottagail 15, brambrock 16', 'Boss said hold the gate. So I\'m holding it.', 'Gate held!', 'Gate un-held.', { prize: { balm: 1, tonic: 1 } });
t('fern', 'Fern Hathersage', 'Captain of Mossgate', 'fern', 2, 2400, 'cottagail 18 shoulder_barge molehills drystone_drop chalk_dust, brambrock 18 bramble_lash goosegrass nettle_rash clod_toss, maylord 20 maypole_whirl fen_light rootle glamour',
  'Whenever you\'re ready, love.', 'Grass grows back. So will you.', 'Well. That\'s the best turf I\'ve ever been buried in.', { ace: 'Up you get, Maylord. All the way up.', surge: true, crest: 'moss', prize: { orb_silver: 5 } });
// ── Gullhaven Ground: sluices and valves
t('sluice_a', 'Deckhand Rory', 'Gullhaven Crew', 'lifeboat_crew', 1, 980, 'selkit 24, kettlaw 25, lochorn 25', 'Hands off my valve!', 'Bailed you out!', 'Man overboard. It\'s me. I\'m the man.', { prize: { strong_tonic: 1 } });
t('sluice_b', 'Deckhand Bess', 'Gullhaven Crew', 'lifeboat_crew', 1, 1040, 'vanewing 26, kettlaw 26, selkora 26', 'Pressure\'s rising. So\'s mine.', 'High tide!', 'Low tide.', { prize: { strong_tonic: 1, balm: 1 } });
t('nerys', 'Nerys Gale', 'Captain of Gullhaven', 'nerys', 2, 4200, 'vanewing 28 compass_points weathercock_whirl brisk_breeze shipping_forecast, kettlaw 28 kettles_on clanger batten_down undertow, lochorn 29 millrace one_two bank_holiday brook_dash, selkora 30 big_breaker fen_light kettles_on hoarbreath',
  'Lovely day for it!', 'Back in the boat!', 'Soaked and standing!', { ace: 'ALL HANDS, SELKORA!', surge: true, crest: 'gale', bag: { strong_tonic: 1 }, prize: { orb_gilt: 5 } });
// ── Jory, four times over
const JORY = {};
const j = (id, ...a) => { const x = t(id, 'Jory Ashdown', ...a); delete TRAINERS[id]; JORY[id] = x; };
j('jory1', 'Rival', 'jory', 0, 300, '$rival 5 shoulder_barge hard_stare pep_talk', 'First match of the season. Let\'s have it!', 'One-nil to me!', 'Fine. One-nil to you.', { prize: { tonic: 1 } });
j('jory2', 'Rival', 'jory', 1, 700, 'wagfinch 11, levervolt 11, $rival 13', 'I\'ve been training. Well, running. Well, late.', 'Two-one! Read it and weep!', 'You\'ve got good. It\'s annoying. Keep doing it.', { ace: 'Off the bench. Show them!', prize: { orb_silver: 3 } });
j('jory3', 'Rival', 'jory', 1, 1500, 'vanewing 23, levervolt 23, grimlet 21, $rival2 25', 'Saw your crest. Saw it twice. I\'m not jealous, I\'m motivated.', 'Told you. Motivated!', 'Right. See you at the final. Save me a pie.', { ace: 'Come on, big lad. Extra time!', bag: { tonic: 1 }, prize: { strong_tonic: 2 } });
j('jory_final', 'Cup Finalist', 'jory', 2, 8000, 'vanewing 34 compass_points weathercock_whirl brisk_breeze crosswind, morrisbee 34 fen_light crosswind morris_step glamour, levervolt 34 pylon_strike jump_leads crank_up nip_in, slateram 34 plough_through slate_shy cairn_up drystone_drop, barghast 34 night_bus lantern_glare cold_dread full_tilt, $rival3 36',
  'No saves, no excuses. Let\'s go!', 'I did it. I actually did it.', 'What a match. What a MATCH!', { ace: 'This is it, big one. Loud as you like!', surge: true, bag: { tonic: 1 }, prize: { full_tonic: 3, orb_gilt: 10 } });

/** A battle-ready trainer: Jory's '$rival' entries become the starter that has the edge over `playerStarter`. Any other id is returned as it is. */
export function trainerFor(id, playerStarter = 'clovub') {
  const base = JORY[id]; if (!base) return TRAINERS[id] ?? null;
  const fam = familyOf(STARTER_BEATEN_BY[familyOf(playerStarter)[0]] ?? 'sootlet');
  return { ...base, id: `${id}_${familyOf(playerStarter)[0]}`, team: base.team.map((m) => (m.id[0] === '$' ? { ...m, id: fam[(+m.id.slice(6) || 1) - 1] } : { ...m })) };
}
for (const id of Object.keys(JORY)) {
  for (const s of Object.keys(STARTER_BEATEN_BY)) TRAINERS[`${id}_${s}`] = trainerFor(id, s);
  Object.defineProperty(TRAINERS, id, { value: JORY[id], enumerable: false });
}

/** The three who turn up to every barrow den. Their fellkin grow with the star rating. */
const ALLY = [['Pip', 'pip', ['conkit', 'conkeror']], ['Dot', 'dot', ['wagfinch', 'vanewing']], ['Magnus', 'magnus', ['tupstone', 'slateram']]];
/** → [{ name, model, id, level }] in the order used by `ally` in battle events (0 Pip, 1 Dot, 2 Magnus). */
export const raidAllies = (stars = 1, bossLevel = 10) => ALLY.map(([name, model, f], i) => ({ name, model, id: f[stars >= 3 ? 1 : 0], level: Math.max(3, Math.round(bossLevel * 0.9) - (i === 0 ? 2 : 1)) }));
export default TRAINERS;
