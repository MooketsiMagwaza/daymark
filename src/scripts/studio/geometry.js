// Shapes, lines, and ink on a canvas: bounds, hits, connectors, and smoothing. Pure functions.
// Ink smoothing, shape recognition, lasso, and connectors come from the author's own Pathfinder Draw plugin.
//
// Kinds: `stroke` { pts: [x, y, pressure, …] }, `line` { x1, y1, x2, y2, from, to, route }, and boxes { x, y, w, h, rotate }.
export const isBox = item => !['stroke', 'line'].includes(item.kind);
export const centreOf = item => ({ x: item.x + item.w / 2, y: item.y + item.h / 2 });
const turn = (x, y, cx, cy, degrees) => { const a = degrees * Math.PI / 180; const [dx, dy] = [x - cx, y - cy]; return { x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) }; };
export const rotated = turn;

export function cornersOf(item) {
  const { x: cx, y: cy } = centreOf(item);
  return [[item.x, item.y], [item.x + item.w, item.y], [item.x + item.w, item.y + item.h], [item.x, item.y + item.h]].map(([x, y]) => item.rotate ? turn(x, y, cx, cy, item.rotate) : { x, y });
}
const around = points => { const xs = points.map(point => point.x); const ys = points.map(point => point.y); const [x, y] = [Math.min(...xs), Math.min(...ys)]; return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }; };
export function boundsOf(item) {
  if (item.kind === 'stroke') {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < item.pts.length; i += 3) { x0 = Math.min(x0, item.pts[i]); x1 = Math.max(x1, item.pts[i]); y0 = Math.min(y0, item.pts[i + 1]); y1 = Math.max(y1, item.pts[i + 1]); }
    const pad = item.width / 2;
    return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
  }
  if (item.kind === 'line') { const path = linePoints(item); return around(Array.from({ length: path.length / 2 }, (_, i) => ({ x: path[2 * i], y: path[2 * i + 1] }))); }
  return item.rotate ? around(cornersOf(item)) : { x: item.x, y: item.y, w: item.w, h: item.h };
}
export function boundsOfAll(items) {
  if (!items.length) return null;
  const boxes = items.map(boundsOf);
  const [x, y] = [Math.min(...boxes.map(box => box.x)), Math.min(...boxes.map(box => box.y))];
  return { x, y, w: Math.max(...boxes.map(box => box.x + box.w)) - x, h: Math.max(...boxes.map(box => box.y + box.h)) - y };
}
export const overlaps = (a, b) => a.x <= b.x + b.w && a.x + a.w >= b.x && a.y <= b.y + b.h && a.y + a.h >= b.y;
export const inside = (outer, inner) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h;
export const boxFrom = (ax, ay, bx, by) => ({ x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) });

export function moved(item, dx, dy) {
  if (item.kind === 'stroke') return { ...item, pts: item.pts.map((n, i) => i % 3 === 0 ? n + dx : i % 3 === 1 ? n + dy : n) };
  if (item.kind === 'line') return { ...item, x1: item.x1 + dx, y1: item.y1 + dy, x2: item.x2 + dx, y2: item.y2 + dy };
  return { ...item, x: item.x + dx, y: item.y + dy };
}
// Fits an item from one box into another. Ink keeps its look by scaling its width with its area.
export function fitted(item, from, to) {
  const [sx, sy] = [from.w ? to.w / from.w : 1, from.h ? to.h / from.h : 1];
  const [X, Y] = [x => to.x + (x - from.x) * sx, y => to.y + (y - from.y) * sy];
  if (item.kind === 'stroke') return { ...item, width: Math.max(.3, item.width * Math.sqrt(Math.abs(sx * sy))), pts: item.pts.map((n, i) => i % 3 === 0 ? X(n) : i % 3 === 1 ? Y(n) : n) };
  if (item.kind === 'line') return { ...item, x1: X(item.x1), y1: Y(item.y1), x2: X(item.x2), y2: Y(item.y2) };
  return { ...item, x: X(item.x), y: Y(item.y), w: Math.max(1, item.w * sx), h: Math.max(1, item.h * sy), ...(item.kind === 'text' && Math.abs(sy - 1) > .01 && Math.abs(sx - sy) < .01 ? { size: Math.max(6, Math.round(item.size * sy)) } : {}) };
}

/* ---------- Hits ---------- */

function nearSegment(px, py, ax, ay, bx, by) {
  const [dx, dy] = [bx - ax, by - ay];
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
const nearPath = (path, step, x, y) => { let least = path.length === step ? Math.hypot(x - path[0], y - path[1]) : Infinity; for (let i = step; i < path.length; i += step) least = Math.min(least, nearSegment(x, y, path[i - step], path[i - step + 1], path[i], path[i + 1])); return least; };
// True when a circle of radius `reach` at this point touches the item.
export function touches(item, x, y, reach = 0) {
  if (item.kind === 'stroke') return nearPath(item.pts, 3, x, y) <= reach + item.width / 2;
  if (item.kind === 'line') return nearPath(linePoints(item), 2, x, y) <= reach + item.width / 2;
  const { x: cx, y: cy } = centreOf(item);
  const point = item.rotate ? turn(x, y, cx, cy, -item.rotate) : { x, y };
  if (item.shape === 'ellipse') return Math.hypot((point.x - cx) / (item.w / 2 + reach), (point.y - cy) / (item.h / 2 + reach)) <= 1;
  if (item.shape === 'diamond') return Math.abs(point.x - cx) / (item.w / 2 + reach) + Math.abs(point.y - cy) / (item.h / 2 + reach) <= 1;
  return point.x >= item.x - reach && point.x <= item.x + item.w + reach && point.y >= item.y - reach && point.y <= item.y + item.h + reach;
}
export function insidePolygon(x, y, loop) {
  let found = false;
  for (let i = 0, j = loop.length - 2; i < loop.length; j = i, i += 2) if ((loop[i + 1] > y) !== (loop[j + 1] > y) && x < (loop[j] - loop[i]) * (y - loop[i + 1]) / (loop[j + 1] - loop[i + 1]) + loop[i]) found = !found;
  return found;
}
// Lassoed when most of it is inside the loop.
export function inLasso(item, loop) {
  if (loop.length < 6) return false;
  const points = [];
  if (item.kind === 'stroke') { const step = Math.max(3, Math.floor(item.pts.length / 180) * 3); for (let i = 0; i < item.pts.length; i += step) points.push([item.pts[i], item.pts[i + 1]]); }
  else if (item.kind === 'line') { const path = linePoints(item); for (let i = 0; i < path.length; i += 2) points.push([path[i], path[i + 1]]); }
  else { points.push(...cornersOf(item).map(({ x, y }) => [x, y])); const { x, y } = centreOf(item); points.push([x, y]); }
  return points.filter(([x, y]) => insidePolygon(x, y, loop)).length / points.length >= .6;
}

/* ---------- Connectors: lines whose ends are held by a box ---------- */

export const sides = ['top', 'right', 'bottom', 'left'];
export function sidePoint(item, side, gap = 4) {
  const { x, y } = centreOf(item);
  const point = { top: [x, item.y - gap], right: [item.x + item.w + gap, y], bottom: [x, item.y + item.h + gap], left: [item.x - gap, y] }[side];
  return item.rotate ? turn(...point, x, y, item.rotate) : { x: point[0], y: point[1] };
}
export const nearestSide = (item, x, y) => sides.map(side => { const point = sidePoint(item, side, 0); return [side, Math.hypot(point.x - x, point.y - y)]; }).sort((a, b) => a[1] - b[1])[0][0];
const across = { left: 'x', right: 'x', top: 'y', bottom: 'y' };

// The ends of a connector, worked out again from what holds them.
export function relink(line, byId) {
  const [from, to] = [byId.get(line.from), byId.get(line.to)];
  if (!from && !to) return line;
  const [a, b] = [from ? centreOf(from) : { x: line.x1, y: line.y1 }, to ? centreOf(to) : { x: line.x2, y: line.y2 }];
  const facing = (one, other) => Math.abs(other.x - one.x) >= Math.abs(other.y - one.y) ? other.x >= one.x ? 'right' : 'left' : other.y >= one.y ? 'bottom' : 'top';
  const start = from && (line.fromSide || facing(a, b));
  const end = to && (line.toSide || facing(b, a));
  const p1 = from ? sidePoint(from, start) : a;
  const p2 = to ? sidePoint(to, end) : b;
  return { ...line, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, axis: across[start || end] };
}
// Every connector follows its boxes, and lets go of one that is gone.
export function relinkAll(items) {
  const byId = new Map(items.filter(isBox).map(item => [item.id, item]));
  return items.map(item => {
    if (item.kind !== 'line' || !(item.from || item.to)) return item;
    const held = { ...item, from: byId.has(item.from) ? item.from : '', to: byId.has(item.to) ? item.to : '' };
    return relink(held, byId);
  });
}
// The path of a line as [x, y, …]: straight, with square corners, or curved.
export function linePoints({ x1, y1, x2, y2, route, axis }) {
  const sideways = (axis || (Math.abs(x2 - x1) >= Math.abs(y2 - y1) ? 'x' : 'y')) === 'x';
  if (route === 'elbow') {
    if (sideways) { const mid = (x1 + x2) / 2; return [x1, y1, mid, y1, mid, y2, x2, y2]; }
    const mid = (y1 + y2) / 2;
    return [x1, y1, x1, mid, x2, mid, x2, y2];
  }
  if (route === 'curve') {
    const [c1, c2] = sideways ? [[(x1 + x2) / 2, y1], [(x1 + x2) / 2, y2]] : [[x1, (y1 + y2) / 2], [x2, (y1 + y2) / 2]];
    return Array.from({ length: 25 }, (_, i) => { const t = i / 24; const u = 1 - t; const at = k => u ** 3 * [x1, y1][k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t ** 3 * [x2, y2][k]; return [at(0), at(1)]; }).flat();
  }
  return [x1, y1, x2, y2];
}
export function middleOf(line) {
  const path = linePoints(line);
  let left = 0;
  for (let i = 2; i < path.length; i += 2) left += Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1]);
  left /= 2;
  for (let i = 2; i < path.length; i += 2) {
    const length = Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1]);
    if (length >= left) { const t = length ? left / length : 0; return { x: path[i - 2] + (path[i] - path[i - 2]) * t, y: path[i - 1] + (path[i + 1] - path[i - 1]) * t }; }
    left -= length;
  }
  return { x: path[0], y: path[1] };
}

/* ---------- Ink ---------- */

// Draw and hold: a rough line, box, or circle becomes a clean one. Null when it looks like none of them.
export function recognise(pts) {
  const n = pts.length / 3;
  if (n < 4) return null;
  let length = 0;
  for (let i = 1; i < n; i += 1) length += Math.hypot(pts[3 * i] - pts[3 * i - 3], pts[3 * i + 1] - pts[3 * i - 2]);
  if (length < 12) return null;
  const { x, y, w, h } = boundsOf({ kind: 'stroke', pts, width: 0 });
  const [ax, ay, bx, by] = [pts[0], pts[1], pts[3 * n - 3], pts[3 * n - 2]];
  const gap = Math.hypot(bx - ax, by - ay);
  if (gap / length > .9) return { kind: 'line', x1: ax, y1: ay, x2: bx, y2: by };
  if (gap > .3 * Math.hypot(w, h) || Math.min(w, h) < 8) return null;
  const [cx, cy, size] = [x + w / 2, y + h / 2, Math.min(w, h)];
  let [box, round] = [0, 0];
  for (let i = 0; i < n; i += 1) {
    const [px, py] = [pts[3 * i], pts[3 * i + 1]];
    box += Math.min(px - x, x + w - px, py - y, y + h - py) / size / n;
    round += Math.abs(Math.hypot((px - cx) / (w / 2), (py - cy) / (h / 2)) - 1) / n;
  }
  if (box < .06 && box < round * .8) return { kind: 'shape', shape: 'rect', x, y, w, h };
  if (round < .14) return { kind: 'shape', shape: 'ellipse', x, y, w, h };
  return box < .09 ? { kind: 'shape', shape: 'rect', x, y, w, h } : null;
}
// Smooths along the stroke, not over time, so nothing lags. Going over it twice keeps the size of curves,
// and no point moves further than `most` from where the pen was.
export function smoothPath(pts, reach, most = Infinity) {
  const once = gauss(pts, reach);
  const twice = gauss(once, reach);
  const out = pts.slice();
  for (let i = 0; i < out.length; i += 3) {
    let [dx, dy] = [2 * once[i] - twice[i] - pts[i], 2 * once[i + 1] - twice[i + 1] - pts[i + 1]];
    const far = Math.hypot(dx, dy);
    if (far > most) { dx *= most / far; dy *= most / far; }
    out[i] = pts[i] + dx;
    out[i + 1] = pts[i + 1] + dy;
  }
  return out;
}
function gauss(pts, sigma) {
  const n = pts.length / 3;
  if (n < 3 || !(sigma > 0)) return pts.slice();
  const along = new Float64Array(n);
  for (let i = 1; i < n; i += 1) along[i] = along[i - 1] + Math.hypot(pts[3 * i] - pts[3 * i - 3], pts[3 * i + 1] - pts[3 * i - 2]);
  const out = pts.slice();
  for (let i = 1; i < n - 1; i += 1) {
    const reach = Math.min(2.5 * sigma, along[i], along[n - 1] - along[i]);
    if (reach <= 0) continue;
    let [sx, sy, sum] = [0, 0, 0];
    const add = j => { const d = along[i] - along[j]; const g = Math.exp(-d * d / (2 * sigma * sigma)); sx += g * pts[3 * j]; sy += g * pts[3 * j + 1]; sum += g; };
    for (let j = i; j >= 0 && along[i] - along[j] <= reach; j -= 1) add(j);
    for (let j = i + 1; j < n && along[j] - along[i] <= reach; j += 1) add(j);
    out[3 * i] = sx / sum;
    out[3 * i + 1] = sy / sum;
  }
  return out;
}
// Drops samples that add nothing, so ink stays small when it is saved.
export function thinned(pts, least = 1) {
  const out = pts.slice(0, 3);
  for (let i = 3; i < pts.length - 3; i += 3) if (Math.hypot(pts[i] - out.at(-3), pts[i + 1] - out.at(-2)) >= least) out.push(pts[i], pts[i + 1], pts[i + 2]);
  if (pts.length > 3) out.push(...pts.slice(-3));
  return out.map((n, i) => Math.round(n * (i % 3 === 2 ? 100 : 10)) / (i % 3 === 2 ? 100 : 10));
}
const widthAt = (tool, base, pressure) => { const p = Math.max(.05, Math.min(1, pressure || .5)); return tool === 'pencil' ? base * (.7 + .6 * p) : base * (.4 + 1.2 * p ** .9); };
const f = n => Math.round(n * 10) / 10;
// Through the middle of each pair of samples, with the sample as the control point: smooth, and true to the pen.
function curve(points) {
  if (points.length < 3) return `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}`;
  let path = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 1; i < points.length - 1; i += 1) path += `Q${f(points[i][0])} ${f(points[i][1])} ${f((points[i][0] + points[i + 1][0]) / 2)} ${f((points[i][1] + points[i + 1][1]) / 2)}`;
  return `${path}L${f(points.at(-1)[0])} ${f(points.at(-1)[1])}`;
}
// Even pressure is one line with a width. Changing pressure is a filled outline. `filled` says which.
export function inkPath({ pts, tool, width }) {
  const points = Array.from({ length: pts.length / 3 }, (_, i) => [pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]]);
  if (points.length === 1) return { d: `M${f(points[0][0])} ${f(points[0][1])}h.01`, filled: false };
  const even = tool === 'marker' || points.every(point => Math.abs(point[2] - points[0][2]) < .02);
  if (even) return { d: curve(points), filled: false };
  const [left, right] = [[], []];
  points.forEach(([x, y, pressure], i) => {
    const [before, after] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const long = Math.hypot(dx, dy) || 1;
    const half = widthAt(tool, width, pressure) / 2;
    left.push([x - dy / long * half, y + dx / long * half]);
    right.unshift([x + dy / long * half, y - dx / long * half]);
  });
  return { d: `${curve(left)}L${curve(right).slice(1)}Z`, filled: true };
}

/* ---------- Guides ---------- */

const lines = ({ x, y, w, h }) => ({ x: [x, x + w / 2, x + w], y: [y, y + h / 2, y + h] });
// How far to nudge a box so an edge or its middle lines up with something near it, and the lines to show.
export function guide(box, others, near) {
  const mine = lines(box);
  const best = { x: null, y: null };
  for (const other of others) {
    const theirs = lines(other);
    for (const axis of ['x', 'y']) for (const at of mine[axis]) for (const to of theirs[axis]) {
      const by = to - at;
      if (Math.abs(by) <= near && (!best[axis] || Math.abs(by) < Math.abs(best[axis].by))) best[axis] = { by, to, other };
    }
  }
  const marks = [];
  if (best.x) marks.push({ x1: best.x.to, x2: best.x.to, y1: Math.min(box.y, best.x.other.y), y2: Math.max(box.y + box.h, best.x.other.y + best.x.other.h) });
  if (best.y) marks.push({ y1: best.y.to, y2: best.y.to, x1: Math.min(box.x, best.y.other.x), x2: Math.max(box.x + box.w, best.y.other.x + best.y.other.w) });
  return { dx: best.x?.by || 0, dy: best.y?.by || 0, marks };
}
