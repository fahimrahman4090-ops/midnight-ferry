// localStorage save: coins, tokens, stars per scene, unlocked crossings,
// permanent outfitter upgrades and the endless Fog Run record.
const KEY = 'midnight-ferry-v1';

const fresh = () => ({
  coins: 0,
  tokens: 0,
  stars: {},        // "crossing:scene" -> 0..3
  unlocked: 1,      // crossings unlocked
  accused: {},      // crossing id -> true once named right
  upgrades: { oil: 0, loupe: 0, shield: 0, compass: 0, bell: 0 },
  fogBest: 0,
  dailyDone: '',
});

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...JSON.parse(raw) };
  } catch { /* private mode: play unsaved */ }
  return fresh();
}

export function storeSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

export const UPGRADES = [
  { id: 'oil', icon: '🏮', name: 'Bigger Lantern', desc: '+25 seconds of oil in every scene, per level.', costs: [60, 140, 300] },
  { id: 'compass', icon: '🧭', name: 'Ferryman\u2019s Compass', desc: '+1 hint compass per scene, per level.', costs: [50, 120, 260] },
  { id: 'shield', icon: '🛡', name: 'Splash Guard', desc: 'The first wrong clicks each scene cost no oil.', costs: [70, 160, 340] },
  { id: 'loupe', icon: '🔍', name: 'Twin Loupe', desc: 'A stronger loupe that shows both banks at once.', costs: [80, 180, 380] },
  { id: 'bell', icon: '🔔', name: 'Combo Bell', desc: 'Combo window lasts longer; finds pay more brass.', costs: [90, 200, 420] },
];
