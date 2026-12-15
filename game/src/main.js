// Twin Harbours boot + frame loop: renders twin panels, markers, lens and HUD.
import { PANEL, difficultyById } from './config.js';
import { paintScene } from './painter.js';
import { hitTestDifference, nearestUnfound, describeDifference } from './differences.js';
import {
  createGameState, startScene, startMode, applyFind, applyMistake, applyHint, tickClock,
} from './state.js';
import {
  drawBackground, drawHeader, drawPanelLabels, drawSidebar, drawBottomBar,
  drawFoundMarkers, drawOverlay, allButtons, buttonAt, galleryCardAt,
} from './hud.js';
import { attachInput, panelAtPoint } from './input.js';
import { SoundBank } from './audio.js';
import { applyShotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = createGameState();
const sound = new SoundBank();
const params = new URLSearchParams(location.search);
const frozenShot = applyShotState(state, params);
if (!frozenShot) startScene(state, 0, false);

let lastFrame = performance.now();
let lastWholeSecond = -1;

function subtlety() {
  return difficultyById(state.difficultyId).subtle;
}

function render(now) {
  drawBackground(ctx);
  drawHeader(ctx, state);
  const shake = now < state.shakeUntil ? Math.sin(now / 18) * 5 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  paintScene(ctx, PANEL.leftX, PANEL.top, state.scene, 'left', state.differences, subtlety());
  paintScene(ctx, PANEL.rightX, PANEL.top, state.scene, 'right', state.differences, subtlety());
  ctx.restore();
  drawPanelLabels(ctx, state);
  drawFoundMarkers(ctx, state, now);
  drawSidebar(ctx, state, now);
  drawBottomBar(ctx, state);
  if (state.magnifier.on && state.screen === 'play') drawMagnifier(now);
  drawOverlay(ctx, state);
}

function drawMagnifier(now) {
  const { x, y, zoom } = state.magnifier;
  const panel = panelAtPoint(x, y) || { side: 'right', localX: 330, localY: 180 };
  const radius = 88;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y);
  ctx.scale(zoom, zoom);
  ctx.translate(-panel.localX, -panel.localY);
  paintScene(ctx, 0, 0, state.scene, panel.side, state.differences, subtlety());
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, radius + 7, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,209,102,0.35)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = '#8a6d4f'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + radius * 0.72, y + radius * 0.72);
  ctx.lineTo(x + radius * 0.72 + 52, y + radius * 0.72 + 52);
  ctx.stroke();
  ctx.fillStyle = '#0b2233';
  ctx.beginPath(); ctx.roundRect(x - 44, y - radius - 34, 88, 26, 8); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('LENS ×' + zoom.toFixed(1), x, y - radius - 20);
}

function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!frozenShot) {
    tickClock(state, dt);
    const whole = Math.ceil(state.timeLeft);
    if (state.screen === 'play' && state.timeLeft > 0 && state.timeLeft <= 10 && whole !== lastWholeSecond) {
      lastWholeSecond = whole;
      sound.playTick();
    }
    state.ripples = state.ripples.filter((r) => now - r.born < 700);
  }
  render(now);
  requestAnimationFrame(frame);
}

function pressButton(id, now) {
  if (id === 'hint') {
    if (applyHint(state, nearestUnfound(state.differences, state.foundIds), now)) sound.playHint();
  } else if (id === 'next') {
    startScene(state, state.sceneIndex + 1, true);
  } else if (id === 'restart') {
    startScene(state, state.sceneIndex, false);
  } else if (id === 'pause') {
    state.screen = state.screen === 'paused' ? 'play' : 'paused';
  } else if (id === 'magnifier') {
    state.magnifier.on = !state.magnifier.on;
    state.message = state.magnifier.on ? 'Magnifier on — it follows your mouse. +/− zooms.' : 'Magnifier off.';
  } else if (id === 'gallery') {
    state.screen = state.screen === 'gallery' ? 'play' : 'gallery';
  } else if (id.startsWith('mode:')) {
    startMode(state, id.slice(5));
  } else if (id.startsWith('difficulty:')) {
    state.difficultyId = id.slice(11);
    startScene(state, state.sceneIndex, false);
  } else if (id.startsWith('scene:')) {
    startScene(state, Number(id.slice(6)), true);
  }
}

function pressPanel(point, now) {
  if (state.screen !== 'play') return;
  const panel = panelAtPoint(point.x, point.y);
  if (!panel) return;
  state.clicks += 1;
  const pad = difficultyById(state.difficultyId).hitPad;
  const hit = hitTestDifference(state.differences, state.foundIds, panel.localX, panel.localY, pad);
  if (hit) {
    applyFind(state, hit);
    state.message += '  ' + describeDifference(hit);
    state.ripples.push({ x: point.x, y: point.y, born: now, good: true });
    sound.playFind(state.streak);
    if (state.screen === 'complete') sound.playComplete();
  } else {
    applyMistake(state);
    state.shakeUntil = now + 320;
    state.ripples.push({ x: point.x, y: point.y, born: now, good: false });
    sound.playMistake();
  }
}

attachInput(canvas, {
  onMove(point) {
    state.mouse = point;
    if (state.magnifier.on) { state.magnifier.x = point.x; state.magnifier.y = point.y; }
  },
  onPress(point) {
    const now = performance.now();
    sound.ensureContext();
    if (state.screen === 'gallery') {
      const cardIndex = galleryCardAt(point.x, point.y);
      if (cardIndex >= 0) { startScene(state, cardIndex, true); return; }
    }
    const button = buttonAt(allButtons(state), point.x, point.y);
    if (button) { sound.playSelect(); pressButton(button.id, now); return; }
    pressPanel(point, now);
  },
  onKey(action) {
    const now = performance.now();
    if (action === 'mute') {
      const muted = sound.toggleMute();
      state.message = muted ? 'Sound muted (M).' : 'Sound on (M).';
      return;
    }
    if (action === 'zoom-in' || action === 'zoom-out') {
      state.magnifier.on = true;
      state.magnifier.zoom = Math.max(1.4, Math.min(3.2, state.magnifier.zoom + (action === 'zoom-in' ? 0.3 : -0.3)));
      state.magnifier.x = state.mouse.x > 0 ? state.mouse.x : 750;
      state.magnifier.y = state.mouse.y > 0 ? state.mouse.y : 340;
      return;
    }
    if (action.startsWith('scene:')) { pressButton(action, now); return; }
    pressButton(action, now);
  },
});

requestAnimationFrame(frame);
