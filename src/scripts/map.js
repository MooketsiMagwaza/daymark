// The map draws itself: every project, task, page, canvas, file, and tag, joined by the links between them.
import { plural, safe } from './core.js';
import { activeProjects, activeTasks, refsIn } from './data/workspace.js';
import { button, empty, filterChip, pageHeader, toolbar } from './ui.js';

export const mapKinds = [['task', 'Tasks', 'lilac'], ['note', 'Pages', ''], ['design', 'Canvases', 'peach'], ['file', 'Files', 'sky'], ['tag', 'Tags', '']];
const width = 1200;
const height = 720;
let cache = { key: '', layout: null, sides: [] };

export function graphOf(db, hidden = []) {
  const nodes = new Map();
  const edges = new Map();
  const shows = kind => !hidden.includes(kind);
  const add = (id, kind, label, extra = {}) => nodes.set(id, { id, kind, label, links: 0, ...extra });
  const join = (from, to, strength = 'link') => {
    if (from === to || !nodes.has(from) || !nodes.has(to)) return;
    const key = [from, to].sort().join('|');
    if (edges.has(key)) return;
    edges.set(key, { from, to, strength });
    nodes.get(from).links += 1;
    nodes.get(to).links += 1;
  };
  const projects = activeProjects(db);
  const ids = new Set(projects.map(project => project.id));
  projects.forEach(project => add(project.id, 'project', project.name, { tone: project.tone }));
  const groups = [shows('task') && ['task', activeTasks(db).filter(task => task.status !== 'done')], shows('note') && ['note', db.notes], shows('design') && ['design', db.designs], shows('file') && ['file', db.files]].filter(Boolean);
  for (const [kind, items] of groups) for (const item of items) if (ids.has(item.project)) add(item.id, kind, item.title || item.name || 'Untitled');
  if (shows('tag')) for (const [, items] of groups) for (const item of items) for (const tag of item.tags || []) if (nodes.has(item.id) && !nodes.has(`tag:${tag}`)) add(`tag:${tag}`, 'tag', `#${tag}`);
  for (const [kind, items] of groups) for (const item of items) {
    join(item.id, [item.parent, item.folder].find(parent => nodes.has(parent)) || item.project, 'member');
    (item.links || []).forEach(link => join(item.id, link));
    if (kind === 'note') refsIn(db, item).forEach(link => join(item.id, link));
    if (kind === 'design') item.items.filter(entry => entry.kind === 'record').forEach(entry => join(item.id, entry.ref.slice(entry.ref.indexOf(':') + 1)));
    (item.tags || []).forEach(tag => join(item.id, `tag:${tag}`, 'tag'));
  }
  for (const board of db.boards) {
    const refs = new Map(board.nodes.map(node => [node.id, node.ref]));
    board.edges.forEach(edge => join(refs.get(edge.from), refs.get(edge.to)));
  }
  return { nodes: [...nodes.values()], edges: [...edges.values()] };
}

// Settles once and stays still: the same workspace always gives the same picture.
export function arrange({ nodes, edges }) {
  const spread = Math.sqrt(width * height / Math.max(1, nodes.length)) * .72;
  const at = nodes.map((node, index) => ({ x: width / 2 + Math.cos(index * 2.4) * (40 + index * 6), y: height / 2 + Math.sin(index * 2.4) * (30 + index * 4) }));
  const index = new Map(nodes.map((node, position) => [node.id, position]));
  const lines = edges.map(edge => [index.get(edge.from), index.get(edge.to), edge.strength === 'tag' ? .4 : 1]);
  // Large maps get fewer rounds, so opening one still feels immediate.
  const rounds = Math.round(Math.min(110, Math.max(12, 2.2e6 / (nodes.length ** 2 + 1))));
  for (let round = 0; round < rounds; round += 1) {
    const heat = 40 * (1 - round / rounds) + .5;
    const push = at.map(point => ({ x: (width / 2 - point.x) * 1.2, y: (height / 2 - point.y) * 2.6 }));
    for (let i = 0; i < at.length; i += 1) for (let j = i + 1; j < at.length; j += 1) {
      const [dx, dy] = [at[i].x - at[j].x || .1, at[i].y - at[j].y || .1];
      const force = spread * spread / (dx * dx + dy * dy);
      push[i].x += dx * force; push[i].y += dy * force; push[j].x -= dx * force; push[j].y -= dy * force;
    }
    for (const [i, j, pull] of lines) {
      const [dx, dy] = [at[j].x - at[i].x, at[j].y - at[i].y];
      const force = Math.hypot(dx, dy) / spread * .6 * pull;
      push[i].x += dx * force; push[i].y += dy * force; push[j].x -= dx * force; push[j].y -= dy * force;
    }
    at.forEach((point, i) => {
      const length = Math.hypot(push[i].x, push[i].y) || 1;
      const step = Math.min(length, heat);
      point.x = Math.min(width - 90, Math.max(90, point.x + push[i].x / length * step));
      point.y = Math.min(height - 40, Math.max(28, point.y + push[i].y / length * step));
    });
  }
  return at.map(point => ({ x: Math.round(point.x), y: Math.round(point.y) }));
}

const radius = node => node.kind === 'project' ? 20 : Math.min(13, 6 + node.links);
const cut = label => label.length > 26 ? `${label.slice(0, 25).replace(/(\S)\s+\S*$/, '$1')}…` : label;

// Names go under their dot, or beside or above it when that spot is taken. The most connected choose first.
// A name with no free spot stays hidden until its dot is pointed at or focused.
export function placeLabels(nodes, layout) {
  const taken = nodes.map((node, index) => { const { x, y } = layout[index]; const r = radius(node); return [x - r, y - r, x + r, y + r]; });
  const sides = nodes.map(() => null);
  const order = nodes.map((node, index) => index).sort((left, right) => Number(nodes[right].kind === 'project') - Number(nodes[left].kind === 'project') || nodes[right].links - nodes[left].links || left - right);
  for (const index of order) {
    const node = nodes[index];
    const { x, y } = layout[index];
    const r = radius(node);
    const wide = cut(node.label).length * (node.kind === 'project' ? 7.6 : 6.4) + 4;
    const spots = {
      below: [x - wide / 2, y + r + 2, x + wide / 2, y + r + 18],
      right: [x + r + 4, y - 8, x + r + 4 + wide, y + 8],
      left: [x - r - 4 - wide, y - 8, x - r - 4, y + 8],
      above: [x - wide / 2, y - r - 18, x + wide / 2, y - r - 2],
    };
    const free = Object.keys(spots).find(side => {
      const [left, top, right, bottom] = spots[side];
      return left >= 0 && right <= width && top >= 0 && bottom <= height && taken.every((box, other) => other === index || right <= box[0] || left >= box[2] || bottom <= box[1] || top >= box[3]);
    });
    if (free) { sides[index] = free; taken.push(spots[free]); }
  }
  return sides;
}
const labelAt = (side, r) => side === 'right' ? `x="${r + 6}" y="4"` : side === 'left' ? `x="${-r - 6}" y="4"` : side === 'above' ? `y="${-r - 6}"` : `y="${r + 14}"`;

export function renderMap(db, state) {
  const graph = graphOf(db, state.mapHidden);
  const key = JSON.stringify([graph.nodes.map(node => [node.id, node.label]), graph.edges]);
  if (cache.key !== key) { const layout = arrange(graph); cache = { key, layout, sides: placeLabels(graph.nodes, layout) }; }
  const place = new Map(graph.nodes.map((node, index) => [node.id, cache.layout[index]]));
  const side = new Map(graph.nodes.map((node, index) => [node.id, cache.sides[index]]));
  return `${pageHeader('Map', { caption: `${graph.nodes.length ? `${plural(graph.nodes.length, 'item')}, ${plural(graph.edges.length, 'connection')}. ` : ''}Drawn from your links, tags, and boards.` })}
    ${!activeProjects(db).length ? '' : toolbar(mapKinds.map(([kind, label, tone]) => filterChip(label, { tone, pressed: !state.mapHidden.includes(kind), attrs: `data-action="map-kind" data-value="${kind}"` })).join(''))}
    ${graph.nodes.length ? `<section class="map" aria-label="Map of the workspace"><svg id="map" viewBox="0 0 ${width} ${height}" role="group" aria-label="Connected items">
      ${graph.edges.map(edge => { const [a, b] = [place.get(edge.from), place.get(edge.to)]; return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" data-strength="${edge.strength}" data-ends="${safe(edge.from)} ${safe(edge.to)}"/>`; }).join('')}
      ${[...graph.nodes].sort((left, right) => Number(left.kind === 'project') - Number(right.kind === 'project')).map(node => { const { x, y } = place.get(node.id); return `<g class="map-node ${node.tone || mapKinds.find(([kind]) => kind === node.kind)?.[2] || ''}" id="map-${safe(node.id)}" data-kind="${node.kind}" data-map="${safe(node.id)}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-label="${safe(node.label)}, ${plural(node.links, 'connection')}"><circle r="${radius(node)}"/><text ${labelAt(side.get(node.id), radius(node))} data-side="${side.get(node.id) || 'hidden'}" aria-hidden="true">${safe(cut(node.label))}</text></g>`; }).join('')}
    </svg></section>` : empty('Nothing to map yet', 'The map draws itself. It shows every project and what connects its parts.', button('New project', { variant: 'primary', glyph: 'plus', attrs: 'data-action="new-project"' }), 'map', { steps: ['Start a project and add a few things to it.', 'Connect them on the board, or give them the same tag.', 'Come back here to see the whole picture.'], topic: 'map' })}`;
}
