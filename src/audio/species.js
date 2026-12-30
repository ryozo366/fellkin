// Optional creature data; kept apart so the rest of the audio code also loads in plain Node.
const files = import.meta.glob('../data/creatures.js');
export const loadCreatures = async () => (await files['../data/creatures.js']?.())?.CREATURES ?? null;
