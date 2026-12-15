// Game state: score, streak, mistakes, hints, timer, progress and persistence.
import { SCORE, modeById, difficultyById, dailySeedFor } from './config.js';
import { SCENES, sceneByIndex, sceneIndexForDaily } from './scenes.js';
import { buildDifferences, remainingCount } from './differences.js';

const SAVE_KEY = 'twin-harbours-progress-v1';

export function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (err) { /* storage unavailable: play without saving */ }
  return { stars: {}, bestScore: 0, scenesDone: 0 };
}
export function saveProgress(progress) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch (err) { /* ignore */ }
}

export function createGameState() {
  return {
    screen: 'play', // play | paused | complete | gallery
    modeId: 'classic',
    difficultyId: 'sharp',
    sceneIndex: 0,
    scene: SCENES[0],
    differences: [],
    foundIds: new Set(),
    score: 0,
    streak: 0,
    bestStreak: 0,
    mistakes: 0,
    clicks: 0,
    hintsLeft: 3,
    hintsUsed: 0,
    elapsed: 0,
    timeLeft: 0,
    message: 'Find every difference between the twin pictures.',
    lastFoundLabel: '',
    hintPulse: null,
    ripples: [],
    shakeUntil: 0,
    magnifier: { on: false, x: 640, y: 360, zoom: 2 },
    mouse: { x: -100, y: -100 },
    progress: loadProgress(),
    dailyLabel: '',
  };
}

export function startScene(state, sceneIndex, keepScore) {
  const mode = modeById(state.modeId);
  const diff = difficultyById(state.difficultyId);
  state.sceneIndex = ((sceneIndex % SCENES.length) + SCENES.length) % SCENES.length;
  state.scene = sceneByIndex(state.sceneIndex);
  state.differences = buildDifferences(state.scene, state.difficultyId);
  state.foundIds = new Set();
  state.streak = 0;
  state.mistakes = 0;
  state.clicks = 0;
  state.hintsLeft = diff.hints;
  state.hintsUsed = 0;
  state.elapsed = 0;
  state.timeLeft = mode.timed ? mode.seconds : 0;
  state.screen = 'play';
  state.hintPulse = null;
  state.ripples = [];
  if (!keepScore) state.score = 0;
  state.message = state.scene.name + ': ' + state.differences.length + ' differences hide in the twin picture.';
  return state;
}

export function startMode(state, modeId) {
  state.modeId = modeId;
  if (modeId === 'daily') {
    const seed = dailySeedFor(new Date());
    state.dailyLabel = 'Daily Twin · seed ' + seed;
    return startScene(state, sceneIndexForDaily(seed), false);
  }
  state.dailyLabel = '';
  return startScene(state, state.sceneIndex, false);
}

export function applyFind(state, difference) {
  if (state.foundIds.has(difference.id)) return 0;
  state.foundIds.add(difference.id);
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  const gain = SCORE.findBase + Math.min(state.streak - 1, SCORE.streakCap) * SCORE.streakStep;
  state.score += gain;
  state.lastFoundLabel = difference.label;
  state.message = 'Found: ' + difference.label + '  +' + gain;
  if (remainingCount(state.differences, state.foundIds) === 0) finishScene(state);
  return gain;
}

export function applyMistake(state) {
  state.mistakes += 1;
  state.streak = 0;
  if (!modeById(state.modeId).gentle) state.score = Math.max(0, state.score - SCORE.mistakeCost);
  state.message = modeById(state.modeId).gentle
    ? 'Not there — Zen mode forgives it.'
    : 'Not there. −' + SCORE.mistakeCost + ' and the streak breaks.';
}

export function applyHint(state, difference, now) {
  if (state.hintsLeft <= 0 || !difference) {
    state.message = 'No hints left in this scene.';
    return false;
  }
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - SCORE.hintCost);
  state.hintPulse = { x: difference.x, y: difference.y, until: now + 2600, label: difference.label };
  state.message = 'Hint (−' + SCORE.hintCost + '): look near the ' + difference.label + '.';
  return true;
}

export function starsFor(state) {
  const accuracy = state.clicks ? state.foundIds.size / state.clicks : 1;
  if (state.mistakes === 0 && state.hintsUsed === 0 && accuracy > 0.9) return 3;
  if (state.mistakes <= 3 && state.hintsUsed <= 1) return 2;
  return 1;
}

export function finishScene(state) {
  const mode = modeById(state.modeId);
  let bonus = 0;
  if (mode.timed && state.timeLeft > 0) {
    bonus = Math.round(state.timeLeft) * (state.modeId === 'blitz' ? SCORE.blitzSecondBonus : SCORE.classicSecondBonus);
    state.score += bonus;
  }
  state.timeBonus = bonus;
  state.screen = 'complete';
  const stars = starsFor(state);
  const prev = state.progress.stars[state.scene.id] || 0;
  state.progress.stars[state.scene.id] = Math.max(prev, stars);
  state.progress.bestScore = Math.max(state.progress.bestScore || 0, state.score);
  state.progress.scenesDone = Object.keys(state.progress.stars).length;
  saveProgress(state.progress);
  state.message = state.scene.name + ' complete.';
  return stars;
}

export function tickClock(state, dtSeconds) {
  if (state.screen !== 'play') return;
  state.elapsed += dtSeconds;
  const mode = modeById(state.modeId);
  if (mode.timed) {
    state.timeLeft = Math.max(0, state.timeLeft - dtSeconds);
    if (state.timeLeft === 0 && remainingCount(state.differences, state.foundIds) > 0) {
      state.screen = 'complete';
      state.timeBonus = 0;
      state.message = 'Time up — the remaining differences stay hidden.';
    }
  }
}

export function accuracyPercent(state) {
  if (!state.clicks) return 100;
  return Math.round(100 * state.foundIds.size / state.clicks);
}
