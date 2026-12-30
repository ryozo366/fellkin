// Every move in Albarrow. Pure data plus two small lookups (getMove, surgeFor).
// effect (all keys optional): status+chance · flinch · drain · recoil · hits [min,max] · crit (extra tiers) · self/foe stage maps + stageChance · weather · terrain
//   protect · heal · cure · trap [min,max] · hazard · lowHp (doubles under a third) · sureIn (weather where it cannot miss).  Chances are 0..1; acc null = never misses.
// fx for the presenter: { shape, color, color2, scale, hits }.
const MOVES = {};
const m = (id, name, type, kind, power, acc, pp, fx, effect, blurb, extra = {}) => {
  const [shape, color, color2, scale = 1, hits = 1] = fx;
  MOVES[id] = { id, name, type, kind, power, acc, pp, prio: 0, effect: effect ?? null, contact: kind === 'phys' && ['lunge', 'slash', 'charge', 'bite', 'vines'].includes(shape), blurb, ...extra, fx: { shape, color, color2, scale, hits } };
};
const P = 'phys', S = 'spec', X = 'status';
// ── Plain
m('shoulder_barge', 'Shoulder Barge', 'Plain', P, 40, 100, 35, ['lunge', '#EADFCB', '#FFFFFF', 0.9], null, 'A fair, square nudge. Mostly fair.');
m('nip_in', 'Nip In', 'Plain', P, 40, 100, 25, ['charge', '#F3EAD6', '#FFFFFF', 0.8], null, 'Slips round the back post and strikes first.', { prio: 1 });
m('clatterclaws', 'Clatterclaws', 'Plain', P, 18, 95, 20, ['slash', '#F6EEDC', '#C9B79A', 0.8, 3], { hits: [2, 5] }, 'A racket of quick swipes, two to five of them.');
m('hullabaloo', 'Hullabaloo', 'Plain', S, 65, 100, 15, ['note', '#F5E3B8', '#D9A441', 1], { foe: { def: -1 }, stageChance: 0.2 }, 'An almighty din that can rattle the foe\'s guard.');
m('full_tilt', 'Full Tilt', 'Plain', P, 90, 95, 12, ['charge', '#FFF4DC', '#E8B96A', 1.2], { recoil: 0.25 }, 'Everything, all at once. It smarts for both of you.');
m('hard_stare', 'Hard Stare', 'Plain', X, 0, 100, 30, ['aura', '#D8CBB2', '#8F867A', 0.8], { foe: { def: -1 } }, 'A look so stern the foe drops its guard.');
m('pep_talk', 'Pep Talk', 'Plain', X, 0, null, 20, ['note', '#FFD36B', '#FFFFFF', 0.9], { self: { atk: 1, spa: 1 } }, 'A quiet word with itself. Lifts Attack and Spirit.');
m('brew_up', 'Brew Up', 'Plain', X, 0, null, 5, ['aura', '#E9C79A', '#FFF6E4', 0.9], { heal: 0.5 }, 'Stops for a cuppa and gets half its health back.');
m('stand_firm', 'Stand Firm', 'Plain', X, 0, null, 8, ['aura', '#F2E6C8', '#B9AE9C', 1], { protect: true }, 'Digs its heels in and shrugs off a whole turn. Hard to do twice running.', { prio: 4 });
// ── Ember
m('cinder_flick', 'Cinder Flick', 'Ember', S, 40, 100, 30, ['orb', '#FF8A3C', '#FFD27A', 0.7], { status: 'burn', chance: 0.1 }, 'Flicks a hot coal. Now and then it leaves a burn.');
m('soot_swipe', 'Soot Swipe', 'Ember', P, 50, 100, 25, ['slash', '#F2683C', '#3A3036', 0.9], { foe: { acc: -1 }, stageChance: 0.2 }, 'A smudgy swipe that may get in the foe\'s eyes.');
m('flue_flurry', 'Flue Flurry', 'Ember', S, 22, 95, 20, ['shard', '#FF9A45', '#FFE29A', 0.7, 3], { hits: [2, 4] }, 'Two to four sparks, straight up the chimney.');
m('hearthrush', 'Hearthrush', 'Ember', P, 70, 100, 15, ['charge', '#FF7A33', '#FFC75A', 1.1], { status: 'burn', chance: 0.2 }, 'Charges in wrapped in hearth-fire. May burn.');
m('stovepipe_blast', 'Stovepipe Blast', 'Ember', S, 85, 95, 12, ['beam', '#FF7430', '#FFE08A', 1.1], { status: 'burn', chance: 0.1 }, 'A roaring jet, as from a well-swept flue. May burn.');
m('bonfire_night', 'Bonfire Night', 'Ember', S, 110, 80, 6, ['burst', '#FF5A2B', '#FFD04F', 1.5], { status: 'burn', chance: 0.2 }, 'Ooh. Aah. Stand well back. May burn.');
m('smoulder', 'Smoulder', 'Ember', X, 0, 85, 15, ['orb', '#E8632E', '#7A3B4E', 0.8], { status: 'burn' }, 'A low, sulky heat that leaves the foe burned.');
m('stoke_up', 'Stoke Up', 'Ember', X, 0, null, 15, ['aura', '#FF8A3C', '#FFD27A', 1], { self: { spa: 2 } }, 'Another shovel of coal. Spirit rises sharply.');
// ── Tide
m('puddle_spit', 'Puddle Spit', 'Tide', S, 40, 100, 30, ['bolt', '#4FB0F2', '#E4F7FF', 0.7], null, 'Rude, but accurate.');
m('brook_dash', 'Brook Dash', 'Tide', P, 40, 100, 25, ['charge', '#3FA4EE', '#CFF0FF', 0.8], null, 'Quick as water off a mill wheel. Strikes first.', { prio: 1 });
m('undertow', 'Undertow', 'Tide', S, 40, 95, 15, ['wave', '#2C7FC4', '#9ED8F2', 0.8], { trap: [3, 4] }, 'Drags at the ankles for several turns. No escape.');
m('kettles_on', "Kettle's On", 'Tide', S, 65, 100, 12, ['beam', '#BFE6F2', '#FFFFFF', 0.9], { status: 'burn', chance: 0.3 }, 'Freshly boiled. Quite likely to scald.');
m('millrace', 'Millrace', 'Tide', P, 75, 100, 15, ['wave', '#3A97E0', '#D6F3FF', 1], { flinch: 0.1 }, 'Rides a rush of water shoulder-first. May knock the foe off its stride.');
m('big_breaker', 'Big Breaker', 'Tide', S, 85, 95, 12, ['wave', '#2F8FE0', '#EAFBFF', 1.2], null, 'The seventh wave. Always the seventh.');
m('spring_tide', 'Spring Tide', 'Tide', S, 110, 80, 6, ['wave', '#1F74C8', '#F2FCFF', 1.6], null, 'The whole sea turns up at once.');
m('bank_holiday', 'Bank Holiday', 'Tide', X, 0, null, 8, ['rain', '#8FB8D6', '#DCEFFA', 1.2], { weather: 'rain' }, 'Guaranteed to bring rain for five turns.');
// ── Leaf
m('twig_flick', 'Twig Flick', 'Leaf', P, 40, 100, 30, ['shard', '#8A6A3B', '#8CCB4E', 0.7], null, 'Small stick, good wrist.');
m('rootle', 'Rootle', 'Leaf', S, 50, 100, 20, ['vines', '#6DBB45', '#D8F29A', 0.8], { drain: 0.5 }, 'Noses out the foe\'s vigour and keeps half of it.');
m('goosegrass', 'Goosegrass', 'Leaf', P, 35, 95, 15, ['vines', '#79B84A', '#CDE8A0', 0.9], { trap: [3, 4] }, 'Clings to everything. Hurts and holds for several turns.');
m('bramble_lash', 'Bramble Lash', 'Leaf', P, 65, 100, 18, ['vines', '#4F8A35', '#B3264A', 1], { crit: 1 }, 'Thorns find the gaps. Critical hits come easily.');
m('hawthorn_hail', 'Hawthorn Hail', 'Leaf', P, 22, 95, 15, ['shard', '#FBF3F0', '#5E9A3E', 0.8, 3], { hits: [2, 5] }, 'Blossom first, then the prickles. Two to five hits.');
m('maypole_whirl', 'Maypole Whirl', 'Leaf', S, 80, 100, 12, ['gust', '#7CC653', '#F7B8CF', 1.1], { foe: { spe: -1 }, stageChance: 0.2 }, 'Round and round in ribbons. The foe may come out slower.');
m('thicket_crash', 'Thicket Crash', 'Leaf', P, 100, 90, 8, ['charge', '#3F7F31', '#A6D65A', 1.3], { recoil: 0.2 }, 'Straight through the hedge rather than round it.');
m('nettle_rash', 'Nettle Rash', 'Leaf', X, 0, 90, 15, ['vines', '#6FA23C', '#A35FC0', 0.8], { status: 'poison' }, 'Poisons the foe. Dock leaves not supplied.');
m('drowsy_pollen', 'Drowsy Pollen', 'Leaf', X, 0, 70, 10, ['gust', '#F2DE7C', '#C9E58A', 0.9], { status: 'sleep' }, 'Haymaking weather. Sends the foe to sleep.');
m('hedge_up', 'Hedge Up', 'Leaf', X, 0, null, 6, ['aura', '#5FAE3F', '#D2EFA2', 1], { self: { def: 1 }, heal: 0.25 }, 'Grows a hedge: more Defence and a little health.');
// ── Volt
m('static_nip', 'Static Nip', 'Volt', P, 40, 100, 25, ['bite', '#FFE14D', '#8FF0FF', 0.7], { status: 'para', chance: 0.2 }, 'Like a jumper off a nylon carpet. May numb.');
m('livewire', 'Livewire', 'Volt', S, 60, 100, 20, ['bolt', '#FFD93B', '#CFFBFF', 0.9], { status: 'para', chance: 0.1 }, 'A loose, lively crackle. May numb.');
m('jump_leads', 'Jump Leads', 'Volt', P, 75, 100, 15, ['charge', '#FFCE1F', '#7DE6FF', 1], { status: 'para', chance: 0.15 }, 'Red to red, black to black, and off it goes. May numb.');
m('pylon_strike', 'Pylon Strike', 'Volt', S, 90, 95, 10, ['bolt', '#FFC400', '#E8FDFF', 1.3], { status: 'para', chance: 0.1 }, 'Several thousand volts, politely delivered. May numb.');
m('blown_fuse', 'Blown Fuse', 'Volt', S, 125, 90, 5, ['burst', '#FFE873', '#59D8FF', 1.5], { self: { spa: -2 } }, 'Everything in the box goes at once. Spirit drops sharply after.');
m('drowned_thunder', 'Drowned Thunder', 'Volt', S, 95, 85, 8, ['bolt', '#8FF3FF', '#1A8F90', 1.6], { status: 'para', chance: 0.2, sureIn: ['rain', 'storm'] }, 'Thunder from under the lake. Cannot miss in rain or storm.');
m('pins_and_needles', 'Pins and Needles', 'Volt', X, 0, 90, 15, ['bolt', '#FFE98A', '#B7F3FF', 0.6], { status: 'para' }, 'Sat on its own leg, by the feel of it. Numbs the foe.');
m('crank_up', 'Crank Up', 'Volt', X, 0, null, 15, ['aura', '#FFD93B', '#7DE6FF', 0.9], { self: { spe: 2 } }, 'Winds the coil. Speed rises sharply.');
// ── Frost
m('jacks_nip', "Jack's Nip", 'Frost', P, 45, 100, 25, ['bite', '#A9E4F2', '#FFFFFF', 0.8], { foe: { spe: -1 }, stageChance: 0.2 }, 'A nip at the nose. May slow the foe.');
m('hoarbreath', 'Hoarbreath', 'Frost', S, 60, 100, 20, ['gust', '#BDEBF5', '#FFFFFF', 0.9], null, 'Breath you can see, and very much feel.');
m('black_ice', 'Black Ice', 'Frost', S, 55, 95, 15, ['wave', '#7FC7DA', '#DDF6FC', 0.9], { foe: { spe: -1 } }, 'Nobody ever sees it. Always slows the foe.');
m('icicle_toss', 'Icicle Toss', 'Frost', P, 22, 95, 15, ['shard', '#C9F1FA', '#6CCBE0', 0.8, 3], { hits: [2, 5] }, 'Snapped straight off the gutter. Two to five hits.');
m('rose_window', 'Rose Window', 'Frost', S, 90, 100, 10, ['beam', '#9FE3F2', '#F3C6E6', 1.2], { foe: { spd: -1 }, stageChance: 0.1 }, 'Winter light through cathedral glass. May sap Resolve.');
m('snowed_under', 'Snowed Under', 'Frost', S, 110, 80, 6, ['rain', '#E6F8FD', '#8FD5E8', 1.5], null, 'All the drifts at once. Trains are cancelled.');
m('cold_snap', 'Cold Snap', 'Frost', X, 0, null, 8, ['rain', '#F4FCFF', '#A9E4F2', 1.1], { weather: 'snow' }, 'Brings five turns of snow, and Frost fellkin toughen up in it.');
// ── Earth
m('clod_toss', 'Clod Toss', 'Earth', P, 40, 100, 30, ['shard', '#8A5E34', '#C99B62', 0.8], null, 'A good honest lump of field.');
m('chalk_dust', 'Chalk Dust', 'Earth', S, 50, 100, 20, ['gust', '#F6F1E4', '#D9CDB2', 0.9], { foe: { acc: -1 }, stageChance: 0.3 }, 'A white puff that may spoil the foe\'s aim.');
m('plough_through', 'Plough Through', 'Earth', P, 75, 100, 15, ['charge', '#A8783A', '#E0C08A', 1.1], null, 'A straight furrow, whoever is stood in it.');
m('drystone_drop', 'Drystone Drop', 'Earth', P, 80, 90, 12, ['rain', '#B9AE9C', '#7E7567', 1.1], { flinch: 0.2 }, 'An entire wall, from above. May knock the foe off its stride.');
m('barrowlight', 'Barrowlight', 'Earth', S, 85, 100, 10, ['beam', '#FFE3A0', '#F6F1E4', 1.1], null, 'The pale gold light at the back of an old hill.');
m('landslip', 'Landslip', 'Earth', P, 105, 85, 8, ['quake', '#9A6C36', '#D9B277', 1.4], null, 'The hill changes its mind about where it is.');
m('hill_remembers', 'The Hill Remembers', 'Earth', S, 95, 95, 8, ['quake', '#FFF2CC', '#FFB627', 1.7], { drain: 0.3 }, 'Old chalk stirs and lends its strength back.');
m('molehills', 'Molehills', 'Earth', X, 0, null, 10, ['spikes', '#7B5230', '#B9854A', 1], { hazard: 'molehills' }, 'Ruins the pitch. Foes sent on later will trip over them.');
m('cairn_up', 'Cairn Up', 'Earth', X, 0, null, 15, ['aura', '#C9BCA3', '#8E8271', 1], { self: { def: 2 } }, 'Stone on stone on stone. Defence rises sharply.');
// ── Gale
m('flitter', 'Flitter', 'Gale', P, 40, 100, 25, ['lunge', '#BFD4FF', '#FFFFFF', 0.8], null, 'There, and then not there. Strikes first.', { prio: 1 });
m('draught', 'Draught', 'Gale', S, 45, 100, 25, ['gust', '#C7D9F7', '#FFFFFF', 0.8], null, 'Somebody has left the door open.');
m('wing_clip', 'Wing Clip', 'Gale', P, 60, 100, 20, ['slash', '#8FB0EE', '#FFFFFF', 0.9], { foe: { spe: -1 }, stageChance: 0.1 }, 'A brisk clip round the ear. May slow the foe.');
m('crosswind', 'Crosswind', 'Gale', S, 75, 95, 15, ['gust', '#7FA6E8', '#EAF1FF', 1.1], { flinch: 0.2 }, 'Hits side-on. May knock the foe off its stride.');
m('weathercock_whirl', 'Weathercock Whirl', 'Gale', P, 80, 95, 12, ['slash', '#7096DE', '#FFD36B', 1.1, 2], { crit: 1 }, 'Spins to whichever way hurts most. Often critical.');
m('gale_warning', 'Gale Warning', 'Gale', S, 110, 80, 6, ['gust', '#5F86D0', '#F2F6FF', 1.6], null, 'Severe, imminent.');
m('brisk_breeze', 'Brisk Breeze', 'Gale', X, 0, null, 15, ['aura', '#BCD1FA', '#FFFFFF', 0.9], { self: { atk: 1, spe: 1 } }, 'Blows the cobwebs out. Attack and Speed rise.');
m('shipping_forecast', 'Shipping Forecast', 'Gale', X, 0, null, 8, ['note', '#6F8FC9', '#FFE14D', 1], { weather: 'storm' }, 'Read in a calm voice. Five turns of storm follow.');
// ── Shade
m('gloomnip', 'Gloomnip', 'Shade', P, 50, 100, 25, ['bite', '#6A5792', '#1E1A2E', 0.8], { flinch: 0.1 }, 'A cold little bite from just behind. May knock the foe off its stride.');
m('sooty_cough', 'Sooty Cough', 'Shade', S, 40, 100, 20, ['gust', '#4B4258', '#9A86B8', 0.8], { status: 'poison', chance: 0.3 }, 'It has been going round. May poison.');
m('lantern_glare', 'Lantern Glare', 'Shade', S, 65, 100, 15, ['beam', '#7CA7FF', '#3B2F5C', 0.9], { foe: { spd: -1 }, stageChance: 0.2 }, 'A blue light where no light should be. May sap Resolve.');
m('night_bus', 'Night Bus', 'Shade', P, 40, 95, 12, ['charge', '#5B4B7A', '#9FB6FF', 1.1, 2], { hits: [2, 2] }, 'Nothing for ages, then two at once.');
m('barrow_howl', 'Barrow Howl', 'Shade', S, 85, 100, 10, ['note', '#6B5A94', '#9FC4FF', 1.2], { flinch: 0.1 }, 'Makes a whole village lock its doors, and may stop the foe cold.');
m('hollow_hour', 'Hollow Hour', 'Shade', S, 110, 85, 6, ['orb', '#3C2F5E', '#8C6FD0', 1.5], { foe: { spd: -1 }, stageChance: 0.2 }, 'The hour the clocks put back and never returned. May sap Resolve.');
m('cold_dread', 'Cold Dread', 'Shade', X, 0, 100, 20, ['aura', '#4A3C68', '#8FA7D8', 1], { foe: { atk: -1, spa: -1 } }, 'A shiver down the spine. Saps Attack and Spirit.');
m('pea_souper', 'Pea-Souper', 'Shade', X, 0, null, 8, ['aura', '#8C93A6', '#C8CDD8', 1.3], { weather: 'fog' }, 'Five turns of proper fog. Good for Shade and Fae, bad for aim.');
// ── Fae
m('jingle', 'Jingle', 'Fae', S, 40, 100, 30, ['note', '#F2A6CB', '#FFE49A', 0.7], null, 'Tinkly, and oddly painful.');
m('morris_step', 'Morris Step', 'Fae', P, 50, 100, 15, ['lunge', '#F08DBB', '#FFF3C4', 0.9, 2], { self: { spe: 1 } }, 'Hop, skip, hanky. Every step makes it faster.');
m('ribbon_snap', 'Ribbon Snap', 'Fae', P, 60, 100, 20, ['vines', '#F58FBE', '#8FD8E8', 0.9], { crit: 1 }, 'A festive crack of ribbon. Often critical.');
m('fen_light', 'Fen Light', 'Fae', S, 65, 100, 15, ['orb', '#B6F0C4', '#FFD98A', 0.9], { status: 'burn', chance: 0.15 }, 'Do not follow it. Too late. May burn.');
m('midsummer_peal', 'Midsummer Peal', 'Fae', S, 90, 95, 10, ['note', '#F7A8D0', '#FFE9A8', 1.3], { foe: { spa: -1 }, stageChance: 0.2 }, 'Every bell in the shire at once. May sap Spirit.');
m('evensong', 'Evensong', 'Fae', X, 0, 70, 10, ['note', '#D9B7F0', '#FFF1CF', 1], { status: 'sleep' }, 'Soft, slow, and very hard to stay awake through.');
m('glamour', 'Glamour', 'Fae', X, 0, null, 15, ['aura', '#F7B3D6', '#FFFFFF', 1], { self: { spa: 1, spd: 1 } }, 'Best foot forward. Spirit and Resolve rise.');
m('well_dressing', 'Well Dressing', 'Fae', X, 0, null, 5, ['aura', '#A9E8D2', '#F7B8CF', 1], { heal: 0.4, cure: true }, 'Petals pressed in clay. Heals, and clears any ailment.');
// ── Brawl
m('conk', 'Conk', 'Brawl', P, 40, 100, 30, ['lunge', '#C8453B', '#F2C9A0', 0.7], null, 'Bonk, but with intent.');
m('slide_in', 'Slide In', 'Brawl', P, 50, 95, 20, ['charge', '#B9533E', '#8FBF5A', 0.9], { foe: { spe: -1 } }, 'Studs down, got the ball, ref. Always slows the foe.');
m('one_two', 'One-Two', 'Brawl', P, 35, 100, 15, ['lunge', '#D5533F', '#FFD9B0', 0.9, 2], { hits: [2, 2] }, 'A neat pass and return. Two hits.');
m('scrum_down', 'Scrum Down', 'Brawl', P, 80, 95, 12, ['charge', '#B63D34', '#E8B96A', 1.2], { foe: { def: -1 }, stageChance: 0.2 }, 'Crouch. Bind. Set. May dent Defence.');
m('stoppage_time', 'Stoppage Time', 'Brawl', P, 60, 100, 8, ['lunge', '#E0483B', '#FFE08A', 1.2], { lowHp: true }, 'Doubles in power when the user is nearly out.');
m('touchline_shout', 'Touchline Shout', 'Brawl', S, 75, 100, 12, ['note', '#D0503F', '#FFE0A8', 1.1], { foe: { spa: -1 }, stageChance: 0.2 }, 'Both arms out, coat flapping. May sap Spirit.');
m('haymaker', 'Haymaker', 'Brawl', P, 120, 75, 5, ['lunge', '#C23A30', '#FFD36B', 1.5], null, 'Starts somewhere behind the barn.');
m('limber_up', 'Limber Up', 'Brawl', X, 0, null, 15, ['aura', '#E0705A', '#FFE3C4', 0.9], { self: { atk: 1, def: 1 } }, 'Stretches, jogs on the spot. Attack and Defence rise.');
// ── Iron
m('hobnail', 'Hobnail', 'Iron', P, 45, 100, 25, ['lunge', '#8FA3B6', '#E9F0F5', 0.8], { foe: { def: -1 }, stageChance: 0.1 }, 'Boots on. Mind your toes. May dent Defence.');
m('clanger', 'Clanger', 'Iron', P, 70, 100, 15, ['burst', '#A5B6C6', '#FFE9B0', 0.9], { flinch: 0.1 }, 'Drops one, loudly. May knock the foe off its stride.');
m('compass_points', 'Compass Points', 'Iron', P, 18, 95, 12, ['shard', '#7C8FA3', '#FFD36B', 0.9, 4], { hits: [4, 4] }, 'North, east, south, west. Four hits.');
m('slate_shy', 'Slate Shy', 'Iron', P, 85, 90, 10, ['shard', '#56657A', '#B8C7D4', 1.2], { crit: 1 }, 'Three throws for a penny. Critical hits come easily.');
m('foundry_flash', 'Foundry Flash', 'Iron', S, 85, 95, 10, ['beam', '#FFD9A0', '#8FA3B6', 1.1], { foe: { acc: -1 }, stageChance: 0.1 }, 'White-hot, straight from the ladle. May spoil the foe\'s aim.');
m('portcullis', 'Portcullis', 'Iron', P, 115, 80, 5, ['rain', '#5E7186', '#D5DEE6', 1.5], null, 'Down it comes.');
m('batten_down', 'Batten Down', 'Iron', X, 0, null, 15, ['aura', '#9FB0C0', '#EEF3F7', 1], { self: { def: 1, spd: 1 } }, 'Hatches secured. Defence and Resolve rise.');
// Used only when every move is out of PP.
m('last_legs', 'Last Legs', 'Plain', P, 50, null, 1, ['lunge', '#D8CBB2', '#FFFFFF', 0.8], { recoil: 0.5 }, 'Nothing left in the tank but effort.', { typeless: true, hidden: true });

/**
 * One Surge move per type. In play `kind` follows the move it replaces and power is 80 + half of that move's (90..140); `power` here is the typical value for display.
 */
const SURGE_MOVES = {};
const s = (type, name, shape, color, color2, effect, blurb) => { SURGE_MOVES[type] = { id: 'surge_' + type.toLowerCase(), name, type, kind: 'spec', power: 120, acc: null, pp: 3, prio: 0, effect, contact: false, blurb, surge: true, fx: { shape, color, color2, scale: 2.6, hits: 1 } }; };
s('Plain', 'Downland Stampede', 'charge', '#F6EBCF', '#FFB627', { foe: { spe: -1 } }, 'A whole hillside of hooves. Slows the foe.');
s('Ember', 'Beacon Chain', 'burst', '#FF6A2B', '#FFE08A', { weather: 'sunny' }, 'Fire answers fire from hill to hill, and the sun blazes.');
s('Tide', 'The Great Bore', 'wave', '#2F8FE0', '#F2FCFF', { weather: 'rain' }, 'Not dull in the least. Brings the rain in behind it.');
s('Leaf', 'Wildwood Returns', 'vines', '#4FA83D', '#D9F5A0', { terrain: 'clover' }, 'Old forest, one afternoon. Clover heals the user each turn.');
s('Volt', 'Half-Time Surge', 'bolt', '#FFD21F', '#CFFBFF', { weather: 'storm' }, 'Every kettle in Albarrow goes on at once. A storm breaks.');
s('Frost', 'The Long Winter', 'rain', '#DDF6FC', '#6CCBE0', { weather: 'snow' }, 'Snow on the pitch, and more to come.');
s('Earth', 'Barrow Quake', 'quake', '#C99B62', '#FFF2CC', { self: { spd: 1 } }, 'The hill sits up. Raises the user\'s Resolve.');
s('Gale', 'Steeple-Taker', 'gust', '#7FA6E8', '#F2F6FF', { self: { spe: 1 } }, 'Hold on to your hats. Raises the user\'s Speed.');
s('Shade', 'Black Dog Hour', 'orb', '#4A3C68', '#9FC4FF', { weather: 'fog' }, 'Something vast pads out of the mist. Fog settles.');
s('Fae', 'Solstice Dance', 'note', '#F7A8D0', '#FFE9A8', { terrain: 'ring' }, 'A ring of light that keeps ailments and hexes off the user.');
s('Brawl', 'Cup-Tie Clash', 'lunge', '#C8453B', '#FFD36B', { self: { atk: 1 } }, 'Ninety minutes in a single blow. Raises the user\'s Attack.');
s('Iron', 'Bells of Iron', 'burst', '#7C8FA3', '#FFE9B0', { self: { def: 1 } }, 'Every tower rings. Raises the user\'s Defence.');
/** What any status move becomes during a Surge: a full guard. */
export const SURGE_WARD = { id: 'surge_ward', name: 'Chalk Ward', type: 'Plain', kind: 'status', power: 0, acc: null, pp: 3, prio: 4, effect: { protect: true }, contact: false, blurb: 'Knotwork flares and turns the next blow aside.', surge: true, fx: { shape: 'aura', color: '#FFF2CC', color2: '#FFB627', scale: 2.4, hits: 1 } };
// Surge ids also resolve through MOVES[id], but stay out of Object.keys(MOVES).
for (const x of [...Object.values(SURGE_MOVES), SURGE_WARD]) Object.defineProperty(MOVES, x.id, { value: x, enumerable: false });

/** Any move by id, surge moves included; never undefined. */
export const getMove = (id) => MOVES[id] ?? MOVES.last_legs;
/** The move a fellkin really uses when it picks `id` during a Surge. */
export function surgeFor(id) {
  const b = getMove(id); if (b.kind === 'status') return SURGE_WARD;
  const h = b.effect?.hits; const total = b.power * (h ? (h[0] + h[1]) / 2 : 1) * (b.effect?.lowHp ? 1.3 : 1);
  return { ...SURGE_MOVES[b.type], kind: b.kind, power: Math.round(Math.max(90, Math.min(140, 80 + total * 0.5))) };
}
export { MOVES, SURGE_MOVES };
export default MOVES;
