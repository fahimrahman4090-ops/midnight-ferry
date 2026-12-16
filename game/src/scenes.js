// Procedural painting of one river bank. A scene is a list of elements;
// the far bank is the same list with a dozen elements quietly mutated, so
// every difference is fair, findable and exactly where its marker lands.
import { makeRng } from './rng.js';

export const W = 600;
export const H = 520;

const LANTERN_COLORS = ['#ffb84d', '#ff7847', '#ffd166', '#ff5d8f', '#2ec4b6', '#f4f1de'];
const CLOTH_COLORS = ['#c94f4f', '#2e86ab', '#e8b44a', '#7fb069', '#9b5de5', '#f15bb5', '#00bbf9'];
const GLYPHS = ['☾', '★', '⚓', '♨', '✿', '☀', '♞', '✦', '☂', '♜'];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function glowDot(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
  g.addColorStop(0, color);
  g.addColorStop(0.35, color + 'aa');
  g.addColorStop(1, color + '00');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 7); ctx.fill();
}

// ---- element painters: each takes (ctx, el, theme) and reads el.p ----
const PAINTERS = {
  lanternString(ctx, el) {
    const { x, y, span, sag, colors, lit } = el.p;
    ctx.strokeStyle = 'rgba(20,16,30,.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - span / 2, y);
    ctx.quadraticCurveTo(x, y + sag * 2, x + span / 2, y); ctx.stroke();
    colors.forEach((c, i) => {
      const t = (i + 0.5) / colors.length;
      const lx = x - span / 2 + span * t;
      const ly = y + sag * 2 * 2 * t * (1 - t) + 10;
      if (lit[i]) glowDot(ctx, lx, ly, 9, c);
      ctx.fillStyle = lit[i] ? c : '#4a4a5e';
      ctx.beginPath(); ctx.ellipse(lx, ly, 8, 11, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(60,30,10,.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(lx, ly, 4.5, 11, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#3a2a10'; ctx.fillRect(lx - 4, ly - 14, 8, 4);
    });
  },
  boat(ctx, el, theme) {
    const { x, y, s, hull, sail, lantern, flip } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(flip * s, s);
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath(); ctx.ellipse(0, 26, 62, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(-58, 8); ctx.quadraticCurveTo(0, 34, 58, 8);
    ctx.lineTo(46, -4); ctx.lineTo(-46, -4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,160,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-46, -4); ctx.lineTo(46, -4); ctx.stroke();
    ctx.strokeStyle = '#2c1c10'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -86); ctx.stroke();
    ctx.fillStyle = sail;
    ctx.beginPath();
    ctx.moveTo(3, -84); ctx.quadraticCurveTo(44, -52, 40, -12); ctx.lineTo(3, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.14)';
    ctx.beginPath();
    ctx.moveTo(3, -84); ctx.quadraticCurveTo(24, -52, 22, -12); ctx.lineTo(3, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = theme.roof;
    ctx.beginPath(); ctx.moveTo(-44, -4); ctx.quadraticCurveTo(-26, -30, -8, -4); ctx.closePath(); ctx.fill();
    if (lantern) { glowDot(ctx, 52, -16, 8, theme.glow); }
    ctx.fillStyle = '#1c1428';
    ctx.beginPath(); ctx.arc(-26, -16, 6, 0, 7); ctx.fill();
    ctx.fillRect(-31, -12, 10, 12);
    ctx.restore();
  },
  stall(ctx, el, theme) {
    const { x, y, s, awning, jars, sign } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(-52, 34, 104, 8);
    ctx.fillStyle = '#4a3220'; ctx.fillRect(-46, -6, 92, 42);
    ctx.fillStyle = '#5e4028'; ctx.fillRect(-46, -6, 92, 8);
    for (let i = 0; i < jars; i++) {
      const jx = -36 + i * 18;
      ctx.fillStyle = CLOTH_COLORS[(i * 3 + el.seed) % CLOTH_COLORS.length];
      ctx.beginPath(); ctx.ellipse(jx, 12, 7, 10, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.beginPath(); ctx.ellipse(jx - 2, 8, 2.4, 4, 0.4, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = '#2c1c10'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-48, 36); ctx.lineTo(-48, -44); ctx.moveTo(48, 36); ctx.lineTo(48, -44); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? awning : '#f4ead2';
      ctx.beginPath();
      ctx.moveTo(-56 + i * 19, -44); ctx.lineTo(-37 + i * 19, -44);
      ctx.lineTo(-33 + i * 19, -24); ctx.quadraticCurveTo(-46 + i * 19, -18, -52 + i * 19, -24);
      ctx.closePath(); ctx.fill();
    }
    glowDot(ctx, 0, -16, 7, theme.glow);
    ctx.fillStyle = '#2c1c10'; rr(ctx, -13, -72, 26, 26, 4); ctx.fill();
    ctx.fillStyle = theme.glow; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(sign, 0, -53);
    ctx.restore();
  },
  crates(ctx, el) {
    const { x, y, s, count, tint } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const spots = [[-20, 0], [8, 0], [-6, -26], [18, -24], [-16, -50]];
    for (let i = 0; i < count; i++) {
      const [cx, cy] = spots[i];
      ctx.fillStyle = tint; ctx.fillRect(cx - 14, cy - 14, 28, 28);
      ctx.strokeStyle = 'rgba(40,24,10,.8)'; ctx.lineWidth = 2;
      ctx.strokeRect(cx - 14, cy - 14, 28, 28);
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy - 14); ctx.lineTo(cx + 14, cy + 14);
      ctx.moveTo(cx + 14, cy - 14); ctx.lineTo(cx - 14, cy + 14); ctx.stroke();
    }
    ctx.restore();
  },
  barrels(ctx, el) {
    const { x, y, s, count, tint } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    for (let i = 0; i < count; i++) {
      const bx = (i - (count - 1) / 2) * 30;
      ctx.fillStyle = tint;
      ctx.beginPath(); ctx.ellipse(bx, 0, 15, 21, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(30,18,8,.85)'; ctx.lineWidth = 3;
      [-12, 0, 12].forEach((dy) => {
        ctx.beginPath(); ctx.ellipse(bx, dy, 15 - Math.abs(dy) * 0.22, 4.5, 0, 0, Math.PI); ctx.stroke();
      });
      ctx.fillStyle = 'rgba(255,235,200,.25)';
      ctx.beginPath(); ctx.ellipse(bx - 5, -8, 4, 9, 0.3, 0, 7); ctx.fill();
    }
    ctx.restore();
  },
  person(ctx, el) {
    const { x, y, s, cloth, umbrella, flip } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(flip * s, s);
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.beginPath(); ctx.ellipse(0, 34, 16, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(-9, 34); ctx.quadraticCurveTo(-11, 2, -5, -12);
    ctx.lineTo(6, -12); ctx.quadraticCurveTo(11, 4, 9, 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a5a3b';
    ctx.beginPath(); ctx.arc(0, -19, 7.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#1c1428';
    ctx.beginPath(); ctx.arc(0, -22, 7.5, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = cloth; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(5, -8); ctx.lineTo(16, 8); ctx.stroke();
    if (umbrella) {
      ctx.strokeStyle = '#2c1c10'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(14, 10); ctx.lineTo(4, -34); ctx.stroke();
      ctx.fillStyle = umbrella;
      ctx.beginPath(); ctx.arc(2, -32, 30, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ctx.beginPath(); ctx.arc(-8, -32, 15, Math.PI, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  },
  house(ctx, el, theme) {
    const { x, y, s, wall, windows } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = wall; ctx.fillRect(-42, -58, 84, 78);
    ctx.fillStyle = theme.roof;
    ctx.beginPath(); ctx.moveTo(-52, -58); ctx.lineTo(0, -92); ctx.lineTo(52, -58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-42, -58, 84, 7);
    windows.forEach((lit, i) => {
      const wx = -28 + (i % 3) * 28;
      const wy = -42 + Math.floor(i / 3) * 34;
      if (lit) glowDot(ctx, wx, wy, 8, theme.glow);
      ctx.fillStyle = lit ? '#ffd98a' : '#141c30';
      ctx.fillRect(wx - 8, wy - 11, 16, 22);
      ctx.strokeStyle = '#2c1c10'; ctx.lineWidth = 2; ctx.strokeRect(wx - 8, wy - 11, 16, 22);
      ctx.beginPath(); ctx.moveTo(wx, wy - 11); ctx.lineTo(wx, wy + 11); ctx.stroke();
    });
    ctx.fillStyle = '#33241a'; ctx.fillRect(-9, -2, 18, 22);
    ctx.restore();
  },
  flagPole(ctx, el) {
    const { x, y, s, flag, flip } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(flip * s, s);
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(0, -64); ctx.stroke();
    ctx.fillStyle = flag;
    ctx.beginPath();
    ctx.moveTo(0, -64); ctx.quadraticCurveTo(26, -58, 44, -50);
    ctx.quadraticCurveTo(24, -42, 0, -38); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.arc(14, -51, 5, 0, 7); ctx.fill();
    ctx.restore();
  },
  lampPost(ctx, el, theme) {
    const { x, y, s, lit } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = '#16102a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(0, -52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -52); ctx.quadraticCurveTo(16, -58, 22, -46); ctx.stroke();
    if (lit) glowDot(ctx, 22, -38, 11, theme.glow);
    ctx.fillStyle = lit ? '#ffd98a' : '#3c4055';
    rr(ctx, 14, -48, 16, 20, 4); ctx.fill();
    ctx.strokeStyle = '#16102a'; ctx.lineWidth = 2; rr(ctx, 14, -48, 16, 20, 4); ctx.stroke();
    ctx.restore();
  },
  cat(ctx, el) {
    const { x, y, s, tint, flip } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(flip * s, s);
    ctx.fillStyle = tint;
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 10, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(15, -8, 8, 0, 7); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9, -14); ctx.lineTo(11, -22); ctx.lineTo(15, -15);
    ctx.moveTo(16, -15); ctx.lineTo(21, -22); ctx.lineTo(22, -13); ctx.fill();
    ctx.strokeStyle = tint; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16, -2); ctx.quadraticCurveTo(-28, -16, -22, -28); ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(18, -9, 1.8, 0, 7); ctx.fill();
    ctx.restore();
  },
  birds(ctx, el) {
    const { x, y, count, tint } = el.p;
    ctx.strokeStyle = tint; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const bx = x + (i % 3) * 34 - 30;
      const by = y + Math.floor(i / 3) * 22 + (i % 2) * 7;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by); ctx.quadraticCurveTo(bx - 4, by - 7, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 7, bx + 11, by); ctx.stroke();
    }
  },
  signPost(ctx, el, theme) {
    const { x, y, s, glyph, board } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#33241a'; ctx.fillRect(-3, -30, 6, 66);
    ctx.fillStyle = board; rr(ctx, -30, -62, 60, 36, 6); ctx.fill();
    ctx.strokeStyle = theme.glow; ctx.lineWidth = 2; rr(ctx, -30, -62, 60, 36, 6); ctx.stroke();
    ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 24px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(glyph, 0, -36);
    ctx.restore();
  },
  bell(ctx, el, theme) {
    const { x, y, s, tint } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-26, 40); ctx.lineTo(-26, -46); ctx.lineTo(26, -46); ctx.lineTo(26, 40); ctx.stroke();
    ctx.fillStyle = theme.roof;
    ctx.beginPath(); ctx.moveTo(-34, -46); ctx.lineTo(0, -68); ctx.lineTo(34, -46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(-13, -14); ctx.quadraticCurveTo(-13, -40, 0, -42);
    ctx.quadraticCurveTo(13, -40, 13, -14); ctx.lineTo(17, -6); ctx.lineTo(-17, -6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.beginPath(); ctx.ellipse(-5, -26, 3.5, 9, 0.25, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a5a1e';
    ctx.beginPath(); ctx.arc(0, -2, 4.5, 0, 7); ctx.fill();
    ctx.restore();
  },
  kite(ctx, el) {
    const { x, y, s, tint, flip } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(flip * s, s); ctx.rotate(0.18);
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(0, -26); ctx.lineTo(19, 0); ctx.lineTo(0, 30); ctx.lineTo(-19, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(19, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(240,230,200,.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, 30); ctx.quadraticCurveTo(-12, 52, 2, 74); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = CLOTH_COLORS[(i + el.seed) % CLOTH_COLORS.length];
      ctx.fillRect(-6 + (i % 2) * 7, 42 + i * 13, 8, 4);
    }
    ctx.restore();
  },
  token(ctx, el) {
    const { x, y, s } = el.p;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    glowDot(ctx, 0, 0, 12, '#ffd166');
    ctx.fillStyle = '#e8b44a';
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a5f14'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, 7); ctx.stroke();
    ctx.fillStyle = '#7a4d0e'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('⚓', 0, 5);
    ctx.restore();
  },
};

// ---- scene construction ----
function buildElements(rng, theme, density) {
  const els = [];
  const add = (kind, p, r) => els.push({ kind, p, r, seed: rng.int(0, 99), id: els.length });
  // sky layer
  add('birds', { x: rng.range(90, 510), y: rng.range(46, 96), count: rng.int(3, 6), tint: '#141c30' }, 44);
  add('kite', { x: rng.range(70, 530), y: rng.range(70, 130), s: rng.range(0.8, 1.1), tint: rng.pick(CLOTH_COLORS), flip: rng.pick([1, -1]) }, 36);
  // far bank houses
  const houseXs = [86, 196, 308, 420, 522];
  houseXs.forEach((hx) => {
    if (rng.chance(0.88)) {
      add('house', {
        x: hx + rng.range(-14, 14), y: 252, s: rng.range(0.82, 1.05),
        wall: rng.pick(['#3d3a5e', '#4a3a52', '#374a5e', '#54423a', '#3a5248']),
        windows: Array.from({ length: 6 }, () => rng.chance(0.62)),
      }, 52);
    }
  });
  // lantern strings across the top of the dock
  [128, 176].forEach((ly) => {
    add('lanternString', {
      x: rng.range(180, 420), y: ly + rng.range(-8, 8), span: rng.range(300, 430),
      sag: rng.range(22, 36),
      colors: Array.from({ length: 7 }, () => rng.pick(LANTERN_COLORS)),
      lit: Array.from({ length: 7 }, () => rng.chance(0.9)),
    }, 46);
  });
  // boats on the water
  add('boat', { x: rng.range(105, 175), y: 338, s: rng.range(0.95, 1.15), hull: rng.pick(['#6e3b2a', '#2e5e6b', '#7a4d16']), sail: rng.pick(['#f4ead2', '#e8d8b0', '#d9e6dd']), lantern: true, flip: 1 }, 62);
  add('boat', { x: rng.range(425, 505), y: 352, s: rng.range(0.8, 1.0), hull: rng.pick(['#54423a', '#3a5248', '#6e2a3a']), sail: rng.pick(['#f4ead2', '#f2d5c4', '#cfe0ea']), lantern: rng.chance(0.85), flip: -1 }, 56);
  if (density > 0.4) {
    add('boat', { x: rng.range(255, 345), y: 318, s: 0.62, hull: '#3d3a5e', sail: '#e8d8b0', lantern: true, flip: rng.pick([1, -1]) }, 44);
  }
  // dock row: stalls, crates, barrels, people, props
  const slots = rng.shuffle([70, 150, 235, 320, 405, 485, 545]);
  const kinds = rng.shuffle(['stall', 'crates', 'barrels', 'stall', 'signPost', 'bell', 'crates']);
  slots.forEach((sx, i) => {
    const kind = kinds[i];
    if (kind === 'stall') add('stall', { x: sx, y: 428, s: rng.range(0.9, 1.05), awning: rng.pick(CLOTH_COLORS), jars: rng.int(3, 5), sign: rng.pick(GLYPHS) }, 56);
    if (kind === 'crates') add('crates', { x: sx, y: 452, s: rng.range(0.9, 1.15), count: rng.int(3, 5), tint: rng.pick(['#8a6238', '#75522e', '#96703e']) }, 44);
    if (kind === 'barrels') add('barrels', { x: sx, y: 442, s: rng.range(0.9, 1.1), count: rng.int(2, 3), tint: rng.pick(['#6e4a2a', '#7a5a34', '#5e4028']) }, 42);
    if (kind === 'signPost') add('signPost', { x: sx, y: 440, s: 1, glyph: rng.pick(GLYPHS), board: rng.pick(['#7a3b2e', '#27566b', '#5e2a4a', '#2e4a3a']) }, 40);
    if (kind === 'bell') add('bell', { x: sx, y: 430, s: rng.range(0.9, 1.05), tint: rng.pick(['#c9a227', '#b87333', '#8a8f98']) }, 42);
  });
  [118, 268, 372, 512].forEach((px) => {
    add('person', {
      x: px + rng.range(-26, 26), y: 446, s: rng.range(0.92, 1.08),
      cloth: rng.pick(CLOTH_COLORS),
      umbrella: theme.rain > 0.3 || rng.chance(0.3) ? rng.pick(CLOTH_COLORS) : null,
      flip: rng.pick([1, -1]),
    }, 40);
  });
  add('flagPole', { x: rng.pick([44, 556]), y: 420, s: 1, flag: rng.pick(CLOTH_COLORS), flip: rng.pick([1, -1]) }, 44);
  add('lampPost', { x: rng.pick([196, 404]), y: 432, s: 1, lit: true }, 42);
  add('cat', { x: rng.range(90, 510), y: 492, s: rng.range(0.9, 1.15), tint: rng.pick(['#2b2438', '#54423a', '#8a8f98', '#c97b3f']), flip: rng.pick([1, -1]) }, 30);
  return els;
}

// One quiet mutation per chosen element; returns a label for the ledger.
function mutate(el, rng) {
  const p = JSON.parse(JSON.stringify(el.p));
  const swapColor = (cur, list) => rng.pick(list.filter((c) => c !== cur));
  switch (el.kind) {
    case 'lanternString': {
      const i = rng.int(0, p.colors.length - 1);
      if (rng.chance(0.5)) { p.lit[i] = !p.lit[i]; return { p, label: 'a lantern went dark', x: p.x, y: p.y + 26 }; }
      p.colors[i] = swapColor(p.colors[i], LANTERN_COLORS);
      return { p, label: 'a lantern changed colour', x: p.x, y: p.y + 26 };
    }
    case 'boat':
      if (rng.chance(0.5)) { p.lantern = !p.lantern; return { p, label: 'a boat lantern changed', x: p.x + 40 * p.flip, y: p.y - 20 }; }
      p.sail = swapColor(p.sail, ['#f4ead2', '#e8d8b0', '#d9e6dd', '#f2d5c4', '#cfe0ea']);
      return { p, label: 'a sail was repainted', x: p.x + 18 * p.flip, y: p.y - 52 };
    case 'stall':
      if (rng.chance(0.45)) { p.sign = rng.pick(GLYPHS.filter((g) => g !== p.sign)); return { p, label: 'a stall sign-glyph swapped', x: p.x, y: p.y - 62 }; }
      if (rng.chance(0.5)) { p.jars = p.jars >= 5 ? 3 : p.jars + 1; return { p, label: 'the jar count changed', x: p.x, y: p.y + 6 }; }
      p.awning = swapColor(p.awning, CLOTH_COLORS);
      return { p, label: 'an awning changed colour', x: p.x, y: p.y - 36 };
    case 'crates':
      p.count = p.count >= 5 ? 3 : p.count + 1;
      return { p, label: 'a crate moved stacks', x: p.x, y: p.y - 30 };
    case 'barrels':
      p.count = p.count >= 3 ? 2 : p.count + 1;
      return { p, label: 'a barrel appeared or vanished', x: p.x, y: p.y - 6 };
    case 'person':
      if (p.umbrella && rng.chance(0.55)) { p.umbrella = swapColor(p.umbrella, CLOTH_COLORS); return { p, label: 'an umbrella changed colour', x: p.x, y: p.y - 38 }; }
      p.cloth = swapColor(p.cloth, CLOTH_COLORS);
      return { p, label: 'a traveller changed clothes', x: p.x, y: p.y + 4 };
    case 'house': {
      const i = rng.int(0, p.windows.length - 1);
      p.windows[i] = !p.windows[i];
      return { p, label: 'a window lit or went dark', x: p.x - 28 + (i % 3) * 28, y: p.y - 42 + Math.floor(i / 3) * 34 };
    }
    case 'flagPole':
      p.flag = swapColor(p.flag, CLOTH_COLORS);
      return { p, label: 'a flag changed colour', x: p.x + 22 * p.flip, y: p.y - 54 };
    case 'lampPost':
      p.lit = !p.lit;
      return { p, label: 'the dock lamp changed', x: p.x + 22, y: p.y - 40 };
    case 'cat':
      p.x += rng.pick([-46, 46]);
      return { p, label: 'the cat moved', x: p.x, y: p.y - 8 };
    case 'birds':
      p.count = p.count >= 6 ? 3 : p.count + 1;
      return { p, label: 'the bird count changed', x: p.x, y: p.y + 8 };
    case 'signPost':
      p.glyph = rng.pick(GLYPHS.filter((g) => g !== p.glyph));
      return { p, label: 'the signpost glyph swapped', x: p.x, y: p.y - 48 };
    case 'bell':
      p.tint = swapColor(p.tint, ['#c9a227', '#b87333', '#8a8f98', '#7fb069']);
      return { p, label: 'the bell changed metal', x: p.x, y: p.y - 26 };
    case 'kite':
      p.tint = swapColor(p.tint, CLOTH_COLORS);
      return { p, label: 'the kite changed colour', x: p.x, y: p.y };
    default:
      p.x += 30;
      return { p, label: 'something moved', x: p.x, y: p.y };
  }
}

export function buildScene(seed, theme, diffCount, withToken) {
  const rng = makeRng(seed);
  const elements = buildElements(rng, theme, rng.next());
  const candidates = rng.shuffle(elements.filter((e) => e.kind !== 'token'));
  const diffs = [];
  const usedSpots = [];
  for (const el of candidates) {
    if (diffs.length >= diffCount) break;
    const m = mutate(el, rng);
    if (usedSpots.some((s) => Math.hypot(s.x - m.x, s.y - m.y) < 58)) continue;
    usedSpots.push({ x: m.x, y: m.y });
    diffs.push({ id: diffs.length, elId: el.id, x: m.x, y: m.y, r: Math.max(30, el.r * 0.72), label: m.label, mutated: m.p, found: false, token: false });
  }
  if (withToken) {
    const tx = rng.range(70, 530);
    const ty = rng.pick([300, 486, 206]);
    elements.push({ kind: 'token', p: { x: tx, y: ty, s: 1 }, r: 30, seed: 7, id: elements.length, onlyRight: true });
    diffs.push({ id: diffs.length, elId: elements.length - 1, x: tx, y: ty, r: 34, label: 'a brass token was left behind', mutated: null, found: false, token: true });
  }
  return { seed, theme, elements, diffs };
}

// ---- backdrop + full panel render ----
function paintBackdrop(ctx, theme, seed, phase) {
  const rng = makeRng(seed ^ 0x9e3779b9);
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, theme.sky[0]); sky.addColorStop(0.6, theme.sky[1]); sky.addColorStop(1, theme.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 300);
  ctx.fillStyle = 'rgba(255,246,220,.9)';
  for (let i = 0; i < 90; i++) {
    const sx = rng.range(0, W); const sy = rng.range(0, 190);
    ctx.globalAlpha = rng.range(0.25, 0.95);
    ctx.fillRect(sx, sy, rng.range(1, 2.4), rng.range(1, 2.4));
  }
  ctx.globalAlpha = 1;
  const mx = 492; const my = 66;
  glowDot(ctx, mx, my, 26, '#f4ead2');
  ctx.fillStyle = '#f7efdb';
  ctx.beginPath(); ctx.arc(mx, my, 27, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(190,175,150,.55)';
  [[-9, -6, 6], [8, 9, 4.5], [12, -12, 3.5]].forEach(([dx, dy, r]) => {
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 7); ctx.fill();
  });
  ctx.fillStyle = 'rgba(16,18,38,.55)';
  for (let i = 0; i < 5; i++) {
    const cx = rng.range(-40, W); const cy = rng.range(28, 120);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rng.range(46, 86), rng.range(11, 18), 0, 0, 7); ctx.fill();
  }
  // distant skyline with lit windows
  ctx.fillStyle = 'rgba(12,14,32,.88)';
  let sx = -10;
  while (sx < W) {
    const bw = rng.range(34, 74); const bh = rng.range(46, 118);
    ctx.fillRect(sx, 268 - bh, bw, bh);
    if (rng.chance(0.4)) {
      ctx.beginPath(); ctx.moveTo(sx, 268 - bh); ctx.lineTo(sx + bw / 2, 268 - bh - 22); ctx.lineTo(sx + bw, 268 - bh); ctx.fill();
    }
    sx += bw + rng.range(2, 12);
  }
  ctx.fillStyle = theme.glow;
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = rng.range(0.35, 0.95);
    ctx.fillRect(rng.range(0, W), rng.range(176, 258), 3.4, 4.6);
  }
  ctx.globalAlpha = 1;
  // river
  const water = ctx.createLinearGradient(0, 268, 0, 452);
  water.addColorStop(0, theme.water[0]); water.addColorStop(1, theme.water[1]);
  ctx.fillStyle = water; ctx.fillRect(0, 268, W, 184);
  for (let i = 0; i < 130; i++) {
    const rx = rng.range(0, W); const ry = rng.range(274, 446);
    ctx.strokeStyle = rng.chance(0.4) ? theme.glow : 'rgba(190,215,255,.8)';
    ctx.globalAlpha = rng.range(0.1, 0.5);
    ctx.lineWidth = rng.range(1, 2.4);
    const len = rng.range(8, 42) * (0.5 + (ry - 268) / 184);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + len, ry); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(247,239,219,.16)';
  ctx.beginPath(); ctx.ellipse(mx, 356, 26, 84, 0, 0, 7); ctx.fill();
  // dock
  ctx.fillStyle = '#3a2a1c'; ctx.fillRect(0, 452, W, H - 452);
  ctx.fillStyle = '#4a3624'; ctx.fillRect(0, 452, W, 12);
  ctx.strokeStyle = 'rgba(16,10,6,.65)'; ctx.lineWidth = 2;
  for (let x = 0; x <= W; x += 46) {
    ctx.beginPath(); ctx.moveTo(x, 452); ctx.lineTo(x - 14, H); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 486); ctx.lineTo(W, 486); ctx.stroke();
  if (theme.rain > 0) {
    ctx.strokeStyle = 'rgba(190,220,255,.4)'; ctx.lineWidth = 1.4;
    const rr2 = makeRng(seed ^ 0x51ab);
    for (let i = 0; i < 150 * theme.rain; i++) {
      const rx = rr2.range(0, W); const ry = rr2.range(0, H);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 15); ctx.stroke();
    }
  }
  if (theme.fog > 0) {
    const fog = ctx.createLinearGradient(0, 240, 0, 470);
    fog.addColorStop(0, 'rgba(210,220,240,0)');
    fog.addColorStop(0.55, `rgba(210,220,240,${theme.fog * 0.5})`);
    fog.addColorStop(1, 'rgba(210,220,240,0)');
    ctx.fillStyle = fog; ctx.fillRect(0, 240, W, 230);
  }
  if (phase > 0) {
    ctx.fillStyle = `rgba(20,8,30,${phase * 0.22})`;
    ctx.fillRect(0, 0, W, H);
  }
}

export function paintPanel(ctx, scene, side, phase = 0) {
  ctx.clearRect(0, 0, W, H);
  paintBackdrop(ctx, scene.theme, scene.seed, side === 'right' ? phase : 0);
  const mutatedById = new Map(scene.diffs.filter((d) => d.mutated).map((d) => [d.elId, d.mutated]));
  const ordered = scene.elements.slice().sort((a, b) => (a.p.y || 0) - (b.p.y || 0));
  for (const el of ordered) {
    if (el.onlyRight && side === 'left') continue;
    const view = side === 'right' && mutatedById.has(el.id)
      ? { ...el, p: mutatedById.get(el.id) }
      : el;
    PAINTERS[el.kind](ctx, view, scene.theme);
  }
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,4,14,.5)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

export function paintMarkers(ctx, scene, pulse) {
  for (const d of scene.diffs) {
    if (!d.found) continue;
    ctx.strokeStyle = d.token ? '#ffd166' : '#7CFC9A';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(d.x, d.y, 27 + Math.sin(pulse * 4) * 2.5, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(d.x, d.y, 31 + Math.sin(pulse * 4) * 2.5, 0, 7); ctx.stroke();
    ctx.fillStyle = d.token ? '#ffd166' : '#7CFC9A';
    ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(d.token ? '🏺' : '✓', d.x + 24, d.y - 20);
  }
}
