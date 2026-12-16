// Synthesized WebAudio: river bells, find chimes and lantern sputters.
// No audio files, so the game stays a handful of static text files.
let ctx = null;
let enabled = true;

function ensure() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.16, when = 0, slide = 0) {
  if (!enabled) return;
  try {
    const ac = ensure();
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t); osc.stop(t + dur + 0.05);
  } catch { /* sound is decoration; never break the hunt */ }
}

export const sfx = {
  get enabled() { return enabled; },
  toggle() { enabled = !enabled; return enabled; },
  find(combo = 1) {
    const base = 660 + Math.min(combo, 10) * 45;
    tone(base, 0.22, 'sine', 0.18);
    tone(base * 1.5, 0.3, 'sine', 0.13, 0.07);
    tone(base * 2, 0.42, 'triangle', 0.1, 0.14);
  },
  token() { [880, 1174, 1568, 2093].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, i * 0.09)); },
  wrong() { tone(196, 0.28, 'sawtooth', 0.07, 0, -70); tone(147, 0.34, 'sine', 0.12, 0.02); },
  hint() { tone(523, 0.5, 'sine', 0.1); tone(784, 0.6, 'sine', 0.08, 0.12); },
  bell() { tone(392, 1.4, 'sine', 0.16); tone(587, 1.1, 'sine', 0.07, 0.02); tone(1046, 0.7, 'sine', 0.04, 0.03); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.55, 'triangle', 0.15, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, 'sine', 0.13, i * 0.18)); },
  accuse(right) { right ? sfx.win() : sfx.lose(); },
  tick() { tone(1180, 0.06, 'square', 0.035); },
};
