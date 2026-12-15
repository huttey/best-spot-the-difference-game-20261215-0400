// Scene painter: every picture is drawn with canvas shapes from the scene table.
// Both panels run the identical seeded drawing; only mutated details differ.
import { SCENE_W, SCENE_H } from './config.js';
import { variantForDetail } from './differences.js';

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function seededRandom(seed) {
  let s = seed || 1;
  return function next() {
    s = Math.imul(s ^ (s >>> 15), 2246822507);
    s = Math.imul(s ^ (s >>> 13), 3266489909);
    return ((s ^= s >>> 16) >>> 0) / 4294967296;
  };
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
}
function line(ctx, x1, y1, x2, y2, colour, width) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = colour; ctx.lineWidth = width || 2; ctx.stroke();
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, v + amt));
  return 'rgb(' + c(n >> 16) + ',' + c((n >> 8) & 255) + ',' + c(n & 255) + ')';
}

export function paintScene(ctx, ox, oy, scene, side, differences, subtle) {
  const rng = seededRandom(hashSeed(scene.id));
  ctx.save();
  ctx.translate(ox, oy);
  rr(ctx, 0, 0, SCENE_W, SCENE_H, 14); ctx.clip();
  paintSky(ctx, scene, rng);
  paintDistance(ctx, scene, rng);
  paintGround(ctx, scene, rng);
  paintMotif(ctx, scene, rng);
  paintForegroundTexture(ctx, scene, rng);
  const ordered = [...scene.details].sort((a, b) => a.y - b.y);
  for (const detail of ordered) {
    const variant = variantForDetail(detail, differences, side, subtle);
    if (!variant.hidden) drawDetail(ctx, scene, detail, variant);
  }
  paintVignette(ctx);
  ctx.restore();
  ctx.save();
  rr(ctx, ox, oy, SCENE_W, SCENE_H, 14);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

function paintSky(ctx, scene, rng) {
  const g = ctx.createLinearGradient(0, 0, 0, 360);
  g.addColorStop(0, scene.sky[0]); g.addColorStop(0.62, scene.sky[1]); g.addColorStop(1, scene.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  const night = ['harbour', 'market', 'observatory', 'festival', 'lighthouse'].includes(scene.motif);
  if (night) {
    for (let i = 0; i < 70; i++) circle(ctx, rng() * SCENE_W, rng() * 240, rng() * 1.7 + 0.5, 'rgba(255,255,255,0.8)');
    circle(ctx, 424, 58, 24, '#f7ead1'); circle(ctx, 414, 50, 21, scene.sky[0]);
  } else {
    circle(ctx, 414, 66, 30, '#fff3b0'); circle(ctx, 414, 66, 44, 'rgba(255,243,176,0.25)');
  }
  ctx.fillStyle = night ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = 30 + rng() * 420, cy = 34 + rng() * 120, s = 0.7 + rng() * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 26 * s, cy + 4, 30 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (scene.motif === 'street') {
    ctx.strokeStyle = 'rgba(220,235,255,0.55)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 90; i++) {
      const x = rng() * SCENE_W, y = rng() * SCENE_H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 14); ctx.stroke();
    }
  }
}

function paintDistance(ctx, scene, rng) {
  ctx.fillStyle = shade(scene.sky[1], -38);
  ctx.beginPath(); ctx.moveTo(0, 330);
  for (let x = 0; x <= SCENE_W; x += 54) ctx.lineTo(x, 300 + Math.sin(x * 0.02 + rng() * 2) * 26);
  ctx.lineTo(SCENE_W, 360); ctx.lineTo(0, 360); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const bx = 8 + i * 54 + rng() * 14, bh = 54 + rng() * 92;
    ctx.fillStyle = shade(scene.sky[0], 18 + rng() * 22);
    ctx.fillRect(bx, 348 - bh, 42, bh);
    ctx.fillStyle = 'rgba(255,214,106,0.85)';
    for (let wy = 348 - bh + 10; wy < 338; wy += 16)
      for (let wx = bx + 7; wx < bx + 36; wx += 13)
        if (rng() > 0.45) ctx.fillRect(wx, wy, 6, 8);
  }
}

function paintGround(ctx, scene, rng) {
  const watery = ['harbour', 'lighthouse', 'ferry', 'atoll', 'mangrove', 'tidepool'].includes(scene.motif);
  const g = ctx.createLinearGradient(0, 340, 0, SCENE_H);
  g.addColorStop(0, shade(scene.ground, 26)); g.addColorStop(1, shade(scene.ground, -30));
  ctx.fillStyle = g; ctx.fillRect(0, 344, SCENE_W, SCENE_H - 344);
  if (watery) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 34; i++) {
      const x = rng() * SCENE_W, y = 356 + rng() * 180, w = 14 + rng() * 34;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - 4, x + w, y); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,190,120,0.20)';
    ctx.fillRect(196, 348, 92, 200);
  } else {
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = 'rgba(0,0,0,' + (0.05 + rng() * 0.1) + ')';
      ctx.beginPath(); ctx.ellipse(rng() * SCENE_W, 356 + rng() * 184, 16 + rng() * 34, 4 + rng() * 7, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function paintForegroundTexture(ctx, scene, rng) {
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 22; i++) {
    const x = rng() * SCENE_W, y = 380 + rng() * 160;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8 + rng() * 22, y); ctx.stroke();
  }
}

function paintVignette(ctx) {
  const g = ctx.createRadialGradient(243, 260, 190, 243, 280, 430);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, SCENE_W, SCENE_H);
}

function palmTree(ctx, x, y, s, lean) {
  ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 20 * s, y - 70 * s, x + lean * 44 * s, y - 128 * s); ctx.stroke();
  const tx = x + lean * 44 * s, ty = y - 128 * s;
  ctx.strokeStyle = '#2e8b57'; ctx.lineWidth = 5 * s;
  for (let i = 0; i < 7; i++) {
    const a = -0.3 - i * 0.42;
    ctx.beginPath(); ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + Math.cos(a) * 52 * s, ty + Math.sin(a) * 34 * s - 16 * s, tx + Math.cos(a) * 84 * s, ty + Math.sin(a) * 58 * s + 18 * s);
    ctx.stroke();
  }
}
function bunting(ctx, x1, y1, x2, y2, colours) {
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 42, x2, y2); ctx.stroke();
  for (let i = 1; i < 10; i++) {
    const t = i / 10;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + 42) + t * t * y2;
    tri(ctx, x - 9, y, x + 9, y, x, y + 20, colours[i % colours.length]);
  }
}
function stall(ctx, x, y, w, roof, body) {
  ctx.fillStyle = body; ctx.fillRect(x, y, w, 92);
  tri(ctx, x - 10, y, x + w + 10, y, x + w / 2, y - 44, roof);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 8, y + 34, w - 16, 50);
  ctx.fillStyle = '#ffd76a';
  for (let i = 0; i < 5; i++) circle(ctx, x + 16 + i * (w - 32) / 4, y + 58, 6, '#ffd76a');
}

export function paintMotif(ctx, scene, rng) {
  const m = scene.motif;
  if (m === 'harbour' || m === 'festival') {
    ctx.fillStyle = '#4a3524'; ctx.fillRect(0, 492, SCENE_W, 56);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    for (let x = 0; x < SCENE_W; x += 42) line(ctx, x, 492, x, 548, 'rgba(0,0,0,0.35)', 3);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = '#33241a'; ctx.fillRect(26 + i * 104, 430, 12, 70); }
    bunting(ctx, 8, 120, 478, 104, ['#e64545', '#ffd166', '#2ec4b6', '#ff8fab']);
  }
  if (m === 'harbour') {
    for (const bx of [86, 286]) {
      tri(ctx, bx - 52, 424, bx + 58, 424, bx + 34, 452, '#274156');
      ctx.fillRect(bx - 52, 410, 110, 16);
      line(ctx, bx, 410, bx, 300, '#e8dcc8', 4);
      tri(ctx, bx + 4, 306, bx + 4, 404, bx + 46, 404, 'rgba(244,241,230,0.92)');
      tri(ctx, bx - 4, 316, bx - 4, 404, bx - 38, 404, 'rgba(255,209,102,0.9)');
    }
  }
  if (m === 'market') {
    stall(ctx, 26, 300, 128, '#c94f6d', '#5b3a4a');
    stall(ctx, 182, 286, 128, '#2ec4b6', '#4a3a5b');
    stall(ctx, 338, 300, 128, '#e8b13a', '#5b3a3a');
    bunting(ctx, 6, 84, 480, 70, ['#ff8fab', '#ffd166', '#7bf1a8', '#37b6ff']);
    ctx.fillStyle = '#2c2135'; ctx.fillRect(0, 470, SCENE_W, 78);
  }
  if (m === 'lighthouse') {
    ctx.fillStyle = '#3d4a57';
    ctx.beginPath(); ctx.moveTo(120, 548); ctx.lineTo(180, 420); ctx.lineTo(330, 420); ctx.lineTo(392, 548); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#e64545' : '#f4f1e6';
      const w = 74 - i * 6;
      ctx.fillRect(243 - w / 2, 392 - i * 44, w, 44);
    }
    ctx.fillStyle = '#22303f'; ctx.fillRect(206, 112, 74, 24);
    tri(ctx, 200, 112, 286, 112, 243, 74, '#22303f');
    const beam = ctx.createLinearGradient(243, 124, 486, 190);
    beam.addColorStop(0, 'rgba(255,231,150,0.55)'); beam.addColorStop(1, 'rgba(255,231,150,0)');
    ctx.fillStyle = beam; tri(ctx, 243, 116, 486, 170, 486, 226, 'rgba(255,231,150,0.20)');
    ctx.fillStyle = '#f4f1e6'; ctx.fillRect(64, 404, 104, 66);
    tri(ctx, 56, 404, 176, 404, 116, 366, '#8b3a3a');
  }
  if (m === 'garden') {
    ctx.fillStyle = '#7fb8c9'; ctx.beginPath(); ctx.ellipse(243, 500, 196, 52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f0e6d2'; ctx.fillRect(196, 258, 150, 104);
    tri(ctx, 176, 258, 366, 258, 271, 196, '#5a4a42');
    ctx.fillStyle = '#8b5e3c'; ctx.fillRect(252, 300, 40, 62);
    for (const bx of [36, 64, 420, 450]) {
      ctx.strokeStyle = '#3e7d4e'; ctx.lineWidth = 7;
      line(ctx, bx, 430, bx + (rng() * 16 - 8), 150, '#3e7d4e', 7);
      ctx.strokeStyle = '#2e8b57'; ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) line(ctx, bx, 180 + i * 36, bx + (i % 2 ? 34 : -34), 158 + i * 36, '#2e8b57', 3);
    }
    ctx.strokeStyle = '#a33b3b'; ctx.lineWidth = 9;
    line(ctx, 96, 430, 96, 330, '#a33b3b', 9); line(ctx, 150, 430, 150, 330, '#a33b3b', 9);
    line(ctx, 76, 326, 170, 326, '#a33b3b', 8); line(ctx, 86, 352, 160, 352, '#a33b3b', 6);
  }
  if (m === 'ferry') {
    ctx.fillStyle = '#eef3f6'; ctx.fillRect(56, 252, 374, 150);
    ctx.fillStyle = '#274156'; ctx.fillRect(30, 402, 426, 58);
    tri(ctx, 30, 402, 456, 402, 420, 460, '#274156');
    ctx.fillStyle = '#dbe7ee'; ctx.fillRect(120, 186, 220, 68);
    ctx.fillStyle = '#22303f'; ctx.fillRect(226, 92, 38, 98);
    ctx.strokeStyle = '#f4f1e6'; ctx.lineWidth = 4;
    line(ctx, 56, 252, 430, 252, '#f4f1e6', 4);
    for (let x = 66; x < 430; x += 30) line(ctx, x, 252, x, 286, 'rgba(244,241,230,0.8)', 3);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 7; i++) circle(ctx, 248 + i * 13, 78 - i * 7, 7 + i * 2.4, 'rgba(255,255,255,0.55)');
  }
  if (m === 'atoll') {
    ctx.fillStyle = '#f7e3ac'; ctx.beginPath(); ctx.ellipse(243, 452, 232, 84, 0, 0, Math.PI * 2); ctx.fill();
    palmTree(ctx, 104, 438, 1.15, 1); palmTree(ctx, 392, 430, 0.95, -1); palmTree(ctx, 250, 462, 0.7, 1);
    ctx.fillStyle = '#c96f4a'; ctx.fillRect(206, 372, 76, 52);
    tri(ctx, 194, 372, 294, 372, 244, 330, '#8a6d4f');
  }
  if (m === 'street') {
    for (const [bx, bw, col] of [[0, 132, '#4a5a78'], [354, 132, '#5a4a68'], [140, 92, '#3f5470'], [256, 92, '#63506b']]) {
      ctx.fillStyle = col; ctx.fillRect(bx, 150, bw, 300);
      ctx.fillStyle = 'rgba(255,214,106,0.9)';
      for (let wy = 176; wy < 420; wy += 42) for (let wx = bx + 14; wx < bx + bw - 16; wx += 34)
        if (rng() > 0.35) ctx.fillRect(wx, wy, 18, 24);
    }
    ctx.fillStyle = '#39445a'; ctx.fillRect(0, 450, SCENE_W, 98);
    ctx.fillStyle = 'rgba(244,241,230,0.85)';
    for (let i = 0; i < 5; i++) ctx.fillRect(56 + i * 86, 492, 48, 12);
    ctx.fillStyle = 'rgba(160,200,240,0.35)';
    ctx.beginPath(); ctx.ellipse(160, 522, 92, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(360, 532, 76, 13, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (m === 'observatory') {
    ctx.fillStyle = '#2c3550'; ctx.fillRect(126, 356, 234, 128);
    ctx.beginPath(); ctx.arc(243, 356, 118, Math.PI, 0); ctx.fillStyle = '#46557e'; ctx.fill();
    ctx.fillStyle = '#0b1035'; ctx.fillRect(276, 238, 30, 118);
    line(ctx, 291, 300, 368, 206, '#c9a86a', 17);
    line(ctx, 291, 300, 368, 206, '#8a6d4f', 7);
    ctx.strokeStyle = '#8d99ae'; ctx.lineWidth = 3;
    for (let x = 20; x < 480; x += 42) line(ctx, x, 484, x, 440, '#8d99ae', 3);
    line(ctx, 8, 458, 478, 458, '#8d99ae', 3);
  }
  if (m === 'mangrove') {
    for (const tx of [70, 180, 300, 414]) {
      ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 10;
      line(ctx, tx, 470, tx + 8, 300, '#5a4632', 10);
      for (let i = 0; i < 5; i++) line(ctx, tx, 470, tx - 42 + i * 21, 524, '#5a4632', 5);
      circle(ctx, tx, 262, 58, 'rgba(46,125,78,0.92)');
      circle(ctx, tx - 38, 292, 40, 'rgba(62,150,94,0.92)');
      circle(ctx, tx + 40, 292, 42, 'rgba(38,110,70,0.92)');
    }
    ctx.fillStyle = '#8a6d4f'; ctx.fillRect(0, 428, SCENE_W, 26);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    for (let x = 0; x < SCENE_W; x += 34) line(ctx, x, 428, x, 454, 'rgba(0,0,0,0.35)', 3);
  }
  if (m === 'warehouse') {
    ctx.fillStyle = '#5d4230'; ctx.fillRect(24, 150, 438, 330);
    for (const sx of [48, 196, 344]) {
      ctx.fillStyle = '#3d2b1e'; ctx.fillRect(sx, 196, 104, 252);
      for (let shelf = 0; shelf < 4; shelf++) {
        ctx.fillStyle = '#8a6d4f'; ctx.fillRect(sx, 244 + shelf * 58, 104, 8);
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = ['#c96f4a', '#e8b13a', '#7a9e43', '#a33b3b'][(i + shelf) % 4];
          ctx.fillRect(sx + 8 + i * 25, 218 + shelf * 58, 19, 26);
        }
      }
    }
    ctx.strokeStyle = '#2c1e14'; ctx.lineWidth = 12;
    line(ctx, 0, 150, SCENE_W, 150, '#2c1e14', 12);
    line(ctx, 80, 150, 180, 96, '#2c1e14', 9); line(ctx, 406, 150, 306, 96, '#2c1e14', 9);
  }
  if (m === 'tidepool') {
    for (let i = 0; i < 11; i++) {
      const x = 30 + rng() * 426, y = 360 + rng() * 160;
      ctx.fillStyle = shade('#6b7a8a', Math.round(rng() * 36 - 18));
      ctx.beginPath(); ctx.ellipse(x, y, 42 + rng() * 46, 20 + rng() * 18, rng() * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    for (const [x, y, rx] of [[150, 462, 104], [350, 492, 92], [255, 412, 72]]) {
      ctx.fillStyle = '#4fb3c9'; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(x, y, rx * 0.72, rx * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (m === 'festival') {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
    circle(ctx, 150, 196, 104, null); ctx.stroke();
    circle(ctx, 150, 196, 66, null); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      line(ctx, 150, 196, 150 + Math.cos(a) * 104, 196 + Math.sin(a) * 104, 'rgba(255,209,102,0.8)', 3);
      circle(ctx, 150 + Math.cos(a) * 104, 196 + Math.sin(a) * 104, 11, ['#ff8fab', '#7bf1a8', '#37b6ff', '#ffd166'][i % 4]);
    }
    line(ctx, 150, 196, 96, 430, '#8d99ae', 7); line(ctx, 150, 196, 204, 430, '#8d99ae', 7);
    stall(ctx, 306, 356, 140, '#7b2d8b', '#3a2b5b');
    bunting(ctx, 250, 90, 482, 150, ['#ffd166', '#ff8fab', '#7bf1a8', '#37b6ff']);
  }
}

function patternFill(ctx, x, y, w, h, colour, pattern) {
  ctx.save();
  rr(ctx, x, y, w, h, 5); ctx.clip();
  ctx.fillStyle = colour; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  if (pattern === 'dots') {
    for (let dy = y + 6; dy < y + h; dy += 12)
      for (let dx = x + 6; dx < x + w; dx += 12) circle(ctx, dx, dy, 3.2, 'rgba(255,255,255,0.92)');
  } else {
    for (let dx = x + 4; dx < x + w; dx += 14) ctx.fillRect(dx, y, 6, h);
  }
  ctx.restore();
  rr(ctx, x, y, w, h, 5); ctx.strokeStyle = 'rgba(20,24,40,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function countCluster(ctx, count, drawOne) {
  const offsets = [[-20, 6], [0, -8], [20, 6], [-11, 16], [12, 16], [0, 22]];
  for (let i = 0; i < Math.min(count, 6); i++) drawOne(offsets[i][0], offsets[i][1], i);
}

export function drawDetail(ctx, scene, detail, v) {
  const x = detail.x + v.dx, y = detail.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(v.scale, v.scale);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const c = v.colour, dark = 'rgba(20,24,40,0.6)';
  switch (detail.kind) {
    case 'lantern':
      line(ctx, 0, -34, 0, -18, dark, 2.5);
      ctx.beginPath(); ctx.ellipse(0, 2, 19, 23, 0, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      for (const dx of [-11, 0, 11]) { ctx.beginPath(); ctx.ellipse(dx * 0.4, 2, Math.abs(dx) + 4, 22, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#ffd76a'; ctx.fillRect(-8, -22, 16, 6); ctx.fillRect(-8, 22, 16, 6);
      line(ctx, 0, 28, 0, 40, '#ffd76a', 3);
      break;
    case 'flag':
      line(ctx, -16, 26, -16, -30, '#e8dcc8', 4);
      patternFill(ctx, -16, -30, 46, 28, c, v.pattern);
      break;
    case 'bird':
      countCluster(ctx, detail.mutation === 'count' ? v.count : 1, (dx, dy) => {
        ctx.save(); ctx.translate(dx, dy);
        ctx.beginPath(); ctx.ellipse(0, 0, 17, 10, -0.2, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
        ctx.strokeStyle = dark; ctx.lineWidth = 1.6; ctx.stroke();
        circle(ctx, 15, -8, 7, c);
        tri(ctx, 21, -9, 32, -5, 21, -3, '#f2782c');
        circle(ctx, 17, -9, 1.8, '#14202e');
        ctx.beginPath(); ctx.ellipse(-3, -3, 11, 5.5, -0.5, 0, Math.PI * 2); ctx.fillStyle = shade(c.startsWith('#') ? c : '#cccccc', -34); ctx.fill();
        tri(ctx, -16, 0, -30, -7, -27, 5, shade(c.startsWith('#') ? c : '#cccccc', -20));
        ctx.restore();
      });
      break;
    case 'boat':
      tri(ctx, -34, 8, 36, 8, 22, 26, c);
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = shade(c, -30); ctx.fillRect(-34, -2, 70, 11);
      line(ctx, 0, -2, 0, -36, '#e8dcc8', 3.5);
      tri(ctx, 3, -34, 3, -4, 27, -4, '#f4f1e6');
      tri(ctx, -3, -28, -3, -4, -22, -4, '#ffd166');
      break;
    case 'window':
      countCluster(ctx, detail.mutation === 'count' ? v.count : 1, (dx, dy) => {
        ctx.fillStyle = '#3a2b20'; ctx.fillRect(dx - 15, dy - 19, 30, 38);
        ctx.fillStyle = c; ctx.fillRect(dx - 11, dy - 15, 22, 30);
        line(ctx, dx, dy - 15, dx, dy + 15, '#3a2b20', 3);
        line(ctx, dx - 11, dy, dx + 11, dy, '#3a2b20', 3);
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(dx - 8, dy - 12, 6, 12);
      });
      break;
    case 'sign': {
      const text = v.text || scene.sign;
      line(ctx, 0, 16, 0, 38, '#5a4632', 5);
      rr(ctx, -42, -20, 84, 38, 7); ctx.fillStyle = '#22303f'; ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = c; ctx.font = 'bold ' + (text.length > 8 ? 12.5 : 15) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 0);
      break;
    }
    case 'clock': {
      const text = v.text || '3:15';
      circle(ctx, 0, 0, 24, c);
      ctx.strokeStyle = '#22303f'; ctx.lineWidth = 4; ctx.stroke();
      const [hh, mm] = text.split(':').map(Number);
      const ha = ((hh % 12) + mm / 60) * Math.PI / 6 - Math.PI / 2;
      const ma = mm * Math.PI / 30 - Math.PI / 2;
      line(ctx, 0, 0, Math.cos(ha) * 12, Math.sin(ha) * 12, '#22303f', 4);
      line(ctx, 0, 0, Math.cos(ma) * 18, Math.sin(ma) * 18, '#e64545', 3);
      circle(ctx, 0, 0, 3, '#22303f');
      break;
    }
    case 'buoy':
      circle(ctx, 0, 4, 19, c); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#f4f1e6'; ctx.fillRect(-19, -3, 38, 11);
      tri(ctx, -8, -13, 8, -13, 0, -30, c);
      circle(ctx, 0, -32, 4.5, '#ffd76a');
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.ellipse(0, 25, 27, 6, 0, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'rings':
      countCluster(ctx, v.count, (dx, dy) => {
        ctx.beginPath(); ctx.ellipse(dx, dy, 15, 7, 0, 0, Math.PI * 2);
        ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(dx, dy, 8, 3.6, 0, 0, Math.PI * 2);
        ctx.strokeStyle = shade(c, -36); ctx.lineWidth = 3; ctx.stroke();
      });
      break;
    case 'fish':
      countCluster(ctx, detail.mutation === 'count' ? v.count : 1, (dx, dy, i) => {
        ctx.save(); ctx.translate(dx, dy); ctx.rotate(i % 2 ? 0.25 : -0.2);
        ctx.beginPath(); ctx.ellipse(0, 0, 19, 9, 0, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
        ctx.strokeStyle = dark; ctx.lineWidth = 1.6; ctx.stroke();
        tri(ctx, -17, 0, -30, -10, -30, 10, shade(c, -28));
        circle(ctx, 11, -2, 2.4, '#14202e');
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath(); ctx.arc(4, 0, 8, -1, 1); ctx.stroke();
        ctx.restore();
      });
      break;
    case 'anchor':
      ctx.strokeStyle = c; ctx.lineWidth = 6;
      circle(ctx, 0, -24, 8, null); ctx.stroke();
      line(ctx, 0, -16, 0, 24, c, 6);
      line(ctx, -17, -6, 17, -6, c, 5);
      ctx.beginPath(); ctx.arc(0, 6, 21, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();
      tri(ctx, -23, 12, -13, 10, -19, 24, c);
      tri(ctx, 23, 12, 13, 10, 19, 24, c);
      break;
    case 'awning':
      patternFill(ctx, -36, -16, 72, 30, c, v.pattern);
      ctx.fillStyle = c;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-30 + i * 12, 14, 6, 0, Math.PI); ctx.fill(); }
      line(ctx, -32, 16, -32, 34, dark, 3); line(ctx, 32, 16, 32, 34, dark, 3);
      break;
    case 'crate':
      countCluster(ctx, v.count, (dx, dy) => {
        ctx.fillStyle = c; ctx.fillRect(dx - 17, dy - 14, 34, 28);
        ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.strokeRect(dx - 17, dy - 14, 34, 28);
        line(ctx, dx - 17, dy - 14, dx + 17, dy + 14, 'rgba(0,0,0,0.35)', 2.5);
        line(ctx, dx + 17, dy - 14, dx - 17, dy + 14, 'rgba(0,0,0,0.35)', 2.5);
      });
      break;
    case 'umbrella':
      ctx.beginPath(); ctx.arc(0, 6, 36, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      if (v.pattern === 'dots') {
        for (const [dx, dy] of [[-22, -8], [-7, -18], [9, -16], [23, -6], [0, -4]]) circle(ctx, dx, dy, 4, 'rgba(255,255,255,0.92)');
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
        for (const dx of [-22, -8, 8, 22]) { ctx.beginPath(); ctx.moveTo(dx, 6); ctx.quadraticCurveTo(dx * 0.6, -18, 0, -30); ctx.stroke(); }
      }
      line(ctx, 0, -30, 0, -38, dark, 3);
      line(ctx, 0, 6, 0, 34, '#5a4632', 4);
      ctx.beginPath(); ctx.arc(6, 34, 6, Math.PI, 0, true); ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 4; ctx.stroke();
      break;
    case 'bottle':
      countCluster(ctx, detail.mutation === 'count' ? v.count : 1, (dx, dy) => {
        ctx.fillStyle = c;
        rr(ctx, dx - 9, dy - 8, 18, 30, 5); ctx.fill();
        ctx.fillRect(dx - 4, dy - 24, 8, 17);
        ctx.fillStyle = '#c9a86a'; ctx.fillRect(dx - 5, dy - 29, 10, 6);
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(dx - 6, dy - 4, 4, 20);
        ctx.strokeStyle = dark; ctx.lineWidth = 1.6; rr(ctx, dx - 9, dy - 8, 18, 30, 5); ctx.stroke();
      });
      break;
    case 'star':
      countCluster(ctx, detail.mutation === 'count' ? v.count : 1, (dx, dy) => {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 10 : 23;
          const px = dx + Math.cos(a) * r, py = dy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fillStyle = c; ctx.fill();
        ctx.strokeStyle = dark; ctx.lineWidth = 1.8; ctx.stroke();
        circle(ctx, dx, dy, 4, 'rgba(255,255,255,0.75)');
      });
      break;
    case 'cat':
      ctx.beginPath(); ctx.ellipse(0, 12, 24, 15, 0, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
      circle(ctx, 16, -4, 14, c);
      tri(ctx, 6, -14, 10, -28, 16, -15, c);
      tri(ctx, 18, -15, 26, -27, 28, -11, c);
      circle(ctx, 12, -5, 2, '#14202e'); circle(ctx, 21, -5, 2, '#14202e');
      tri(ctx, 16, 0, 19, 0, 17.5, 3, '#e64545');
      ctx.strokeStyle = c; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-22, 10); ctx.quadraticCurveTo(-40, 2, -34, -18); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3;
      for (const dx of [-12, -2, 8]) line(ctx, dx, 2, dx, 20, 'rgba(0,0,0,0.3)', 3);
      break;
    case 'balloon':
      for (const [dx, dy, col] of [[-18, -8, c], [2, -20, shade(c, 36)], [20, -6, shade(c, -28)]]) {
        ctx.beginPath(); ctx.ellipse(dx, dy, 16, 20, 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
        ctx.strokeStyle = dark; ctx.lineWidth = 1.6; ctx.stroke();
        circle(ctx, dx - 6, dy - 8, 4.5, 'rgba(255,255,255,0.65)');
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(dx, dy + 20); ctx.quadraticCurveTo(dx + 5, dy + 34, 0, 42); ctx.stroke();
      }
      break;
    case 'candle':
      countCluster(ctx, 1, () => {
        rr(ctx, -13, -6, 26, 34, 6); ctx.fillStyle = 'rgba(255,214,106,0.35)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#f4f1e6'; ctx.fillRect(-7, 6, 14, 20);
        ctx.beginPath(); ctx.ellipse(0, -4, 6, 11, 0, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
        ctx.beginPath(); ctx.ellipse(0, -2, 3, 6, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff3b0'; ctx.fill();
      });
      break;
    case 'kite':
      tri(ctx, 0, -30, 22, -2, 0, 30, c);
      tri(ctx, 0, -30, -22, -2, 0, 30, shade(c, 34));
      ctx.strokeStyle = dark; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(22, -2); ctx.lineTo(0, 30); ctx.lineTo(-22, -2); ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 30); ctx.quadraticCurveTo(14, 44, 2, 58); ctx.stroke();
      for (const [dx, dy] of [[7, 40], [6, 50]]) tri(ctx, dx - 6, dy, dx + 6, dy, dx, dy + 8, '#ffd166');
      break;
    case 'lamp':
      circle(ctx, 0, 0, 30, 'rgba(255,214,106,0.30)');
      line(ctx, 0, 34, 0, 12, '#22303f', 5);
      tri(ctx, -18, -12, 18, -12, 0, -30, '#22303f');
      rr(ctx, -13, -12, 26, 26, 5); ctx.fillStyle = c; ctx.fill();
      ctx.strokeStyle = '#22303f'; ctx.lineWidth = 2.5; ctx.stroke();
      circle(ctx, 0, 1, 6, '#fff7d6');
      break;
    case 'lifering':
      circle(ctx, 0, 0, 25, '#f4f1e6');
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = c;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + 0.4;
        ctx.save(); ctx.rotate(a); ctx.fillRect(10, -9, 15, 18); ctx.restore();
      }
      if (v.pattern === 'dots') for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        circle(ctx, Math.cos(a) * 18, Math.sin(a) * 18, 3.4, '#22303f');
      }
      circle(ctx, 0, 0, 11, 'rgba(0,0,0,0.18)');
      break;
    case 'shell':
      ctx.beginPath(); ctx.arc(0, 12, 24, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = shade(c, -42); ctx.lineWidth = 2.5;
      for (let i = -3; i <= 3; i++) line(ctx, 0, 12, i * 7, 12 - Math.sqrt(Math.max(0, 576 - i * i * 49)), shade(c, -42), 2.5);
      ctx.fillStyle = shade(c, -24); ctx.fillRect(-24, 10, 48, 7);
      break;
    case 'telescope':
      ctx.save(); ctx.rotate(-0.62);
      rr(ctx, -38, -10, 76, 20, 8); ctx.fillStyle = c; ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = shade(c, -34); ctx.fillRect(24, -12, 14, 24); ctx.fillRect(-46, -7, 10, 14);
      ctx.fillStyle = '#bfe3ea'; ctx.fillRect(34, -9, 5, 18);
      ctx.restore();
      line(ctx, 0, 8, -18, 38, '#5a4632', 5);
      line(ctx, 0, 8, 18, 38, '#5a4632', 5);
      line(ctx, 0, 8, 0, 38, '#5a4632', 4);
      break;
    case 'flower':
      countCluster(ctx, v.count, (dx, dy) => {
        line(ctx, dx, dy + 8, dx, dy + 24, '#2e8b57', 3.5);
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3;
          circle(ctx, dx + Math.cos(a) * 10, dy + Math.sin(a) * 10, 8, c);
        }
        circle(ctx, dx, dy, 6, '#ffd166');
      });
      break;
    case 'bell':
      ctx.beginPath(); ctx.arc(0, 4, 20, Math.PI, 0); ctx.lineTo(24, 20); ctx.lineTo(-24, 20); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      circle(ctx, 0, -20, 5, shade(c, -30));
      circle(ctx, 0, 26, 6, shade(c, -30));
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-13, -8, 6, 22);
      break;
    case 'mushroom':
      countCluster(ctx, detail.mutation === 'count' ? v.count : 1, (dx, dy) => {
        ctx.fillStyle = '#f4ead8'; ctx.fillRect(dx - 6, dy, 12, 20);
        ctx.beginPath(); ctx.arc(dx, dy + 2, 20, Math.PI, 0); ctx.closePath();
        ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 1.8; ctx.stroke();
        for (const [ox, oy] of [[-10, -8], [2, -14], [11, -5]]) circle(ctx, dx + ox, dy + oy, 3.4, '#ffffff');
      });
      break;
    case 'chair':
      ctx.fillStyle = c;
      ctx.save(); ctx.rotate(-0.28); ctx.fillRect(-22, -24, 12, 44); ctx.restore();
      ctx.fillRect(-14, 8, 42, 10);
      line(ctx, -8, 18, -14, 36, '#5a4632', 4); line(ctx, 22, 18, 28, 36, '#5a4632', 4);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) line(ctx, -20 + i * 2, -14 + i * 12, -8 + i * 2, -18 + i * 12, 'rgba(255,255,255,0.8)', 3);
      break;
    case 'funnel':
      ctx.fillStyle = c; ctx.fillRect(-17, -32, 34, 58);
      ctx.fillStyle = '#22303f'; ctx.fillRect(-17, -32, 34, 12);
      ctx.fillStyle = '#f4f1e6'; ctx.fillRect(-17, -6, 34, 9);
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.strokeRect(-17, -32, 34, 58);
      break;
    case 'coconut':
      countCluster(ctx, v.count, (dx, dy) => {
        circle(ctx, dx, dy, 12, c);
        ctx.strokeStyle = dark; ctx.lineWidth = 1.8; ctx.stroke();
        circle(ctx, dx - 4, dy - 3, 2, 'rgba(0,0,0,0.55)');
        circle(ctx, dx + 4, dy - 3, 2, 'rgba(0,0,0,0.55)');
        circle(ctx, dx, dy + 4, 2, 'rgba(0,0,0,0.55)');
      });
      break;
    case 'coral':
      ctx.strokeStyle = c; ctx.lineWidth = 8;
      for (const [dx, h] of [[-20, 30], [-7, 44], [7, 38], [20, 26]]) {
        ctx.beginPath(); ctx.moveTo(dx, 24); ctx.quadraticCurveTo(dx - 6, 24 - h * 0.6, dx, 24 - h); ctx.stroke();
        circle(ctx, dx, 24 - h, 6, shade(c, 30));
      }
      ctx.fillStyle = shade(c, -30); ctx.fillRect(-28, 20, 56, 10);
      break;
    case 'turtle':
      ctx.beginPath(); ctx.ellipse(0, 2, 30, 19, 0, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, 19, 12, 0, 0, Math.PI * 2); ctx.fillStyle = shade(c, 34); ctx.fill();
      circle(ctx, 34, -4, 9, shade(c, 20));
      circle(ctx, 37, -6, 1.8, '#14202e');
      for (const [dx, dy] of [[-20, 16], [18, 16]]) {
        ctx.beginPath(); ctx.ellipse(dx, dy, 11, 6, dx < 0 ? 0.6 : -0.6, 0, Math.PI * 2); ctx.fillStyle = shade(c, 16); ctx.fill();
      }
      break;
    case 'wheel':
      countCluster(ctx, detail.mutation === 'count' && v.count > 3 ? 1 : (detail.mutation === 'count' ? v.count : 1), (dx, dy) => {
        circle(ctx, dx, dy, 21, null);
        ctx.strokeStyle = c; ctx.lineWidth = 4.5; ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3;
          line(ctx, dx, dy, dx + Math.cos(a) * 21, dy + Math.sin(a) * 21, c, 3);
        }
        circle(ctx, dx, dy, 5, '#22303f');
      });
      if (detail.mutation === 'count' && v.count > 3) {
        ctx.fillStyle = '#ffd166'; ctx.font = 'bold 17px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.fillText('×' + v.count, 30, -24);
      }
      break;
    case 'boots':
      for (const dx of [-14, 14]) {
        ctx.fillStyle = c;
        ctx.fillRect(dx - 9, -24, 18, 38);
        ctx.fillRect(dx - 9, 8, 30, 13);
        ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.strokeRect(dx - 9, -24, 18, 38);
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(dx - 5, -20, 5, 30);
      }
      break;
    case 'moon':
      circle(ctx, 0, 0, 25, c);
      circle(ctx, 11, -7, 21, '#2b2d6e');
      if (v.pattern === 'dots') for (const [dx, dy] of [[-12, -10], [-16, 6], [-6, 14]]) circle(ctx, dx, dy, 3.6, '#c9b896');
      break;
    case 'crab':
      ctx.beginPath(); ctx.ellipse(0, 4, 24, 15, 0, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      circle(ctx, -30, -12, 11, c); circle(ctx, 30, -12, 11, c);
      ctx.fillStyle = '#ffffff';
      tri(ctx, -38, -20, -26, -14, -38, -6, '#ffffff');
      tri(ctx, 38, -20, 26, -14, 38, -6, '#ffffff');
      circle(ctx, -8, -12, 4, '#ffffff'); circle(ctx, 8, -12, 4, '#ffffff');
      circle(ctx, -8, -12, 2, '#14202e'); circle(ctx, 8, -12, 2, '#14202e');
      ctx.strokeStyle = c; ctx.lineWidth = 4;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++)
        line(ctx, s * 20, 10 + i * 4, s * 36, 20 + i * 6, c, 4);
      break;
    case 'barrel':
      rr(ctx, -24, -30, 48, 62, 12); ctx.fillStyle = c; ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#3d2b1e'; ctx.lineWidth = 5;
      for (const dy of [-18, 2, 22]) { ctx.beginPath(); ctx.moveTo(-24, dy); ctx.quadraticCurveTo(0, dy + 7, 24, dy); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2.5;
      for (const dx of [-12, 0, 12]) line(ctx, dx, -28, dx, 30, 'rgba(0,0,0,0.3)', 2.5);
      break;
    case 'bucket':
      tri(ctx, -20, -14, 20, -14, 15, 26, c);
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = shade(c, -28); ctx.fillRect(-22, -20, 44, 9);
      line(ctx, 14, 18, 34, -18, '#e64545', 5);
      tri(ctx, 34, -18, 24, -30, 44, -30, '#e64545');
      break;
    case 'horse':
      ctx.beginPath(); ctx.ellipse(0, 2, 30, 16, 0, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); ctx.translate(26, -14); ctx.rotate(0.5);
      rr(ctx, -8, -22, 17, 34, 7); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
      ctx.restore();
      circle(ctx, 40, -30, 10, c);
      tri(ctx, 34, -38, 38, -50, 43, -38, c);
      circle(ctx, 43, -31, 2, '#14202e');
      ctx.strokeStyle = '#e64545'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(22, -34); ctx.quadraticCurveTo(12, -14, 18, 2); ctx.stroke();
      ctx.fillStyle = '#4361ee'; ctx.fillRect(-14, -14, 28, 16);
      ctx.strokeStyle = c; ctx.lineWidth = 7;
      for (const dx of [-20, -8, 14, 24]) line(ctx, dx, 14, dx + (dx < 0 ? -5 : 5), 36, c, 7);
      line(ctx, 0, -26, 0, -44, '#c9a86a', 5);
      break;
    case 'firework':
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        line(ctx, Math.cos(a) * 8, Math.sin(a) * 8, Math.cos(a) * 34, Math.sin(a) * 34, i % 2 ? c : '#ffd166', 3.5);
        circle(ctx, Math.cos(a) * 38, Math.sin(a) * 38, 3.6, i % 2 ? '#ffd166' : c);
      }
      circle(ctx, 0, 0, 5, '#ffffff');
      break;
    default:
      circle(ctx, 0, 0, 18, c);
      break;
  }
  ctx.restore();
}
