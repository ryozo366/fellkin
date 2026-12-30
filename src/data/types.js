// The twelve types and what they do to each other.
export const TYPES = ['Plain', 'Ember', 'Tide', 'Leaf', 'Volt', 'Frost', 'Earth', 'Gale', 'Shade', 'Fae', 'Brawl', 'Iron'];
export const TYPE_COLORS = { Plain: '#8F867A', Ember: '#E0572B', Tide: '#2F8FE0', Leaf: '#4A9A39', Volt: '#D39B00', Frost: '#3FA9C4', Earth: '#A8783A', Gale: '#6B93DA', Shade: '#5B4B7A', Fae: '#D9669F', Brawl: '#C8453B', Iron: '#6C8094' };
const CHART = { // attacker: [double, half, none]
  Plain: [[], ['Iron'], []], Ember: [['Leaf', 'Frost', 'Iron'], ['Ember', 'Tide', 'Earth'], []], Tide: [['Ember', 'Earth'], ['Tide', 'Leaf'], []], Leaf: [['Tide', 'Earth'], ['Leaf', 'Ember', 'Gale', 'Iron'], []],
  Volt: [['Tide', 'Gale'], ['Volt', 'Leaf'], ['Earth']], Frost: [['Leaf', 'Earth', 'Gale'], ['Frost', 'Ember', 'Tide', 'Iron'], []], Earth: [['Ember', 'Volt', 'Iron'], ['Leaf'], ['Gale']], Gale: [['Leaf', 'Brawl'], ['Volt', 'Iron'], []],
  Shade: [['Fae', 'Shade'], ['Brawl', 'Iron'], []], Fae: [['Brawl', 'Shade'], ['Ember', 'Iron'], []], Brawl: [['Plain', 'Frost', 'Iron'], ['Gale', 'Fae'], []], Iron: [['Frost', 'Fae'], ['Iron', 'Ember', 'Tide', 'Volt'], []],
};
export const effect = (atk, defs) => (Array.isArray(defs) ? defs : [defs]).reduce((m, d) => { const c = CHART[atk]; return !c ? m : m * (c[0].includes(d) ? 2 : c[1].includes(d) ? 0.5 : c[2].includes(d) ? 0 : 1); }, 1);
export const matchups = (type) => ({ strong: CHART[type][0], weak: CHART[type][1], none: CHART[type][2] });
