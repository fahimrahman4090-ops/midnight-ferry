// The six crossings of the black river. Each has its own palette, weather
// and smuggler; the sixth is the Harbourmaster's own guarded water.
export const CROSSINGS = [
  {
    id: 'lantern', name: 'Lantern Ghat', icon: '🏮',
    blurb: 'A thousand paper lanterns, and one of them lies.',
    sky: ['#131c3f', '#2b3a6e', '#57406e'], water: ['#1d2c52', '#0d1730'],
    glow: '#ffb84d', accent: '#ff7847', roof: '#7a3b2e', rain: 0, fog: 0.12,
    smuggler: { name: 'Mina the Lantern-Maker', face: '👩🏽', tell: 'repaints lanterns her own shade of marigold' },
  },
  {
    id: 'monsoon', name: 'Monsoon Market', icon: '☔',
    blurb: 'Rain on tin roofs; the stalls never sleep.',
    sky: ['#0f2436', '#1e4258', '#39606b'], water: ['#17384a', '#0a1e2c'],
    glow: '#ffd166', accent: '#2ec4b6', roof: '#27566b', rain: 1, fog: 0.2,
    smuggler: { name: 'Old Harun the Porter', face: '👴🏽', tell: 'always moves one crate to the other stack' },
  },
  {
    id: 'tea', name: 'Tea-Boat Reach', icon: '🍵',
    blurb: 'Steam, cardamom, and boats that arrive twice.',
    sky: ['#241436', '#472a5e', '#7a4470'], water: ['#2c1c4a', '#140b28'],
    glow: '#ffc46b', accent: '#e56b9f', roof: '#5e2a4a', rain: 0, fog: 0.3,
    smuggler: { name: 'Sister Anila of the Tea Boats', face: '🧕🏽', tell: 'swaps the painted sign-glyphs as she pours' },
  },
  {
    id: 'fisher', name: 'Fisherfolk Bend', icon: '🎣',
    blurb: 'Nets, cats, and a moon that counts the fish.',
    sky: ['#0c2030', '#17455c', '#2e6b7a'], water: ['#123c50', '#081c2c'],
    glow: '#ffe29a', accent: '#ff9f68', roof: '#2e4a3a', rain: 0, fog: 0.18,
    smuggler: { name: 'Bablu the Net-Mender', face: '🧑🏽', tell: 'cannot resist unlighting one window' },
  },
  {
    id: 'festival', name: 'Festival Steps', icon: '🎆',
    blurb: 'Drums on the steps; every flag a witness.',
    sky: ['#2a1030', '#571f4a', '#93355c'], water: ['#3a1740', '#1a0a24'],
    glow: '#ffd166', accent: '#ff5d8f', roof: '#6e2a3a', rain: 0, fog: 0.08,
    smuggler: { name: 'The Drummer Twins', face: '👯', tell: 'trade flag colours between beats' },
  },
  {
    id: 'harbour', name: "Harbourmaster's Water", icon: '⚓',
    blurb: 'His water, his rules. He repaints mid-crossing.',
    sky: ['#0a0f24', '#1b2450', '#33356e'], water: ['#141d42', '#070d24'],
    glow: '#ffcf87', accent: '#c94f4f', roof: '#33304e', rain: 0.4, fog: 0.42, boss: true,
    smuggler: { name: 'The Harbourmaster', face: '🧔🏽', tell: 'signs every change with a brass token' },
  },
];

export const SUSPECT_POOL = [
  { name: 'Mina the Lantern-Maker', face: '👩🏽' },
  { name: 'Old Harun the Porter', face: '👴🏽' },
  { name: 'Sister Anila of the Tea Boats', face: '🧕🏽' },
  { name: 'Bablu the Net-Mender', face: '🧑🏽' },
  { name: 'The Drummer Twins', face: '👯' },
  { name: 'The Harbourmaster', face: '🧔🏽' },
  { name: 'Widow Chandra', face: '👵🏽' },
  { name: 'Little Rafi, age nine', face: '🧒🏽' },
];

export const SCENE_NAMES = [
  'The Tolling Bell', 'Crates at Low Water', 'A String of Marigolds', 'The Last Tea Boat',
  'Cats on the Jetty', 'Umbrellas at Midnight', 'The Painted Sign', 'Nets in the Moonlight',
  'The Porter\u2019s Shortcut', 'Flags over the Steps', 'Jars of River Clay', 'The Kite Seller',
  'Windows on the Far Bank', 'The Ferry Rope', 'Birds Before Dawn', 'The Brass Token',
  'Steam over the Ghat', 'The Drummer\u2019s Corner', 'Fish Baskets', 'The Quiet Stall',
  'Lanterns in the Rain', 'The Night Watchman', 'Sails at Rest', 'The Clay Lamp Seller',
  'Footprints on the Planks', 'The Moon\u2019s Reflection', 'A Boat Arrives Twice',
  'The Smuggler\u2019s Shortcut', 'Bells on the Water', 'The Final Crossing',
];
