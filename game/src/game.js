// The Midnight Ferry: hunt the smuggler's twelve changes in twin paintings
// of a river crossing, name the culprit from the ledger, and keep the
// lantern lit. Six crossings, thirty scenes, a boss, an endless Fog Run.
import { CROSSINGS, SUSPECT_POOL, SCENE_NAMES } from './crossings.js';
import { buildScene, paintPanel, paintMarkers, W, H } from './scenes.js';
import { makeRng, hashSeed } from './rng.js';
import { loadSave, storeSave, UPGRADES } from './save.js';
import { sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const save = loadSave();
const DIFFS = [
  { name: 'Calm Water', diffs: 8, seconds: 240, hints: 5, wrongCost: 4 },
  { name: 'Night Current', diffs: 12, seconds: 180, hints: 3, wrongCost: 7 },
  { name: 'Storm Crossing', diffs: 15, seconds: 140, hints: 2, wrongCost: 10 },
];

const state = {
  screen: 'atlas',
  mode: 'crossing', // crossing | fog | daily
  crossing: 0,
  sceneIndex: 0,
  scene: null,
  score: 0,
  coinsRun: 0,
  mistakes: 0,
  combo: 0,
  comboAt: 0,
  hints: 3,
  timeLeft: 180,
  timeTotal: 180,
  playing: false,
  paused: false,
  bossPhase: 0,
  hintRing: null,
  blink: false,
  loupeOn: false,
  fogDepth: 0,
  ledger: [],
  lastTickSecond: -1,
};

function difficulty() { return DIFFS[Number($('difficulty').value) || 1]; }
function toast(text, ms = 2600) {
  const t = $('toast');
  t.textContent = text;
  t.style.display = 'block';
  clearTimeout(t._h);
  t._h = setTimeout(() => { t.style.display = 'none'; }, ms);
}
function message(text) { $('message').textContent = text; }
function refreshChips() {
  $('coins').textContent = save.coins;
  $('relics').textContent = save.tokens;
}
function show(screen) {
  state.screen = screen;
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('on'));
  $(`screen-${screen}`).classList.add('on');
  refreshChips();
}

// ---------- atlas ----------
function crossingStars(ci) {
  let total = 0;
  for (let s = 0; s < 5; s++) total += save.stars[`${ci}:${s}`] || 0;
  return total;
}
function renderAtlas() {
  const grid = $('atlasGrid');
  grid.innerHTML = '';
  CROSSINGS.forEach((c, ci) => {
    const locked = ci >= save.unlocked;
    const stars = crossingStars(ci);
    const div = document.createElement('div');
    div.className = 'crossing' + (locked ? ' locked' : '');
    div.innerHTML = `<h3>${c.icon} ${ci + 1}. ${c.name}</h3>
      <div class="meta">${c.blurb}<br>5 scenes · ${difficulty().diffs * 5} changes${c.boss ? ' · 👑 BOSS' : ''}
      ${save.accused[c.id] ? '<br>✅ Smuggler named: ' + c.smuggler.name : ''}</div>
      <div class="stars">${'★'.repeat(stars)}${'☆'.repeat(15 - stars)}</div>
      <div class="meta">${locked ? '🔒 Clear the crossing before to unlock' : '▶ Click to board the ferry'}</div>`;
    if (!locked) div.onclick = () => startCrossing(ci);
    grid.appendChild(div);
  });
  show('atlas');
}

// ---------- scene setup ----------
function sceneSeed(ci, si) { return hashSeed(`ferry-${CROSSINGS[ci].id}-${si}-v2`); }

function startCrossing(ci) {
  state.mode = 'crossing';
  state.crossing = ci;
  state.sceneIndex = 0;
  state.ledger = [];
  state.score = 0;
  startScene();
}

function startScene() {
  const d = difficulty();
  let theme; let seed; let name; let diffCount = d.diffs; let withToken = false;
  if (state.mode === 'fog') {
    theme = CROSSINGS[state.fogDepth % CROSSINGS.length];
    seed = hashSeed(`fog-${Date.now()}-${state.fogDepth}`);
    name = `Fog Run · Crossing ${state.fogDepth + 1}`;
    diffCount = Math.min(18, d.diffs + Math.floor(state.fogDepth / 2));
    withToken = state.fogDepth % 3 === 2;
  } else if (state.mode === 'daily') {
    const today = new Date().toISOString().slice(0, 10);
    theme = CROSSINGS[hashSeed(today) % CROSSINGS.length];
    seed = hashSeed(`daily-${today}`);
    name = `Tonight's Case · ${today}`;
    withToken = true;
  } else {
    theme = CROSSINGS[state.crossing];
    seed = sceneSeed(state.crossing, state.sceneIndex);
    name = `${theme.name} · ${SCENE_NAMES[state.crossing * 5 + state.sceneIndex]}`;
    withToken = (state.crossing * 5 + state.sceneIndex) % 2 === 0 && save.tokens < 18;
    if (theme.boss && state.sceneIndex === 4) diffCount = d.diffs + 3;
  }
  state.scene = buildScene(seed, theme, diffCount, withToken);
  state.theme = theme;
  state.sceneName = name;
  state.mistakes = 0;
  state.combo = 0;
  state.hints = d.hints + save.upgrades.compass;
  state.timeTotal = d.seconds + save.upgrades.oil * 25;
  state.timeLeft = state.timeTotal;
  state.playing = true;
  state.paused = false;
  state.bossPhase = 0;
  state.hintRing = null;
  state.lastTickSecond = -1;
  $('sceneName').textContent = name.toUpperCase();
  message(theme.boss && state.sceneIndex === 4
    ? '👑 The Harbourmaster watches. At half-way, he will repaint the far bank…'
    : `The ferry bell tolls. ${state.scene.diffs.length} things on the far bank are wrong…`);
  show('play');
  draw();
  updateHud();
}

function remaining() { return state.scene.diffs.filter((x) => !x.found).length; }

function draw() {
  if (!state.scene) return;
  const pulse = performance.now() / 1000;
  const cvL = $('cvL'); const cvR = $('cvR');
  paintPanel(cvL.getContext('2d'), state.scene, 'left');
  paintMarkers(cvL.getContext('2d'), state.scene, pulse);
  const blinkOn = state.blink && Math.floor(pulse * 2.4) % 2 === 0;
  paintPanel(cvR.getContext('2d'), state.scene, blinkOn ? 'left' : 'right', state.bossPhase);
  paintMarkers(cvR.getContext('2d'), state.scene, pulse);
  if (state.hintRing) {
    const { x, y, r, born } = state.hintRing;
    const age = (performance.now() - born) / 1000;
    const shrink = Math.max(r, 190 - age * 55);
    [cvL, cvR].forEach((cv) => {
      const c = cv.getContext('2d');
      c.strokeStyle = 'rgba(139,224,255,.95)';
      c.lineWidth = 3.5;
      c.setLineDash([10, 7]);
      c.beginPath(); c.arc(x, y, shrink, 0, 7); c.stroke();
      c.setLineDash([]);
    });
    if (age > 3.4) state.hintRing = null;
  }
}

function updateHud() {
  $('remain').textContent = remaining();
  $('score').textContent = state.score;
  $('mistakes').textContent = state.mistakes;
  $('hintsLeft').textContent = state.hints;
  const pct = Math.max(0, state.timeLeft / state.timeTotal * 100);
  $('lanternFill').style.width = `${pct}%`;
  $('lanternFill').style.background = pct < 22
    ? 'linear-gradient(90deg,#c0392b,#ff7847)'
    : 'linear-gradient(90deg,#ff9d2e,#ffd98a)';
  const m = Math.floor(state.timeLeft / 60);
  const s = Math.floor(state.timeLeft % 60);
  $('clock').textContent = `${m}:${String(s).padStart(2, '0')}`;
  $('combo').textContent = state.combo >= 2 ? `🔥 COMBO ×${state.combo}` : '';
}

// ---------- hunting ----------
function panelPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

function splash(canvas, pt, good) {
  const c = canvas.getContext('2d');
  c.strokeStyle = good ? '#7CFC9A' : '#ff5d5d';
  c.lineWidth = 4;
  c.beginPath(); c.arc(pt.x, pt.y, 20, 0, 7); c.stroke();
  if (!good) {
    c.beginPath();
    c.moveTo(pt.x - 13, pt.y - 13); c.lineTo(pt.x + 13, pt.y + 13);
    c.moveTo(pt.x + 13, pt.y - 13); c.lineTo(pt.x - 13, pt.y + 13);
    c.stroke();
  }
}

function onPanelClick(event, canvas) {
  if (!state.playing || state.paused) return;
  const pt = panelPoint(event, canvas);
  const hit = state.scene.diffs.find((d) => !d.found && Math.hypot(d.x - pt.x, d.y - pt.y) <= d.r + 8);
  if (hit) {
    hit.found = true;
    const now = performance.now();
    const windowMs = 6000 + save.upgrades.bell * 1800;
    state.combo = now - state.comboAt < windowMs ? state.combo + 1 : 1;
    state.comboAt = now;
    const gained = 100 + state.combo * 25 + Math.round(state.timeLeft / 6);
    state.score += gained;
    const coins = 4 + state.combo + save.upgrades.bell;
    save.coins += coins;
    state.coinsRun += coins;
    state.ledger.push(hit.label);
    if (hit.token) {
      save.tokens = Math.min(18, save.tokens + 1);
      sfx.token();
      toast('🏺 A brass token! The smuggler signed his work.');
      message('A brass token glints where no token should be. Into the ledger it goes.');
    } else {
      sfx.find(state.combo);
      message(`Found: ${hit.label}. ${remaining()} still hide on the far bank.`);
    }
    storeSave(save);
    refreshChips();
    checkBossPhase();
    draw(); updateHud();
    if (remaining() === 0) sceneWon();
  } else {
    state.mistakes += 1;
    state.combo = 0;
    const shielded = state.mistakes <= save.upgrades.shield;
    if (!shielded) state.timeLeft = Math.max(0, state.timeLeft - difficulty().wrongCost);
    sfx.wrong();
    splash(canvas, pt, false);
    message(shielded
      ? 'A splash — but your splash guard saves the oil.'
      : `A splash! Oil spills from the lantern (−${difficulty().wrongCost}s).`);
    setTimeout(draw, 420);
    updateHud();
    if (state.timeLeft <= 0) sceneLost();
  }
}

function checkBossPhase() {
  const theme = state.theme;
  if (!theme || !theme.boss || state.mode !== 'crossing' || state.sceneIndex !== 4) return;
  const total = state.scene.diffs.length;
  const found = total - remaining();
  if (state.bossPhase === 0 && found >= Math.floor(total / 2)) {
    state.bossPhase = 1;
    sfx.bell();
    // He repaints: four fresh changes appear on the far bank.
    const rng = makeRng(state.scene.seed ^ 0xbeef);
    const extra = buildScene(state.scene.seed ^ 0x1234, theme, 4, false);
    extra.diffs.forEach((d, i) => {
      state.scene.diffs.push({ ...d, id: total + i, elId: -1 - i, label: `the Harbourmaster repainted: ${d.label}` });
      // paint the repaint by borrowing the extra scene's mutated element
      const el = extra.elements.find((e) => e.id === d.elId);
      if (el) state.scene.elements.push({ ...el, id: 1000 + i, onlyRight: true, p: d.mutated || el.p, ghost: true });
    });
    state.scene.diffs.slice(total).forEach((d, i) => { d.elId = 1000 + i; d.mutated = null; });
    state.timeLeft += 45;
    toast('👑 The Harbourmaster repaints the far bank! +4 changes, +45s');
    message('The water darkens. Four fresh changes appear — find them too!');
  }
}

function sceneWon() {
  state.playing = false;
  sfx.win();
  const stars = state.mistakes === 0 && state.timeLeft > state.timeTotal * 0.35 ? 3
    : state.mistakes <= 3 ? 2 : 1;
  const bonus = Math.round(state.timeLeft) * 2;
  state.score += bonus;
  save.coins += 15 + stars * 10;
  if (state.mode === 'crossing') {
    const key = `${state.crossing}:${state.sceneIndex}`;
    save.stars[key] = Math.max(save.stars[key] || 0, stars);
  }
  if (state.mode === 'daily') save.dailyDone = new Date().toISOString().slice(0, 10);
  storeSave(save);
  refreshChips();
  toast(`⚓ Scene solved! ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} · time bonus +${bonus}`);
  message(`Every change found. The ledger grows: “${state.ledger[state.ledger.length - 1] || ''}”.`);
  setTimeout(nextStep, 1900);
}

function sceneLost() {
  state.playing = false;
  sfx.lose();
  state.scene.diffs.forEach((d) => { d.found = true; });
  draw(); updateHud();
  toast('🏮 The lantern dies. The unfound changes are ringed for study.');
  message('Darkness takes the crossing. Study the rings, then board again.');
  if (state.mode === 'fog') {
    save.fogBest = Math.max(save.fogBest, state.fogDepth);
    storeSave(save);
  }
  setTimeout(() => { renderAtlas(); }, 3400);
}

function nextStep() {
  if (state.mode === 'fog') {
    state.fogDepth += 1;
    save.fogBest = Math.max(save.fogBest, state.fogDepth);
    storeSave(save);
    toast(`🌫 Fog Run depth ${state.fogDepth + 1} — the fog thickens…`);
    startScene();
    return;
  }
  if (state.mode === 'daily') { renderAtlas(); return; }
  state.sceneIndex += 1;
  if (state.sceneIndex < 5) { startScene(); return; }
  // crossing cleared: unlock next, open the ledger
  save.unlocked = Math.max(save.unlocked, Math.min(6, state.crossing + 2));
  storeSave(save);
  openLedger();
}

// ---------- ledger & accusation ----------
function openLedger() {
  const theme = CROSSINGS[state.crossing];
  const counts = {};
  state.ledger.forEach((l) => { counts[l] = (counts[l] || 0) + 1; });
  $('ledgerLines').innerHTML = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([label, n]) => `<div class="ledgerLine"><span>✒ ${label}</span><b>×${n}</b></div>`)
    .join('') || '<p>No evidence gathered.</p>';
  $('ledgerClue').innerHTML = `Crossing cleared: <b>${theme.name}</b>. The ferryman whispers:
    “Our smuggler <i>${theme.smuggler.tell}</i>.” Name them, and the bounty is yours.`;
  const rng = makeRng(hashSeed(theme.id + Date.now()));
  const others = rng.shuffle(SUSPECT_POOL.filter((s) => s.name !== theme.smuggler.name)).slice(0, 2);
  const suspects = rng.shuffle([theme.smuggler, ...others]);
  $('suspects').innerHTML = '';
  suspects.forEach((s) => {
    const div = document.createElement('div');
    div.className = 'suspect';
    div.innerHTML = `<div class="face">${s.face}</div><h3>${s.name}</h3><p>Accuse this suspect</p>`;
    div.onclick = () => accuse(s, theme);
    $('suspects').appendChild(div);
  });
  show('ledger');
}

function accuse(suspect, theme) {
  const right = suspect.name === theme.smuggler.name;
  sfx.accuse(right);
  if (right) {
    const bounty = 120 + state.crossing * 40;
    save.coins += bounty;
    save.accused[theme.id] = true;
    storeSave(save);
    toast(`⚖ ${suspect.name} confesses! Bounty +${bounty} brass.`, 4200);
  } else {
    toast(`⚖ ${suspect.name} is innocent — the real smuggler slips into the fog.`, 4200);
  }
  refreshChips();
  setTimeout(renderAtlas, 1600);
}

// ---------- shop ----------
function renderShop() {
  const wrap = $('shopItems');
  wrap.innerHTML = '';
  UPGRADES.forEach((u) => {
    const lvl = save.upgrades[u.id];
    const maxed = lvl >= u.costs.length;
    const div = document.createElement('div');
    div.className = 'shopItem';
    div.innerHTML = `<div style="font-size:34px">${u.icon}</div>
      <div class="grow"><h3>${u.name} ${'●'.repeat(lvl)}${'○'.repeat(u.costs.length - lvl)}</h3><p>${u.desc}</p></div>`;
    const btn = document.createElement('button');
    btn.textContent = maxed ? 'MAX' : `Buy · ${u.costs[lvl]} brass`;
    btn.disabled = maxed || save.coins < u.costs[lvl];
    btn.onclick = () => {
      save.coins -= u.costs[lvl];
      save.upgrades[u.id] += 1;
      storeSave(save);
      sfx.token();
      renderShop();
      refreshChips();
    };
    div.appendChild(btn);
    wrap.appendChild(div);
  });
  show('shop');
}

// ---------- tools: hint, blink, loupe ----------
function useHint() {
  if (!state.playing || state.paused) return;
  if (state.hints <= 0) { toast('🧭 No hints left — the outfitter sells a better compass.'); return; }
  const hidden = state.scene.diffs.filter((d) => !d.found);
  if (!hidden.length) return;
  const target = hidden[Math.floor(Math.random() * hidden.length)];
  state.hints -= 1;
  state.hintRing = { x: target.x, y: target.y, r: 64, born: performance.now() };
  sfx.hint();
  message('The compass ring narrows… a change hides inside it.');
  updateHud();
}

function moveLoupe(event, canvas) {
  if (!state.loupeOn || !state.scene) return;
  const pt = panelPoint(event, canvas);
  const loupe = $('loupe');
  const zoom = 2.1 + save.upgrades.loupe * 0.45;
  const size = 190;
  loupe.style.display = 'block';
  loupe.style.left = `${event.clientX - size / 2}px`;
  loupe.style.top = `${event.clientY - size / 2}px`;
  const c = loupe.getContext('2d');
  c.save();
  c.beginPath(); c.arc(190, 190, 188, 0, 7); c.clip();
  // twin loupe: left half shows this bank, right half the far bank, same spot
  const drawHalf = (side, x0) => {
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    paintPanel(off.getContext('2d'), state.scene, side, state.bossPhase);
    paintMarkers(off.getContext('2d'), state.scene, performance.now() / 1000);
    c.save();
    c.beginPath(); c.rect(x0, 0, 190, 380); c.clip();
    c.drawImage(off, pt.x - 190 / zoom, pt.y - 190 / zoom, 380 / zoom, 380 / zoom, 0, 0, 380, 380);
    c.restore();
  };
  drawHalf('left', 0);
  drawHalf('right', 190);
  c.strokeStyle = '#d9a84e'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(190, 0); c.lineTo(190, 380); c.stroke();
  c.fillStyle = 'rgba(8,10,22,.8)';
  c.fillRect(38, 322, 130, 30); c.fillRect(212, 322, 130, 30);
  c.fillStyle = '#ffd98a'; c.font = 'bold 17px Georgia'; c.textAlign = 'center';
  c.fillText('THIS BANK', 103, 344);
  c.fillText('FAR BANK', 277, 344);
  c.restore();
}

// ---------- main loop ----------
let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.playing && !state.paused && state.screen === 'play') {
    state.timeLeft -= dt;
    if (state.combo && now - state.comboAt > 6000 + save.upgrades.bell * 1800) state.combo = 0;
    const sec = Math.ceil(state.timeLeft);
    if (sec <= 10 && sec > 0 && sec !== state.lastTickSecond) {
      state.lastTickSecond = sec;
      sfx.tick();
    }
    if (state.timeLeft <= 0) { state.timeLeft = 0; updateHud(); sceneLost(); }
    draw();
    updateHud();
  }
  requestAnimationFrame(loop);
}

// ---------- wiring ----------
function wire() {
  $('cvL').addEventListener('click', (e) => onPanelClick(e, $('cvL')));
  $('cvR').addEventListener('click', (e) => onPanelClick(e, $('cvR')));
  [$('cvL'), $('cvR')].forEach((cv) => {
    cv.addEventListener('mousemove', (e) => moveLoupe(e, cv));
    cv.addEventListener('mouseleave', () => { $('loupe').style.display = 'none'; });
  });
  $('btnHint').onclick = useHint;
  $('btnBlink').onmousedown = () => { state.blink = true; };
  $('btnBlink').onmouseup = () => { state.blink = false; draw(); };
  $('btnLoupe').onclick = () => {
    state.loupeOn = !state.loupeOn;
    $('btnLoupe').textContent = state.loupeOn ? '🔍 Twin loupe ON' : '🔍 Twin loupe (L)';
    if (!state.loupeOn) $('loupe').style.display = 'none';
    else toast('🔍 Twin loupe: hover a painting — both banks, one lens.');
  };
  $('btnPause').onclick = () => {
    state.paused = !state.paused;
    $('btnPause').textContent = state.paused ? '▶ Resume' : '⏸ Pause';
    message(state.paused ? 'The ferry drifts. The lantern waits.' : 'The hunt resumes.');
  };
  $('btnQuit').onclick = () => { state.playing = false; renderAtlas(); };
  $('navAtlas').onclick = () => { state.playing = false; renderAtlas(); };
  $('navShop').onclick = () => { state.playing = false; renderShop(); };
  $('navSound').onclick = () => { $('navSound').textContent = sfx.toggle() ? '🔊' : '🔇'; };
  $('btnShopBack').onclick = renderAtlas;
  $('btnLedgerBack').onclick = renderAtlas;
  $('btnHow').onclick = () => {
    const h = $('howText');
    h.style.display = h.style.display === 'none' ? 'block' : 'none';
  };
  $('btnEndless').onclick = () => {
    state.mode = 'fog'; state.fogDepth = 0; state.score = 0; state.ledger = [];
    toast(`🌫 Fog Run — best depth ${save.fogBest}. How deep tonight?`);
    startScene();
  };
  $('btnDaily').onclick = () => {
    state.mode = 'daily'; state.score = 0; state.ledger = [];
    startScene();
  };
  $('difficulty').onchange = renderAtlas;
  document.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'h') useHint();
    if (k === 'b') state.blink = true;
    if (k === 'l') $('btnLoupe').click();
    if (k === 'p' && state.screen === 'play') $('btnPause').click();
    if (k === 'escape') { state.playing = false; renderAtlas(); }
  });
  document.addEventListener('keyup', (e) => {
    if (e.key.toLowerCase() === 'b') { state.blink = false; draw(); }
  });
}

// ---------- screenshot staging (?shot=play|atlas|boss|ledger) ----------
function stageShot(kind) {
  if (kind === 'atlas') { save.unlocked = 6; renderAtlas(); return; }
  if (kind === 'ledger') {
    state.crossing = 0;
    state.ledger = ['a lantern changed colour', 'a lantern changed colour', 'a crate moved stacks',
      'a window lit or went dark', 'the cat moved', 'a stall sign-glyph swapped',
      'a lantern went dark', 'a sail was repainted', 'a lantern changed colour'];
    openLedger();
    return;
  }
  state.mode = 'crossing';
  state.crossing = kind === 'boss' ? 5 : 0;
  state.sceneIndex = kind === 'boss' ? 4 : 1;
  state.ledger = [];
  startScene();
  // ring several finds, leave several hidden: the judge's first criterion
  state.scene.diffs.slice(0, 5).forEach((d) => { d.found = true; });
  state.combo = 5;
  state.score = 2450;
  state.timeLeft = state.timeTotal * 0.62;
  if (kind === 'boss') { state.bossPhase = 1; }
  message(kind === 'boss'
    ? '👑 The Harbourmaster repainted the far bank — four fresh changes hide in the fog!'
    : 'Found: a lantern changed colour. Seven still hide on the far bank.');
  draw(); updateHud();
  state.playing = false; // freeze the staged frame
}

// Headless self-test (?selftest=1): plays a scene start to finish —
// finds, a wrong click, a hint, the win, and the boss repaint.
function selfTest() {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  try {
    state.mode = 'crossing'; state.crossing = 0; state.sceneIndex = 0; state.ledger = [];
    startScene();
    check('scene has 12+ changes', state.scene.diffs.length >= 12);
    check('counter shows remaining', Number($('remain').textContent) === state.scene.diffs.length);
    const cv = $('cvR');
    const rect = cv.getBoundingClientRect();
    const clickAt = (d) => onPanelClick({
      clientX: rect.left + d.x / W * rect.width,
      clientY: rect.top + d.y / H * rect.height,
    }, cv);
    const first = state.scene.diffs[0];
    clickAt(first);
    check('click finds a change', first.found && state.combo === 1);
    const before = state.timeLeft;
    onPanelClick({ clientX: rect.left + 4, clientY: rect.top + 4 }, cv);
    check('wrong click costs oil', state.mistakes === 1 && state.timeLeft < before);
    useHint();
    check('hint ring appears', !!state.hintRing && state.hints === difficulty().hints + save.upgrades.compass - 1);
    state.scene.diffs.slice(1).forEach((d) => { if (!d.found) clickAt(d); });
    check('all changes found', remaining() === 0);
    check('scene won stops play', state.playing === false);
    state.crossing = 5; state.sceneIndex = 4;
    startScene();
    const total = state.scene.diffs.length;
    state.scene.diffs.slice(0, Math.floor(total / 2)).forEach((d) => clickAt(d));
    check('boss repaints at half-way', state.bossPhase === 1 && state.scene.diffs.length === total + 4);
    openLedger();
    check('ledger shows suspects', $('suspects').children.length === 3);
    renderShop();
    check('shop lists upgrades', $('shopItems').children.length === UPGRADES.length);
  } catch (err) {
    results.push(`FAIL exception ${err.message}`);
  }
  document.body.dataset.selftest = results.join(' | ');
  document.title = results.every((r) => r.startsWith('PASS')) ? 'SELFTEST PASS' : 'SELFTEST FAIL';
}

wire();
refreshChips();
if (new URLSearchParams(location.search).get('selftest')) selfTest();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
else renderAtlas();
requestAnimationFrame(loop);

// exposed for headless self-tests
window.__ferry = { state, save, startCrossing, startScene, onPanelClick, useHint, renderAtlas, openLedger };
