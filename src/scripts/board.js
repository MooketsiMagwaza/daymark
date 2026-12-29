// The project board: cards you place, lines you draw, and a strip of days to drop work on.
import { addDays, friendlyDate, plural, safe, today, types } from './core.js';
import { boardOf, find } from './data/workspace.js';
import { canvasTone, nodeHeight, nodeWidth, sizeOf } from './data/format.js';
import { facesOf, fileGlyph, more } from './records.js';
import { button, card, empty, emblem, iconButton, row, sectionHeader, toolDock } from './ui.js';

export const grid = 16;
export const zooms = [.5, .75, 1, 1.25];
const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });

// What a board card stands for. Null when its record has been deleted.
export function resolveNode(db, node) {
  const tone = canvasTone(node.extra?.color);
  const edit = `data-action="edit-card" data-id="${safe(node.id)}"`;
  if (node.kind === 'group') return { title: node.text || 'Group', glyph: 'layers', label: '', open: edit, tone, surface: 'panel' };
  // `source` is a file or link another app put here; the card shows it and keeps it.
  if (node.kind === 'text') return { title: node.text || 'Empty card', glyph: { file: 'file', link: 'globe' }[node.source?.type] || 'doc', label: { file: 'File', link: 'Web link' }[node.source?.type] || 'Card', open: edit, tone, surface: tone ? 'tone' : 'panel' };
  const item = find(db, { task: 'tasks', note: 'notes', file: 'files' }[node.kind], node.ref);
  if (!item) return null;
  if (node.kind === 'task') return { title: item.title, glyph: types[item.type].icon, tone: types[item.type].tone, surface: 'tone', label: item.date ? friendlyDate(item.date) : 'No date', open: `data-task="${safe(item.id)}"`, done: item.status === 'done', faces: facesOf(db, item) };
  if (node.kind === 'note') return { title: item.title || 'Untitled', glyph: 'doc', label: 'Page', tone, surface: tone ? 'tone' : 'panel', open: `data-route="notes" data-record="${safe(item.id)}"` };
  return { title: item.name, glyph: fileGlyph(item), label: { folder: 'Folder', link: 'Web link' }[item.kind] || 'File', tone, surface: tone ? 'tone' : 'panel', open: `data-file="${safe(item.id)}"` };
}

// Joins the nearest sides of two cards with a soft curve.
export function edgePath(from, to) {
  const [s, e] = [sizeOf(from), sizeOf(to)];
  const [a, b] = [{ x: from.x + s.w / 2, y: from.y + s.h / 2 }, { x: to.x + e.w / 2, y: to.y + e.h / 2 }];
  const across = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
  const [ex, ey] = [Math.sign(b.x - a.x) || 1, Math.sign(b.y - a.y) || 1];
  const start = across ? { x: a.x + ex * s.w / 2, y: a.y } : { x: a.x, y: a.y + ey * s.h / 2 };
  const end = across ? { x: b.x - ex * e.w / 2, y: b.y } : { x: b.x, y: b.y - ey * e.h / 2 };
  const bend = Math.max(24, (across ? Math.abs(end.x - start.x) : Math.abs(end.y - start.y)) / 2);
  const [c1, c2] = across ? [{ x: start.x + ex * bend, y: start.y }, { x: end.x - ex * bend, y: end.y }] : [{ x: start.x, y: start.y + ey * bend }, { x: end.x, y: end.y - ey * bend }];
  return `M${start.x} ${start.y}C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${end.x} ${end.y}`;
}

// The first open place, reading left to right.
export function freeSpot(nodes, near, size = { w: nodeWidth, h: nodeHeight }) {
  // Beside another card, landing inside its group is right. Anywhere else, a group counts as taken.
  const taken = nodes.filter(node => !near || node.kind !== 'group').map(node => ({ ...node, ...sizeOf(node) }));
  const overlaps = (x, y) => taken.some(node => x < node.x + node.w + grid && x + size.w + grid > node.x && y < node.y + node.h + grid && y + size.h + grid > node.y);
  if (near) {
    const from = { x: near.x + sizeOf(near).w + 5 * grid, y: near.y };
    for (let step = 0; step < 24; step += 1) if (!overlaps(from.x, from.y + step * (nodeHeight + 2 * grid))) return { x: from.x, y: from.y + step * (nodeHeight + 2 * grid) };
  }
  for (let y = 3 * grid; ; y += nodeHeight + 2 * grid) for (let x = 3 * grid; x < 1100; x += nodeWidth + 5 * grid) if (!overlaps(x, y)) return { x, y };
}

export const surfaceSize = nodes => ({ width: Math.max(1280, ...nodes.map(node => node.x + sizeOf(node).w + 240)), height: Math.max(560, ...nodes.map(node => node.y + sizeOf(node).h + 160)) });

// The cards that move with a group: those whose middle is inside it.
export function membersOf(nodes, group) {
  const box = sizeOf(group);
  return nodes.filter(node => { const { w, h } = sizeOf(node); const [x, y] = [node.x + w / 2, node.y + h / 2]; return node.id !== group.id && x > group.x && x < group.x + box.w && y > group.y && y < group.y + box.h; });
}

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
  const place = node => { const { w, h } = sizeOf(node); return `--x:${node.x}px;--y:${node.y}px${node.w || node.kind === 'group' ? `;--node-width:${w}px;--node-height:${h}px;--lines:${Math.max(1, Math.floor((h - 48) / 20))}` : ''}`; };
  const draw = ({ node, view }) => card({
    title: safe(view.title), size: 'sm', surface: view.surface, tone: view.tone, glyph: view.glyph, overline: safe(view.label), className: node.kind === 'group' ? 'board-node board-group' : 'board-node', open: view.open,
    style: place(node), html: `${view.faces ? `<span class="event-corner">${view.faces}</span>` : ''}<span class="resize" data-resize="${safe(node.id)}" aria-hidden="true"></span>`, attrs: `id="node-${safe(node.id)}" data-node="${safe(node.id)}" data-context="node" data-id="${safe(node.id)}" ${view.done ? 'data-done' : ''}`,
    controls: `${more('node', node.id, view.title)}${iconButton(`Connect ${view.title}`, 'link', { size: 'sm', className: 'connect', attrs: `data-action="connect" data-connect="${safe(node.id)}" data-id="${safe(node.id)}"` })}`,
  });
  const isGroup = ({ node }) => node.kind === 'group';
  const groups = nodes.filter(isGroup).map(draw).join('');
  const cards = nodes.filter(entry => !isGroup(entry)).map(draw).join('');
  const lines = board.edges.filter(edge => places.has(edge.from) && places.has(edge.to)).map(edge => {
    const path = edgePath(places.get(edge.from), places.get(edge.to));
    return `<g id="edge-${safe(edge.id)}" data-edge="${safe(edge.id)}"><path class="edge-hit" d="${path}"/><path class="edge" d="${path}"/></g>`;
  }).join('');
  return `<div class="board-layout">
    <section class="board-frame" aria-label="Board">
      <div class="board-scroll" id="board" tabindex="0" role="region" aria-label="Board surface. Arrow keys move the focused card; with Shift, they resize it.">
        <div class="board-surface" style="--w:${size.width}px;--h:${size.height}px;--zoom:${zoom}">
          ${groups}<svg class="board-lines" width="${size.width}" height="${size.height}" aria-hidden="true">${lines}<path class="edge edge-draft" id="edge-draft" d=""/></svg>
          ${cards}
        </div>
        ${nodes.length ? '' : empty('Start with one thing', 'The board shows how the parts of this project belong together.', button('Add a card', { variant: 'primary', glyph: 'plus', attrs: 'data-action="add-card"' }), 'board', { steps: [tray.length ? 'Drag something in from “Not on the board”, or add a card.' : 'Add a card and write on it.', 'Drag its link button onto another card to connect them.', 'Drop it on a day below to plan it.'], topic: 'board' })}
      </div>
      ${toolDock('Put something on the board', [
        { label: 'Card', glyph: 'doc', tone: 'yellow', attrs: 'data-action="add-card"' },
        { label: 'Task', glyph: 'task', tone: 'lilac', attrs: `data-action="new" data-project="${safe(project.id)}"` },
        { label: 'Meeting', glyph: 'video', tone: 'peach', attrs: `data-action="new" data-project="${safe(project.id)}" data-type="meeting"` },
        { label: 'Web link', glyph: 'globe', tone: 'sky', attrs: 'data-action="new-link"' },
        { label: 'Group', glyph: 'layers', tone: 'mint', attrs: 'data-action="add-group"' },
      ])}
      <div class="zoom">${iconButton('Zoom in', 'plus', { attrs: `data-action="zoom" data-value="1" ${zoom === zooms.at(-1) ? 'disabled' : ''}` })}<small>${Math.round(zoom * 100)}%</small>${iconButton('Zoom out', 'minus', { attrs: `data-action="zoom" data-value="-1" ${zoom === zooms[0] ? 'disabled' : ''}` })}</div>
    </section>
    <aside class="tray" aria-label="Plan and add">
      <section aria-labelledby="days-title">${sectionHeader('Give it a day', '', { id: 'days-title', caption: 'Drop a card here to plan it.' })}
        <div class="day-strip" role="group" aria-label="Drop a card on a day to schedule it">${days.map((date, index) => {
          const planned = db.tasks.filter(task => task.date === date && !task.archived && task.status !== 'done').length;
          return `<div class="day-drop" data-day="${date}" ${index ? '' : 'data-today'}><small>${friendlyDate(date, weekday)}</small><strong>${Number(date.slice(-2))}</strong><i>${planned || ''}</i><span class="sr-only">${planned ? plural(planned, 'task') : 'Free'}</span></div>`;
        }).join('')}</div></section>
      <section class="tray-rest" aria-labelledby="tray-title">${sectionHeader('Not on the board', '', { id: 'tray-title', caption: 'Drag in, or select to add.' })}
      ${tray.length ? `<div class="list list-plain">${tray.map(({ kind, item }) => row({
        title: safe(item.title || item.name || 'Untitled'), caption: kind === 'task' ? 'Task' : kind === 'note' ? 'Page' : { folder: 'Folder', link: 'Web link' }[item.kind] || 'File',
        lead: kind === 'task' ? emblem(types[item.type].icon, { size: 'sm', tone: types[item.type].tone }) : emblem(kind === 'note' ? 'doc' : fileGlyph(item), { size: 'sm', tone: kind === 'file' ? 'sky' : '' }),
        attrs: `data-action="place" data-value="${kind}" data-id="${safe(item.id)}"`, context: `id="tray-${safe(item.id)}" data-tray="${kind}" data-id="${safe(item.id)}"`,
      })).join('')}</div>` : `<p class="tray-empty">${nodes.length ? 'Everything in this project is on the board.' : 'Tasks, files, and pages you add to this project appear here.'}</p>`}</section></aside>
  </div>`;
}
