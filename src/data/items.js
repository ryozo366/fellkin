// Everything that goes in the satchel. `value` depends on kind:
//   orb: capture multiplier · heal: hp restored (1 = all, revive: fraction) · cure: status cured ('all') · xp: experience · key/treat: see blurb
const L = (id, name, kind, price, value, blurb, extra = {}) => ({ id, name, kind, price, blurb, value, ...extra });
export const ITEMS = Object.fromEntries([
  L('orb_copper', 'Copper Orb', 'orb', 150, 1, 'A brass-latticed lantern globe with a warm amber heart. Good for small, curious fellkin.', { color: '#C77B45' }),
  L('orb_silver', 'Silver Orb', 'orb', 400, 1.5, 'Finer lattice, steadier light. Holds livelier fellkin.', { color: '#C6D0DA' }),
  L('orb_gilt', 'Gilt Orb', 'orb', 900, 2, 'Gold leaf over good brass. For the ones you would hate to lose.', { color: '#FFB627' }),
  L('orb_dusk', 'Dusk Orb', 'orb', 700, 3, 'Its light comes up as the sun goes down. Superb at night and in barrow dens, ordinary otherwise.', { color: '#5B4B7A', dayValue: 1 }),
  L('tonic', 'Tonic', 'heal', 200, 40, 'Fizzy, bitter, good for you. Restores 40 HP.', { hp: 40 }),
  L('strong_tonic', 'Strong Tonic', 'heal', 550, 100, 'The one with the lion on the label. Restores 100 HP.', { hp: 100 }),
  L('full_tonic', 'Full Tonic', 'heal', 1400, 9999, 'Restores all HP. Do not ask what is in it.', { hp: 9999 }),
  L('revive_bell', 'Rousing Bell', 'heal', 1200, 0.5, 'One clear note brings a fainted fellkin round with half its HP.', { revive: 0.5 }),
  L('balm', 'Dock Balm', 'cure', 250, 'all', 'Cures burns, poison, numbness and sleep. Smells of hedgerow.'),
  L('xp_s', 'Barley Drop', 'xp', 0, 300, 'A sweet for a fellkin in training. 300 XP.'),
  L('xp_m', 'Toffee Drop', 'xp', 0, 1000, 'Chewy, and very motivating. 1,000 XP.'),
  L('xp_l', 'Humbug Drop', 'xp', 0, 3500, 'A whole season of training in one stripy sweet. 3,500 XP.'),
  L('elixir', 'Elderflower Elixir', 'heal', 1000, 10, 'Restores up to 10 PP to every move.', { pp: 10 }),
  L('oatcake', 'Oatcake', 'treat', 80, 1, 'Share one at camp or drop it near a wary fellkin to calm it.', { battle: false }),
  L('honeycomb', 'Honeycomb', 'treat', 240, 2, 'A treat few fellkin can resist. They come running.', { battle: false }),
  L('field_guide', 'Field Guide', 'key', 0, 0, 'Prof. Penhallow\'s guide to the fellkin of Albarrow. Mostly blank, for now.'),
  L('tether_kit', 'Tether Kit', 'key', 0, 0, 'Polish, wick and spare hinge for your orbs.'),
  L('surge_band', 'Surge Band', 'key', 0, 0, 'A chalk-white band that hums when a crowd roars. Lets a fellkin Surge in stadiums and dens.'),
  L('bike', 'Tinker\'s Bicycle', 'key', 0, 0, 'Two wheels, one bell, excellent brakes. Mostly excellent.'),
  L('raft_kit', 'Raft Kit', 'key', 0, 0, 'Clips under the bicycle so it can cross water. Lifeboat-crew approved.'),
  L('moss_crest', 'Moss Crest', 'key', 0, 0, 'Won at Mossgate Ground from Captain Fern Hathersage.'),
  L('gale_crest', 'Gale Crest', 'key', 0, 0, 'Won at Gullhaven Ground from Captain Nerys Gale.'),
].map((i) => [i.id, i]));
/** Shelves by number of crests held (0, 1, 2+). */
export const SHOP_STOCK = [
  ['orb_copper', 'orb_silver', 'tonic', 'balm', 'revive_bell', 'oatcake'],
  ['orb_copper', 'orb_silver', 'orb_gilt', 'orb_dusk', 'tonic', 'strong_tonic', 'balm', 'revive_bell', 'elixir', 'oatcake', 'honeycomb'],
  ['orb_copper', 'orb_silver', 'orb_gilt', 'orb_dusk', 'tonic', 'strong_tonic', 'full_tonic', 'balm', 'revive_bell', 'elixir', 'oatcake', 'honeycomb'],
];
export default ITEMS;
