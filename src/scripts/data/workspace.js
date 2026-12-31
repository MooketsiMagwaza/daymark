// The workspace: what a record contains, how damaged data is repaired, and how every change can be undone.
import { cleanStore } from './stored.js';
import { addDays, artworks, colorModes, defaults, isWeekend, newId, palettes, today, tones, types } from '../core.js';
import { cleanDesign } from '../studio/model.js';
import { cleanBlocks, wikiLink } from './blocks.js';
import { cleanInk, tidy } from './mindmap.js';
import { apply, diff, same } from './patch.js';

export const SCHEMA = 2;
export const tables = ['projects', 'tasks', 'notes', 'files', 'boards', 'mindmaps', 'designs', 'log', 'calendars', 'people'];
// What lives inside a project, beside its board.
export const inProject = ['tasks', 'notes', 'files', 'mindmaps', 'designs', 'log'];
export const repeats = [['', 'Never'], ['daily', 'Every day'], ['weekdays', 'Every weekday'], ['weekly', 'Every week'], ['fortnightly', 'Every two weeks'], ['monthly', 'Every month']];
export const emptyWorkspace = () => ({ schema: SCHEMA, ...Object.fromEntries(tables.map(name => [name, []])), settings: { ...defaults } });

const text = (value, fallback = '') => typeof value === 'string' ? value : fallback;
const list = value => Array.isArray(value) ? value : [];
const oneOf = (options, value, fallback) => options.some(([key]) => key === value) ? value : fallback;
const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const isTime = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const strings = value => list(value).filter(item => typeof item === 'string' && item);
// An address can come from someone else, and it becomes a link. Only addresses that open a page or a message are kept.
const webAddress = value => /^(https?:|mailto:)/i.test(text(value).trim()) ? value.trim() : '';
const number = (value, fallback) => Number.isFinite(value) ? value : fallback;

export const cleanTags = value => [...new Set((Array.isArray(value) ? value : String(value || '').split(/[,\s]+/)).map(tag => String(tag).trim().replace(/^#+/, '').toLowerCase()).filter(Boolean))].slice(0, 12);

// Only a size someone chose is kept; other cards follow the design system.
const sizes = ({ w, h }) => Number.isFinite(w) && Number.isFinite(h) ? { w: Math.min(4000, Math.max(112, w)), h: Math.min(4000, Math.max(48, h)) } : { w: undefined, h: undefined };

const shape = {
  projects: item => ({ ...item, name: text(item.name, 'Untitled project'), key: text(item.key, 'DM').slice(0, 4), tone: oneOf(tones, item.tone, 'lilac'), art: oneOf(artworks, item.art, ''), summary: text(item.summary), target: isDate(item.target) ? item.target : '', archived: Boolean(item.archived), finishedOn: isDate(item.finishedOn) ? item.finishedOn : '', dir: text(item.dir) }),
  tasks: item => ({
    ...item, title: text(item.title, 'Untitled task'), project: text(item.project), number: number(item.number, 0), type: types[item.type] ? item.type : 'task',
    date: isDate(item.date) ? item.date : '', time: isTime(item.time) ? item.time : '09:00', duration: Math.min(600, Math.max(15, number(item.duration, 60))),
    status: item.status === 'done' ? 'done' : 'open', stage: item.status === 'done' ? 'done' : item.stage === 'progress' ? 'progress' : 'todo', doneOn: isDate(item.doneOn) ? item.doneOn : '',
    priority: item.priority === 'high' ? 'high' : 'normal', description: text(item.description), url: webAddress(item.url), archived: Boolean(item.archived),
    checklist: list(item.checklist).filter(step => step?.label).map(step => ({ label: String(step.label), done: Boolean(step.done) })), links: strings(item.links), tags: cleanTags(item.tags), people: [...new Set(strings(item.people))],
    repeat: isDate(item.date) ? oneOf(repeats, item.repeat, '') : '', repeatDay: Math.min(31, Math.max(0, number(item.repeatDay, 0))),
  }),
  notes: item => ({ ...item, title: text(item.title), project: text(item.project), folder: text(item.folder), icon: text(item.icon).slice(0, 8), cover: oneOf(tones, item.cover, ''), edited: text(item.edited), tags: cleanTags(item.tags), blocks: cleanBlocks(item.blocks) }),
  files: item => ({ ...item, name: text(item.name, 'Untitled'), project: text(item.project), parent: text(item.parent), kind: ['file', 'folder', 'link'].includes(item.kind) ? item.kind : 'file', path: text(item.path), store: cleanStore(item.store), url: webAddress(item.url), size: number(item.size, null), modified: text(item.modified), mode: item.mode === 'kept' ? 'kept' : 'linked', tags: cleanTags(item.tags), note: text(item.note) }),
  boards: item => {
    const nodes = list(item.nodes).filter(node => node?.id && ['text', 'task', 'note', 'file', 'group'].includes(node.kind)).map(node => ({ ...node, ...sizes(node), x: Math.max(0, number(node.x, 32)), y: Math.max(0, number(node.y, 32)), text: text(node.text), ref: text(node.ref) }));
    const ids = new Set(nodes.map(node => node.id));
    return { ...item, nodes, edges: list(item.edges).filter(edge => edge?.id && ids.has(edge.from) && ids.has(edge.to)) };
  },
  mindmaps: item => {
    const seen = new Set();
    return { ...item, ...(item.ink !== undefined ? { ink: cleanInk(item.ink) } : {}), project: text(item.project), folder: text(item.folder), title: text(item.title), items: tidy(list(item.items).filter(entry => entry?.id && !seen.has(entry.id) && seen.add(entry.id)).map(entry => ({ id: String(entry.id), depth: number(entry.depth, 1), text: text(entry.text), ref: text(entry.ref), ...(entry.left ? { left: true } : {}), ...(tones.some(([key]) => key === entry.tone) ? { tone: entry.tone } : {}) }))) };
  },
  designs: cleanDesign,
  people: item => ({ ...item, name: text(item.name, 'Someone').slice(0, 42), tone: oneOf(tones, item.tone, 'lilac') }),
  log: item => ({ ...item, project: text(item.project), at: Number.isNaN(Date.parse(item.at)) ? new Date(0).toISOString() : new Date(item.at).toISOString(), kind: item.kind === 'change' ? 'change' : 'note', text: text(item.text), by: text(item.by) }),
  calendars: item => ({
    ...item, name: text(item.name, 'Calendar'), url: text(item.url), updated: text(item.updated), hidden: Boolean(item.hidden),
    events: list(item.events).filter(event => event && isDate(event.date)).slice(0, 5000).map(event => ({ title: text(event.title, 'Busy'), date: event.date, time: isTime(event.time) ? event.time : '', duration: Math.max(0, number(event.duration, 0)), place: text(event.place) })),
  }),
};

// One record, with every field in the form the app expects.
export const cleanRecord = (table, item) => shape[table](item);

// Repairs what it can and drops only what has no identity. Records whose project is gone are kept in "Recovered".
export function repair(raw) {
  const db = emptyWorkspace();
  if (!raw || typeof raw !== 'object') return db;
  for (const name of tables) {
    const seen = new Set();
    db[name] = list(raw[name]).filter(item => item && typeof item.id === 'string' && item.id && !seen.has(item.id) && seen.add(item.id)).map(shape[name]);
  }
  const ids = new Set(db.projects.map(project => project.id));
  const orphans = inProject.flatMap(name => db[name].filter(item => !ids.has(item.project)));
  if (orphans.length) {
    if (!ids.has('recovered')) db.projects.push(shape.projects({ id: 'recovered', name: 'Recovered', key: 'RE', summary: 'Items whose project could not be found.' }));
    for (const item of orphans) item.project = 'recovered';
  }
  db.boards = db.boards.filter(board => ids.has(board.id));
  const known = new Set(db.people.map(person => person.id));
  for (const task of db.tasks) if (task.people.some(id => !known.has(id))) task.people = task.people.filter(id => known.has(id));
  clearRefs(db);
  for (const project of db.projects) {
    let next = Math.max(0, ...db.tasks.filter(task => task.project === project.id).map(task => task.number));
    for (const task of db.tasks) if (task.project === project.id && !task.number) task.number = next += 1;
  }
  const settings = { ...defaults, ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}) };
  // The colors of the first look were saved for everyone, chosen or not, so they are not carried over.
  if (raw.settings && raw.settings.look !== defaults.look) Object.assign(settings, { theme: defaults.theme, palette: defaults.palette, look: defaults.look });
  delete settings.pinned;
  delete settings.pointer;
  settings.accentPointer = settings.accentPointer === true;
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
export const peopleOn = (db, task) => (task.people || []).map(id => find(db, 'people', id)).filter(Boolean);
export const initialsOf = name => String(name || '').trim().split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase();
export const meIn = db => find(db, 'people', db.settings.me) || db.people.find(person => person.name === db.settings.name);
// What is stuck: late work first, then what has no day. Each says what would move it.
export const needsSomeone = db => {
  const open = activeTasks(db).filter(task => task.status === 'open');
  return [...open.filter(task => task.date && task.date < today).map(task => ({ task, why: 'late' })), ...open.filter(task => !task.date).map(task => ({ task, why: 'loose' }))];
};
// The one thing to do now: what is already begun, then what is next today, for this person before others.
export function nextFor(db, days = [today]) {
  const me = meIn(db)?.id;
  const mine = task => !me || !task.people.length || task.people.includes(me);
  const rank = task => (mine(task) ? 0 : 4) + (task.stage === 'progress' ? 0 : 2) + (task.priority === 'high' ? 0 : 1);
  return activeTasks(db).filter(task => task.status === 'open' && days.includes(task.date)).sort((left, right) => rank(left) - rank(right) || (left.date + left.time).localeCompare(right.date + right.time))[0];
}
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

// What a page points at: things put into it, and [[names]] in its text.
export function refsIn(db, note) {
  const refs = new Set();
  for (const block of note.blocks) {
    if (block.type === 'embed' && block.ref) refs.add(block.ref.slice(block.ref.indexOf(':') + 1));
    if (block.type !== 'code' && block.text.includes('[[')) for (const [, name] of block.text.matchAll(wikiLink)) { const found = named(db, name); if (found) refs.add(found.item.id); }
  }
  return refs;
}
// The page, canvas, task, or file with this name. Pages come first, as in the menu that offers them.
export function named(db, name) {
  const key = name.trim().toLowerCase();
  for (const [table, kind, field] of [['notes', 'note', 'title'], ['designs', 'design', 'title'], ['tasks', 'task', 'title'], ['files', 'file', 'name']]) { const item = db[table].find(entry => entry[field].trim().toLowerCase() === key); if (item) return { table, kind, item }; }
  return null;
}
export const refTables = { task: 'tasks', note: 'notes', file: 'files', design: 'designs' };
export function resolveRef(db, ref) { const at = String(ref).indexOf(':'); const kind = String(ref).slice(0, at); const table = refTables[kind]; const item = table && find(db, table, ref.slice(at + 1)); return item ? { kind, table, item } : null; }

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
  const mine = find(db, 'notes', id);
  if (mine) for (const ref of refsIn(db, mine)) found.add(ref);
  for (const note of db.notes) if (note.id !== id && refsIn(db, note).has(id)) found.add(note.id);
  for (const design of db.designs) {
    const refs = design.items.filter(item => item.kind === 'record').map(item => item.ref.slice(item.ref.indexOf(':') + 1));
    if (design.id === id) refs.forEach(ref => found.add(ref));
    else if (refs.includes(id)) found.add(design.id);
  }
  found.delete(id);
  return [...found].map(ref => ['tasks', 'notes', 'files', 'designs'].map(table => ({ table, item: find(db, table, ref) })).find(entry => entry.item)).filter(Boolean);
}

// Events from calendars the person added. They are shown, never changed.
export const eventsOn = (db, dates) => db.calendars.filter(calendar => !calendar.hidden).flatMap(calendar => calendar.events.flatMap((event, index) => dates.includes(event.date) ? [{ ...event, id: `${calendar.id}:${index}`, calendar: calendar.name }] : []))
  .sort((left, right) => (left.date + left.time).localeCompare(right.date + right.time));

/* ---------- Repeating tasks ---------- */

// The next date after this one. A task finished late continues from today instead of catching up.
export function nextDate({ date, repeat, repeatDay }, from = today) {
  if (!date || !repeat) return '';
  const day = repeatDay || Number(date.slice(8));
  const step = current => {
    if (repeat === 'daily') return addDays(current, 1);
    if (repeat === 'weekly') return addDays(current, 7);
    if (repeat === 'fortnightly') return addDays(current, 14);
    if (repeat === 'weekdays') { let next = addDays(current, 1); while (isWeekend(next)) next = addDays(next, 1); return next; }
    const [year, month] = current.split('-').map(Number);
    // The 31st becomes the last day of a shorter month, and the 31st again after it.
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, month, Math.min(day, last))).toISOString().slice(0, 10);
  };
  let next = step(date);
  while (next < from) next = step(next);
  return next;
}
// Finishing a repeating task leaves the finished one in place and adds the next.
export function finishTask(db, id) {
  const task = find(db, 'tasks', id);
  Object.assign(task, { status: 'done', stage: 'done', doneOn: today });
  const date = nextDate(task);
  if (!date) return '';
  db.tasks.push({ ...structuredClone(task), id: newId(), number: nextNumber(db, task.project), date, status: 'open', stage: 'todo', doneOn: '', repeatDay: task.repeat === 'monthly' ? task.repeatDay || Number(task.date.slice(8)) : 0, checklist: task.checklist.map(step => ({ ...step, done: false })) });
  Object.assign(task, { repeat: '', repeatDay: 0 });
  return date;
}

/* ---------- Changes ---------- */

// A calendar can hold thousands of events. They are only ever replaced as a whole, so the list itself is never copied.
const sameCalendar = (left, right) => left.events === right.events && same({ ...left, events: 0 }, { ...right, events: 0 });

// Runs `change`, then returns exactly which records and which of their fields it touched, so undo never disturbs other work.
export function transact(db, change) {
  const before = { ...structuredClone(Object.fromEntries([...tables, 'settings'].filter(name => name !== 'calendars').map(name => [name, db[name]]))), calendars: db.calendars.map(calendar => ({ ...calendar })) };
  change(db);
  const changes = [];
  for (const table of tables) {
    const old = new Map(before[table].map((item, index) => [item.id, { item, index }]));
    for (const item of db[table]) {
      const previous = old.get(item.id);
      if (!previous) changes.push({ table, id: item.id });
      else if (!(table === 'calendars' ? sameCalendar : same)(previous.item, item)) {
        // A restored calendar can have identical events in a new array.
        // A missing patch means no change, not a new record to delete on Undo.
        const back = diff(item, previous.item);
        if (back) changes.push({ table, id: item.id, back });
      }
      old.delete(item.id);
    }
    for (const [id, { item, index }] of old) changes.push({ table, id, item, index });
  }
  if (!same(before.settings, db.settings)) {
    const back = diff(db.settings, before.settings);
    if (back) changes.push({ table: 'settings', back });
  }
  return changes;
}

export function revert(db, changes) {
  for (const { table, id, item, index, back } of [...changes].sort((left, right) => (left.index ?? -1) - (right.index ?? -1))) {
    if (table === 'settings') { db.settings = apply(db.settings, back); continue; }
    const at = db[table].findIndex(entry => entry.id === id);
    if (back) { if (at >= 0) db[table][at] = apply(db[table][at], back); }
    else if (!item) { if (at >= 0) db[table].splice(at, 1); }
    else if (at < 0) db[table].splice(Math.min(index, db[table].length), 0, item);
  }
}

// A branch whose task, note, or file is gone keeps its words.
function clearRefs(db) {
  const known = new Set([['task', db.tasks], ['note', db.notes], ['file', db.files]].flatMap(([kind, items]) => items.map(item => `${kind}:${item.id}`)));
  for (const map of db.mindmaps) for (const item of map.items) if (item.ref && !known.has(item.ref)) item.ref = '';
}

// A malformed import can contain cycles or a parent in another project.
// Show and delete the very same descendants, never crossing that boundary.
export function folderContents(db, folder) {
  const children = new Map();
  for (const file of db.files) if (file.project === folder.project && file.parent) {
    if (!children.has(file.parent)) children.set(file.parent, []);
    children.get(file.parent).push(file);
  }
  const ids = new Set([folder.id]);
  const pending = [folder];
  while (pending.length) {
    const parent = pending.pop();
    for (const file of children.get(parent.id) || []) if (!ids.has(file.id)) {
      ids.add(file.id);
      if (file.kind === 'folder') pending.push(file);
    }
  }
  return ids;
}

export function removeRecord(db, table, id) {
  const file = table === 'files' && find(db, table, id);
  const ids = file?.kind === 'folder' ? folderContents(db, file) : new Set([id]);
  db[table] = db[table].filter(item => !ids.has(item.id));
  if (table === 'people') for (const task of db.tasks) if (task.people.includes(id)) task.people = task.people.filter(person => person !== id);
  if (Object.values(refTables).includes(table)) removeLinks(db, { [table]: ids });
}

function removeLinks(db, deleted) {
  const ids = new Set(Object.values(deleted).flatMap(group => [...group]));
  for (const task of db.tasks) if (task.links.some(link => ids.has(link))) task.links = task.links.filter(link => !ids.has(link));
  clearRefs(db);
  // What lay in a folder moves out of it. Cards on a canvas go with what they stood for.
  if (deleted.files) {
    for (const table of ['notes', 'designs', 'mindmaps']) for (const item of db[table]) if (deleted.files.has(item.folder)) item.folder = '';
    for (const file of db.files) if (deleted.files.has(file.parent)) file.parent = '';
  }
  const keepCard = item => {
    if (item.kind !== 'record') return true;
    const at = item.ref.indexOf(':');
    return !deleted[refTables[item.ref.slice(0, at)]]?.has(item.ref.slice(at + 1));
  };
  for (const design of db.designs) design.items = design.items.filter(keepCard);
  for (const board of db.boards) {
    const gone = new Set(board.nodes.filter(node => deleted[refTables[node.kind]]?.has(node.ref)).map(node => node.id));
    if (!gone.size) continue;
    board.nodes = board.nodes.filter(node => !gone.has(node.id));
    board.edges = board.edges.filter(edge => !gone.has(edge.from) && !gone.has(edge.to));
  }
}

export function removeProject(db, id) {
  const deleted = Object.fromEntries(Object.values(refTables).map(table => [table, new Set(db[table].filter(item => item.project === id).map(item => item.id))]));
  db.projects = db.projects.filter(project => project.id !== id);
  db.boards = db.boards.filter(board => board.id !== id);
  for (const table of inProject) db[table] = db[table].filter(item => item.project !== id);
  removeLinks(db, deleted);
}

// Closing a project puts it away and keeps the date. Bringing it back clears both.
export const closeProject = (db, id, finishedOn = '') => Object.assign(projectOf(db, id), { archived: true, finishedOn });
export const reopenProject = (db, id) => Object.assign(projectOf(db, id), { archived: false, finishedOn: '' });

// Adds the projects of an exported copy to what is here. Anything already here is left as it is.
export function mergeWorkspace(db, copy) {
  const added = copy.projects.filter(project => !projectOf(db, project.id));
  const here = new Set(db.people.map(person => person.id));
  db.people.push(...copy.people.filter(person => !here.has(person.id)));
  const ids = new Set(added.map(project => project.id));
  for (const project of added) db.projects.push({ ...project, dir: '', key: db.projects.some(item => item.key === project.key) ? newKey(db, project.name) : project.key });
  for (const table of inProject) { const known = new Set(db[table].map(item => item.id)); db[table].push(...copy[table].filter(item => ids.has(item.project) && !known.has(item.id))); }
  db.boards.push(...copy.boards.filter(board => ids.has(board.id)));
  return added.length;
}

export function logChange(db, project, message) {
  db.log.push({ id: newId(), project, at: new Date().toISOString(), kind: 'change', text: message, by: meIn(db)?.id || '' });
  // Notes are kept for good; only old automatic entries are trimmed.
  const changes = db.log.filter(entry => entry.kind === 'change');
  if (changes.length > 400) { const drop = new Set(changes.slice(0, changes.length - 400).map(entry => entry.id)); db.log = db.log.filter(entry => !drop.has(entry.id)); }
}
