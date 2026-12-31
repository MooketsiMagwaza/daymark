// The mind map tab: one idea in the middle, and branches that arrange themselves.
import { icon, safe } from './core.js';
import { find } from './data/workspace.js';
import { layout, withItem } from './data/mindmap.js';
import { zooms } from './board.js';
import { branch, more, projectImage } from './records.js';
import { button, empty, iconButton, select, toolbar } from './ui.js';

export const mapsOf = (db, project) => db.mindmaps.filter(map => map.project === project);
export const openMap = state => { const maps = mapsOf(state.db, state.projectId); return maps.find(map => map.id === state.mindId) || maps[0]; };
export const refTables = { task: 'tasks', note: 'notes', file: 'files' };
export const refOf = (db, ref) => { const at = ref.indexOf(':'); return at < 0 ? null : find(db, refTables[ref.slice(0, at)], ref.slice(at + 1)) || null; };

const curve = ({ parent, ...node }) => {
  if (node.below) {
    const mid = parent.x + parent.w / 2;
    const edge = node.left ? node.x + node.w : node.x;
    const y = node.y + node.h / 2;
    return `M${mid} ${parent.y + parent.h} V${y - 12} Q${mid} ${y} ${edge} ${y}`;
  }
  const start = node.left ? parent.x : parent.x + parent.w;
  const end = node.left ? node.x + node.w : node.x;
  const [from, to, bend] = [parent.y + parent.h / 2, node.y + node.h / 2, (end - start) / 2];
  return `M${start} ${from}C${start + bend} ${from} ${end - bend} ${to} ${end} ${to}`;
};

export function drawMap(db, map, { folded = {}, selected = '', edit = null, zoom = 1, art = '', phone = false } = {}) {
  // A branch being written is drawn in its place before it is saved.
  const items = edit?.spot ? withItem(map.items, edit.spot, { id: edit.id, text: '', ref: '', tone: 'lilac', editing: true }) : map.items.map(item => item.id === edit?.id ? { ...item, editing: true } : item);
  const { nodes, width, height } = layout({ ...map, items }, folded, { artwork: Boolean(art), phone });
  nodes[0].map = map.id;
  const focus = nodes.some(node => node.id === selected) ? selected : '';
  const siblings = node => node.parent ? node.parent.children : [node];
  return `<div class="mind-surface" role="tree" aria-label="${safe(map.title || 'Mind map')}" style="--w:${width}px;--h:${height}px;--zoom:${zoom}">
    <svg class="mind-lines" width="${width}" height="${height}" aria-hidden="true">${nodes.filter(node => node.parent).map(node => `<path id="line-${safe(node.id)}" class="${node.tone}" d="${curve(node)}"/>`).join('')}</svg>
    ${nodes.map(node => {
      const record = node.item?.ref ? refOf(db, node.item.ref) : null;
      return branch({
        id: node.id, illustrated: node.illustrated, compact: node.below, art: node.depth ? '' : art, text: node.id ? node.item.text : map.title, level: node.depth, tone: node.tone, record, kind: node.item?.ref.split(':')[0], place: node, at: siblings(node).indexOf(node) + 1, of: siblings(node).length,
        folded: Boolean(folded[node.id]) && node.more > 0, below: node.more || 0, left: node.left, selected: focus === node.id, editing: edit?.id === node.id && (Boolean(node.id) || edit.root) ? edit : null,
      });
    }).join('')}
    <svg class="mind-ink" aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none">
      ${(map.ink || []).map(line => `<polyline data-stroke="${safe(line.id)}" points="${safe(line.points.join(' '))}"/>`).join('')}
    </svg></div>`;
}

export function renderMindmaps(db, project, state, base = '') {
  const map = openMap(state);
  if (!map) return empty('Think before you plan', 'Start from one idea and type what it makes you think of. The branches arrange themselves.', button('New mind map', { glyph: 'plus', attrs: 'data-action="new-mindmap"' }), 'mindmap', { steps: ['Name the idea in the middle.', 'Tab adds a branch under it. Enter adds one beside it.', 'Turn the branches worth keeping into tasks.'], topic: 'mindmap' });
  const maps = mapsOf(db, project.id);
  const id = safe(state.branch);
  const chosen = map.items.some(item => item.id === state.branch);
  return `${maps.length > 1 ? toolbar(`<label><span class="sr-only">Mind map</span>${select('mindmap', maps.map(item => [item.id, item.title || 'Untitled']), map.id, { id: 'mindmap-choice', attrs: 'data-change="mindmap"' })}</label>`, '') : ''}
    <section class="mind-frame" data-ink="${state.mapTool}" aria-label="Mind map">
      ${state.team?.user.role === 'viewer' ? '' : `<div class="mind-tools on-frame" role="group" aria-label="Draw on this map">
        ${iconButton('Pencil', 'pencil', { attrs: `data-action="map-tool" data-value="pencil" aria-pressed="${state.mapTool === 'pencil'}"` })}
        ${iconButton('Erase a stroke', 'eraser', { attrs: `data-action="map-tool" data-value="eraser" aria-pressed="${state.mapTool === 'eraser'}"` })}
        ${state.mapTool ? button('Done', { size: 'sm', attrs: 'data-action="map-tool" data-value=""' }) : ''}
      </div>`}
      <div class="mind-scroll" id="mind">${drawMap(db, map, { folded: state.folded, selected: state.branch, edit: state.mindEdit, zoom: state.zoom, phone: state.phone, art: project.art && db.settings.artwork ? projectImage(base, project.art) : '' })}</div>
      <p class="mind-hint" aria-hidden="true"><kbd>Tab</kbd> under <kbd>Enter</kbd> beside <kbd>Space</kbd> fold</p>
      <div class="board-tools on-frame">${button('Under', { size: 'sm', glyph: 'plus', attrs: `data-action="branch-add" data-value="under" title="New branch under the chosen one"` })}${button('Beside', { size: 'sm', glyph: 'plus', attrs: `data-action="branch-add" data-value="beside" ${chosen ? '' : 'disabled'} title="New branch beside the chosen one"` })}${more(chosen ? 'branch' : 'mindmap', chosen ? state.branch : map.id, chosen ? 'the chosen branch' : 'this mind map')}
        <span class="zoom">${iconButton('Zoom out', 'minus', { size: 'sm', attrs: `data-action="zoom" data-value="-1" ${state.zoom === zooms[0] ? 'disabled' : ''}` })}<small>${Math.round(state.zoom * 100)}%</small>${iconButton('Zoom in', 'plus', { size: 'sm', attrs: `data-action="zoom" data-value="1" ${state.zoom === zooms.at(-1) ? 'disabled' : ''}` })}</span></div>
    </section>`;
}
