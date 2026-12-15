// HUD drawing: header, sidebar systems, scene map, overlays and button layout.
import { VIEW, PANEL, SIDEBAR, MODES, DIFFICULTIES, DIFFERENCE_TYPES, SCORE, KEYS_HELP, formatClock, modeById } from './config.js';
import { SCENES, TOTAL_DIFFERENCES } from './scenes.js';
import { remainingCount } from './differences.js';
import { accuracyPercent, starsFor } from './state.js';

const INK = '#f2f5ff';
const DIM = '#a9b6d8';
const GOLD = '#ffd166';
const TEAL = '#2ec4b6';
const CARD = 'rgba(255,255,255,0.07)';
const EDGE = 'rgba(255,255,255,0.16)';

function card(ctx, x, y, w, h, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12);
  ctx.fillStyle = fill || CARD; ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.2; ctx.stroke();
}
function text(ctx, str, x, y, size, colour, weight, align) {
  ctx.fillStyle = colour || INK;
  ctx.font = (weight || 600) + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrapText(ctx, str, x, y, maxWidth, size, colour, lineHeight) {
  ctx.font = '600 ' + size + 'px system-ui, sans-serif';
  const words = str.split(' ');
  let lineStr = '', ly = y;
  for (const word of words) {
    const trial = lineStr ? lineStr + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && lineStr) {
      text(ctx, lineStr, x, ly, size, colour);
      ly += lineHeight; lineStr = word;
    } else lineStr = trial;
  }
  if (lineStr) text(ctx, lineStr, x, ly, size, colour);
  return ly;
}

export function layoutButtons(state) {
  const buttons = [];
  const sx = SIDEBAR.x;
  const actions = [
    ['hint', '💡 Hint (H)'], ['next', 'Next scene (N)'],
    ['restart', '↺ Restart (R)'], ['pause', state.screen === 'paused' ? '▶ Resume' : '⏸ Pause'],
    ['magnifier', state.magnifier.on ? '🔍 Lens ON' : '🔍 Lens (+/−)'], ['gallery', '▦ Gallery (G)'],
  ];
  actions.forEach(([id, label], i) => {
    buttons.push({ id, label, x: sx + (i % 2) * 130, y: 504 + Math.floor(i / 2) * 38, w: 124, h: 32, active: id === 'magnifier' && state.magnifier.on });
  });
  MODES.forEach((mode, i) => {
    buttons.push({ id: 'mode:' + mode.id, label: mode.name, x: sx + (i % 2) * 130, y: 612 + Math.floor(i / 2) * 0, w: 124, h: 0, hidden: true });
  });
  return buttons.filter((b) => !b.hidden);
}
export function modeButtons() {
  return MODES.map((mode, i) => ({
    id: 'mode:' + mode.id, label: mode.name,
    x: 700 + i * 118, y: 14, w: 110, h: 38,
  }));
}
export function difficultyButtons() {
  return DIFFICULTIES.map((d, i) => ({
    id: 'difficulty:' + d.id, label: d.name,
    x: SIDEBAR.x + i * 86, y: 650, w: 80, h: 32,
  }));
}
export function sceneChips() {
  return SCENES.map((scene, i) => ({
    id: 'scene:' + i, label: scene.name,
    x: 14 + (i % 6) * 166, y: 688 + Math.floor(i / 6) * 46, w: 158, h: 40, index: i,
  }));
}
export function allButtons(state) {
  const list = [...layoutButtons(state), ...modeButtons(), ...difficultyButtons(), ...sceneChips()];
  if (state.screen === 'complete') {
    list.push({ id: 'next', label: 'Next scene →', x: 540, y: 500, w: 200, h: 48 });
    list.push({ id: 'restart', label: 'Replay scene', x: 540, y: 558, w: 200, h: 40 });
  }
  if (state.screen === 'paused') list.push({ id: 'pause', label: '▶ Resume', x: 540, y: 430, w: 200, h: 52 });
  if (state.screen === 'gallery') list.push({ id: 'gallery', label: '← Back to hunt', x: 540, y: 724, w: 200, h: 44 });
  return list;
}
export function buttonAt(buttons, x, y) {
  return buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
}
function drawButton(ctx, b, active) {
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9);
  ctx.fillStyle = active ? TEAL : 'rgba(255,255,255,0.10)';
  ctx.fill();
  ctx.strokeStyle = active ? TEAL : EDGE; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.h > 44 ? 18 : 14, active ? '#0b2233' : INK, 800, 'center');
}

export function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#16213f'); g.addColorStop(0.55, '#10182e'); g.addColorStop(1, '#0b1122');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(255,209,102,0.5)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173) % VIEW.width, y = (i * 97) % VIEW.height;
    ctx.fillRect(x, y, 2, 2);
  }
}

export function drawHeader(ctx, state) {
  text(ctx, 'TWIN HARBOURS', 16, 26, 30, INK, 900);
  text(ctx, '12 scenes · ' + TOTAL_DIFFERENCES + ' differences · 4 modes · spot every change', 17, 54, 14.5, GOLD, 700);
  for (const b of modeButtons()) drawButton(ctx, b, state.modeId === b.id.slice(5));
  text(ctx, modeById(state.modeId).blurb, 1172, 60, 12.5, DIM, 600, 'right');
}

export function drawPanelLabels(ctx, state) {
  const remaining = remainingCount(state.differences, state.foundIds);
  text(ctx, '① ORIGINAL — ' + state.scene.name, PANEL.leftX + 6, PANEL.top - 2, 0.1, INK);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(PANEL.leftX + 10, PANEL.top + 10, 196, 30, 8);
  ctx.fillStyle = 'rgba(10,16,34,0.78)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(PANEL.rightX + 10, PANEL.top + 10, 216, 30, 8);
  ctx.fillStyle = 'rgba(10,16,34,0.78)'; ctx.fill();
  ctx.restore();
  text(ctx, '① ORIGINAL', PANEL.leftX + 22, PANEL.top + 26, 16, INK, 900);
  text(ctx, '② TWIN — ' + remaining + ' to find', PANEL.rightX + 22, PANEL.top + 26, 16, GOLD, 900);
}

export function drawSidebar(ctx, state, now) {
  const sx = SIDEBAR.x, w = SIDEBAR.width;
  const remaining = remainingCount(state.differences, state.foundIds);
  const found = state.foundIds.size;
  card(ctx, sx, 74, w, 92, 'rgba(255,209,102,0.13)');
  text(ctx, 'REMAINING', sx + 16, 96, 15, GOLD, 900);
  text(ctx, String(remaining), sx + 16, 132, 52, INK, 900);
  text(ctx, 'of ' + state.differences.length + ' differences', sx + 92, 122, 15, DIM, 700);
  text(ctx, '✓ ' + found + ' found', sx + 92, 146, 16, TEAL, 900);

  card(ctx, sx, 174, w, 118);
  text(ctx, 'SCORE', sx + 16, 194, 13, DIM, 900);
  text(ctx, String(state.score), sx + 16, 220, 32, INK, 900);
  text(ctx, 'best ' + (state.progress.bestScore || 0), sx + 140, 220, 14, DIM, 700);
  text(ctx, 'STREAK ×' + state.streak, sx + 16, 250, 15, state.streak >= 3 ? GOLD : INK, 900);
  for (let i = 0; i < 8; i++) {
    ctx.beginPath(); ctx.roundRect(sx + 116 + i * 15, 242, 11, 15, 3);
    ctx.fillStyle = i < state.streak ? GOLD : 'rgba(255,255,255,0.16)'; ctx.fill();
  }
  text(ctx, '✗ mistakes ' + state.mistakes + '    💡 hints ' + state.hintsLeft + ' left', sx + 16, 276, 14.5, INK, 700);

  card(ctx, sx, 300, w, 64);
  const mode = modeById(state.modeId);
  if (mode.timed) {
    const frac = Math.max(0, state.timeLeft / mode.seconds);
    text(ctx, '⏱ TIME ' + formatClock(state.timeLeft), sx + 16, 320, 19, state.timeLeft < 20 ? '#ff8fab' : INK, 900);
    ctx.beginPath(); ctx.roundRect(sx + 16, 338, w - 32, 13, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill();
    ctx.beginPath(); ctx.roundRect(sx + 16, 338, Math.max(8, (w - 32) * frac), 13, 6);
    ctx.fillStyle = state.timeLeft < 20 ? '#e64545' : TEAL; ctx.fill();
  } else {
    text(ctx, '⏱ ELAPSED ' + formatClock(state.elapsed), sx + 16, 320, 19, INK, 900);
    text(ctx, mode.name + ' · accuracy ' + accuracyPercent(state) + '%', sx + 16, 346, 14, DIM, 700);
  }

  card(ctx, sx, 372, w, 48, 'rgba(46,196,182,0.12)');
  wrapText(ctx, SCORE.formulaText, sx + 14, 388, w - 28, 13.5, INK, 18);

  card(ctx, sx, 428, w, 68);
  text(ctx, 'DIFFERENCE TYPES', sx + 14, 442, 12, GOLD, 900);
  DIFFERENCE_TYPES.forEach((t, i) => {
    const x = sx + 14 + (i % 4) * 62;
    const y = i < 4 ? 462 : 482;
    text(ctx, t.glyph, x, y, 13, TEAL, 900);
    text(ctx, t.label, x + 15, y, 10, DIM, 700);
  });

  for (const b of layoutButtons(state)) drawButton(ctx, b, b.active);
  text(ctx, 'DIFFICULTY', sx, 640, 12, GOLD, 900);
  for (const b of difficultyButtons()) drawButton(ctx, b, state.difficultyId === b.id.slice(11));
  text(ctx, 'Scene ' + (state.sceneIndex + 1) + ' / 12 · ' + state.scene.name, sx, 704, 14.5, INK, 800);
  text(ctx, (state.dailyLabel || 'Gallery: ' + (state.progress.scenesDone || 0) + '/12 scenes starred'), sx, 728, 13, DIM, 700);
  wrapText(ctx, state.message, sx, 752, w, 13.5, GOLD, 18);
}

export function drawBottomBar(ctx, state) {
  card(ctx, 14, 630, 984, 50, 'rgba(255,255,255,0.05)');
  text(ctx, 'SCENE MAP — click a harbour to jump', 28, 646, 13, GOLD, 900);
  text(ctx, KEYS_HELP, 984, 646, 12.5, DIM, 600, 'right');
  text(ctx, state.message, 28, 666, 15, INK, 700);
  for (const chip of sceneChips()) {
    const active = chip.index === state.sceneIndex;
    ctx.beginPath(); ctx.roundRect(chip.x, chip.y, chip.w, chip.h, 9);
    ctx.fillStyle = active ? 'rgba(255,209,102,0.9)' : 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = active ? GOLD : EDGE; ctx.lineWidth = 1.3; ctx.stroke();
    const stars = state.progress.stars[SCENES[chip.index].id] || 0;
    text(ctx, (chip.index + 1) + '. ' + chip.label, chip.x + 9, chip.y + 14, 12.5, active ? '#231a05' : INK, 800);
    text(ctx, stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆ unplayed', chip.x + 9, chip.y + 30, 12, active ? '#6b4e00' : GOLD, 800);
  }
}

export function drawFoundMarkers(ctx, state, now) {
  for (const d of state.differences) {
    if (!state.foundIds.has(d.id)) continue;
    for (const ox of [PANEL.leftX, PANEL.rightX]) {
      const x = ox + d.x, y = PANEL.top + d.y;
      ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2);
      ctx.strokeStyle = TEAL; ctx.lineWidth = 4.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 39, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(46,196,182,0.35)'; ctx.lineWidth = 2; ctx.stroke();
      circleBadge(ctx, x + 26, y - 26);
    }
  }
  if (state.hintPulse && now < state.hintPulse.until) {
    const pulse = 44 + Math.sin(now / 130) * 10;
    for (const ox of [PANEL.leftX, PANEL.rightX]) {
      const x = ox + state.hintPulse.x, y = PANEL.top + state.hintPulse.y;
      ctx.beginPath(); ctx.arc(x, y, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.setLineDash([12, 8]); ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, 'HINT', x, y - pulse - 14, 15, GOLD, 900, 'center');
    }
  }
  for (const ripple of state.ripples) {
    const age = (now - ripple.born) / 650;
    if (age > 1) continue;
    ctx.beginPath(); ctx.arc(ripple.x, ripple.y, 10 + age * 34, 0, Math.PI * 2);
    ctx.strokeStyle = ripple.good ? TEAL : '#e64545';
    ctx.globalAlpha = 1 - age; ctx.lineWidth = 4; ctx.stroke();
    ctx.globalAlpha = 1;
    if (!ripple.good) text(ctx, '✗', ripple.x, ripple.y - 30 - age * 12, 24, '#ff8fab', 900, 'center');
  }
}
function circleBadge(ctx, x, y) {
  ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fillStyle = TEAL; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, '✓', x, y + 1, 16, '#06231f', 900, 'center');
}

export function drawOverlay(ctx, state) {
  if (state.screen === 'play') return;
  ctx.fillStyle = 'rgba(6,10,24,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (state.screen === 'paused') {
    card(ctx, 440, 250, 400, 260, 'rgba(22,33,63,0.97)');
    text(ctx, '⏸ PAUSED', 640, 310, 40, INK, 900, 'center');
    text(ctx, state.scene.name + ' · ' + remainingCount(state.differences, state.foundIds) + ' differences remain', 640, 356, 17, DIM, 700, 'center');
    text(ctx, 'Space or the button resumes the hunt.', 640, 390, 15, DIM, 600, 'center');
    drawButton(ctx, { id: 'pause', label: '▶ Resume', x: 540, y: 430, w: 200, h: 52 }, true);
  }
  if (state.screen === 'complete') {
    const won = remainingCount(state.differences, state.foundIds) === 0;
    card(ctx, 400, 170, 480, 450, 'rgba(22,33,63,0.97)');
    text(ctx, won ? '★ SCENE COMPLETE ★' : '⏱ TIME UP', 640, 222, 36, GOLD, 900, 'center');
    text(ctx, state.scene.name + ' · ' + modeById(state.modeId).name, 640, 262, 18, INK, 800, 'center');
    const stars = won ? starsFor(state) : 0;
    text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), 640, 306, 46, GOLD, 900, 'center');
    const rows = [
      ['Found', state.foundIds.size + ' / ' + state.differences.length],
      ['Score', String(state.score) + (state.timeBonus ? '  (time bonus +' + state.timeBonus + ')' : '')],
      ['Time', formatClock(state.elapsed)],
      ['Accuracy', accuracyPercent(state) + '%  ·  mistakes ' + state.mistakes],
      ['Best streak', '×' + state.bestStreak + '  ·  hints used ' + state.hintsUsed],
    ];
    rows.forEach(([k, v], i) => {
      text(ctx, k, 470, 352 + i * 30, 16, DIM, 700);
      text(ctx, v, 810, 352 + i * 30, 16, INK, 900, 'right');
    });
    drawButton(ctx, { id: 'next', label: 'Next scene →', x: 540, y: 500, w: 200, h: 48 }, true);
    drawButton(ctx, { id: 'restart', label: 'Replay scene', x: 540, y: 558, w: 200, h: 40 }, false);
  }
  if (state.screen === 'gallery') {
    card(ctx, 90, 60, 1100, 680, 'rgba(22,33,63,0.97)');
    text(ctx, '▦ HARBOUR GALLERY — 12 scenes · ' + TOTAL_DIFFERENCES + ' differences', 640, 104, 30, INK, 900, 'center');
    text(ctx, 'Click any scene card to hunt there. Stars are saved on this device.', 640, 136, 15, DIM, 700, 'center');
    SCENES.forEach((scene, i) => {
      const x = 130 + (i % 4) * 262, y = 162 + Math.floor(i / 4) * 178;
      const g = ctx.createLinearGradient(x, y, x, y + 150);
      g.addColorStop(0, scene.sky[0]); g.addColorStop(0.6, scene.sky[1]); g.addColorStop(1, scene.ground);
      ctx.beginPath(); ctx.roundRect(x, y, 246, 158, 12); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = i === state.sceneIndex ? GOLD : EDGE; ctx.lineWidth = i === state.sceneIndex ? 3.5 : 1.4; ctx.stroke();
      circleSmall(ctx, x + 206, y + 34, 17, scene.accent);
      text(ctx, (i + 1) + '. ' + scene.name, x + 14, y + 30, 17, '#ffffff', 900);
      text(ctx, scene.details.length + ' differences · ' + scene.sign, x + 14, y + 58, 13.5, 'rgba(255,255,255,0.88)', 700);
      const stars = state.progress.stars[scene.id] || 0;
      text(ctx, stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆ not yet starred', x + 14, y + 126, 19, GOLD, 900);
    });
    drawButton(ctx, { id: 'gallery', label: '← Back to hunt', x: 540, y: 724, w: 200, h: 44 }, true);
  }
}
function circleSmall(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
}
export function galleryCardAt(x, y) {
  for (let i = 0; i < SCENES.length; i++) {
    const cx = 130 + (i % 4) * 262, cy = 162 + Math.floor(i / 4) * 178;
    if (x >= cx && x <= cx + 246 && y >= cy && y <= cy + 158) return i;
  }
  return -1;
}
