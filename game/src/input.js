// Input: pointer marking on either panel, keyboard shortcuts, magnifier tracking.
import { PANEL } from './config.js';

export function panelAtPoint(x, y) {
  const inY = y >= PANEL.top && y <= PANEL.top + PANEL.height;
  if (!inY) return null;
  if (x >= PANEL.leftX && x <= PANEL.leftX + PANEL.width) {
    return { side: 'left', localX: x - PANEL.leftX, localY: y - PANEL.top };
  }
  if (x >= PANEL.rightX && x <= PANEL.rightX + PANEL.width) {
    return { side: 'right', localX: x - PANEL.rightX, localY: y - PANEL.top };
  }
  return null;
}

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height,
  };
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('pointermove', (event) => {
    handlers.onMove(canvasPoint(canvas, event));
  });
  canvas.addEventListener('pointerdown', (event) => {
    handlers.onPress(canvasPoint(canvas, event));
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ') { event.preventDefault(); handlers.onKey('pause'); return; }
    if (key === 'h') handlers.onKey('hint');
    else if (key === 'n') handlers.onKey('next');
    else if (key === 'r') handlers.onKey('restart');
    else if (key === 'm') handlers.onKey('mute');
    else if (key === 'g') handlers.onKey('gallery');
    else if (key === 'l') handlers.onKey('magnifier');
    else if (key === '+' || key === '=') handlers.onKey('zoom-in');
    else if (key === '-' || key === '_') handlers.onKey('zoom-out');
    else if (key === 'escape') handlers.onKey('pause');
    else if (/^[0-9]$/.test(key)) handlers.onKey('scene:' + (key === '0' ? 9 : Number(key) - 1));
  });
}
