// What a canvas holds, and what can be done to several things at once. Pure functions, shared with the server.
import { boundsOf, boundsOfAll, inside, isBox, moved, relinkAll } from './geometry.js';

export const kinds = ['frame', 'shape', 'text', 'sticky', 'image', 'record', 'line', 'stroke'];
export const shapes = [['rect', 'Box', 'square'], ['ellipse', 'Ellipse', 'circle'], ['diamond', 'Decision', 'diamond'], ['triangle', 'Triangle', 'triangle'], ['input', 'Input', 'slant'], ['database', 'Database', 'database'], ['arrow', 'Block arrow', 'blockArrow'], ['star', 'Star', 'star'], ['bubble', 'Speech bubble', 'chat']];
export const paints = [['ink', 'Black'], ['grey', 'Grey'], ['silver', 'Light grey'], ['white', 'White'], ['lilac', 'Lilac'], ['peach', 'Pink'], ['yellow', 'Yellow'], ['mint', 'Mint'], ['sky', 'Sky'], ['violet', 'Violet'], ['rose', 'Rose'], ['amber', 'Amber'], ['green', 'Green'], ['blue', 'Blue']];
export const papers = [['dots', 'Dots'], ['grid', 'Grid'], ['lined', 'Lined'], ['plain', 'Plain']];
export const dashes = [['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted']];
export const routes = [['straight', 'Straight'], ['elbow', 'Square'], ['curve', 'Curved']];
export const heads = [['end', 'One end'], ['both', 'Both ends'], ['none', 'No arrow']];
export const frameSizes = [['desktop', 'Desktop', 1440, 900], ['laptop', 'Laptop', 1280, 800], ['tablet', 'Tablet', 834, 1112], ['phone', 'Phone', 390, 844], ['slide', 'Slide', 1280, 720], ['page', 'A4 page', 794, 1123], ['square', 'Square', 640, 640]];
export const names = { frame: 'Frame', shape: 'Shape', text: 'Text', sticky: 'Sticky note', image: 'Picture', record: 'From Daymark', line: 'Line', stroke: 'Ink' };

const one = (options, value, fallback) => options.some(([key]) => key === value) ? value : fallback;
const number = (value, fallback, least = -1e5, most = 1e5) => Number.isFinite(value) ? Math.min(most, Math.max(least, value)) : fallback;
const words = (value, most = 4000) => typeof value === 'string' ? value.slice(0, most) : '';
// A colour is one of ours by name, or a hex value someone chose. Nothing else gets into the page.
const paint = (value, fallback) => value === '' || paints.some(([key]) => key === value) || /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
const picture = value => /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value || '') ? value : '';

// One thing on a canvas in the form the app expects, or null when it cannot be drawn.
export function cleanItem(item) {
  if (!item || typeof item.id !== 'string' || !kinds.includes(item.kind)) return null;
  const { id, kind } = item;
  const shared = { id, kind, name: words(item.name, 90), opacity: number(item.opacity, 1, 0, 1), ...(item.locked ? { locked: true } : {}), ...(item.hidden ? { hidden: true } : {}), ...(typeof item.group === 'string' && item.group ? { group: item.group } : {}) };
  if (kind === 'stroke') {
    const pts = Array.isArray(item.pts) && item.pts.length >= 3 && item.pts.length % 3 === 0 && item.pts.length <= 60000 && item.pts.every(Number.isFinite) ? item.pts : null;
    return pts && { ...shared, tool: ['pen', 'pencil', 'marker'].includes(item.tool) ? item.tool : 'pen', stroke: paint(item.stroke, 'ink') || 'ink', width: number(item.width, 3, .3, 80), pts };
  }
  const line = { stroke: paint(item.stroke, kind === 'line' ? 'ink' : ''), width: number(item.width, 2, 0, 80), dash: one(dashes, item.dash, 'solid') };
  if (kind === 'line') return { ...shared, ...line, stroke: line.stroke || 'ink', x1: number(item.x1, 0), y1: number(item.y1, 0), x2: number(item.x2, 100), y2: number(item.y2, 0), from: words(item.from, 80), to: words(item.to, 80), ...(item.fromSide ? { fromSide: words(item.fromSide, 6) } : {}), ...(item.toSide ? { toSide: words(item.toSide, 6) } : {}), route: one(routes, item.route, 'straight'), head: one(heads, item.head, 'none'), text: words(item.text, 200), ...(['x', 'y'].includes(item.axis) ? { axis: item.axis } : {}) };
  const box = { ...shared, x: number(item.x, 0), y: number(item.y, 0), w: number(item.w, 160, 1, 2e4), h: number(item.h, 100, 1, 2e4), rotate: number(item.rotate, 0, -360, 360) };
  const type = { text: words(item.text), size: number(item.size, 16, 6, 400), weight: number(item.weight, 500, 300, 900), align: ['left', 'center', 'right'].includes(item.align) ? item.align : kind === 'shape' ? 'center' : 'left', color: paint(item.color, 'ink') || 'ink' };
  if (kind === 'text') return { ...box, ...type };
  if (kind === 'sticky') return { ...box, ...type, fill: paint(item.fill, 'yellow') };
  if (kind === 'image') { const src = picture(item.src); return src && { ...box, src, radius: number(item.radius, 0, 0, 400) }; }
  if (kind === 'record') return /^(task|note|file|design):.+/.test(item.ref || '') ? { ...box, rotate: 0, ref: item.ref } : null;
  if (kind === 'frame') return { ...box, ...line, rotate: 0, fill: paint(item.fill, 'white'), radius: number(item.radius, 0, 0, 400) };
  return { ...box, ...line, ...type, shape: one(shapes, item.shape, 'rect'), fill: paint(item.fill, 'lilac'), radius: number(item.radius, 12, 0, 400), shadow: Boolean(item.shadow) };
}
export function cleanDesign(item) {
  const seen = new Set();
  const items = (Array.isArray(item.items) ? item.items : []).map(cleanItem).filter(entry => entry && !seen.has(entry.id) && seen.add(entry.id));
  return { ...item, title: words(item.title, 90), project: words(item.project, 90), folder: words(item.folder, 90), paper: one(papers, item.paper, 'dots'), edited: words(item.edited, 40), items: relinkAll(items) };
}

/* ---------- What belongs together ---------- */

// Things lying wholly on a frame move with it. Later frames lie on top, so the last one wins.
export function frameOf(items, item) {
  if (item.kind === 'frame') return null;
  const box = boundsOf(item);
  return items.filter(entry => entry.kind === 'frame' && inside(entry, box)).at(-1) || null;
}
export const onFrame = (items, frame) => items.filter(item => frameOf(items, item)?.id === frame.id);
// A selection with everything that has to go along: the rest of a group, and what lies on a frame.
export function withCompany(items, ids) {
  const all = new Set(ids);
  const groups = new Set(items.filter(item => all.has(item.id) && item.group).map(item => item.group));
  for (const item of items) if (groups.has(item.group)) all.add(item.id);
  for (const item of items) if (item.kind === 'frame' && all.has(item.id)) for (const child of onFrame(items, item)) all.add(child.id);
  return all;
}

/* ---------- Actions on a selection. Each returns a new list. ---------- */

const change = (items, ids, act) => relinkAll(items.map(item => ids.has(item.id) && !item.locked ? act(item) : item));
export const shift = (items, ids, dx, dy) => change(items, withCompany(items, ids), item => moved(item, dx, dy));

// Whole groups line up as one thing.
const unitsOf = (items, ids) => {
  const units = new Map();
  for (const item of items) if (ids.has(item.id) && !item.locked && !(item.kind === 'line' && (item.from || item.to))) { const key = item.group || item.id; units.set(key, [...(units.get(key) || []), item]); }
  return [...units.values()].map(list => ({ ids: new Set(list.map(item => item.id)), box: boundsOfAll(list) }));
};
export function align(items, ids, edge) {
  const units = unitsOf(items, ids);
  // One thing lines up with the frame it lies on.
  const alone = units.length === 1 && frameOf(items, items.find(item => units[0].ids.has(item.id)));
  const all = alone ? boundsOf(alone) : boundsOfAll(items.filter(item => ids.has(item.id)));
  if (!all) return items;
  const by = { left: box => [all.x - box.x, 0], center: box => [all.x + all.w / 2 - box.x - box.w / 2, 0], right: box => [all.x + all.w - box.x - box.w, 0], top: box => [0, all.y - box.y], middle: box => [0, all.y + all.h / 2 - box.y - box.h / 2], bottom: box => [0, all.y + all.h - box.y - box.h] }[edge];
  return units.reduce((list, unit) => shift(list, unit.ids, ...by(unit.box)), items);
}
// Even gaps between the first and the last.
export function distribute(items, ids, axis) {
  const [at, size] = axis === 'x' ? ['x', 'w'] : ['y', 'h'];
  const units = unitsOf(items, ids).sort((a, b) => a.box[at] - b.box[at]);
  if (units.length < 3) return items;
  const room = units.at(-1).box[at] + units.at(-1).box[size] - units[0].box[at] - units.reduce((sum, unit) => sum + unit.box[size], 0);
  const gap = room / (units.length - 1);
  let place = units[0].box[at];
  return units.reduce((list, unit) => { const by = place - unit.box[at]; place += unit.box[size] + gap; return shift(list, unit.ids, axis === 'x' ? by : 0, axis === 'y' ? by : 0); }, items);
}
// Lays things out in a row, a column, or rows of a grid, with the same gap everywhere.
export function tidy(items, ids, way, gap = 24) {
  const units = unitsOf(items, ids).sort((a, b) => way === 'row' ? a.box.x - b.box.x : way === 'column' ? a.box.y - b.box.y : a.box.y - b.box.y || a.box.x - b.box.x);
  if (units.length < 2) return items;
  const { x, y } = boundsOfAll(items.filter(item => ids.has(item.id)));
  const across = way === 'row' ? units.length : way === 'column' ? 1 : Math.ceil(Math.sqrt(units.length));
  const [wide, tall] = [Math.max(...units.map(unit => unit.box.w)), Math.max(...units.map(unit => unit.box.h))];
  let [px, py] = [x, y];
  return units.reduce((list, unit, index) => {
    if (way === 'grid') { px = x + index % across * (wide + gap); py = y + Math.floor(index / across) * (tall + gap); }
    const next = shift(list, unit.ids, px - unit.box.x, py - unit.box.y);
    if (way === 'row') px += unit.box.w + gap;
    if (way === 'column') py += unit.box.h + gap;
    return next;
  }, items);
}
export function reorder(items, ids, way) {
  const all = withCompany(items, ids);
  if (way === 'front') return [...items.filter(item => !all.has(item.id)), ...items.filter(item => all.has(item.id))];
  if (way === 'back') return [...items.filter(item => all.has(item.id)), ...items.filter(item => !all.has(item.id))];
  const list = [...items];
  const step = way === 'forward' ? -1 : 1;
  for (let i = way === 'forward' ? list.length - 2 : 1; i >= 0 && i < list.length; i += step) { const j = i - step; if (all.has(list[i].id) && list[j] && !all.has(list[j].id)) [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}
// Copies with new ids. Lines and groups among them hold on to the copies.
export function copies(items, newId, dx = 24, dy = 24) {
  const ids = new Map(items.map(item => [item.id, newId()]));
  const groups = new Map();
  return items.map(item => {
    const copy = { ...moved(structuredClone(item), dx, dy), id: ids.get(item.id) };
    if (item.group) { if (!groups.has(item.group)) groups.set(item.group, newId()); copy.group = groups.get(item.group); }
    if (item.kind === 'line') Object.assign(copy, { from: ids.get(item.from) || '', to: ids.get(item.to) || '' });
    delete copy.locked;
    return copy;
  });
}
export const remove = (items, ids) => { const gone = new Set(items.filter(item => ids.has(item.id) && !item.locked).map(item => item.id)); return relinkAll(items.filter(item => !gone.has(item.id))); };

/* ---------- Ready-made pieces ---------- */

const shape = (x, y, w, h, more = {}) => ({ kind: 'shape', shape: 'rect', x, y, w, h, fill: 'white', stroke: '', width: 1.5, radius: 12, text: '', ...more });
const text = (x, y, w, value, more = {}) => ({ kind: 'text', x, y, w, h: Math.round((more.size || 16) * 1.3), text: value, size: 16, weight: 500, color: 'ink', ...more });
export const pieces = {
  button: { name: 'Button', items: [shape(0, 0, 148, 44, { fill: 'ink', radius: 22, text: 'Continue', color: 'white', size: 15, weight: 600 })] },
  field: { name: 'Text field', items: [text(0, 0, 260, 'Label', { size: 13, weight: 600 }), shape(0, 24, 260, 44, { stroke: 'grey', text: 'Type here', align: 'left', color: 'grey', size: 15 })] },
  card: { name: 'Card', items: [shape(0, 0, 280, 190, { radius: 20, shadow: true }), shape(14, 14, 252, 88, { fill: 'lilac', radius: 12 }), text(18, 114, 240, 'Card title', { size: 18, weight: 600 }), text(18, 142, 240, 'One line that says why.', { size: 14, color: 'grey' })] },
  nav: { name: 'Top bar', items: [shape(0, 0, 560, 60, { fill: 'ink', radius: 20 }), text(22, 19, 120, 'Brand', { size: 17, weight: 700, color: 'white' }), text(236, 20, 70, 'Home', { size: 15, color: 'white' }), text(306, 20, 70, 'Work', { size: 15, color: 'silver' }), shape(446, 12, 100, 36, { fill: 'lilac', radius: 18, text: 'Sign up', size: 14, weight: 600 })] },
  list: { name: 'List', items: [0, 1, 2].flatMap(row => [shape(0, row * 64, 320, 56, { radius: 14 }), shape(12, row * 64 + 12, 32, 32, { shape: 'ellipse', fill: ['lilac', 'peach', 'mint'][row] }), text(56, row * 64 + 17, 220, ['First thing', 'Second thing', 'Third thing'][row], { size: 15 })]) },
  phone: { name: 'Phone', items: [{ kind: 'frame', name: 'Phone', x: 0, y: 0, w: 390, h: 844, fill: 'white', radius: 44, stroke: 'ink', width: 3 }, shape(135, 12, 120, 30, { fill: 'ink', radius: 15 }), text(24, 76, 340, 'Good morning', { size: 32, weight: 600 }), shape(20, 134, 350, 180, { fill: 'lilac', radius: 28 }), shape(20, 330, 167, 130, { fill: 'peach', radius: 24 }), shape(203, 330, 167, 130, { fill: 'mint', radius: 24 }), shape(75, 760, 240, 60, { fill: 'ink', radius: 30 })] },
  browser: { name: 'Web page', items: [{ kind: 'frame', name: 'Web page', x: 0, y: 0, w: 960, h: 620, fill: 'white', radius: 16, stroke: 'silver', width: 1.5 }, shape(0, 0, 960, 44, { fill: 'silver', radius: 16 }), ...['rose', 'amber', 'green'].map((fill, i) => shape(18 + i * 22, 16, 12, 12, { shape: 'ellipse', fill })), text(64, 150, 520, 'Say it in one line', { size: 56, weight: 700, }), text(66, 236, 420, 'Then explain it in the next one, and stop there.', { size: 18, color: 'grey' }), shape(64, 312, 160, 50, { fill: 'ink', radius: 25, text: 'Start', color: 'white', weight: 600 }), shape(590, 110, 306, 400, { fill: 'lilac', radius: 32 })] },
  flow: { name: 'Flow', items: [shape(0, 40, 160, 72, { id: 'a', fill: 'mint', radius: 36, text: 'Start' }), shape(240, 16, 190, 120, { id: 'b', shape: 'diamond', fill: 'yellow', text: 'Ready?' }), shape(520, 40, 160, 72, { id: 'c', fill: 'lilac', text: 'Send it' }), shape(255, 210, 160, 72, { id: 'd', fill: 'peach', text: 'Fix it' }), ...[['a', 'b', ''], ['b', 'c', 'Yes'], ['b', 'd', 'No'], ['d', 'a', '']].map(([from, to, label]) => ({ kind: 'line', from, to, text: label, stroke: 'ink', width: 2, head: 'end', route: 'elbow', ...(from === 'd' ? { fromSide: 'left', toSide: 'bottom' } : {}) }))] },
  persona: { name: 'Person', items: [shape(0, 0, 300, 200, { fill: 'sky', radius: 24 }), shape(20, 20, 56, 56, { shape: 'ellipse', fill: 'white', text: '☺', size: 26 }), text(90, 24, 190, 'Name, 34', { size: 20, weight: 600 }), text(90, 52, 190, 'What they do', { size: 14 }), text(20, 98, 260, 'Wants: to finish on time.', { size: 15 }), text(20, 126, 260, 'Stuck on: too many places to look.', { size: 15 })] },
  table: { name: 'Table', items: [0, 1, 2, 3].flatMap(row => [0, 1, 2].map(column => shape(column * 140, row * 44, 140, 44, { radius: 0, fill: row ? 'white' : 'lilac', stroke: 'silver', text: row ? '' : ['Name', 'When', 'Who'][column], size: 14, weight: 600 }))) },
};
// The piece, ready to be put down with its middle here.
export function makePiece(key, newId, x, y) {
  const list = pieces[key].items.map(item => ({ ...item, id: item.id || newId() }));
  const box = boundsOfAll(relinkAll(list.map(item => item.kind === 'line' ? { x1: 0, y1: 0, x2: 0, y2: 0, ...item } : item)));
  const group = list.length > 1 && !list.some(item => item.kind === 'frame') && key !== 'flow' ? newId() : '';
  return relinkAll(copies(list.map(item => cleanItem({ x1: 0, y1: 0, x2: 0, y2: 0, ...item })).filter(Boolean), newId, Math.round(x - box.x - box.w / 2), Math.round(y - box.y - box.h / 2))).map(item => group ? { ...item, group } : item);
}
export const labelOf = item => item.name || (item.kind === 'shape' ? item.text.split('\n')[0] || shapes.find(([key]) => key === item.shape)[1] : ['text', 'sticky'].includes(item.kind) ? item.text.split('\n')[0] || names[item.kind] : item.kind === 'line' ? item.text || (item.head === 'none' ? 'Line' : 'Arrow') : names[item.kind]);
export { isBox };
