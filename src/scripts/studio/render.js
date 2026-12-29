// Draws a canvas as SVG. The same markup is on the screen, in thumbnails, and in every export.
import { icon, safe } from '../core.js';
import { resolveRef } from '../data/workspace.js';
import { recordFace } from '../records.js';
import { boundsOf, boundsOfAll, inkPath, linePoints, middleOf } from './geometry.js';
import { frameOf } from './model.js';

const n = value => Math.round(value * 100) / 100;
export const paintOf = value => value ? value.startsWith('#') ? value : `var(--paint-${value})` : 'none';
const dashOf = (dash, width) => dash === 'dashed' ? `stroke-dasharray="${n(Math.max(6, width * 3.2))} ${n(Math.max(5, width * 2.6))}"` : dash === 'dotted' ? `stroke-dasharray="0 ${n(Math.max(5, width * 2.6))}" stroke-linecap="round"` : '';

/* ---------- Text. Measured with the page's own font where there is a page, and by a table where there is not. ---------- */

let pen;
const known = new Map();
function wide(word, size, weight) {
  if (pen === undefined) { try { pen = globalThis.document?.createElement('canvas').getContext('2d') || null; } catch { pen = null; } }
  if (!pen) return [...word].reduce((sum, letter) => sum + (/[ilj.,'|!: ]/.test(letter) ? .28 : /[mwMW@]/.test(letter) ? .86 : /[A-Z]/.test(letter) ? .66 : .54), 0) * size;
  const key = `${weight}|${word}`;
  if (!known.has(key)) { if (known.size > 8000) known.clear(); pen.font = `${weight} 100px "Figtree Daymark", Figtree, system-ui, sans-serif`; known.set(key, pen.measureText(word).width / 100); }
  return known.get(key) * size;
}
export const forgetMeasures = () => known.clear();
export function wrapText(text, width, size, weight = 500) {
  const lines = [];
  for (const paragraph of String(text).split('\n')) {
    let line = '';
    for (let word of paragraph.split(/(?<=\s)/)) {
      if (line && wide((line + word).trimEnd(), size, weight) > width) { lines.push(line.trimEnd()); line = ''; }
      // A word longer than its box is cut rather than hanging out of it.
      while (word.length > 1 && wide(word.trimEnd(), size, weight) > width) { let cut = word.length - 1; while (cut > 1 && wide(word.slice(0, cut), size, weight) > width) cut -= 1; lines.push(word.slice(0, cut)); word = word.slice(cut); }
      line += word;
    }
    lines.push(line.trimEnd());
  }
  return lines;
}
export const leading = 1.26;
export const textHeight = (text, width, size, weight) => Math.ceil(wrapText(text, width, size, weight).length * size * leading);
export const textWidth = (text, size, weight = 500) => Math.ceil(Math.max(...String(text || ' ').split('\n').map(line => wide(line, size, weight)))) + 2;
function words(item, box, { middle = false } = {}) {
  if (!item.text) return '';
  const lines = wrapText(item.text, box.w, item.size, item.weight);
  const tall = item.size * leading;
  const top = box.y + (middle ? Math.max(0, (box.h - lines.length * tall) / 2) : 0) + tall / 2;
  const [x, anchor] = item.align === 'center' ? [box.x + box.w / 2, 'middle'] : item.align === 'right' ? [box.x + box.w, 'end'] : [box.x, 'start'];
  return `<text font-size="${n(item.size)}" font-weight="${item.weight}" text-anchor="${anchor}" fill="${paintOf(item.color)}">${lines.map((line, i) => `<tspan x="${n(x)}" y="${n(top + i * tall)}" dy=".35em">${safe(line)}</tspan>`).join('')}</text>`;
}

/* ---------- Things ---------- */

function outline({ shape, x, y, w, h, radius }) {
  const [r, b, cx, cy] = [x + w, y + h, x + w / 2, y + h / 2];
  const path = d => `<path d="${d}"`;
  const poly = points => path(`M${points.map(point => point.map(n).join(' ')).join('L')}Z`);
  if (shape === 'ellipse') return `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(w / 2)}" ry="${n(h / 2)}"`;
  if (shape === 'diamond') return poly([[cx, y], [r, cy], [cx, b], [x, cy]]);
  if (shape === 'triangle') return poly([[cx, y], [r, b], [x, b]]);
  if (shape === 'input') { const s = Math.min(w * .2, h * .5); return poly([[x + s, y], [r, y], [r - s, b], [x, b]]); }
  if (shape === 'arrow') { const [head, wing] = [Math.min(w * .42, h), h * .24]; return poly([[x, y + wing], [r - head, y + wing], [r - head, y], [r, cy], [r - head, b], [r - head, b - wing], [x, b - wing]]); }
  if (shape === 'star') return poly(Array.from({ length: 10 }, (_, i) => { const [a, k] = [-Math.PI / 2 + i * Math.PI / 5, i % 2 ? .42 : 1]; return [cx + Math.cos(a) * w / 2 * k, cy + Math.sin(a) * h / 2 * k]; }));
  if (shape === 'database') { const e = Math.min(h * .16, 24); return path(`M${n(x)} ${n(y + e)}A${n(w / 2)} ${n(e)} 0 0 1 ${n(r)} ${n(y + e)}V${n(b - e)}A${n(w / 2)} ${n(e)} 0 0 1 ${n(x)} ${n(b - e)}ZM${n(x)} ${n(y + e)}A${n(w / 2)} ${n(e)} 0 0 0 ${n(r)} ${n(y + e)}`); }
  if (shape === 'bubble') { const [t, c] = [Math.min(18, h * .22), Math.min(radius || 12, w / 2, h / 3)]; const f = b - t; return path(`M${n(x + c)} ${n(y)}H${n(r - c)}Q${n(r)} ${n(y)} ${n(r)} ${n(y + c)}V${n(f - c)}Q${n(r)} ${n(f)} ${n(r - c)} ${n(f)}H${n(x + w * .36)}L${n(x + w * .16)} ${n(b)}L${n(x + w * .2)} ${n(f)}H${n(x + c)}Q${n(x)} ${n(f)} ${n(x)} ${n(f - c)}V${n(y + c)}Q${n(x)} ${n(y)} ${n(x + c)} ${n(y)}Z`); }
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(Math.min(radius || 0, w / 2, h / 2))}"`;
}
// Where words go inside a shape: a diamond has less room than a box.
export function textBox(item) {
  const { x, y, w, h, shape, kind } = item;
  if (kind === 'text') return { x, y, w, h };
  if (kind === 'sticky') return { x: x + 16, y: y + 16, w: Math.max(8, w - 32), h: Math.max(8, h - 32) };
  const [px, py] = shape === 'diamond' ? [w * .24, h * .24] : shape === 'triangle' ? [w * .25, h * .1] : shape === 'ellipse' ? [w * .14, h * .14] : shape === 'input' ? [w * .16, 6] : shape === 'star' ? [w * .28, h * .3] : [Math.min(14, w * .1), Math.min(6, h * .1)];
  const under = shape === 'triangle' ? h * .34 : 0;
  return { x: x + px, y: y + py + under, w: Math.max(4, w - 2 * px), h: Math.max(4, h - 2 * py - under - (shape === 'bubble' ? Math.min(18, h * .22) : 0)) };
}

function arrowHead(path, at, stroke, width) {
  const [tip, from] = at === 'end' ? [path.slice(-2), path.slice(-4, -2)] : [path.slice(0, 2), path.slice(2, 4)];
  const angle = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
  const long = 7 + width * 2.4;
  const wing = turn => `${n(tip[0] - long * Math.cos(angle + turn))} ${n(tip[1] - long * Math.sin(angle + turn))}`;
  return `<path d="M${wing(.46)}L${n(tip[0])} ${n(tip[1])}L${wing(-.46)}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
// Square corners, softened a little.
function linePath(item) {
  const path = linePoints(item);
  if (item.route !== 'elbow') return `M${Array.from({ length: path.length / 2 }, (_, i) => `${n(path[2 * i])} ${n(path[2 * i + 1])}`).join('L')}`;
  let d = `M${n(path[0])} ${n(path[1])}`;
  for (let i = 2; i < path.length - 2; i += 2) {
    const [px, py, x, y, qx, qy] = path.slice(i - 2, i + 4);
    const [a, b] = [Math.hypot(x - px, y - py), Math.hypot(qx - x, qy - y)];
    const r = Math.min(12, a / 2, b / 2);
    if (r < 1) { d += `L${n(x)} ${n(y)}`; continue; }
    d += `L${n(x - (x - px) / a * r)} ${n(y - (y - py) / a * r)}Q${n(x)} ${n(y)} ${n(x + (qx - x) / b * r)} ${n(y + (qy - y) / b * r)}`;
  }
  return `${d}L${n(path.at(-2))} ${n(path.at(-1))}`;
}

const glyph = (name, x, y, size) => icon(name, size).replace('<svg ', `<svg x="${n(x)}" y="${n(y)}" `);

// Something that lives in Daymark, shown as it is now: a task that gets finished is finished here too.
function record(item, db) {
  const found = resolveRef(db, item.ref);
  const { x, y, w, h } = item;
  if (!found) return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="20" fill="var(--paint-white)" stroke="var(--paint-grey)" stroke-dasharray="5 5"/>`;
  const { title, label, foot, glyph: mark, tone, done } = recordFace(db, found);
  const lines = wrapText(title, w - 36, 17, 600);
  const room = Math.max(1, Math.floor((h - (foot && h > 84 ? 72 : 46)) / 21));
  const shown = lines.slice(0, room);
  if (lines.length > room) shown[room - 1] = `${shown[room - 1].slice(0, -1).trimEnd()}…`;
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="20" fill="${tone ? `var(--paint-${tone})` : 'var(--paint-white)'}"/><g color="var(--paint-ink)" ${done ? 'opacity=".55"' : ''}>${glyph(done ? 'check' : mark, x + 16, y + 13, 14)}<text x="${n(x + 36)}" y="${n(y + 24.5)}" font-size="12" font-weight="500" fill="currentColor">${safe(label)}</text>
    <text font-size="17" font-weight="600" fill="currentColor" ${done ? 'text-decoration="line-through"' : ''}>${shown.map((line, i) => `<tspan x="${n(x + 16)}" y="${n(y + 50 + i * 21)}">${safe(line)}</tspan>`).join('')}</text>${foot && h > 84 ? `<text x="${n(x + 16)}" y="${n(y + h - 15)}" font-size="12.5" fill="currentColor">${safe(foot)}</text>` : ''}</g>`;
}

export function renderItem(item, { db, live = true, scale = 1 } = {}) {
  if (item.hidden) return live ? `<g id="item-${safe(item.id)}"></g>` : '';
  const stroke = paintOf(item.stroke);
  let body = '';
  if (item.kind === 'stroke') {
    const { d, filled } = inkPath(item);
    body = filled ? `<path d="${d}" fill="${stroke}" ${item.tool === 'pencil' ? 'opacity=".78"' : ''}/>` : `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${n(item.width)}" stroke-linecap="${item.tool === 'marker' ? 'butt' : 'round'}" stroke-linejoin="round" ${item.tool === 'marker' ? 'opacity=".42"' : item.tool === 'pencil' ? 'opacity=".78"' : ''}/>`;
  } else if (item.kind === 'line') {
    const path = linePoints(item);
    const d = linePath(item);
    body = `${live ? `<path d="${d}" class="studio-hit" stroke-width="${n(14 / scale)}"/>` : ''}<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${item.width}" stroke-linejoin="round" ${item.dash === 'solid' ? 'stroke-linecap="round"' : ''} ${dashOf(item.dash, item.width)}/>${['end', 'both'].includes(item.head) ? arrowHead(path, 'end', stroke, item.width) : ''}${item.head === 'both' ? arrowHead(path, 'start', stroke, item.width) : ''}`;
    if (item.text) { const { x, y } = middleOf(item); const wideness = textWidth(item.text, 14, 600) + 16; body += `<rect x="${n(x - wideness / 2)}" y="${n(y - 13)}" width="${n(wideness)}" height="26" rx="13" fill="var(--paint-white)"/><text x="${n(x)}" y="${n(y)}" dy=".35em" font-size="14" font-weight="600" text-anchor="middle" fill="var(--paint-ink)">${safe(item.text)}</text>`; }
  } else {
    const paint = `fill="${paintOf(item.fill)}" stroke="${item.stroke ? stroke : 'none'}" stroke-width="${item.width}" stroke-linejoin="round" ${dashOf(item.dash, item.width)}`;
    if (item.kind === 'frame') body = `<rect x="${n(item.x)}" y="${n(item.y)}" width="${n(item.w)}" height="${n(item.h)}" rx="${n(Math.min(item.radius, item.w / 2, item.h / 2))}" ${paint}/>${live ? `<text class="studio-frame-name" x="${n(item.x)}" y="${n(item.y - 9 / scale)}" font-size="${n(13 / scale)}">${safe(item.name || 'Frame')}</text>` : ''}`;
    if (item.kind === 'shape') body = `${outline(item)} ${paint} ${item.shadow ? 'filter="url(#studio-shadow)"' : ''}/>${words(item, textBox(item), { middle: true })}`;
    if (item.kind === 'text') body = `${live ? `<rect x="${n(item.x)}" y="${n(item.y)}" width="${n(item.w)}" height="${n(item.h)}" fill="transparent"/>` : ''}${words(item, textBox(item))}`;
    if (item.kind === 'sticky') { const { x, y, w, h } = item; const fold = Math.min(26, w * .2, h * .2); body = `<path d="M${n(x + 6)} ${n(y)}H${n(x + w - 6)}Q${n(x + w)} ${n(y)} ${n(x + w)} ${n(y + 6)}V${n(y + h - fold)}L${n(x + w - fold)} ${n(y + h)}H${n(x + 6)}Q${n(x)} ${n(y + h)} ${n(x)} ${n(y + h - 6)}V${n(y + 6)}Q${n(x)} ${n(y)} ${n(x + 6)} ${n(y)}Z" fill="${paintOf(item.fill)}" filter="url(#studio-shadow)"/><path d="M${n(x + w)} ${n(y + h - fold)}H${n(x + w - fold + 5)}Q${n(x + w - fold)} ${n(y + h - fold)} ${n(x + w - fold)} ${n(y + h - fold + 5)}V${n(y + h)}Z" fill="var(--paint-white)" opacity=".5"/>${words(item, textBox(item))}`; }
    if (item.kind === 'image') { const clip = `clip-${safe(item.id)}`; body = `<clipPath id="${clip}"><rect x="${n(item.x)}" y="${n(item.y)}" width="${n(item.w)}" height="${n(item.h)}" rx="${n(Math.min(item.radius, item.w / 2, item.h / 2))}"/></clipPath><image href="${item.src}" x="${n(item.x)}" y="${n(item.y)}" width="${n(item.w)}" height="${n(item.h)}" preserveAspectRatio="none" clip-path="url(#${clip})"/>`; }
    if (item.kind === 'record') body = record(item, db);
  }
  const turn = item.rotate ? `transform="rotate(${n(item.rotate)} ${n(item.x + item.w / 2)} ${n(item.y + item.h / 2)})"` : '';
  return `<g ${live ? `id="item-${safe(item.id)}" data-item="${safe(item.id)}"` : ''} ${turn} ${item.opacity < 1 ? `opacity="${item.opacity}"` : ''}>${body}</g>`;
}
export const defs = '<defs><filter id="studio-shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="9" flood-opacity=".13"/></filter></defs>';

// What lies on a frame is cut off at its edge, as on a real screen.
export function drawAll(items, options) {
  const frames = items.filter(item => item.kind === 'frame' && !item.hidden);
  const clip = id => `frame-${options.live === false ? options.prefix || 'still' : 'live'}-${safe(id)}`;
  const clips = frames.map(frame => `<clipPath id="${clip(frame.id)}"><rect x="${n(frame.x)}" y="${n(frame.y)}" width="${n(frame.w)}" height="${n(frame.h)}" rx="${n(frame.radius)}"/></clipPath>`).join('');
  return `${clips}${items.map(item => { const on = frames.length && item.kind !== 'frame' && frameOf(items, item); return on ? `<g clip-path="url(#${clip(on.id)})">${renderItem(item, options)}</g>` : renderItem(item, options); }).join('')}`;
}

export function thumbnail(db, design, { prefix = design.id } = {}) {
  const items = design.items.filter(item => !item.hidden).slice(0, 400);
  const box = boundsOfAll(items) || { x: 0, y: 0, w: 320, h: 200 };
  const pad = Math.max(box.w, box.h) * .05 + 8;
  return `<svg class="studio-thumb" viewBox="${n(box.x - pad)} ${n(box.y - pad)} ${n(box.w + 2 * pad)} ${n(box.h + 2 * pad)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${drawAll(items, { db, live: false, prefix })}</svg>`;
}
export { boundsOf };
