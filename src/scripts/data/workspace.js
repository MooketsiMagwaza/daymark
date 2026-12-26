// The workspace: what a record contains, how damaged data is repaired, and how every change can be undone.
import { artworks, colorModes, defaults, newId, palettes, tones, types } from '../core.js';

export const SCHEMA = 2;
export const tables = ['projects', 'tasks', 'notes', 'files', 'boards', 'log'];
export const emptyWorkspace = () => ({ schema: SCHEMA, ...Object.fromEntries(tables.map(name => [name, []])), settings: { ...defaults } });

const text = (value, fallback = '') => typeof value === 'string' ? value : fallback;
const list = value => Array.isArray(value) ? value : [];
const oneOf = (options, value, fallback) => options.some(([key]) => key === value) ? value : fallback;
const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const isTime = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const strings = value => list(value).filter(item => typeof item === 'string' && item);
const number = (value, fallback) => Number.isFinite(value) ? value : fallback;

export const cleanTags = value => [...new Set((Array.isArray(value) ? value : String(value || '').split(/[,\s]+/)).map(tag => String(tag).trim().replace(/^#+/, '').toLowerCase()).filter(Boolean))].slice(0, 12);

const shape = {
  projects: item => ({ ...item, name: text(item.name, 'Untitled project'), key: text(item.key, 'DM').slice(0, 4), tone: oneOf(tones, item.tone, 'lilac'), art: oneOf(artworks, item.art, ''), summary: text(item.summary), target: isDate(item.target) ? item.target : '', archived: Boolean(item.archived), dir: text(item.dir) }),
  tasks: item => ({
    ...item, title: text(item.title, 'Untitled task'), project: text(item.project), number: number(item.number, 0), type: types[item.type] ? item.type : 'task',
    date: isDate(item.date) ? item.date : '', time: isTime(item.time) ? item.time : '09:00', duration: Math.min(600, Math.max(15, number(item.duration, 60))),
    status: item.status === 'done' ? 'done' : 'open', stage: item.status === 'done' ? 'done' : item.stage === 'progress' ? 'progress' : 'todo', doneOn: isDate(item.doneOn) ? item.doneOn : '',
    priority: item.priority === 'high' ? 'high' : 'normal', description: text(item.description), url: text(item.url), archived: Boolean(item.archived),
    checklist: list(item.checklist).filter(step => step?.label).map(step => ({ label: String(step.label), done: Boolean(step.done) })), links: strings(item.links), tags: cleanTags(item.tags),
  }),
  notes: item => ({ ...item, title: text(item.title), project: text(item.project), tags: cleanTags(item.tags), blocks: list(item.blocks).filter(block => ['text', 'heading', 'check'].includes(block?.type)).map(block => ({ type: block.type, text: text(block.text), ...(block.type === 'check' ? { done: Boolean(block.done) } : {}) })) }),
  files: item => ({ ...item, name: text(item.name, 'Untitled'), project: text(item.project), parent: text(item.parent), kind: ['file', 'folder', 'link'].includes(item.kind) ? item.kind : 'file', path: text(item.path), url: text(item.url), size: number(item.size, null), modified: text(item.modified), mode: item.mode === 'kept' ? 'kept' : 'linked', tags: cleanTags(item.tags), note: text(item.note) }),
  boards: item => {
    const nodes = list(item.nodes).filter(node => node?.id && ['text', 'task', 'note', 'file'].includes(node.kind)).map(node => ({ ...node, x: Math.max(0, number(node.x, 32)), y: Math.max(0, number(node.y, 32)), text: text(node.text), ref: text(node.ref) }));
    const ids = new Set(nodes.map(node => node.id));
    return { ...item, nodes, edges: list(item.edges).filter(edge => edge?.id && ids.has(edge.from) && ids.has(edge.to)) };
  },
  log: item => ({ ...item, project: text(item.project), at: Number.isNaN(Date.parse(item.at)) ? new Date(0).toISOString() : item.at, kind: item.kind === 'change' ? 'change' : 'note', text: text(item.text) }),
};

// Repairs what it can and drops only what has no identity. Records whose project is gone are kept in "Recovered".
export function repair(raw) {
  const db = emptyWorkspace();
  if (!raw || typeof raw !== 'object') return db;
  for (const name of tables) {
    const seen = new Set();
    db[name] = list(raw[name]).filter(item => item && typeof item.id === 'string' && item.id && !seen.has(item.id) && seen.add(item.id)).map(shape[name]);
  }
  const ids = new Set(db.projects.map(project => project.id));
  const orphans = ['tasks', 'notes', 'files', 'log'].flatMap(name => db[name].filter(item => !ids.has(item.project)));
  if (orphans.length) {
    if (!ids.has('recovered')) db.projects.push(shape.projects({ id: 'recovered', name: 'Recovered', key: 'RE', summary: 'Items whose project could not be found.' }));
    for (const item of orphans) item.project = 'recovered';
  }
  db.boards = db.boards.filter(board => ids.has(board.id));
  for (const project of db.projects) {
    let next = Math.max(0, ...db.tasks.filter(task => task.project === project.id).map(task => task.number));
    for (const task of db.tasks) if (task.project === project.id && !task.number) task.number = next += 1;
  }
  const settings = { ...defaults, ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}) };
  settings.theme = oneOf(colorModes, settings.theme, defaults.theme);
  settings.palette = oneOf(palettes, settings.palette, defaults.palette);
  settings.name = text(settings.name).trim() || defaults.name;
  db.settings = settings;
  return db;
}

/* ---------- Lookups ---------- */

export const find = (db, table, id) => db[table].find(item => item.id === id);
export const projectOf = (db, id) => find(db, 'projects', id);
export const activeProjects = db => db.projects.filter(project => !project.archived);
export const activeTasks = db => {
  const hidden = new Set(db.projects.filter(project => project.archived).map(project => project.id));
  return db.tasks.filter(task => !task.archived && !hidden.has(task.project));
};
export const boardOf = (db, id) => find(db, 'boards', id) || { id, nodes: [], edges: [] };
export const taskKey = (db, task) => `${projectOf(db, task.project)?.key || 'DM'}-${task.number}`;
export const stageLabel = task => ({ done: 'Done', progress: 'In progress', todo: 'To do' })[task.status === 'done' ? 'done' : task.stage] || 'To do';
export const nextNumber = (db, project) => Math.max(0, ...db.tasks.filter(task => task.project === project).map(task => task.number)) + 1;

export function newKey(db, name) {
  const words = name.toUpperCase().replace(/[^A-Z0-9 ]/g, '').split(/\s+/).filter(Boolean);
  const stem = (words.length > 1 ? words.map(word => word[0]).join('') : words[0] || 'PR').slice(0, 2).padEnd(2, 'X');
  const taken = new Set(db.projects.map(project => project.key));
  if (!taken.has(stem)) return stem;
  for (let index = 2; ; index += 1) if (!taken.has(`${stem}${index}`)) return `${stem}${index}`;
}

// Everything a record is connected to: its own links, links pointing at it, and lines drawn on the board.
export function connections(db, id) {
  const found = new Set();
  for (const task of db.tasks) {
    if (task.id === id) task.links.forEach(link => found.add(link));
    if (task.links.includes(id)) found.add(task.id);
  }
  for (const { nodes, edges } of db.boards) {
    const refs = new Map(nodes.map(node => [node.id, node.ref]));
    for (const edge of edges) {
      const [from, to] = [refs.get(edge.from), refs.get(edge.to)];
      if (from === id && to) found.add(to);
      if (to === id && from) found.add(from);
    }
  }
  found.delete(id);
  return [...found].map(ref => ['tasks', 'notes', 'files'].map(table => ({ table, item: find(db, table, ref) })).find(entry => entry.item)).filter(Boolean);
}

/* ---------- Changes ---------- */

const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

// Runs `change`, then returns exactly which records it touched, so undo never disturbs later work elsewhere.
export function transact(db, change) {
  const before = structuredClone(Object.fromEntries([...tables, 'settings'].map(name => [name, db[name]])));
  change(db);
  const changes = [];
  for (const table of tables) {
    const old = new Map(before[table].map((item, index) => [item.id, { item, index }]));
    for (const item of db[table]) {
      const previous = old.get(item.id);
      if (!previous) changes.push({ table, id: item.id });
      else if (!same(previous.item, item)) changes.push({ table, id: item.id, item: previous.item, index: previous.index });
      old.delete(item.id);
    }
    for (const [id, { item, index }] of old) changes.push({ table, id, item, index });
  }
  if (!same(before.settings, db.settings)) changes.push({ table: 'settings', item: before.settings });
  return changes;
}

export function revert(db, changes) {
  for (const { table, id, item, index } of [...changes].sort((left, right) => (left.index ?? -1) - (right.index ?? -1))) {
    if (table === 'settings') { db.settings = item; continue; }
    const at = db[table].findIndex(entry => entry.id === id);
    if (!item) { if (at >= 0) db[table].splice(at, 1); }
    else if (at >= 0) db[table][at] = item;
    else db[table].splice(Math.min(index, db[table].length), 0, item);
  }
}

export function removeRecord(db, table, id) {
  const ids = new Set([id]);
  if (table === 'files') for (let size = 0; size !== ids.size;) { size = ids.size; db.files.forEach(file => ids.has(file.parent) && ids.add(file.id)); }
  db[table] = db[table].filter(item => !ids.has(item.id));
  for (const task of db.tasks) if (task.links.some(link => ids.has(link))) task.links = task.links.filter(link => !ids.has(link));
  for (const board of db.boards) {
    const gone = new Set(board.nodes.filter(node => ids.has(node.ref)).map(node => node.id));
    if (!gone.size) continue;
    board.nodes = board.nodes.filter(node => !gone.has(node.id));
    board.edges = board.edges.filter(edge => !gone.has(edge.from) && !gone.has(edge.to));
  }
}

export function removeProject(db, id) {
  db.projects = db.projects.filter(project => project.id !== id);
  db.boards = db.boards.filter(board => board.id !== id);
  for (const table of ['tasks', 'notes', 'files', 'log']) db[table] = db[table].filter(item => item.project !== id);
}

export function logChange(db, project, message) {
  db.log.push({ id: newId(), project, at: new Date().toISOString(), kind: 'change', text: message });
  // Notes are kept for good; only old automatic entries are trimmed.
  const changes = db.log.filter(entry => entry.kind === 'change');
  if (changes.length > 400) { const drop = new Set(changes.slice(0, changes.length - 400).map(entry => entry.id)); db.log = db.log.filter(entry => !drop.has(entry.id)); }
}
