// The people of Albarrow: who stands where, what they say as the story moves on, plus signposts and pickups.
// say: { stage: [lines] } uses the highest stage reached (see STAGE in quests.js). A line may start with "@wave " etc. to play an action.
// {name} the player · {kin} the starter's nickname · {rival} Jory's starter.
export const SPEAKERS = {
  fern: 'Fern Hathersage', nerys: 'Nerys Gale',
};
/** at: [x, z, yawDegrees, space?] or { stage: [...] | null }; yaw 0 faces south (+z), 90 faces east. */
export const CAST = [
  // ── Thistlecombe ──────────────────────────────────────────────────────────
  { id: 'prof', name: 'Prof. Penhallow', model: 'penhallow', at: { 0: [-8.7, 319.4, 34], 1: [-2.6, -3.6, 28, 'barn'], 6: [-8.7, 319.4, 34] }, key: true, handler: 'prof', say: {
    1: ['@point North up Larkrise Lane, through the gate, and mind the view.', 'It has a habit of stopping people mid-sentence.'],
    2: ['Each hill figure is older than the last map that shows it. Isn\'t that delicious?', 'Fill in that Field Guide, {name}. I left the good pages blank.'],
    4: ['@cheer You Surged! In a stadium! Oh, I want to hear everything. Slowly. Twice.', 'The chalk only answers people it likes. I\'ve been politely asking for forty years.'],
    5: ['Two crests! I\'ve put my good wellies out for the final.'],
    6: ['@wave Champion! I told them in the post office. They let me skip the queue.', 'Those two old barrows are still humming, you know. Something wants to meet you.'] } },
  { id: 'jory', name: 'Jory', model: 'jory', at: { 0: [-7.4, 327.1, 60], 1: null, 5: [3.2, -278.6, 0], 6: [5.6, 325, 150] }, pose: 'ready', key: true, handler: 'jory', say: {
    0: ['Prof\'s waiting! Come on, come on, come on!'], 5: ['Final day, {name}. My hands are only shaking because it\'s cold.'], 6: ['Same time next year? Bring tissues. For me.'] } },
  { id: 'bea', name: 'Aunt Bea', model: 'villager_a', at: [26.6, 346.6, -30], key: true, handler: 'bea', say: {
    0: ['@wave Odd socks again. Lovely. Very you.', 'The Prof\'s on the green. She\'s been pacing since elevenses.'],
    1: ['Look at the state of you all! Sit. Kettle\'s on.'], 4: ['A crest! I\'ve rung everyone. Twice. Mrs Dobbs hung up.'],
    5: ['Two crests, and you still can\'t find the laundry basket.'], 6: ['@cheer Champion of Albarrow! Boots off in the hall, please.'] } },
  { id: 'olive', name: 'Olive', model: 'fan_gale', at: [8, 338, 0], wander: 7, say: {
    0: ['@cheer I\'m going to be a Warden. I\'ve already got the scarf.'], 1: ['Does it bite?', 'Could it bite my brother?'],
    4: ['I drew you on the kitchen wall! Mum says it\'s coming off by Sunday.'], 6: ['When I\'m champion you can carry my bag.'] } },
  { id: 'gus', name: 'Gus Tulley', model: 'shopkeeper', at: [37, 320.5, -60], say: {
    0: ['Wheel\'s turning, flour\'s milling. That\'s me done till Thursday.'], 2: ['That brook comes off the fells, round the Mere and under my wheel.', 'I say thank you to it every morning. Costs nothing.'],
    4: ['Heard the Mossgate roar from here. Shook the flour off the beams.'], 6: ['I\'ve named a loaf after you. It\'s crusty, but it rises.'] } },
  { id: 'tansy', name: 'Old Tansy Marsh', model: 'villager_b', at: [-7, 334.5, 60], handler: 'tansy', say: {
    0: ['Sixty years I\'ve danced round this pole. Never once got dizzy. Oh. Hang on.'], 1: ['A morris side with no bells is just folk waving hankies.'],
    6: ['They\'ve asked me to dance at the Cup parade. My knees have asked me not to.'] } },
  // ── Larkrise Lane ─────────────────────────────────────────────────────────
  { id: 'nell', name: 'Postie Nell', model: 'hiker', at: [15.5, 250.5, 20], handler: 'nell', say: {
    1: ['Hop down the ledges if you\'re heading home. Quicker than the road.', 'And you feel about ten years old.'], 3: ['Post for you! No, wait. It\'s a bill. I\'ll lose it on the way.'],
    4: ['Three sacks of fan mail for Fern this week. Two were turnips.'], 6: ['@wave Your name\'s on half my envelopes now. I need stronger knees.'] } },
  { id: 'kit', name: 'Kit Marlow', model: 'trainer_kid', at: [26, 227, 10], trainer: 'lane_kit', say: { 1: ['Best out of three? I mean, you did win. But best out of three?'], 4: ['I beat someone with a crest! Well, I lost to them. Before the crest.'] } },
  { id: 'bram', name: 'Bram Stott', model: 'villager_b', at: [-21, 183, 30], trainer: 'lane_bram', say: { 1: ['Hedge-laying\'s like battling. Bend it, don\'t break it.', 'And wear gloves.'], 5: ['I\'ll be at the final. Look for the fella with twigs in his hair.'] } },
  { id: 'dilys', name: 'Dilys Penny', model: 'villager_a', at: [3, 208.5, 20], trainer: 'lane_dilys', say: { 1: ['Two more miles and I\'ve earned a scone. That\'s how maths works.'], 5: ['My sister wants your autograph. She\'s spelled your name wrong already.'] } },
  { id: 'sunil', name: 'Steward Sunil', model: 'steward', at: { 0: [0, 153.6, 0], 2: [5.2, 154.4, -34] }, handler: 'sunil', say: {
    2: ['@wave Wold\'s open. If it\'s bigger than a shed, admire it from here.'], 4: ['Crest-holder coming through! Sorry. I\'ve always wanted to shout that.'], 6: ['I checked your ticket. Me! I tell everyone.'] } },
  // ── The Wide Wold ─────────────────────────────────────────────────────────
  { id: 'edith', name: 'Edith Rook', model: 'hiker', at: [-5.6, 125, 50], handler: 'edith', say: {
    2: ['The black dog keeps to the abbey. The ram keeps to the quarry. I keep to the path.'], 4: ['You\'ve a crest and I\'ve a blister. We\'ve both earned it.'], 6: ['Walked every footpath in Albarrow. Yours is the first autograph I\'ve wanted.'] } },
  { id: 'magnus', name: 'Magnus', model: 'magnus', at: [-39.4, 114.5, 80], key: true, handler: 'magnus', say: {
    2: ['A glowing barrow means somebody\'s home. It takes four Wardens to settle them.'], 4: ['That band on your wrist wakes the chalk in the dens as well. Mind your ears.'],
    6: ['@point The big ones are up. One by the Mere, one under the Hare.', 'I\'ve packed sandwiches. Say when.'] } },
  { id: 'pip', name: 'Pip', model: 'pip', at: [-33.4, 109.2, 20], wander: 1.8, say: {
    2: ['I\'m nearly nine. That\'s basically Warden age.'], 4: ['@cheer I did your Surge pose at school and fell off the climbing frame!'], 6: ['I told everyone we\'re best friends. Is that all right?'] } },
  { id: 'dot', name: 'Dot', model: 'dot', at: [87, 85, 200], handler: 'dot', say: {
    2: ['Shh. Vanewing on the thermals. Always points north. Never wrong. Quite smug.'], 4: ['Ptarmigale nest up on Rimefell. Take a scarf and low expectations.'], 6: ['Mind the Mere at night. Something\'s been making its own weather.'] } },
  { id: 'hettie', name: 'Hettie Spoke', model: 'villager_a', at: [-69.5, 38.2, 60], handler: 'hettie', say: {
    2: ['This oak\'s older than wheels. I find that very motivating.'], 3: ['Squeaking? That\'s not a fault, that\'s a feature. It\'s how folk know you\'re coming.'], 5: ['I hear the lifeboat lot put floats on my bike. Cheeky. Clever, but cheeky.'] } },
  { id: 'tom', name: 'Tom Pike', model: 'trainer_angler', at: [31.5, 9, -90], trainer: 'wold_tom', say: { 2: ['Not a bite all day. Except you. You bit.'], 5: ['Take your raft past quietly. I\'ve nearly got the big one.'] } },
  { id: 'ivy', name: 'Ivy Thicket', model: 'trainer_kid', at: [-126, 113, 60], trainer: 'wold_ivy', say: { 2: ['Hobwood\'s friendly by day. By night it\'s friendly in a louder way.'], 4: ['Fern taught me to prune. And to lose nicely. Mostly to prune.'] } },
  { id: 'aldous', name: 'Brother Aldous', model: 'villager_b', at: [-193, 91, 80], say: {
    2: ['The abbey fell down. The chalk under it did not. There\'s a sermon in that.', 'If a very large dog looks at you, do look away first.'], 5: ['Monks wrote of a white wyrm under the Hare. "Gentle", they said. "Enormous", they added.'],
    6: ['You\'ve woken the old hills, Warden. They seem rather pleased about it.'] } },
  { id: 'winnie', name: 'Winnie Slate', model: 'hiker', at: [187, -90, 230], handler: 'winnie', say: {
    2: ['Slate splits clean if you\'re patient. So do biscuits.'], 4: ['That big ram headbutted my van. It\'s an open-top now.'] } },
  { id: 'ada', name: 'Ada Snell', model: 'hiker', at: [-203, -80, 60], trainer: 'wold_ada', say: { 2: ['I came up here for some peace. Then the snow started tweeting.'], 5: ['There\'s a stag up top like a church window. Walk softly.'] } },
  { id: 'owen', name: 'Owen Splint', model: 'trainer_angler', at: [203, -92, -90], trainer: 'wold_owen', say: { 2: ['If the ground shakes, that\'s the ram. If it shakes twice, that\'s lunch.'] } },
  { id: 'hesper', name: 'Hesper Vane', model: 'villager_a', at: [-207, 70, 40], trainer: 'wold_hesper', say: { 2: ['Come back after dark. The lanterns do their best work then.'] } },
  { id: 'rafe', name: 'Rafe Tarrant', model: 'trainer_kid', at: [-228.5, 36, 90], trainer: 'wold_rafe', say: { 2: ['Lost my kite on Rimefell. Then my other kite. I\'m not going back.'] } },
  // ── Brasswick ─────────────────────────────────────────────────────────────
  { id: 'len', name: 'Big Len', model: 'fan_moss', at: [-6, -150, 30], say: {
    3: ['@cheer MOSS-GATE! MOSS-GATE! Sorry. Reflex. Welcome to Brasswick!'], 4: ['You beat Fern! I cried into my pie. Best pie of my life.'], 5: ['Cup Final! I\'ve painted my face. And my van. And next door\'s van.'], 6: ['I was there! I\'ve got the scarf, the mug and no voice at all!'] } },
  { id: 'maud', name: 'Maud Pickle', model: 'villager_a', at: [-13.5, -215, 60], handler: 'maud', say: {
    3: ['Pickled onions! Pickled eggs! Pickled things we don\'t discuss!'], 4: ['Everything\'s half price for crest-holders. I\'ve doubled the prices, mind.'], 6: ['I\'ve done a champion\'s chutney. It bites back.'] } },
  { id: 'tilly', name: 'Skipper Tilly', model: 'lifeboat_crew', at: [-40, -255.5, 0], say: {
    3: ['Canal\'s flat, slow and full of ducks. Same as me.'], 4: ['Gullhaven\'s your next stop, out east. Smell the chips and turn right.'], 6: ['I\'ve named the boat after you. She leaks. It\'s a compliment.'] } },
  { id: 'ferris', name: 'Mr Ferris', model: 'villager_b', at: [46, -209, 180], pose: 'sit', say: {
    3: ['Waiting for the number nine tram. Shouldn\'t be long now.', 'They took the rails up in the spring of \'87.'], 5: ['If the tram comes, tell it I\'m at the final.'], 6: ['Do you know, I think I just like the shelter.'] } },
  { id: 'gwen', name: 'Gwen Flash', model: 'fan_gale', at: [-33, -222, 60], say: {
    3: ['Gwen Flash, Albarrow Gazette! Any comment? No? "Mysterious newcomer". Lovely.'], 4: ['@point Tomorrow\'s front page: "MOSS BOSS LOST". I\'m very proud of it.'], 5: ['"GALE FAILS TO HALT HOPEFUL". The editor wept.'], 6: ['"CROWN OF ALBARROW". Just your face. No words needed. Well, those three.'] } },
  { id: 'sal', name: 'Sal', model: 'trainer_keeper', at: [-10, -279, 30], say: {
    3: ['Fern\'s ace is Maylord. Leaf and Fae. Bring something hot or something heavy.'], 4: ['You\'ve got the band! Press it when they\'ve worn you down, not before.'], 5: ['Your mate\'s been here since dawn. Ate four pies. Nerves.'], 6: ['Sign my scarf? And my pie?'] } },
  { id: 'joss', name: 'Joss Teller', model: 'fan_moss', at: [12.5, -276, -40], trainer: 'city_joss', say: { 3: ['Row G, seat nine. If I\'m not in it, ring someone.'], 6: ['I told everyone you\'d win. I told Fern the same thing about her. Covers all bases.'] } },
  { id: 'petra', name: 'Petra Loom', model: 'villager_a', at: [40, -255, 180], trainer: 'city_petra', say: { 3: ['That footbridge? Eleven hundred rivets. Ask me about any one of them.'] } },
  { id: 'bev', name: 'Steward Bal', model: 'steward', at: [-3.2, -281, 0], key: true, handler: 'bev', say: { 3: ['Met my brother on the Wold gate? He got the view. I got the pies.'], 6: ['Champion\'s entrance is the same as everyone\'s. We\'re like that here.'] } },
  { id: 'keeper', name: 'Wayside Keeper', model: 'keeper', at: [0, -2, 0, 'wayside'], key: true, handler: 'keeper', say: { 0: ['Kettle\'s on.'] } },
  { id: 'shop', name: 'Mr Bramley', model: 'shopkeeper', at: [0, -2.2, 0, 'provisions'], key: true, handler: 'shop', say: { 0: ['Anything for the road?'] } },
  // ── Gullhaven ─────────────────────────────────────────────────────────────
  { id: 'kell', name: 'Bosun Kell', model: 'lifeboat_crew', at: [246, 87, -60], key: true, handler: 'kell', say: {
    2: ['Tide\'s in, tide\'s out. We\'re on call either way.', 'Earn a crest first, then come and see me about the water.'], 4: ['The bike floats now. Just ride at the water and look confident.'], 6: ['Champion or not, you still wear the lifejacket.'] } },
  { id: 'midge', name: 'Midge', model: 'lifeboat_crew', at: [248.5, 90.5, -100], say: {
    2: ['I\'m the one who rows. Kell\'s the one who points.'], 4: ['There\'s an island in the Mere. Nobody\'s been since the bridge fell in.'], 5: ['Nerys has been singing since you beat her. Please beat her again.'] } },
  { id: 'sue', name: 'Salty Sid', model: 'shopkeeper', at: [230.1, 74.4, 60], handler: 'sue', say: {
    2: ['Salt and vinegar? That wasn\'t a question.'], 6: ['Champion\'s portion! It\'s the same portion. I just say it louder.'] } },
  { id: 'ezra', name: 'Ezra Lamp', model: 'villager_b', at: [268, 65.5, -120], say: {
    2: ['Two hundred steps up. I only forget my glasses when I\'m at the top.'], 4: ['Out past the light you can see the Hare, if the weather\'s kind.'], 6: ['There\'s a light in the Mere that isn\'t mine. I\'d know. I\'ve only got the one.'] } },
  { id: 'finn', name: 'Finn Shingle', model: 'trainer_angler', at: [243, 22, 200], trainer: 'coast_finn', say: { 2: ['Finders keepers. Unless it\'s a boot. Then it\'s finders weepers.'] } },
  { id: 'col', name: 'Steward Jeet', model: 'steward', at: [221.6, 90, 180], key: true, handler: 'col', say: { 2: ['Three brothers, three gates. I drew the short straw and the waterproofs.', 'Front six rows will get wet. All rows will get wet.'], 6: ['She\'s had the champion\'s name painted on the lifeboat. Yours. Obviously.'] } },
  { id: 'tam', name: 'Tam', model: 'fan_gale', at: [230, 87, 170], wander: 3, say: {
    2: ['Nerys once shouted so loud a gull fell off the roof.'], 4: ['Selkora\'s all grace till she Surges. Then it\'s all wave.'], 5: ['You beat her! She bought the whole town chips!'] } },
];
/** Fingerposts. arms: [text, targetX, targetZ]; read: what E shows. */
export const SIGNS = [
  { id: 's_green', x: 3.6, z: 302, arms: [['LARKRISE LANE', 0, 200], ['THE GREEN', 0, 330], ['OBSERVATORY', -38, 312]], read: ['Thistlecombe. Twinned with itself.', 'Please drive the geese carefully.'] },
  { id: 's_lane', x: 25.6, z: 240, arms: [['THE WOLD', 0, 150], ['THISTLECOMBE', 0, 330]], read: ['Tall grass ahead. Fellkin live here. Knock first.'] },
  { id: 's_gate', x: 2.2, z: 141, arms: [['BRASSWICK', 0, -138], ['MAST OAK', -80, 30], ['MEREWATER', 110, 10], ['LARKRISE LANE', 0, 200]], read: ['The Wide Wold. Wander freely, tread kindly, shut the gate.'] },
  { id: 's_mere', x: 8.4, z: 98.4, arms: [['GULLHAVEN', 235, 90], ['MAST OAK', -80, 30], ['STONE BRIDGE', 30, -20]], read: ['Merewater. Deep. Cold. Opinionated.'] },
  { id: 's_hob', x: -90, z: 121, arms: [['HOBWOOD', -150, 120], ['ABBEY', -205, 85], ['MAST OAK', -80, 30]], read: ['Hobwood. If you hear singing, hum along.'] },
  { id: 's_abbey', x: -178, z: 90, arms: [['CAIRNWATCH', -205, 85], ['RIMEFELL', -215, -85]], read: ['Cairnwatch Abbey. Beware of the dog.', 'Someone has underlined "dog" three times.'] },
  { id: 's_bridge', x: 38.5, z: -44, arms: [['BRASSWICK', 0, -138], ['SLATE TEETH', 215, -95], ['RIMEFELL', -215, -85], ['WOLD GATE', 0, 150]], read: ['Weight limit: one Slateram. Politely.'] },
  { id: 's_quarry', x: 92, z: -91, arms: [['SLATE TEETH', 215, -95], ['LONG HARE', 120, -150], ['GULLHAVEN', 235, 90]], read: ['Danger: falling rocks, rising rams.'] },
  { id: 's_rime', x: -134, z: -26, arms: [['RIMEFELL', -215, -85], ['BRASSWICK', 0, -138]], read: ['Rimefell. Snow all year. Yes, even then.'] },
  { id: 's_city', x: 7.4, z: -126.5, arms: [['BRASSWICK', 0, -250], ['THE WOLD', 0, 0], ['LONG HARE', 120, -150]], read: ['Brasswick. Home of Mossgate Ground and the four-hour pie queue.'] },
  { id: 's_gull', x: 210, z: 84, arms: [['HARBOUR', 247, 88], ['GROUND', 225, 130], ['MEREWATER', 110, 10], ['LIGHTHOUSE', 275, 60]], read: ['Gullhaven. Hold on to your chips.'] },
];
/** Pickups reward looking behind things: each sits where a curious player would go. */
export const PICKUPS = [
  { id: 'p_mill', x: -31, z: 349, item: 'tonic', n: 2 }, { id: 'p_barn', x: -48, z: 304, item: 'orb_copper', n: 3 }, { id: 'p_home', x: 34, z: 360, item: 'xp_s', n: 1 },
  { id: 'p_lane1', x: 39.4, z: 245.6, item: 'orb_copper', n: 3 }, { id: 'p_lane2', x: -41, z: 208, item: 'tonic', n: 1 }, { id: 'p_lane3', x: 30, z: 178, item: 'xp_s', n: 2 },
  { id: 'p_gate', x: 27, z: 137, item: 'orb_copper', n: 5 }, { id: 'p_oak', x: -93, z: 17, item: 'orb_silver', n: 3 }, { id: 'p_hob1', x: -167, z: 131, item: 'balm', n: 2 }, { id: 'p_hob2', x: -140, z: 138, item: 'xp_m', n: 1 },
  { id: 'p_abbey1', x: -213, z: 78, item: 'orb_dusk', n: 3 }, { id: 'p_abbey2', x: -226, z: 96, item: 'revive_bell', n: 1 }, { id: 'p_isle', x: 112, z: 8, item: 'orb_gilt', n: 5, raft: true }, { id: 'p_mere', x: 156, z: 32, item: 'strong_tonic', n: 1 },
  { id: 'p_bridge', x: 47, z: -30, item: 'orb_silver', n: 2 }, { id: 'p_plank', x: -137.5, z: -67.5, item: 'xp_m', n: 1 }, { id: 'p_quarry1', x: 232, z: -112, item: 'orb_gilt', n: 2 }, { id: 'p_quarry2', x: 200, z: -112, item: 'xp_m', n: 2 },
  { id: 'p_hare', x: 112, z: -116.5, item: 'xp_l', n: 1 }, { id: 'p_rime1', x: -238, z: -96, item: 'full_tonic', n: 1 }, { id: 'p_rime2', x: -206, z: -112, item: 'orb_gilt', n: 2 }, { id: 'p_city1', x: -64, z: -242, item: 'strong_tonic', n: 1 },
  { id: 'p_city2', x: 70, z: -254.6, item: 'orb_silver', n: 3 }, { id: 'p_light', x: 283, z: 54, item: 'elixir', n: 1 }, { id: 'p_quay', x: 254, z: 108, item: 'orb_dusk', n: 2 }, { id: 'p_coast', x: 262, z: 18, item: 'xp_l', n: 1 },
];
/** Tansy's three handbells, for the Lost Bells side quest. */
export const BELLS = [{ id: 'bell_1', x: 36, z: 233 }, { id: 'bell_2', x: -34, z: 222 }, { id: 'bell_3', x: 22, z: 172 }];

export const STARTERS = ['clovub', 'sootlet', 'tarnlet'];
for (const c of CAST) SPEAKERS[c.id] = c.name;
export const lineFor = (say, stage) => { let best = null; for (const k of Object.keys(say)) if (+k <= stage && (best === null || +k > best)) best = +k; return say[best ?? Object.keys(say)[0]] ?? []; };
export const placeFor = (at, stage) => { if (Array.isArray(at)) return at; let best = null; for (const k of Object.keys(at)) if (+k <= stage && (best === null || +k > best)) best = +k; return best === null ? null : at[best]; };
export const deg = Math.PI / 180;
