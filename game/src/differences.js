// Mutation engine: turns a scene's detail table into the huntable difference set.
// The left picture always shows the table as written; the right picture applies each mutation.
import { difficultyById } from './config.js';

export function buildDifferences(scene, difficultyId) {
  const diff = difficultyById(difficultyId);
  return scene.details.slice(0, diff.perScene).map((d) => ({
    id: scene.id + ':' + d.id,
    detailId: d.id,
    label: d.label,
    kind: d.kind,
    type: d.mutation,
    x: d.x + (d.mutation === 'moved' ? Math.round(d.alt / 2) : 0),
    y: d.y,
    radius: d.mutation === 'resized' || d.mutation === 'extra' ? 31 : 26,
    detail: d,
  }));
}

export function mutationApplies(difference, side) {
  // 'extra' details exist only on the right; everything else mutates on the right.
  return side === 'right';
}

export function variantForDetail(detail, differences, side, subtle) {
  const hit = differences.find((d) => d.detailId === detail.id);
  const base = {
    colour: detail.colour, scale: 1, dx: 0, count: 3, pattern: 'stripes',
    text: null, hidden: false,
  };
  if (!hit) {
    if (detail.mutation === 'extra') base.hidden = side === 'left';
    return base;
  }
  if (side === 'left') {
    if (detail.mutation === 'extra') base.hidden = true;
    return base;
  }
  const v = { ...base };
  const shrink = subtle >= 2 ? 0.55 : subtle === 1 ? 0.8 : 1;
  switch (detail.mutation) {
    case 'colour': v.colour = detail.alt; break;
    case 'missing': v.hidden = true; break;
    case 'extra': v.hidden = false; break;
    case 'moved': v.dx = Math.round(detail.alt * shrink) || detail.alt; break;
    case 'resized': v.scale = 1 + (detail.alt - 1) * shrink; break;
    case 'count': v.count = detail.alt; break;
    case 'text': v.text = detail.alt; break;
    case 'pattern': v.pattern = detail.alt; break;
    default: break;
  }
  return v;
}

export function hitTestDifference(differences, foundIds, x, y, pad) {
  let best = null;
  let bestDist = Infinity;
  for (const d of differences) {
    if (foundIds.has(d.id)) continue;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.radius + pad && dist < bestDist) { best = d; bestDist = dist; }
  }
  return best;
}

export function nearestUnfound(differences, foundIds) {
  return differences.find((d) => !foundIds.has(d.id)) || null;
}

export function remainingCount(differences, foundIds) {
  return differences.filter((d) => !foundIds.has(d.id)).length;
}

export function describeDifference(difference) {
  const verbs = {
    colour: 'changed colour', missing: 'vanished', extra: 'appeared',
    moved: 'shifted place', resized: 'changed size', count: 'changed count',
    text: 'changed its writing', pattern: 'flipped its pattern',
  };
  return 'The ' + difference.label + ' ' + (verbs[difference.type] || 'changed') + '.';
}
