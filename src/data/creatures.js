// The thirty fellkin of Albarrow.
// c(num, id, name, types, [hp atk def spa spd spe], evolve, [catchRate xpYield growth], [height m, weight kg], habitat, rarity, cry, learnset, blurb)
// learnset text: "level move, level move" (level order). growth: quick | steady | slow. rarity: common | uncommon | rare | starter | evolved | boss.
// cry: { pitch: multiplier around 1 (small and high ↑, huge and low ↓), shape: chirp growl hum bleat howl bark squeak bellow buzz chime clank rumble }
export const CREATURES = {};
const c = (num, id, name, types, b, evolve, [catchRate, xpYield, growth], [height, weight], habitat, rarity, [shape, pitch], learn, blurb, extra) => {
  CREATURES[id] = { id, num, name, types, base: { hp: b[0], atk: b[1], def: b[2], spa: b[3], spd: b[4], spe: b[5] }, learn: learn.split(',').map((s) => { const [l, m] = s.trim().split(' '); return [+l, m]; }),
    evolve: evolve ? { to: evolve[1], level: evolve[0] } : null, catchRate, xpYield, growth, height, weight, habitat, blurb, cry: { pitch, shape }, rarity, ...extra };
};
c(1, 'clovub', 'Clovub', ['Leaf'], [56, 54, 60, 44, 50, 38], [16, 'brambrock'], [60, 64, 'steady'], [0.5, 9], 'Hobwood banks', 'starter', ['growl', 1.35],
  '1 shoulder_barge, 1 hard_stare, 4 twig_flick, 7 rootle, 10 clod_toss, 13 hedge_up, 17 bramble_lash, 21 goosegrass, 25 hawthorn_hail, 29 plough_through, 34 thicket_crash',
  'Naps in clover until it becomes clover. Moving one before noon takes patience, and usually a biscuit.');
c(2, 'brambrock', 'Brambrock', ['Leaf'], [72, 76, 80, 56, 66, 52], [34, 'thornbarrow'], [45, 142, 'steady'], [1.0, 34], 'Hobwood hedges', 'evolved', ['growl', 1.0],
  '1 shoulder_barge, 1 hard_stare, 1 twig_flick, 7 rootle, 10 clod_toss, 13 hedge_up, 16 bramble_lash, 20 nettle_rash, 24 slide_in, 28 plough_through, 32 thicket_crash, 38 limber_up',
  'Grows a hedge for a mane and hides sweets in it. Blackbirds nest there in spring, and it walks very carefully until they have flown.');
c(3, 'thornbarrow', 'Thornbarrow', ['Leaf', 'Earth'], [102, 108, 116, 62, 86, 52], null, [30, 236, 'steady'], [1.9, 310], 'Old barrows', 'evolved', ['rumble', 0.62],
  '1 twig_flick, 1 clod_toss, 1 hard_stare, 7 rootle, 13 hedge_up, 16 bramble_lash, 20 nettle_rash, 24 slide_in, 28 plough_through, 32 thicket_crash, 34 landslip, 40 cairn_up',
  'Carries a barrow on its back and its ancestors in the barrow. It has never been hurried, and it has never been moved.');
c(4, 'sootlet', 'Sootlet', ['Ember'], [44, 50, 42, 58, 46, 62], [16, 'flumarten'], [60, 64, 'steady'], [0.5, 5], 'Cold chimneys', 'starter', ['squeak', 1.45],
  '1 shoulder_barge, 1 hard_stare, 4 cinder_flick, 7 soot_swipe, 10 nip_in, 13 smoulder, 17 flue_flurry, 21 sooty_cough, 25 hearthrush, 29 stoke_up, 34 stovepipe_blast',
  'Sweeps one chimney a day and leaves the soot on your best cushion. It considers this a fair trade.');
c(5, 'flumarten', 'Flumarten', ['Ember'], [60, 66, 56, 82, 62, 82], [34, 'chimneral'], [45, 142, 'steady'], [1.0, 16], 'Rooftops', 'evolved', ['squeak', 1.1],
  '1 shoulder_barge, 1 hard_stare, 1 cinder_flick, 7 soot_swipe, 10 nip_in, 13 smoulder, 16 flue_flurry, 20 sooty_cough, 24 hearthrush, 28 stoke_up, 32 stovepipe_blast, 38 lantern_glare',
  'Wears a chimney pot as a collar and will tell you it is this year\'s fashion. Its freckles glow when it fibs.');
c(6, 'chimneral', 'Chimneral', ['Ember', 'Shade'], [74, 74, 68, 104, 76, 97], null, [30, 236, 'steady'], [1.8, 52], 'City rooftops', 'evolved', ['howl', 0.95],
  '1 cinder_flick, 1 soot_swipe, 1 hard_stare, 10 nip_in, 13 smoulder, 16 flue_flurry, 20 sooty_cough, 24 hearthrush, 28 stoke_up, 32 stovepipe_blast, 34 lantern_glare, 40 hollow_hour',
  'Dines at dusk in a tailcoat of its own soot. Householders leave the grate unlit for it, and wake to find the whole house warm.');
c(7, 'tarnlet', 'Tarnlet', ['Tide'], [58, 56, 52, 50, 50, 38], [16, 'lochorn'], [60, 64, 'steady'], [0.6, 24], 'Merewater shallows', 'starter', ['bleat', 1.05],
  '1 shoulder_barge, 1 hard_stare, 4 puddle_spit, 7 brook_dash, 10 jacks_nip, 13 conk, 17 millrace, 20 bank_holiday, 23 undertow, 26 one_two, 30 pep_talk, 34 big_breaker',
  'Shakes itself dry beside whoever is driest. Hides behind its fringe if thanked.');
c(8, 'lochorn', 'Lochorn', ['Tide'], [78, 80, 70, 62, 64, 52], [34, 'tarnabull'], [45, 142, 'steady'], [1.2, 160], 'Merewater', 'evolved', ['bellow', 0.85],
  '1 shoulder_barge, 1 hard_stare, 1 puddle_spit, 7 brook_dash, 10 jacks_nip, 16 millrace, 20 bank_holiday, 23 undertow, 26 one_two, 29 pep_talk, 32 big_breaker, 38 scrum_down',
  'Keeps rainwater in its horns for anything smaller that gets thirsty. Spilling it is the one thing that makes it cross.');
c(9, 'tarnabull', 'Tarnabull', ['Tide', 'Brawl'], [106, 116, 90, 78, 84, 60], null, [30, 236, 'steady'], [2.1, 420], 'Fell waterfalls', 'evolved', ['bellow', 0.58],
  '1 puddle_spit, 1 conk, 7 brook_dash, 10 jacks_nip, 16 millrace, 20 bank_holiday, 23 undertow, 26 one_two, 29 limber_up, 32 big_breaker, 34 scrum_down, 40 stoppage_time',
  'Stands up when it means business, and the waterfall between its horns stands up with it. Shakes hands gently afterwards.');
c(10, 'wagfinch', 'Wagfinch', ['Gale'], [42, 50, 40, 36, 38, 68], [14, 'vanewing'], [230, 48, 'quick'], [0.35, 0.6], 'Lanes and greens', 'common', ['chirp', 1.8],
  '1 nip_in, 1 hard_stare, 4 flitter, 7 draught, 10 wing_clip, 13 brisk_breeze, 17 clatterclaws, 21 crosswind, 25 full_tilt, 28 hullabaloo, 32 weathercock_whirl',
  'Agrees with everything you say, tail first. Farmers swear one nod means rain and two mean more rain.');
c(11, 'vanewing', 'Vanewing', ['Gale', 'Iron'], [64, 86, 76, 58, 64, 94], null, [80, 158, 'quick'], [1.3, 21], 'Steeples', 'evolved', ['chirp', 1.05],
  '1 nip_in, 1 flitter, 7 draught, 10 wing_clip, 13 brisk_breeze, 14 hobnail, 19 compass_points, 23 crosswind, 27 weathercock_whirl, 30 clanger, 33 batten_down, 38 portcullis',
  'Always knows which way is north and is a little smug about it. Retired weathercocks are said to salute as it goes over.');
c(12, 'bumbell', 'Bumbell', ['Fae'], [46, 30, 44, 56, 52, 56], [15, 'morrisbee'], [210, 52, 'quick'], [0.4, 1.1], 'Wildflower verges', 'common', ['buzz', 1.4],
  '1 jingle, 1 hard_stare, 5 draught, 8 evensong, 11 pep_talk, 14 fen_light, 18 morris_step, 22 glamour, 26 midsummer_peal, 31 well_dressing',
  'Rings for elevenses, twelveses and most of the hours after. No two hum the same note, so a hedgerow of them is nearly a tune.');
c(13, 'morrisbee', 'Morrisbee', ['Fae', 'Gale'], [66, 60, 62, 92, 80, 94], null, [80, 154, 'quick'], [0.9, 7], 'Village fetes', 'evolved', ['chime', 1.3],
  '1 jingle, 1 hard_stare, 5 draught, 8 evensong, 11 pep_talk, 15 morris_step, 18 fen_light, 21 crosswind, 25 glamour, 29 midsummer_peal, 34 ribbon_snap, 39 gale_warning',
  'Has danced the May in every year since there was a May. Will wait politely for you to find a hanky and join in.');
c(14, 'cottagail', 'Cottagail', ['Earth'], [80, 62, 98, 60, 84, 20], null, [140, 104, 'steady'], [0.6, 38], 'Garden walls', 'common', ['hum', 0.95],
  '1 shoulder_barge, 1 hard_stare, 4 clod_toss, 8 chalk_dust, 12 brew_up, 15 molehills, 18 drystone_drop, 22 cairn_up, 26 barrowlight, 30 stand_firm, 34 plough_through, 39 landslip',
  'If both windows are lit, someone is home and the kettle is on. Nobody has ever seen who.');
c(15, 'grimlet', 'Grimlet', ['Shade'], [46, 62, 44, 46, 44, 62], [22, 'barghast'], [130, 66, 'steady'], [0.5, 7], 'Abbey ruins at night', 'uncommon', ['bark', 1.25],
  '1 gloomnip, 1 hard_stare, 6 nip_in, 10 sooty_cough, 14 cold_dread, 18 night_bus, 23 lantern_glare, 27 full_tilt, 32 barrow_howl, 37 pea_souper',
  'Walks lost ramblers home by the light of its tail, then sits on the step looking hopeful. The step is where the biscuits are.');
c(16, 'barghast', 'Barghast', ['Shade'], [82, 110, 72, 84, 74, 96], null, [40, 226, 'steady'], [1.5, 88], 'Cairnwatch Abbey', 'evolved', ['howl', 0.6],
  '1 gloomnip, 1 nip_in, 1 hard_stare, 10 sooty_cough, 14 cold_dread, 18 night_bus, 22 lantern_glare, 26 full_tilt, 30 barrow_howl, 35 pea_souper, 38 stand_firm, 41 hollow_hour',
  'The broken chain is from the last person who tried to own one. Walk beside it instead, and nothing on the moor will touch you.');
c(17, 'jackolume', 'Jackolume', ['Fae', 'Ember'], [60, 36, 56, 98, 82, 82], null, [90, 142, 'steady'], [0.6, 0.4], 'Marsh edges after dark', 'uncommon', ['chime', 1.55],
  '1 jingle, 1 cinder_flick, 7 smoulder, 11 rootle, 15 fen_light, 19 evensong, 23 lantern_glare, 27 stovepipe_blast, 31 glamour, 35 midsummer_peal, 40 bonfire_night',
  'It never meant to lead anyone into the marsh. It just assumed everyone could float.');
c(18, 'tupstone', 'Tupstone', ['Earth'], [54, 62, 74, 30, 44, 34], [24, 'slateram'], [150, 62, 'steady'], [0.5, 41], 'Drystone walls', 'common', ['bleat', 1.2],
  '1 shoulder_barge, 1 hard_stare, 4 clod_toss, 8 conk, 12 cairn_up, 16 drystone_drop, 20 plough_through, 25 slate_shy, 29 full_tilt, 34 landslip',
  'Stands in gaps in walls until somebody mends them. Some have been standing there so long they are on the map.');
c(19, 'slateram', 'Slateram', ['Earth', 'Iron'], [86, 110, 120, 46, 74, 56], null, [40, 222, 'steady'], [1.6, 390], 'Slate Teeth quarry', 'evolved', ['clank', 0.62],
  '1 clod_toss, 1 conk, 1 hard_stare, 12 cairn_up, 16 drystone_drop, 20 plough_through, 24 slate_shy, 28 clanger, 32 landslip, 37 batten_down, 42 portcullis',
  'Two of them once settled an argument about a hill. There used to be a hill.');
c(20, 'selkit', 'Selkit', ['Tide'], [56, 38, 46, 58, 62, 50], [25, 'selkora'], [160, 66, 'steady'], [0.5, 12], 'Gullhaven quay', 'common', ['squeak', 1.2],
  '1 puddle_spit, 1 hard_stare, 6 jingle, 10 undertow, 14 bank_holiday, 18 hoarbreath, 22 kettles_on, 26 evensong, 30 big_breaker, 35 glamour',
  'Falls over its own cape and laughs until it is sick. Never, ever take the cape, even to wash it.');
c(21, 'selkora', 'Selkora', ['Tide', 'Fae'], [82, 54, 72, 104, 102, 80], null, [45, 220, 'steady'], [1.4, 46], 'Moonlit coves', 'evolved', ['hum', 1.1],
  '1 puddle_spit, 1 jingle, 1 undertow, 14 bank_holiday, 18 hoarbreath, 22 kettles_on, 25 fen_light, 28 big_breaker, 32 glamour, 36 midsummer_peal, 41 spring_tide',
  'Dances the tide in and, if asked nicely, out again. Fishermen leave one pearl button on the rocks, and find it sewn back on by morning.');
c(22, 'levervolt', 'Levervolt', ['Volt'], [60, 66, 54, 90, 62, 116], null, [90, 148, 'steady'], [0.9, 8], 'High meadows', 'uncommon', ['squeak', 1.05],
  '1 static_nip, 1 hard_stare, 5 nip_in, 9 livewire, 13 pins_and_needles, 17 jump_leads, 21 crank_up, 25 touchline_shout, 29 pylon_strike, 34 shipping_forecast, 39 blown_fuse',
  'Its ears pick up the cricket from three counties away. If it leaps for no reason, somebody has hit a six.');
c(23, 'rimehart', 'Rimehart', ['Frost', 'Fae'], [82, 72, 76, 110, 94, 90], null, [35, 232, 'slow'], [1.8, 96], 'Rimefell heights', 'rare', ['chime', 0.8],
  '1 hoarbreath, 1 jingle, 1 hard_stare, 14 black_ice, 18 fen_light, 22 cold_snap, 26 rose_window, 30 glamour, 34 midsummer_peal, 39 well_dressing, 44 snowed_under',
  'The first frost each winter is the shape of its antlers on a window. Those who meet one lower their voices without knowing why.');
c(24, 'ptarmigale', 'Ptarmigale', ['Frost', 'Gale'], [74, 62, 80, 74, 80, 60], null, [120, 136, 'steady'], [0.6, 3], 'Rimefell snowfields', 'common', ['chirp', 1.0],
  '1 jacks_nip, 1 draught, 6 hoarbreath, 10 wing_clip, 14 brew_up, 18 black_ice, 22 crosswind, 26 cold_snap, 30 icicle_toss, 35 gale_warning, 40 snowed_under',
  'Perfectly round so that the wind has nothing to hold on to. Raises one scarlet eyebrow at people in thin coats.');
c(25, 'conkit', 'Conkit', ['Brawl'], [50, 68, 52, 28, 42, 62], [26, 'conkeror'], [150, 62, 'quick'], [0.4, 2], 'Hobwood chestnuts', 'uncommon', ['bark', 1.6],
  '1 conk, 1 hard_stare, 5 nip_in, 9 twig_flick, 13 limber_up, 17 one_two, 21 slide_in, 25 hawthorn_hail, 29 scrum_down, 34 haymaker',
  'Undefeated this autumn, by its own count. Has asked that the best of three be made best of nine.');
c(26, 'conkeror', 'Conkeror', ['Brawl', 'Leaf'], [84, 120, 82, 46, 70, 92], null, [40, 222, 'quick'], [1.3, 62], 'Hobwood', 'evolved', ['bark', 0.85],
  '1 conk, 1 twig_flick, 1 hard_stare, 13 limber_up, 17 one_two, 21 slide_in, 25 hawthorn_hail, 26 bramble_lash, 30 scrum_down, 34 thicket_crash, 39 haymaker',
  'Soaked its conker in vinegar for a hundred years, so the story goes. Lets small ones win, but only on Sundays.');
c(27, 'kettlaw', 'Kettlaw', ['Iron', 'Tide'], [64, 78, 100, 80, 66, 36], null, [120, 138, 'steady'], [0.5, 11], 'Beaches with campsites', 'common', ['clank', 1.2],
  '1 hobnail, 1 puddle_spit, 6 hard_stare, 10 undertow, 14 kettles_on, 18 clanger, 22 brew_up, 26 batten_down, 30 foundry_flash, 35 big_breaker, 40 portcullis',
  'Moves into any kettle left at a campsite. Always offers tea first, which makes it hard to stay annoyed.');
c(28, 'maylord', 'Maylord', ['Leaf', 'Fae'], [86, 60, 80, 100, 96, 62], null, [45, 214, 'steady'], [1.7, 70], 'Deep Hobwood, in May', 'rare', ['hum', 0.75],
  '1 twig_flick, 1 jingle, 1 hard_stare, 9 rootle, 13 hedge_up, 16 fen_light, 20 maypole_whirl, 25 drowsy_pollen, 30 midsummer_peal, 35 well_dressing, 40 nettle_rash',
  'Walks out of the wood on the first of May and back in on the last. If it bows, bow back, and the garden will do well.');
c(29, 'maelmare', 'Maelmare', ['Tide', 'Volt'], [108, 96, 88, 128, 94, 104], null, [15, 340, 'slow'], [2.4, 610], 'Beneath Merewater', 'boss', ['bellow', 0.5],
  '1 puddle_spit, 1 livewire, 1 hard_stare, 20 undertow, 25 shipping_forecast, 30 big_breaker, 34 pylon_strike, 38 crank_up, 42 drowned_thunder, 46 spring_tide',
  'The lake was calm until somebody boasted about it. Offer her a hand and never the reins, and she may carry you further than you meant to go.', { boss: true });
c(30, 'chalkanoth', 'Chalkanoth', ['Earth', 'Fae'], [136, 100, 118, 116, 114, 50], null, [15, 360, 'slow'], [4.0, 2400], 'Under the Long Hare', 'boss', ['rumble', 0.4],
  '1 clod_toss, 1 jingle, 1 hard_stare, 20 chalk_dust, 25 cairn_up, 28 stand_firm, 30 barrowlight, 34 midsummer_peal, 38 well_dressing, 42 hill_remembers, 46 landslip',
  'Older than the hills, having drawn most of them. It remembers every child who ever slid down its back.', { boss: true });

export const SPECIES = Object.keys(CREATURES);
export const STARTERS = ['clovub', 'sootlet', 'tarnlet'];
/** The starter with the upper hand over the one given. */
export const STARTER_BEATEN_BY = { clovub: 'sootlet', sootlet: 'tarnlet', tarnlet: 'clovub' };
/** Whole family, first form first. */
export function familyOf(id) {
  let first = id; for (let p; (p = SPECIES.find((k) => CREATURES[k].evolve?.to === first)); ) first = p;
  const out = [first]; while (CREATURES[out.at(-1)]?.evolve) out.push(CREATURES[out.at(-1)].evolve.to); return out;
}
export default CREATURES;
