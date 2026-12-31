// A mind map as data: a title, and its branches in reading order, each with a depth.
// Branches on the right come first, then those on the left. A main branch (depth 1) also keeps its tone.
import { newId, tones } from '../core.js';

const names = tones.map(([name]) => name);
export const endOf = (items, at) => { let end = at + 1; while (end < items.length && items[end].depth > items[at].depth) end += 1; return end; };
export const indexOf = (map, id) => map.items.findIndex(item => item.id === id);
export const parentOf = (items, at) => { for (let index = at - 1; index >= 0; index -= 1) if (items[index].depth < items[at].depth) return index; return -1; };
export const mainOf = (items, at) => { let index = at; while (items[index].depth > 1) index -= 1; return index; };
export const under = (map, id) => { const at = indexOf(map, id); return map.items.slice(at + 1, endOf(map.items, at)); };

// Every item has a place it can hang from, sides are together, and each main branch has a tone.
export function tidy(items) {
  let depth = 0;
  for (const item of items) { item.depth = Math.max(1, Math.min(Math.round(item.depth) || 1, depth + 1)); depth = item.depth; }
  const sides = [[], []];
  for (let at = 0; at < items.length; at = endOf(items, at)) sides[items[at].left ? 1 : 0].push(items.slice(at, endOf(items, at)));
  const mains = [...sides[0], ...sides[1]];
  const used = tone => mains.filter(([main]) => main.tone === tone).length;
  for (const [main, ...rest] of mains) {
    if (!names.includes(main.tone)) main.tone = [...names].sort((left, right) => used(left) - used(right))[0];
    for (const item of rest) { delete item.left; delete item.tone; }
  }
  return mains.flat();
}

// Where a new branch goes. An empty id is the idea in the middle.
export function spotFor({ items }, id, beside = false) {
  const at = items.findIndex(item => item.id === id);
  if (at >= 0) return { index: endOf(items, at), depth: items[at].depth + (beside ? 0 : 1), ...(beside && items[at].left ? { left: true } : {}) };
  const mains = items.filter(item => item.depth === 1);
  const left = mains.filter(item => item.left).length;
  return left < mains.length - left ? { index: items.length, depth: 1, left: true } : { index: items.findIndex(item => item.left) < 0 ? items.length : items.findIndex(item => item.left), depth: 1 };
}
export const withItem = (items, { index, ...place }, item) => [...items.slice(0, index), { ...item, ...place }, ...items.slice(index)];
export function insert(map, spot, item) { map.items = tidy(withItem(map.items, spot, { id: newId(), text: '', ref: '', ...item })); }
export function cut(map, id) { const at = indexOf(map, id); map.items = tidy(map.items.toSpliced(at, endOf(map.items, at) - at)); }

// Moves a branch and everything on it. False when there is nowhere to go.
export function moveTo(map, id, target, beside = false) {
  const at = indexOf(map, id);
  if (at < 0 || id === target || under(map, id).some(item => item.id === target)) return false;
  const block = map.items.slice(at, endOf(map.items, at)).map(item => ({ ...item }));
  const rest = { items: map.items.toSpliced(at, block.length) };
  const { index, depth, left } = spotFor(rest, target, beside);
  const shift = depth - block[0].depth;
  delete block[0].left;
  if (left) block[0].left = true;
  for (const item of block) item.depth += shift;
  map.items = tidy(rest.items.toSpliced(index, 0, ...block));
  return true;
}
export function shift(map, id, way) {
  const { items } = map;
  const at = indexOf(map, id);
  if (at < 0) return false;
  const parent = parentOf(items, at);
  const siblings = items.map((item, index) => index).filter(index => items[index].depth === items[at].depth && parentOf(items, index) === parent && (items[at].depth > 1 || Boolean(items[index].left) === Boolean(items[at].left)));
  const place = siblings.indexOf(at);
  if (way === 'out') return parent >= 0 && moveTo(map, id, items[parent].id, true);
  if (way === 'in') return place > 0 && moveTo(map, id, items[siblings[place - 1]].id);
  const [first, second] = way === 'up' ? [siblings[place - 1], at] : [at, siblings[place + 1]];
  if (first === undefined || second === undefined) return false;
  const end = endOf(items, second);
  map.items = [...items.slice(0, first), ...items.slice(second, end), ...items.slice(first, second), ...items.slice(end)];
  return true;
}

/* ---------- Where everything goes ---------- */

const gap = { x: 56, y: 12, main: 28 };
// Sizes are worked out from the text, so the page never has to be measured. Letter widths are Inter's at its bolder weight,
// in parts of the font size, with a little added because each system draws letters slightly differently.
const letters = { .3: " ijlI!,.:;", .37: "'()[]`t|", .42: '/1\\fr', .48: '-_{}"^', .56: '*?Laksxz', .62: '257EFJbcdehnopquvy', .68: '#$&+034689<=>BPRSTZg~', .76: 'ACDGHKNOQUVXY', .86: 'w', .93: 'Mm', 1.02: '%@W' };
const widths = new Map(Object.entries(letters).flatMap(([width, all]) => [...all].map(letter => [letter, Number(width)])));
const widthOf = (text, size) => [...text].reduce((sum, letter) => sum + (widths.get(letter) ?? (letter > '\u2e80' ? 1.05 : .7)), 0) * size * 1.04;
export function sizeOfBranch(text, root = false) {
  const [size, widest, padding] = root ? [20, 280, 48] : [14, 224, 28];
  const room = widest - padding;
  const space = widthOf(' ', size);
  let [lines, used, longest] = [1, 0, 0];
  for (const word of (text || 'New idea').split(/\s+/)) {
    let width = widthOf(word, size);
    if (used && used + space + width > room) { lines += 1; used = 0; }
    while (width > room) { lines += 1; width -= room; longest = room; }
    used += (used ? space : 0) + width;
    longest = Math.max(longest, used);
  }
  return { w: Math.max(root ? 128 : 72, Math.min(widest, Math.ceil(longest) + padding)), h: (root ? 28 : 20) * Math.min(lines, 4) + (root ? 24 : 16), lines: Math.min(lines, 4) };
}
export function layout(map, folded = {}, { artwork = false, phone = false } = {}) {
  const root = { id: '', depth: 0, item: null, ...sizeOfBranch(map.title, true), children: [] };
  if (artwork) { root.h += 136; root.w = Math.max(root.w, 160); }
  const path = [root];
  let hiddenBelow = Infinity;
  for (const [index, item] of map.items.entries()) {
    if (item.depth > hiddenBelow) continue;
    hiddenBelow = folded[item.id] ? item.depth : Infinity;
    const node = { id: item.id, depth: item.depth, item, index, ...sizeOfBranch(item.text), children: [], more: endOf(map.items, index) - index - 1 };
    if (item.ref) node.w += 24;
    if (item.editing) node.w = Math.max(node.w, 224);
    path[item.depth - 1].children.push(node);
    path[item.depth] = node;
    Object.assign(node, { parent: path[item.depth - 1], left: item.depth === 1 ? Boolean(item.left) : path[item.depth - 1].left, tone: item.depth === 1 ? item.tone : path[item.depth - 1].tone });
  }
  // A shallow map of short ideas can fit in one portrait frame. Longer trees
  // keep the free-scrolling arrangement, including during a branch edit.
  const illustrated = artwork && root.children.length <= 6 && map.items.every(item => item.depth === 1);
  if (illustrated && phone && root.w <= 256 && root.children.every(node => node.w <= 192 && node.h <= 56)) {
    Object.assign(root, { x: (280 - root.w) / 2, y: 8, h: root.h - 56 });
    const rows = [0, 0];
    for (const node of root.children) {
      const side = node.left ? 0 : 1;
      Object.assign(node, { below: true, illustrated: true, x: side * 156 + 2, y: root.h + 32 + rows[side]++ * 88, w: 120, h: 76, lines: 2 });
    }
    return { nodes: [root, ...root.children], width: 280, height: root.h + 40 + Math.max(...rows) * 88 };
  }
  if (illustrated) for (const node of root.children) {
    node.illustrated = true;
    node.w = Math.max(node.w, 152);
    node.h += 60;
  }
  const space = node => node === root ? gap.main : gap.y;
  const tall = (node, children) => { node.tall = Math.max(node.h, children.reduce((sum, child, index) => sum + tall(child, child.children) + (index ? space(node) : 0), 0)); return node.tall; };
  const all = [root];
  const put = (node, children, middle) => {
    let top = middle - (children.reduce((sum, child) => sum + child.tall, 0) + space(node) * (children.length - 1)) / 2;
    for (const child of children) {
      child.x = child.left ? node.x - gap.x - child.w : node.x + node.w + gap.x;
      child.y = top + (child.tall - child.h) / 2;
      all.push(child);
      put(child, child.children, top + child.tall / 2);
      top += child.tall + space(node);
    }
  };
  Object.assign(root, { x: 0, y: -root.h / 2 });
  for (const left of [false, true]) { const side = root.children.filter(child => child.left === left); tall(root, side); put(root, side, 0); }
  const edge = 48;
  const least = axis => Math.min(...all.map(node => node[axis])) - edge;
  const [dx, dy] = [least('x'), least('y')];
  for (const node of all) { node.x = Math.round(node.x - dx); node.y = Math.round(node.y - dy); }
  return { nodes: all, width: Math.max(...all.map(node => node.x + node.w)) + edge, height: Math.max(...all.map(node => node.y + node.h)) + edge };
}

/* ---------- As a Markdown file ---------- */

const marker = /\s*\[(task|note|file):([^\]\s\\]+)\]$/;
// Pencil marks use a 1000 × 1000 viewBox, independent of device pixels and zoom.
export function cleanInk(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const result = [];
  for (const line of raw.slice(0, 256)) {
    if (!line || typeof line.id !== 'string' || !/^[\w:.-]{1,80}$/.test(line.id) || seen.has(line.id) || !Array.isArray(line.points)) continue;
    const points = line.points.slice(0, 2048);
    if (points.length < 4 || points.length % 2 || !points.every(n => Number.isInteger(n) && n >= 0 && n <= 1000)) continue;
    seen.add(line.id);
    result.push({ id: line.id, points });
  }
  return result;
}

export function mindmapToMarkdown(map) {
  const mains = map.items.filter(item => item.depth === 1);
  const lines = map.items.map(item => {
    const text = item.text.replace(/\s+/g, ' ').trim();
    return `${'  '.repeat(item.depth - 1)}- ${item.ref ? `${text} [${item.ref}]` : marker.test(text) ? text.replace(/\]$/, '\\]') : text}`;
  });
  // A line across the page separates the right side from the left.
  const left = map.items.findIndex(item => item.left);
  if (left >= 0) lines.splice(left, 0, ...(left ? [''] : []), '---', '');
  return `${['---', `id: ${map.id}`, ...(map.ink?.length ? [`ink: ${JSON.stringify(cleanInk(map.ink))}`] : []), ...(mains.length ? [`tones: [${mains.map(item => item.tone).join(', ')}]`] : []), '---', '', `# ${map.title.replace(/\s+/g, ' ')}`, '', ...lines].join('\n').trimEnd()}\n`;
}
// Reads any nested list. Other lines are kept as branches, so nothing in the file goes missing.
export function markdownToMindmap(source, path) {
  let rest = source.replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
  const map = { id: `file:${path}`, title: '', items: [] };
  let colors = [];
  const front = rest.match(/^---\n([\s\S]*?)\n---\n?/);
  if (front) {
    rest = rest.slice(front[0].length);
    map.id = front[1].match(/^id:\s*(.+)$/m)?.[1].trim() || map.id;
    const ink = front[1].match(/^ink: (.+)$/m)?.[1];
    if (ink) try { map.ink = cleanInk(JSON.parse(ink)); } catch { /* A damaged drawing still leaves the list readable. */ }
    colors = (front[1].match(/^tones:\s*\[?([^\]\n]*)\]?$/m)?.[1] || '').split(',').map(tone => tone.trim());
  }
  const indents = [];
  let left = false;
  const add = (depth, words) => {
    const found = words.match(marker);
    map.items.push({ id: `b${map.items.length}`, depth, text: (found ? words.slice(0, found.index) : words).replace(/\\\]$/, ']').trim(), ref: found ? `${found[1]}:${found[2]}` : '', ...(depth === 1 && left ? { left } : {}) });
  };
  for (const line of rest.split('\n')) {
    if (!line.trim()) continue;
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const bullet = line.replace(/\t/g, '    ').match(/^(\s*)(?:[-*+]|\d+[.)])(?:\s+(.*))?$/);
    if (heading && !map.title && !map.items.length) map.title = heading[1].trim();
    else if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { left = true; indents.length = 0; }
    else if (bullet) { while (indents.length && indents.at(-1) >= bullet[1].length) indents.pop(); indents.push(bullet[1].length); add(indents.length, bullet[2] || ''); }
    else { indents.length = 0; indents.push(0); add(1, heading ? heading[1] : line.trim()); }
  }
  map.items.filter(item => item.depth === 1).forEach((item, index) => { item.tone = colors[index]; });
  map.title ||= path.split('/').at(-1).replace(/\.md$/i, '');
  return map;
}
