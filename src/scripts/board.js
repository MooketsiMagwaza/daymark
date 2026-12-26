// The project board: cards you place, lines you draw, and a strip of days to drop work on.
import { addDays, friendlyDate, plural, safe, today, types } from './core.js';
import { boardOf, find } from './data/workspace.js';
import { nodeHeight, nodeWidth } from './data/format.js';
import { fileGlyph, more } from './records.js';
import { button, card, empty, emblem, iconButton, row, sectionHeader } from './ui.js';

export const grid = 16;
export const zooms = [.5, .75, 1, 1.25];
const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });

// What a board card stands for. Null when its record has been deleted.
export function resolveNode(db, node) {
  if (node.kind === 'text') return { title: node.text || 'Empty card', glyph: 'doc', label: 'Card', open: `data-action="edit-card" data-id="${safe(node.id)}"`, surface: 'panel' };
  const item = find(db, { task: 'tasks', note: 'notes', file: 'files' }[node.kind], node.ref);
  if (!item) return null;
  if (node.kind === 'task') return { title: item.title, glyph: types[item.type].icon, tone: types[item.type].tone, surface: 'tone', label: item.date ? friendlyDate(item.date) : 'No date', open: `data-task="${safe(item.id)}"`, done: item.status === 'done' };
  if (node.kind === 'note') return { title: item.title || 'Untitled', glyph: 'doc', label: 'Note', surface: 'panel', open: `data-route="notes" data-record="${safe(item.id)}"` };
  return { title: item.name, glyph: fileGlyph(item), label: { folder: 'Folder', link: 'Web link' }[item.kind] || 'File', surface: 'panel', open: `data-file="${safe(item.id)}"` };
}

// Joins the nearest sides of two cards with a soft curve.
export function edgePath(from, to) {
  const center = node => ({ x: node.x + nodeWidth / 2, y: node.y + nodeHeight / 2 });
  const [a, b] = [center(from), center(to)];
  const across = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
  const [ex, ey] = [Math.sign(b.x - a.x) || 1, Math.sign(b.y - a.y) || 1];
  const start = across ? { x: a.x + ex * nodeWidth / 2, y: a.y } : { x: a.x, y: a.y + ey * nodeHeight / 2 };
  const end = across ? { x: b.x - ex * nodeWidth / 2, y: b.y } : { x: b.x, y: b.y - ey * nodeHeight / 2 };
  const bend = Math.max(24, (across ? Math.abs(end.x - start.x) : Math.abs(end.y - start.y)) / 2);
  const [c1, c2] = across ? [{ x: start.x + ex * bend, y: start.y }, { x: end.x - ex * bend, y: end.y }] : [{ x: start.x, y: start.y + ey * bend }, { x: end.x, y: end.y - ey * bend }];
  return `M${start.x} ${start.y}C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${end.x} ${end.y}`;
}

// The first open place, reading left to right.
export function freeSpot(nodes, near) {
  const overlaps = (x, y) => nodes.some(node => Math.abs(node.x - x) < nodeWidth + grid && Math.abs(node.y - y) < nodeHeight + grid);
  if (near) {
    const from = { x: near.x + nodeWidth + 5 * grid, y: near.y };
    for (let step = 0; step < 24; step += 1) if (!overlaps(from.x, from.y + step * (nodeHeight + 2 * grid))) return { x: from.x, y: from.y + step * (nodeHeight + 2 * grid) };
  }
  for (let y = 3 * grid; ; y += nodeHeight + 2 * grid) for (let x = 3 * grid; x < 1100; x += nodeWidth + 5 * grid) if (!overlaps(x, y)) return { x, y };
}

export const surfaceSize = nodes => ({ width: Math.max(1280, ...nodes.map(node => node.x + nodeWidth + 240)), height: Math.max(560, ...nodes.map(node => node.y + nodeHeight + 160)) });

export function unplaced(db, id) {
  const placed = new Set(boardOf(db, id).nodes.map(node => node.ref));
  const own = (table, kind) => db[table].filter(item => item.project === id && !placed.has(item.id)).map(item => ({ kind, item }));
  return [...own('tasks', 'task').filter(({ item }) => !item.archived && item.status !== 'done'), ...own('notes', 'note'), ...own('files', 'file')];
}

export function renderBoard(db, project, state) {
  const board = boardOf(db, project.id);
  const nodes = board.nodes.map(node => ({ node, view: resolveNode(db, node) })).filter(entry => entry.view);
  const places = new Map(nodes.map(({ node }) => [node.id, node]));
  const size = surfaceSize(board.nodes);
  const zoom = state.zoom;
  const tray = unplaced(db, project.id);
  const days = Array.from({ length: 7 }, (_, index) => addDays(today, index));
  const cards = nodes.map(({ node, view }) => card({
    title: safe(view.title), size: 'sm', surface: view.surface, tone: view.tone, glyph: view.glyph, overline: safe(view.label), className: 'board-node', open: view.open,
    style: `--x:${node.x}px;--y:${node.y}px`, attrs: `id="node-${safe(node.id)}" data-node="${safe(node.id)}" data-context="node" data-id="${safe(node.id)}" ${view.done ? 'data-done' : ''}`,
    controls: `${more('node', node.id, view.title)}${iconButton(`Connect ${view.title}`, 'link', { size: 'sm', className: 'connect', attrs: `data-action="connect" data-connect="${safe(node.id)}" data-id="${safe(node.id)}"` })}`,
  })).join('');
  const lines = board.edges.filter(edge => places.has(edge.from) && places.has(edge.to)).map(edge => {
    const path = edgePath(places.get(edge.from), places.get(edge.to));
    return `<g id="edge-${safe(edge.id)}" data-edge="${safe(edge.id)}"><path class="edge-hit" d="${path}"/><path class="edge" d="${path}"/></g>`;
  }).join('');
  return `<div class="board-layout">
    <section class="board-frame on-paper" aria-label="Board">
      <div class="board-scroll" id="board" tabindex="0" role="region" aria-label="Board surface. Arrow keys move the focused card.">
        <div class="board-surface" style="--w:${size.width}px;--h:${size.height}px;--zoom:${zoom}">
          <svg class="board-lines" width="${size.width}" height="${size.height}" aria-hidden="true">${lines}<path class="edge edge-draft" id="edge-draft" d=""/></svg>
          ${cards}
        </div>
        ${nodes.length ? '' : empty('Start with one thing', 'Drag something in from the list, or add a card and write on it.', button('Add a card', { variant: 'primary', glyph: 'plus', attrs: 'data-action="add-card"' }), 'board')}
      </div>
      <div class="board-tools">${button('Card', { size: 'sm', glyph: 'plus', attrs: 'data-action="add-card"' })}
        <span class="zoom">${iconButton('Zoom out', 'minus', { size: 'sm', attrs: `data-action="zoom" data-value="-1" ${zoom === zooms[0] ? 'disabled' : ''}` })}<small>${Math.round(zoom * 100)}%</small>${iconButton('Zoom in', 'plus', { size: 'sm', attrs: `data-action="zoom" data-value="1" ${zoom === zooms.at(-1) ? 'disabled' : ''}` })}</span></div>
      <div class="day-strip" role="group" aria-label="Drop a card on a day to schedule it">${days.map((date, index) => {
        const planned = db.tasks.filter(task => task.date === date && !task.archived && task.status !== 'done').length;
        return `<div class="day-drop" data-day="${date}"><strong>${index ? friendlyDate(date, weekday) : 'Today'}</strong><small>${planned ? plural(planned, 'task') : 'Free'}</small></div>`;
      }).join('')}</div>
    </section>
    <aside class="tray" aria-labelledby="tray-title">${sectionHeader('Not on the board', '', { id: 'tray-title', caption: 'Drag in, or select to add.' })}
      ${tray.length ? `<div class="list list-plain">${tray.map(({ kind, item }) => row({
        title: safe(item.title || item.name || 'Untitled'), caption: kind === 'task' ? 'Task' : kind === 'note' ? 'Note' : { folder: 'Folder', link: 'Web link' }[item.kind] || 'File',
        lead: kind === 'task' ? emblem(types[item.type].icon, { size: 'sm', tone: types[item.type].tone }) : emblem(kind === 'note' ? 'doc' : fileGlyph(item), { size: 'sm', tone: kind === 'file' ? 'sky' : '' }),
        attrs: `data-action="place" data-value="${kind}" data-id="${safe(item.id)}"`, context: `id="tray-${safe(item.id)}" data-tray="${kind}" data-id="${safe(item.id)}"`,
      })).join('')}</div>` : '<p class="tray-empty">Everything in this project is on the board.</p>'}</aside>
  </div>`;
}
