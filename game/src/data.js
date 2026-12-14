// Lantern Lake — data: fishing spots, fish species, gear upgrades.
// Spot + time-of-day + depth decide which species shadow you see and bite.

export const SPOTS = [
  { id: 'dock', name: 'Lantern Dock', key: '1', castX: 0.30, hint: 'Perch & carp in the lantern glow', tint: '#ffb454' },
  { id: 'reeds', name: 'Reed Shallows', key: '2', castX: 0.52, hint: 'Trout hide in the reeds at dusk', tint: '#7fe0a8' },
  { id: 'deep', name: 'Moon Deep', key: '3', castX: 0.74, hint: 'Catfish & koi rise after dark', tint: '#8fc7ff' },
];

// depth: 0 shallow .. 1 deep. active: [fromHour, toHour] in lake time (17..24).
export const SPECIES = [
  { name: 'Sun Perch', spots: ['dock', 'reeds'], depth: [0.05, 0.45], active: [17, 20.5], kg: [0.2, 0.9], coins: 6, fight: 0.25, color: '#ffb03a', belly: '#ffe3a3', fin: '#e0642a', rarity: 'Common' },
  { name: 'Mirror Carp', spots: ['dock', 'deep'], depth: [0.3, 0.7], active: [17.5, 22], kg: [0.8, 2.6], coins: 14, fight: 0.45, color: '#c98a4b', belly: '#f2d8ae', fin: '#8a5a2b', rarity: 'Common' },
  { name: 'Reed Trout', spots: ['reeds'], depth: [0.15, 0.55], active: [17, 21], kg: [0.4, 1.4], coins: 18, fight: 0.55, color: '#5fb8a6', belly: '#e8f6df', fin: '#2e7d6b', rarity: 'Uncommon', spots2: true },
  { name: 'Dusk Pike', spots: ['reeds', 'deep'], depth: [0.35, 0.8], active: [18.5, 23], kg: [1.2, 3.8], coins: 30, fight: 0.75, color: '#6f9e4f', belly: '#eef3c8', fin: '#3f6b2a', rarity: 'Rare', long: true },
  { name: 'Moon Catfish', spots: ['deep'], depth: [0.6, 1], active: [20, 24], kg: [2.0, 6.5], coins: 46, fight: 0.9, color: '#5a6fae', belly: '#cfd8f5', fin: '#33406e', rarity: 'Rare', whiskers: true },
  { name: 'Lantern Koi', spots: ['dock', 'deep'], depth: [0.2, 0.6], active: [19.5, 24], kg: [0.9, 2.2], coins: 90, fight: 0.65, color: '#ff7a4d', belly: '#fff3e0', fin: '#d63c2a', rarity: 'Legendary', spots2: true },
];

export const GEAR = [
  { id: 'rod', name: 'Bamboo Rod', levels: ['Twig Rod', 'Bamboo Rod', 'Lantern Rod', 'Moonwood Rod'], prices: [0, 40, 110, 260], desc: 'Longer casts, calmer tension' },
  { id: 'line', name: 'Silk Line', levels: ['Twine', 'Silk Line', 'Braided Silk', 'Starthread'], prices: [0, 35, 95, 220], desc: 'Line holds through harder surges' },
  { id: 'lure', name: 'Glow Lure', levels: ['Bread Crumb', 'Firefly Lure', 'Lantern Lure', 'Moon Moth'], prices: [0, 30, 85, 200], desc: 'Bites come faster, rarer fish look' },
];

export function speciesFor(spotId, depth, hour, lureLevel, rand) {
  const pool = SPECIES.filter(s =>
    s.spots.includes(spotId) &&
    depth >= s.depth[0] - 0.08 && depth <= s.depth[1] + 0.08 &&
    hour >= s.active[0] - 0.4 && hour <= s.active[1] + 0.4);
  const list = pool.length ? pool : SPECIES.filter(s => s.spots.includes(spotId));
  const weights = list.map(s => (s.rarity === 'Legendary' ? 0.6 + lureLevel * 0.9
    : s.rarity === 'Rare' ? 2 + lureLevel * 0.8
    : s.rarity === 'Uncommon' ? 4 : 8));
  let roll = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) { roll -= weights[i]; if (roll <= 0) return list[i]; }
  return list[list.length - 1];
}

export function rollWeight(sp, rand) {
  const t = Math.pow(rand(), 1.6); // most fish small, a few lunkers
  return +(sp.kg[0] + t * (sp.kg[1] - sp.kg[0])).toFixed(2);
}
export function coinValue(sp, kg) {
  return Math.max(2, Math.round(sp.coins * (0.55 + kg / sp.kg[1])));
}
