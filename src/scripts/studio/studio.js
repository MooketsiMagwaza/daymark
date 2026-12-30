// The canvas screen: every canvas as a card, or one of them open with its tools, layers, and settings.
import { icon, plural, safe } from '../core.js';
import { activeProjects, find, projectOf, resolveRef } from '../data/workspace.js';
import { more, refTitle } from '../records.js';
import { button, card, empty, glyphs, iconButton, measure, pageHeader, swatches, toolDock } from '../ui.js';
import { boundsOf, boundsOfAll, isBox } from './geometry.js';
import { dashes, frameOf, frameSizes, heads, labelOf, makePiece, paints, papers, pieces, shapes } from './model.js';
import { overlay } from './overlay.js';
import { defs, drawAll, textBox, thumbnail } from './render.js';

export const createStudio = () => ({ id: '', placed: '', tool: 'select', shape: 'rect', route: 'elbow', dash: 'solid', ink: 'pen', side: 'layers', picked: [], inside: '', editing: '', fresh: false, show: -1, x: 0, y: 0, zoom: 1,
  style: { fill: 'lilac', stroke: '', line: 'ink', sticky: 'yellow', pen: { stroke: 'ink', width: 3 }, pencil: { stroke: 'grey', width: 3 }, marker: { stroke: 'yellow', width: 20 } } });
const round = value => Math.round(value * 10) / 10;
const inks = [['pen', 'Pen (P)', 'pen'], ['pencil', 'Pencil (B)', 'pencil'], ['marker', 'Highlighter (M)', 'marker'], ['eraser', 'Eraser (E)', 'eraser'], ['lasso', 'Lasso (Q)', 'lasso']];
const itemGlyph = item => item.kind === 'shape' ? shapes.find(([key]) => key === item.shape)[2] : { frame: 'frame', text: 'text', sticky: 'sticky', image: 'image', record: 'link', line: item.head === 'none' ? 'line' : 'arrow', stroke: item.tool || 'pen' }[item.kind];
export const starts = [['', 'Blank', 'An endless sheet'], ['phone', 'Phone app', 'A screen to draw on'], ['browser', 'Web page', 'A window with a first line'], ['flow', 'Flow', 'Steps joined by arrows'], ['persona', 'Person', 'Who you are making it for']];

/* ---------- Every canvas ---------- */

function gallery(db, state, { pathFor }) {
  const visible = new Set(activeProjects(db).map(project => project.id));
  const list = db.designs.filter(design => visible.has(design.project)).sort((a, b) => b.edited.localeCompare(a.edited));
  const start = ([key, label, caption]) => card({ title: label, note: caption, size: 'sm', className: 'studio-start', surface: 'panel', open: `data-action="new-design" data-value="${key}"`, media: `<span class="studio-start-art">${key ? thumbnail(db, { id: `start-${key}`, items: startItems(key) }) : icon('plus', 20)}</span>` });
  const body = !visible.size ? empty('Start with a project', 'Canvases belong to a project: one thing you are making.', button('New project', { glyph: 'plus', attrs: 'data-action="new-project"' }), 'canvas')
    : `<section class="studio-starts" aria-label="Start a canvas">${starts.map(start).join('')}</section>
      ${list.length ? `<section class="studio-wall" aria-label="Your canvases">${list.map(design => card({ title: safe(design.title || 'Untitled'), size: 'sm', className: 'studio-card', surface: 'panel', heading: 'h2', caption: `${safe(projectOf(db, design.project)?.name || '')} · ${plural(design.items.length, 'thing')}`, media: `<span class="studio-card-art ${projectOf(db, design.project)?.tone || 'lilac'}">${thumbnail(db, design)}</span>`, href: `${pathFor('canvas')}?id=${encodeURIComponent(design.id)}`, open: `data-route="canvas" data-record="${safe(design.id)}"`, attrs: `id="design-${safe(design.id)}" data-context="design" data-id="${safe(design.id)}"`, controls: more('design', design.id, design.title || 'this canvas') })).join('')}</section>`
        : empty('No canvases yet', 'A canvas is for what is easier to draw than to write: a screen, a flow, a rough idea.', '', 'canvas', { steps: ['Pick one of the starting points above.', 'Draw, write, and pull in tasks and pages.', 'Export it, or present it frame by frame.'] })}`;
  return `${pageHeader('Canvas', { caption: 'Draw it, connect it, show it.', actions: visible.size ? button('New canvas', { variant: 'primary', glyph: 'plus', attrs: 'data-action="new-design"' }) : '' })}<div class="screen-scroll">${body}</div>`;
}
let startSerial = 0;
const startCache = {};
const startItems = key => startCache[key] ||= makePiece(key, () => `s${startSerial += 1}`, 0, 0);

/* ---------- One canvas ---------- */

function layers(db, items, studio) {
  const picked = new Set(studio.picked);
  const frames = new Map(items.map(item => [item.id, frameOf(items, item)?.id || '']));
  const line = (item, depth) => `<li id="layer-${safe(item.id)}" style="--depth:${depth}"><button type="button" class="layer" data-action="studio-pick" data-id="${safe(item.id)}" aria-pressed="${picked.has(item.id)}" ${item.hidden ? 'data-hidden' : ''}>${icon(itemGlyph(item), 14)}<span>${safe(titleOf(db, item))}</span></button>${iconButton(item.locked ? `Unlock ${titleOf(db, item)}` : `Lock ${titleOf(db, item)}`, item.locked ? 'lock' : 'unlock', { size: 'sm', className: 'layer-act', attrs: `data-action="studio-flag" data-value="locked" data-id="${safe(item.id)}" ${item.locked ? 'data-on' : ''}` })}${iconButton(item.hidden ? `Show ${titleOf(db, item)}` : `Hide ${titleOf(db, item)}`, item.hidden ? 'eyeOff' : 'eye', { size: 'sm', className: 'layer-act', attrs: `data-action="studio-flag" data-value="hidden" data-id="${safe(item.id)}" ${item.hidden ? 'data-on' : ''}` })}</li>`;
  const top = [...items].reverse();
  const out = top.filter(item => !frames.get(item.id)).map(item => line(item, 0) + (item.kind === 'frame' ? top.filter(child => frames.get(child.id) === item.id).map(child => line(child, 1)).join('') : '')).join('');
  return items.length ? `<ul class="layers">${out}</ul>` : '<p class="studio-hint">Nothing here yet. Pick a tool below and draw.</p>';
}
const shelf = db => `<div class="studio-pieces">${Object.entries(pieces).map(([key, piece]) => `<button type="button" data-action="studio-piece" data-value="${key}"><span>${thumbnail(db, { id: `piece-${key}`, items: startItems(key) })}</span><small>${piece.name}</small></button>`).join('')}</div>`;

const section = (title, body, end = '') => `<section class="studio-section"><h2>${title}${end}</h2>${body}</section>`;
const aligns = [['left', 'Align left', 'alignLeft'], ['center', 'Align centres', 'alignCenter'], ['right', 'Align right', 'alignRight'], ['top', 'Align tops', 'alignTop'], ['middle', 'Align middles', 'alignMiddle'], ['bottom', 'Align bottoms', 'alignBottom']];
const slide = (label, name, value, { min = 0, max = 100, step = 1 } = {}) => `<label class="slide"><span>${label}</span><input type="range" name="${name}" min="${min}" max="${max}" step="${step}" value="${value}" data-change="studio" aria-label="${label}"><output>${value}${name === 'opacity' ? '%' : ''}</output></label>`;

function toolSettings(studio) {
  const { tool, style } = studio;
  if (['pen', 'pencil', 'marker'].includes(tool)) return section(inks.find(([key]) => key === tool)[1].replace(/ \(.*/, ''), `${swatches('Colour', paints, style[tool].stroke, `${tool}.stroke`)}${slide('Size', `${tool}.width`, style[tool].width, { min: 1, max: 40 })}`) + '<p class="studio-hint">Hold still at the end of a stroke and a rough line, box, or circle becomes a clean one.</p>';
  if (tool === 'eraser') return section('Eraser', '<p class="studio-hint">Rubs out ink. Shapes and words stay.</p>');
  if (tool === 'lasso') return section('Lasso', '<p class="studio-hint">Draw around things to select them.</p>');
  if (['line', 'arrow'].includes(tool)) return section(tool === 'line' ? 'Line' : 'Arrow', `${glyphs('Path', [['straight', 'Straight', 'line'], ['elbow', 'Square', 'elbow'], ['curve', 'Curved', 'curve']], studio.route, 'route')}${swatches('Colour', paints, style.line, 'line')}`) + '<p class="studio-hint">Start or end on a shape and the line holds on to it when it moves.</p>';
  if (tool === 'shape') return section('Shape', `${glyphs('Shape', shapes, studio.shape, 'shape')}${swatches('Fill', paints, style.fill, 'fill', { none: 'No fill' })}`);
  if (tool === 'sticky') return section('Sticky note', swatches('Colour', paints.slice(4, 9), style.sticky, 'sticky'));
  if (tool === 'frame') return section('Frame', `<div class="studio-sizes">${frameSizes.map(([key, name, w, h]) => `<button type="button" data-action="studio-frame" data-value="${key}"><span>${name}</span><small>${w} × ${h}</small></button>`).join('')}</div>`);
  return '';
}
function inspector(db, design, studio) {
  const list = design.items.filter(item => studio.picked.includes(item.id));
  if (!list.length) {
    return toolSettings(studio) || `${section('Paper', glyphText(papers, design.paper, 'paper'))}
      ${section('Export', `<div class="studio-row">${['png', 'svg', 'pdf'].map(kind => button(kind.toUpperCase(), { size: 'sm', glyph: 'download', attrs: `data-action="studio-export" data-value="${kind}" aria-label="Export as ${kind.toUpperCase()}"` })).join('')}</div><p class="studio-hint">In a PDF, each frame is a page.</p>`)}
      ${section('Keys', `<dl class="studio-keys">${[['V', 'Select'], ['R', 'Box'], ['A', 'Arrow'], ['T', 'Text'], ['S', 'Sticky'], ['P', 'Pen'], ['Space', 'Move around'], ['Shift 1', 'See it all']].map(([key, text]) => `<div><dt><kbd>${key}</kbd></dt><dd>${text}</dd></div>`).join('')}</dl>`)}`;
  }
  const one = list.length === 1 ? list[0] : null;
  const box = one && isBox(one) ? one : boundsOfAll(list);
  const has = key => list.some(item => key in item);
  const all = key => { const values = new Set(list.filter(item => key in item).map(item => item[key])); return values.size === 1 ? [...values][0] : undefined; };
  const boxes = list.filter(isBox);
  const lines = list.every(item => item.kind === 'line');
  const kinds = one ? titleOf(db, one) : plural(list.length, 'thing');
  return `<header class="studio-what">${icon(one ? itemGlyph(one) : 'layers', 16)}<strong>${safe(kinds)}</strong>${iconButton('More', 'more', { size: 'sm', attrs: `data-popover="studio-item" data-id="" aria-haspopup="menu" aria-expanded="false"` })}</header>
    ${boxes.length ? section('Place', `<div class="measures">${measure('X', 'Across', 'x', round(box.x))}${measure('Y', 'Down', 'y', round(box.y))}${measure('W', 'Width', 'w', round(box.w), { attrs: `min="1" ${one ? '' : 'disabled'}` })}${measure('H', 'Height', 'h', round(box.h), { attrs: `min="1" ${one ? '' : 'disabled'}` })}${one && 'rotate' in one ? measure('↻', 'Turn', 'rotate', Math.round(one.rotate)) : ''}${has('radius') ? measure('◜', 'Corners', 'radius', all('radius') ?? 0, { attrs: 'min="0"' }) : ''}</div>${glyphs('Align', aligns, undefined, '', { action: 'studio-align' })}${list.length > 2 ? glyphs('Spread out', [['x', 'Same gaps across', 'spaceAcross'], ['y', 'Same gaps down', 'spaceDown']], undefined, '', { action: 'studio-distribute' }) : ''}`) : ''}
    ${list.some(item => 'fill' in item) ? section('Fill', swatches('Fill', paints, all('fill'), 'fill', { none: 'No fill', custom: true })) : ''}
    ${has('stroke') ? section(lines ? 'Line' : 'Outline', `${swatches('Outline', paints, all('stroke'), 'stroke', { none: lines || list.every(item => item.kind === 'stroke') ? '' : 'No outline', custom: true })}${slide('Thickness', 'width', all('width') ?? 2, { min: 1, max: 40 })}${has('dash') ? glyphText(dashes, all('dash'), 'dash') : ''}`) : ''}
    ${has('route') ? section('Path', `${glyphs('Path', [['straight', 'Straight', 'line'], ['elbow', 'Square', 'elbow'], ['curve', 'Curved', 'curve']], all('route'), 'route')}${glyphText(heads, all('head'), 'head')}`) : ''}
    ${has('size') ? section('Text', `<div class="measures">${measure('A', 'Text size', 'size', all('size') ?? 16, { attrs: 'min="6" max="400"' })}</div>${glyphText([['400', 'Light'], ['500', 'Regular'], ['700', 'Bold']], String(all('weight')), 'weight')}${glyphs('Lines', [['left', 'Left', 'textLeft'], ['center', 'Centre', 'textCenter'], ['right', 'Right', 'textRight']], all('align'), 'align')}${swatches('Text colour', paints, all('color'), 'color', { custom: true })}`) : ''}
    ${one?.kind === 'shape' ? section('Shape', glyphs('Shape', shapes, one.shape, 'shape')) : ''}
    ${section('Layer', `${slide('Strength', 'opacity', Math.round((all('opacity') ?? 1) * 100))}<div class="studio-row">${glyphs('Order', [['front', 'Bring to front (})', 'toFront'], ['back', 'Send to back ({)', 'toBack']], undefined, '', { action: 'studio-order' })}${glyphs('More', [['duplicate', 'Duplicate (Ctrl D)', 'copy'], ...(list.length > 1 ? [['group', 'Group (Ctrl G)', 'layers']] : []), ['lock', list.every(item => item.locked) ? 'Unlock' : 'Lock', list.every(item => item.locked) ? 'lock' : 'unlock'], ['delete', 'Delete', 'trash']], undefined, '', { action: 'studio-do' })}</div>`)}`;
}
const glyphText = (options, value, key) => `<div class="segments studio-choice" role="group">${options.map(([name, label]) => `<button type="button" data-action="studio-set" data-value="${key}:${name}" aria-pressed="${name === value}">${label}</button>`).join('')}</div>`;

function dock(studio) {
  const on = (...tools) => `aria-pressed="${tools.includes(studio.tool)}"`;
  const pickTool = (tool, label, glyph, tone) => ({ label, glyph, tone, attrs: `data-action="studio-tool" data-value="${tool}" ${on(tool)}` });
  const kindOf = (list, value) => list.find(([key]) => key === value);
  const [, shapeName, shapeGlyph] = kindOf(shapes, studio.shape);
  const [ink, inkName, inkGlyph] = kindOf(inks, studio.ink);
  const menu = (kind, label) => `<button type="button" class="tool-more" data-popover="${kind}" data-id="" aria-label="${label}" title="${label}" aria-haspopup="menu" aria-expanded="false">${icon('up', 14)}</button>`;
  return toolDock('Tools', [pickTool('select', 'Select (V)', 'cursor'), pickTool('hand', 'Move around (H)', 'hand'), '|', pickTool('frame', 'Frame (F)', 'frame', 'sky'), pickTool('shape', `${shapeName} (R)`, shapeGlyph, 'lilac'), menu('studio-shapes', 'More shapes'), pickTool('arrow', 'Arrow (A)', 'arrow', 'mint'), pickTool('text', 'Text (T)', 'text', 'peach'), pickTool('sticky', 'Sticky note (S)', 'sticky', 'yellow'), pickTool(ink, inkName, inkGlyph, 'sky'), menu('studio-inks', 'More drawing tools'), '|',
    { label: 'Picture', glyph: 'image', attrs: 'data-action="studio-picture"' }, { label: 'Something from Daymark', glyph: 'link', attrs: 'data-action="studio-insert"' }]);
}

function editor(db, state, design, { pathFor }) {
  const { studio } = state;
  const { items } = design;
  const viewer = state.team?.user.role === 'viewer';
  const showing = studio.show >= 0;
  const shown = studio.editing ? items.map(item => item.id !== studio.editing ? item : item.kind === 'frame' ? { ...item, name: ' ' } : { ...item, text: '' }) : items;
  let step = 24 * studio.zoom;
  while (step < 14) step *= 2;
  while (step > 60) step /= 2;
  return `<h1 class="sr-only" tabindex="-1">${safe(design.title || 'Untitled')}</h1><section id="studio" class="studio" data-paper="${design.paper}" aria-label="Canvas" ${showing ? 'data-showing' : ''} style="--px:${studio.x}px;--py:${studio.y}px;--step:${step}px">
    <svg id="studio-stage" class="studio-stage" data-tool="${studio.tool}" tabindex="0" role="application" aria-label="${safe(design.title || 'Untitled')}. Use the list of layers to choose a thing, and the arrow keys to move it.">${defs}<g id="studio-view" transform="translate(${studio.x} ${studio.y}) scale(${studio.zoom})"><g id="studio-items">${drawAll(shown, { db, scale: studio.zoom })}</g></g><g id="studio-over">${overlay(items, studio, { viewer })}</g></svg>
    <div id="studio-people" class="studio-people" aria-hidden="true"></div>
    ${studio.editing ? writer(items.find(item => item.id === studio.editing), studio) : ''}
    ${showing ? '' : `<header class="studio-head"><div class="studio-name">${iconButton('All canvases', 'left', { attrs: 'data-route="canvas" data-record=""' })}<input class="studio-title" id="studio-title" value="${safe(design.title)}" placeholder="Untitled" maxlength="90" aria-label="Name of this canvas" data-change="design-title" ${viewer ? 'readonly' : ''}><small>${safe(projectOf(db, design.project)?.name || '')}</small>${more('design', design.id, design.title || 'this canvas', { size: 'md' })}</div>
      <div class="studio-top">${iconButton('Panels', 'layers', { attrs: `data-action="studio-panels" aria-pressed="${Boolean(studio.side)}"` })}<span class="studio-zoom">${iconButton('Zoom out', 'minus', { size: 'sm', attrs: 'data-action="studio-zoom" data-value="out"' })}<button type="button" id="studio-zoom" data-action="studio-zoom" data-value="fit" title="See it all (Shift 1)">${Math.round(studio.zoom * 100)}%</button>${iconButton('Zoom in', 'plus', { size: 'sm', attrs: 'data-action="studio-zoom" data-value="in"' })}</span>${button('Present', { variant: 'primary', glyph: 'play', attrs: 'data-action="studio-do" data-value="present"' })}</div></header>`}
    ${studio.side && !showing ? `<aside class="studio-panel studio-left" aria-label="Layers and pieces"><div class="segments studio-choice" role="group" aria-label="Panel"><button type="button" data-action="studio-side" data-value="layers" aria-pressed="${studio.side === 'layers'}">Layers</button><button type="button" data-action="studio-side" data-value="pieces" aria-pressed="${studio.side === 'pieces'}">Pieces</button></div>${studio.side === 'pieces' ? shelf(db) : layers(db, items, studio)}</aside>
      ${viewer ? '' : `<aside class="studio-panel studio-right" id="studio-settings" aria-label="Settings">${inspector(db, design, studio)}</aside>`}` : ''}
    ${showing ? presenting(items, studio) : viewer ? '' : dock(studio)}</section>`;
}
function presenting(items, studio) {
  const frames = items.filter(item => item.kind === 'frame' && !item.hidden);
  return toolDock('Presenting', [{ label: 'Back', glyph: 'left', attrs: `data-action="studio-present" data-value="back" ${studio.show ? '' : 'disabled'}` }, `<span class="studio-count">${studio.show + 1} / ${frames.length}</span>`, { label: 'Next', glyph: 'chevron', attrs: `data-action="studio-present" data-value="next" ${studio.show < frames.length - 1 ? '' : 'disabled'}` }, { label: 'Stop presenting', glyph: 'close', tone: 'peach', attrs: 'data-action="studio-present" data-value="end"' }]);
}
// The words of one thing, in a real text box laid exactly over it.
function writer(item, studio) {
  if (!item) return '';
  const label = item.kind === 'line' || item.kind === 'frame';
  const { x, y, w, h } = boundsOf(item);
  const box = item.kind === 'frame' ? { x: item.x, y: item.y - 28 / studio.zoom, w: 200 / studio.zoom, h: 24 / studio.zoom } : label ? { x: x + w / 2 - 80 / studio.zoom, y: y + h / 2 - 14 / studio.zoom, w: 160 / studio.zoom, h: 28 / studio.zoom } : textBox(item);
  const css = { x: box.x * studio.zoom + studio.x, y: box.y * studio.zoom + studio.y, w: Math.max(24, (item.kind === 'text' && studio.fresh ? Math.max(box.w, 320) : box.w) * studio.zoom), h: box.h * studio.zoom, size: label ? 14 : item.size * studio.zoom };
  return `<div id="studio-write" class="studio-write" data-kind="${item.kind}" data-align="${label ? 'center' : item.align}" style="--x:${css.x}px;--y:${css.y}px;--w:${css.w}px;--h:${css.h}px;--size:${css.size}px;--weight:${label ? 600 : item.weight};--ink:${item.color?.startsWith('#') ? safe(item.color) : `var(--paint-${item.color || 'ink'})`};--turn:${item.rotate || 0}deg"><textarea id="studio-words" rows="1" aria-label="Words" maxlength="4000" spellcheck="true">${safe(item.kind === 'frame' ? item.name : item.text)}</textarea></div>`;
}

// Something from Daymark goes by its own name.
const titleOf = (db, item) => { const found = item.kind === 'record' && !item.name && resolveRef(db, item.ref); return found ? refTitle(found.item) : labelOf(item); };

export function renderStudio(db, state, links) {
  const design = find(db, 'designs', state.studio.id);
  if (design) return editor(db, state, design, links);
  if (state.studio.id) return empty('This canvas isn’t here', 'It may have been deleted, or the link is from another workspace.', button('All canvases', { variant: 'primary', attrs: 'data-route="canvas" data-record=""' }), 'canvas');
  return gallery(db, state, links);
}
