// Deterministic screenshot states: ?shot=cover|magnifier|complete|daily
// Each shot seeds a real mid-game state so screenshots show the game as played.
import { startScene, startMode, applyFind } from './state.js';
import { PANEL } from './config.js';

function markFound(state, count) {
  state.clicks = count + 1;
  state.mistakes = 1;
  for (let i = 0; i < count; i++) applyFind(state, state.differences[i]);
  state.screen = 'play';
}

export function applyShotState(state, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const now = performance.now();
  if (shot === 'cover') {
    state.modeId = 'classic';
    startScene(state, 0, false);
    markFound(state, 6); // 5 remain of 11
    state.elapsed = 74;
    state.message = 'Found: pier number sign  +225 — 5 still hide in Lantern Harbour.';
    state.mouse = { x: PANEL.rightX + 330, y: PANEL.top + 300 };
  } else if (shot === 'magnifier') {
    state.modeId = 'classic';
    startScene(state, 1, false);
    markFound(state, 4);
    state.elapsed = 52;
    state.hintsLeft = 2; state.hintsUsed = 1;
    const target = state.differences[7];
    state.hintPulse = { x: target.x, y: target.y, until: now + 60000, label: target.label };
    state.magnifier = { on: true, x: PANEL.rightX + 330, y: PANEL.top + 186, zoom: 1.9 };
    state.mouse = { x: state.magnifier.x, y: state.magnifier.y };
    state.message = 'Hint (−150): look near the ' + target.label + '. Lens ×1.9 follows the mouse.';
  } else if (shot === 'complete') {
    state.modeId = 'classic';
    startScene(state, 2, false);
    state.clicks = 11;
    for (const d of [...state.differences]) applyFind(state, d);
    state.elapsed = 96;
    state.screen = 'complete';
  } else if (shot === 'daily') {
    startMode(state, 'blitz');
    startScene(state, 11, false);
    state.modeId = 'blitz';
    state.timeLeft = 23;
    markFound(state, 5);
    state.elapsed = 67;
    state.message = 'Blitz: 23 seconds left at Festival Pier — streak ×5, keep hunting!';
  } else {
    return false;
  }
  return true;
}
