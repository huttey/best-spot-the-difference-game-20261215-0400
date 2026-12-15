// TWIN HARBOURS — shared constants: layout, modes, difficulty, scoring.
export const VIEW = { width: 1280, height: 800 };
export const PANEL = { width: 486, height: 548, top: 74, leftX: 14, rightX: 512 };
export const SIDEBAR = { x: 1012, width: 254, top: 74 };
export const SCENE_W = 486;
export const SCENE_H = 548;

export const MODES = [
  { id: 'classic', name: 'Classic', blurb: 'Untimed hunt, full scoring', timed: false },
  { id: 'blitz', name: 'Blitz', blurb: '90 seconds, time bonus ×4', timed: true, seconds: 90 },
  { id: 'zen', name: 'Zen', blurb: 'No mistake penalty, calm pace', timed: false, gentle: true },
  { id: 'daily', name: 'Daily Twin', blurb: 'One seeded scene per day', timed: true, seconds: 180 },
];

export const DIFFICULTIES = [
  { id: 'gentle', name: 'Gentle', perScene: 8, subtle: 0, hitPad: 30, hints: 5 },
  { id: 'sharp', name: 'Sharp', perScene: 11, subtle: 1, hitPad: 24, hints: 3 },
  { id: 'eagle', name: 'Eagle-eye', perScene: 11, subtle: 2, hitPad: 19, hints: 2 },
];

export const SCORE = {
  findBase: 100,
  streakStep: 25,
  streakCap: 8,
  hintCost: 150,
  mistakeCost: 40,
  blitzSecondBonus: 4,
  classicSecondBonus: 1,
  formulaText: 'FIND +100 × streak   ·   hint −150   ·   mistake −40   ·   time bonus',
};

export const DIFFERENCE_TYPES = [
  { id: 'colour', label: 'Colour', glyph: '●' },
  { id: 'missing', label: 'Vanish', glyph: '○' },
  { id: 'extra', label: 'Appear', glyph: '+' },
  { id: 'moved', label: 'Shift', glyph: '↔' },
  { id: 'resized', label: 'Resize', glyph: '⤢' },
  { id: 'count', label: 'Count', glyph: '×n' },
  { id: 'text', label: 'Sign', glyph: 'Aa' },
  { id: 'pattern', label: 'Pattern', glyph: '▦' },
];

export const KEYS_HELP = 'Click either picture · H hint · N next · R restart · 1–9,0 scene · Space pause · L lens · +/− zoom · M mute';

export function modeById(id) {
  return MODES.find((m) => m.id === id) || MODES[0];
}
export function difficultyById(id) {
  return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[1];
}
export function dailySeedFor(date) {
  const d = date || new Date();
  return d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
}
export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
