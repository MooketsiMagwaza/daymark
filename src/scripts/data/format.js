// How a workspace looks on disk. One ordinary folder per project, readable without Daymark:
//   <project>/project.json   details, tasks, and links to files
//   <project>/notes/*.md     notes
//   <project>/mindmaps/*.md  mind maps, as nested lists
//   <project>/canvases/*.json  canvases: shapes, text, and ink
//   <project>/board.canvas   JSON Canvas 1.0, opens in other apps
//   <project>/log.json       the log
//   .daymark/settings.json   preferences
//   .daymark/people.json     who works on these projects
//   .daymark/calendars.json  events from calendars the person added
import { blocksToMarkdown, markdownToBlocks } from './blocks.js';
import { markdownToMindmap, mindmapToMarkdown } from './mindmap.js';
import { SCHEMA, boardOf, find, repair } from './workspace.js';

export const nodeWidth = 208;
export const nodeHeight = 96;
export const groupSize = { w: 480, h: 320 };
export const sizeOf = node => ({ w: node.w || (node.kind === 'group' ? groupSize.w : nodeWidth), h: node.h || (node.kind === 'group' ? groupSize.h : nodeHeight) });

export function slug(value, fallback = 'untitled') {
  // Letters of any language are kept. Characters that Windows, macOS, or Linux refuse are not.
  const name = String(value).normalize('NFC').replace(/[^\p{L}\p{N} _-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return !name || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name) ? `${fallback}${name ? ` ${name}` : ''}` : name;
}
function unique(name, taken) {
  let result = name;
  for (let index = 2; taken.has(result.toLowerCase()); index += 1) result = `${name} ${index}`;
  taken.add(result.toLowerCase());
  return result;
}

export function noteToMarkdown(note) {
  const extra = ['folder', 'icon', 'cover', 'edited'].filter(key => note[key]).map(key => `${key}: ${note[key]}`);
  const head = ['---', `id: ${note.id}`, ...(note.tags.length ? [`tags: [${note.tags.join(', ')}]`] : []), ...extra, '---', '', `# ${note.title.replace(/\n/g, ' ')}`, ''];
  return `${[...head, blocksToMarkdown(note.blocks)].join('\n').trimEnd()}\n`;
}

export function markdownToNote(source, path) {
  let rest = source.replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
  const note = { id: `file:${path}`, title: '', tags: [], blocks: [] };
  const front = rest.match(/^---\n([\s\S]*?)\n---\n?/);
  if (front) {
    rest = rest.slice(front[0].length);
    const read = key => front[1].match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1].trim() || '';
    note.id = read('id') || note.id;
    note.tags = (front[1].match(/^tags:\s*\[?([^\]\n]*)\]?$/m)?.[1] || '').split(',').map(tag => tag.trim()).filter(Boolean);
    for (const key of ['folder', 'icon', 'cover', 'edited']) if (read(key)) note[key] = read(key);
  }
  // The first line is the title when it is a title.
  const title = rest.match(/^\s*# +([^\n]*)(?:\n|$)/);
  if (title) { note.title = title[1].trim(); rest = rest.slice(title[0].length); }
  note.blocks = markdownToBlocks(rest);
  if (!note.title) note.title = title ? '' : path.split('/').at(-1).replace(/\.md$/i, '');
  if (!note.blocks.length) note.blocks.push({ id: 'b1', type: 'text', text: '' });
  return note;
}

export const canvasColor = { peach: '1', yellow: '3', mint: '4', sky: '5', lilac: '6' };
// JSON Canvas numbers its colours. Orange has no tone here, so it borrows the nearest; a hex colour is kept but not shown.
export const canvasTone = color => ({ 2: 'peach', ...Object.fromEntries(Object.entries(canvasColor).map(([tone, key]) => [key, tone])) })[color] || '';
export function boardToCanvas(db, project, notePaths) {
  const { nodes, edges } = boardOf(db, project.id);
  return `${JSON.stringify({
    nodes: nodes.map(node => {
      const { w, h } = sizeOf(node);
      // `extra` is whatever another app wrote that Daymark does not use. It goes back as it came.
      const base = { id: node.id, x: node.x, y: node.y, width: w, height: h, ...node.extra, daymark: { kind: node.kind, ref: node.ref || undefined, sized: node.w ? true : undefined } };
      if (node.kind === 'group') return { ...base, type: 'group', label: node.text };
      if (node.source) return { ...base, ...node.source };
      const file = node.kind === 'file' && find(db, 'files', node.ref);
      const task = node.kind === 'task' && find(db, 'tasks', node.ref);
      if (node.kind === 'note') return { ...base, type: 'file', file: notePaths.get(node.ref) || '' };
      if (file && file.kind === 'link') return { ...base, type: 'link', url: file.url };
      if (file) return { ...base, type: 'file', file: file.path };
      return { ...base, type: 'text', text: task ? task.title : node.text, ...(task && !node.extra?.color ? { color: canvasColor.lilac } : {}) };
    }),
    edges: edges.map(edge => ({ id: edge.id, fromNode: edge.from, toNode: edge.to, ...edge.extra })),
  }, null, 2)}\n`;
}

// One line for each thing, so a change to one is a change to one line.
export const designToText = ({ items, ...design }) => `${JSON.stringify({ daymark: SCHEMA, ...design }, null, 2).slice(0, -2)},\n  "items": [${items.map(item => `\n    ${JSON.stringify(item)}`).join(',')}\n  ]\n}\n`;

// Returns Map(path -> { id, text }). The id lets a renamed note be moved instead of deleted and rewritten.
export function toFiles(db, reserved = []) {
  const files = new Map();
  const dirs = new Set(['.daymark', ...reserved]);
  for (const project of db.projects) {
    const dir = unique(project.dir || slug(project.name, 'project'), dirs);
    project.dir = dir;
    const notePaths = new Map();
    const names = new Set();
    for (const note of db.notes.filter(item => item.project === project.id)) {
      const path = `${dir}/notes/${unique(slug(note.title), names)}.md`;
      notePaths.set(note.id, path.slice(dir.length + 1));
      files.set(path, { id: `note:${note.id}`, text: noteToMarkdown(note) });
    }
    const maps = new Set();
    for (const map of db.mindmaps.filter(item => item.project === project.id)) files.set(`${dir}/mindmaps/${unique(slug(map.title), maps)}.md`, { id: `mindmap:${map.id}`, text: mindmapToMarkdown(map) });
    const canvases = new Set();
    for (const { project: owner, ...design } of db.designs.filter(item => item.project === project.id)) files.set(`${dir}/canvases/${unique(slug(design.title), canvases)}.json`, { id: `design:${design.id}`, text: designToText(design) });
    const own = table => db[table].filter(item => item.project === project.id).map(({ project: owner, ...item }) => item);
    const { dir: folder, ...details } = project;
    files.set(`${dir}/project.json`, { id: `project:${project.id}`, text: `${JSON.stringify({ daymark: SCHEMA, ...details, tasks: own('tasks'), files: own('files') }, null, 2)}\n` });
    if (boardOf(db, project.id).nodes.length) files.set(`${dir}/board.canvas`, { id: `board:${project.id}`, text: boardToCanvas(db, project, notePaths) });
    const log = own('log');
    if (log.length) files.set(`${dir}/log.json`, { id: `log:${project.id}`, text: `${JSON.stringify(log, null, 2)}\n` });
  }
  if (db.calendars.length) files.set('.daymark/calendars.json', { id: 'calendars', text: `${JSON.stringify(db.calendars, null, 1)}\n` });
  if (db.people.length) files.set('.daymark/people.json', { id: 'people', text: `${JSON.stringify(db.people, null, 2)}\n` });
  files.set('.daymark/settings.json', { id: 'settings', text: `${JSON.stringify(db.settings, null, 2)}\n` });
  return files;
}

function fromCanvas(canvas, notes) {
  const items = (Array.isArray(canvas.nodes) ? canvas.nodes : []).filter(node => node && typeof node === 'object');
  // Other apps place cards around zero. This board starts at the top left, so everything moves together.
  const shift = axis => { const least = Math.min(...items.map(node => node[axis]).filter(Number.isFinite)); return least < 0 ? 32 - least : 0; };
  const [dx, dy] = [shift('x'), shift('y')];
  return {
    nodes: items.map(({ id, x, y, width, height, type, text, label, file, subpath, url, daymark, ...extra }) => {
      const usual = type !== 'group' && width === nodeWidth && height === nodeHeight;
      const place = { id, x: x + dx, y: y + dy, ...(usual && !daymark?.sized ? {} : { w: width, h: height }), ...(Object.keys(extra).length ? { extra } : {}) };
      if (type === 'group') return { ...place, kind: 'group', text: label || '' };
      if (daymark?.ref) {
        // The lilac on a task is written by Daymark, so it is not a choice to keep.
        if (daymark.kind === 'task' && extra.color === canvasColor.lilac) { const { color, ...rest } = extra; if (Object.keys(rest).length) place.extra = rest; else delete place.extra; }
        return { ...place, kind: daymark.kind, ref: daymark.ref };
      }
      // Cards added in another app: match a note by its path, otherwise show the words and keep what it pointed to.
      if (type === 'file' && notes.has(file)) return { ...place, kind: 'note', ref: notes.get(file) };
      const source = type === 'file' ? { type, file, ...(subpath ? { subpath } : {}) } : type === 'link' ? { type, url } : null;
      return { ...place, kind: 'text', text: text || label || url || file || '', ...(source ? { source } : {}) };
    }),
    edges: (Array.isArray(canvas.edges) ? canvas.edges : []).filter(edge => edge && typeof edge === 'object').map(({ id, fromNode, toNode, ...extra }) => ({ id, from: fromNode, to: toNode, ...(Object.keys(extra).length ? { extra } : {}) })),
  };
}

// `entries` is [{ path, text }]. Files that cannot be read are reported, never overwritten.
export function fromFiles(entries) {
  const raw = { projects: [], tasks: [], notes: [], files: [], boards: [], mindmaps: [], designs: [], log: [] };
  const unreadable = [];
  const byPath = new Map(entries.map(entry => [entry.path, entry.text]));
  const json = path => { try { return JSON.parse(byPath.get(path)); } catch { unreadable.push(path); return null; } };
  for (const { path } of entries) {
    const dir = path.match(/^([^/]+)\/project\.json$/)?.[1];
    if (!dir) continue;
    const details = json(path);
    if (!details?.id) { if (details) unreadable.push(path); continue; }
    const { tasks, files, daymark, ...project } = details;
    const own = list => (Array.isArray(list) ? list : []).map(item => ({ ...item, project: project.id }));
    raw.projects.push({ ...project, dir });
    raw.tasks.push(...own(tasks));
    raw.files.push(...own(files));
    if (byPath.has(`${dir}/log.json`)) raw.log.push(...own(json(`${dir}/log.json`)));
    const notes = new Map();
    for (const entry of entries) if (entry.path.startsWith(`${dir}/mindmaps/`) && /\.md$/i.test(entry.path)) raw.mindmaps.push({ ...markdownToMindmap(entry.text, entry.path), project: project.id });
    for (const entry of entries) {
      if (!entry.path.startsWith(`${dir}/notes/`) || !/\.md$/i.test(entry.path)) continue;
      const note = { ...markdownToNote(entry.text, entry.path), project: project.id };
      raw.notes.push(note);
      notes.set(entry.path.slice(dir.length + 1), note.id);
    }
    for (const entry of entries) {
      if (!entry.path.startsWith(`${dir}/canvases/`) || !/\.json$/i.test(entry.path)) continue;
      const { daymark: written, ...design } = json(entry.path) || {};
      if (design.id) raw.designs.push({ ...design, project: project.id }); else if (Object.keys(design).length) unreadable.push(entry.path);
    }
    const canvas = byPath.has(`${dir}/board.canvas`) && json(`${dir}/board.canvas`);
    if (canvas) raw.boards.push({
      id: project.id,
      ...fromCanvas(canvas, notes),
    });
  }
  if (byPath.has('.daymark/settings.json')) raw.settings = json('.daymark/settings.json') || undefined;
  if (byPath.has('.daymark/calendars.json')) raw.calendars = json('.daymark/calendars.json') || [];
  if (byPath.has('.daymark/people.json')) raw.people = json('.daymark/people.json') || [];
  return { db: repair(raw), unreadable };
}

// The smallest set of file operations that turns one saved state into the next.
export function planWrites(before, after) {
  const operations = [];
  const oldPaths = new Map([...before].map(([path, entry]) => [entry.id, path]));
  const kept = new Set([...after.values()].map(entry => entry.id));
  const moves = [...after].map(([path, entry]) => ({ kind: 'move', from: oldPaths.get(entry.id), path })).filter(move => move.from && move.from !== move.path);
  // When names are swapped, step through a temporary name so neither file lands on the other.
  if (moves.some(move => before.has(move.path))) {
    operations.push(...moves.map((move, index) => ({ kind: 'move', from: move.from, path: `.daymark/moving/${index}` })), ...moves.map((move, index) => ({ kind: 'move', from: `.daymark/moving/${index}`, path: move.path })));
  } else operations.push(...moves);
  for (const [path, entry] of before) if (!kept.has(entry.id)) operations.unshift({ kind: 'trash', path });
  for (const [path, entry] of after) {
    const from = oldPaths.get(entry.id);
    if (!from || before.get(from).text !== entry.text) operations.push({ kind: 'write', path, text: entry.text, was: from ? before.get(from).text : null });
  }
  return operations;
}
