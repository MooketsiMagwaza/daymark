// What each data-action does. The name in the markup is the name here.
import { artworks, friendlyDate, friendlyTime, newId, today } from './core.js';
import { activeProjects, boardOf, cleanTags, emptyWorkspace, find, newKey, nextNumber, projectOf, removeProject, removeRecord, repair, tables } from './data/workspace.js';
import { createSample } from './data/seed.js';
import { freeSpot, resolveNode, zooms } from './board.js';
import { parseDuration, parseTime, parseUrl } from './parse.js';
import { closeDialog, isDialogOpen, toast } from './overlays.js';
import { app, commit, navigate, openFile, pathFor, persist, render, setView, state, undoLast } from './runtime.js';
import { draftKey, freeTime, likelyProject, openCardForm, openConnectForm, openFileForm, openProjectForm, openSearch, openShortcuts, openTagForm, openTask, openTaskForm } from './dialogs.js';
import { desktop } from './desktop.js';

const get = (table, id) => find(state.db, table, id);
const copy = async (text, message) => { try { await navigator.clipboard.writeText(text); toast(message); } catch { toast('Copying is blocked here'); } };
const leaveDialog = () => { if (isDialogOpen()) closeDialog({ returnFocus: false }); };
export function refreshTask(id) { if (isDialogOpen() && document.querySelector('#dialog').dataset.kind === 'panel' && get('tasks', id)) openTask(get('tasks', id)); }

export function patchTask(id, patch, message, log) {
  const task = get('tasks', id);
  commit(message, db => Object.assign(find(db, 'tasks', id), patch), { log, project: task.project });
}
export function moveTask(task, date, time) {
  if (task.date === date && task.time === time) return;
  patchTask(task.id, { date, time }, `Moved to ${friendlyDate(date)} at ${friendlyTime(time)}`);
  document.getElementById(`event-${task.id}`)?.classList.add('placed');
}
const setPreference = (key, value) => { state.db.settings[key] = value; persist(); render(); };
export const preference = setPreference;

/* ---------- Board ---------- */

const ensureBoard = (db, id) => { let board = db.boards.find(item => item.id === id); if (!board) { board = { id, nodes: [], edges: [] }; db.boards.push(board); } return board; };
export const currentBoard = () => boardOf(state.db, state.projectId);
export function place(kind, ref, spot, project = state.projectId) {
  if (boardOf(state.db, project).nodes.some(node => node.ref === ref)) { toast('Already on the board'); return; }
  commit('Added to the board', db => { const board = ensureBoard(db, project); board.nodes.push({ id: newId(), kind, ref, text: '', ...(spot || freeSpot(board.nodes)) }); });
}
export function connect(from, to) {
  if (from === to || currentBoard().edges.some(edge => (edge.from === from && edge.to === to) || (edge.from === to && edge.to === from))) return;
  commit('Connected', db => ensureBoard(db, state.projectId).edges.push({ id: newId(), from, to }));
}
export const moveNode = (id, spot) => commit(null, db => Object.assign(ensureBoard(db, state.projectId).nodes.find(node => node.id === id), spot));

// Dropping a task on a day schedules it. Dropping anything else makes a task for it, connected on the board.
export function schedule(source, date) {
  const board = currentBoard();
  const node = source.node ? board.nodes.find(item => item.id === source.node) : board.nodes.find(item => item.ref === source.ref);
  const { kind, ref } = source.node ? node : source;
  if (kind === 'task') {
    const task = get('tasks', ref);
    const time = freeTime(date, task.duration, task.id);
    patchTask(ref, { date, time, ...(task.status === 'done' ? { status: 'open', stage: 'todo', doneOn: '' } : {}) }, `Planned for ${friendlyDate(date)} at ${friendlyTime(time)}`);
    return;
  }
  const title = kind === 'text' ? node.text : `Work on ${resolveNode(state.db, { kind, ref })?.title || 'this'}`;
  const time = freeTime(date);
  commit(`Task planned for ${friendlyDate(date)} at ${friendlyTime(time)}`, db => {
    const id = newId();
    db.tasks.push({ ...blankTask(), id, project: state.projectId, number: nextNumber(db, state.projectId), title: title.slice(0, 90), date, time, links: ref ? [ref] : [] });
    if (!node) return;
    const mine = ensureBoard(db, state.projectId);
    const card = { id: newId(), kind: 'task', ref: id, text: '', ...freeSpot(mine.nodes, node) };
    mine.nodes.push(card);
    mine.edges.push({ id: newId(), from: node.id, to: card.id });
  });
}
export const blankTask = () => ({ type: 'task', date: '', time: '09:00', duration: 60, status: 'open', stage: 'todo', doneOn: '', priority: 'normal', description: '', url: '', archived: false, checklist: [], links: [], tags: [] });

/* ---------- Files ---------- */

export const fileRecord = (entry, project, extra = {}) => ({ id: newId(), project, parent: '', kind: 'file', name: '', path: '', url: '', size: null, modified: '', mode: 'linked', tags: [], note: '', ...entry, ...extra });
// Something seen inside a linked folder becomes a record the first time it is used.
function adopt(id, path) {
  if (get('files', id)) return id;
  const entry = Object.values(state.folders).flatMap(list => list || []).find(item => item.path === path);
  if (!entry) return '';
  const known = state.db.files.find(file => file.path === path && file.project === state.projectId);
  if (known) return known.id;
  const parent = state.db.files.filter(file => file.kind === 'folder' && file.path && path.startsWith(file.path) && /[\\/]/.test(path[file.path.length] || '')).sort((left, right) => right.path.length - left.path.length)[0];
  const record = fileRecord(entry, state.projectId, { parent: parent?.id || '' });
  state.db.files.push(record);
  state.fileId = record.id;
  persist();
  return record.id;
}
function addPicked(entries, mode = 'linked') {
  const project = state.projectId;
  const known = new Set(state.db.files.filter(file => file.project === project).map(file => file.path));
  const fresh = entries.filter(entry => !known.has(entry.path)).map(entry => fileRecord(entry, project, { mode }));
  if (!fresh.length) { if (entries.length) toast('Already in this project'); return; }
  commit(fresh.length === 1 ? `Added ${fresh[0].name}` : `Added ${fresh.length} files`, db => db.files.push(...fresh), { project, log: fresh.length === 1 ? `Added ${fresh[0].name}` : `Added ${fresh.length} files` });
  setView({ fileId: fresh[0].id });
}
const taskFor = (id, title, source) => openTaskForm(null, source, { title: `Work on ${title}`, project: get('files', id)?.project || get('notes', id)?.project, links: [id] });

const replaceWorkspace = (message, next) => {
  Object.assign(state, { noteId: '', fileId: '', project: '', projectId: '' });
  commit(message, db => { for (const table of tables) db[table] = next[table]; });
};

export const actions = {
  menu() { setView({ mobileNav: !state.mobileNav }); app.querySelector(state.mobileNav ? '.sidebar [aria-current]' : '.mobile-toggle')?.focus(); },
  search: control => openSearch(control),
  shortcuts: control => openShortcuts(control),
  dismiss: () => closeDialog({ dismissed: true }),
  discard() { const form = document.querySelector('#dialog form'); if (form) delete state.drafts[draftKey(form)]; closeDialog(); },
  undo: undoLast,

  period: (control, value) => setView({ period: value }),
  filter: (control, value) => setView({ filter: value }),
  'task-mode': (control, value) => setView({ taskMode: value }),
  'clear-filters': () => setView({ project: '', filter: 'all' }),
  'log-kind': (control, value) => setView({ logKind: value }),
  'map-kind': (control, value) => setView({ mapHidden: state.mapHidden.includes(value) ? state.mapHidden.filter(kind => kind !== value) : [...state.mapHidden, value] }),
  week: (control, value) => setView({ timelineArchive: false, week: value === '0' ? 0 : Math.max(-104, Math.min(104, state.week + Number(value))) }),
  'schedule-view': (control, value) => setView({ scheduleView: value }),
  'timeline-density': (control, value) => setView({ timelineDensity: value }),
  'timeline-mode': (control, value) => setView({ timelineMode: value, timelineArchive: false }),
  'timeline-type': (control, value) => setView({ timelineType: state.timelineType === value ? 'all' : value }),
  'timeline-archive': () => setView({ timelineArchive: !state.timelineArchive }),
  'timeline-priority': () => setView({ priorityOnly: !state.priorityOnly }),
  'timeline-reset': () => setView({ project: '', timelineQuery: '', timelineType: 'all', priorityOnly: false, timelineMode: 'cards', timelineArchive: false, timelineDensity: 'regular' }),
  theme: (control, value) => setPreference('theme', value),
  palette: (control, value) => setPreference('palette', value),

  new: (control, value, id, source) => openTaskForm(null, source, control.dataset.project ? { project: control.dataset.project } : {}),
  'new-named': (control, value, id, source) => { closeDialog({ returnFocus: false }); openTaskForm(null, source, { title: value }); },
  edit: (control, value, id, source) => openTaskForm(get('tasks', id), source),
  status(control, value, id) {
    const task = get('tasks', id);
    const done = task.status !== 'done';
    patchTask(id, { status: done ? 'done' : 'open', stage: done ? 'done' : 'todo', doneOn: done ? today : '' }, done ? 'Task done' : 'Task reopened', done ? `Completed “${task.title}”` : '');
    refreshTask(id);
  },
  priority(control, value, id) { const high = get('tasks', id).priority !== 'high'; patchTask(id, { priority: high ? 'high' : 'normal' }, high ? 'Marked as priority' : 'Priority cleared'); refreshTask(id); },
  'archive-task'(control, value, id) { const archived = !get('tasks', id).archived; leaveDialog(); patchTask(id, { archived }, archived ? 'Task archived' : 'Task restored'); },
  'delete-task'(control, value, id) { leaveDialog(); commit('Task deleted', db => removeRecord(db, 'tasks', id)); },
  'copy-link': (control, value, id) => copy(new URL(`${pathFor('tasks')}?id=${encodeURIComponent(id)}`, location.href).href, 'Link copied. It works in this browser.'),

  'new-project': (control, value, id, source) => openProjectForm(null, source),
  'edit-project': (control, value, id, source) => openProjectForm(projectOf(state.db, id), source),
  'project-view': (control, value) => navigate('project', { view: value, focus: false }),
  'project-timeline'(control, value, id) { Object.assign(state, { project: id, timelineArchive: false }); navigate('timeline'); },
  'archive-project'(control, value, id) { const archived = !projectOf(state.db, id).archived; commit(archived ? 'Project archived' : 'Project restored', db => { projectOf(db, id).archived = archived; }); },
  'delete-project'(control, value, id) {
    const { name } = projectOf(state.db, id);
    if (state.route === 'project' && state.projectId === id) navigate('projects');
    commit(`Deleted ${name}`, db => removeProject(db, id));
  },

  'new-note'(control, value, id, source) {
    const project = likelyProject();
    if (!project) { openProjectForm(null, source, { kicker: 'A note belongs to a project, so start with one.' }); return; }
    const note = { id: newId(), title: '', project, tags: [], blocks: [{ type: 'text', text: '' }] };
    state.db.notes.unshift(note);
    persist();
    navigate('notes', { record: note.id, focus: false });
    app.querySelector('.note-title')?.focus();
  },
  'note-block': (control, value) => addBlock(control.form, value),
  'edit-tags': (control, value, id, source) => openTagForm(get('notes', id), source),
  'note-task': (control, value, id, source) => taskFor(id, get('notes', id).title || 'this note', source),
  'note-to-board': (control, value, id) => place('note', id, null, get('notes', id).project),
  'delete-note': (control, value, id) => commit('Note deleted', db => removeRecord(db, 'notes', id)),

  'copy-entry': (control, value, id) => copy(get('log', id).text, 'Text copied'),
  'delete-entry': (control, value, id) => commit('Entry deleted', db => removeRecord(db, 'log', id)),

  async folder(control, value, id) {
    const open = !state.openFolders[id];
    state.openFolders[id] = open;
    if (open && state.desktop && value) state.folders[value] = await desktop.list(value);
    render();
  },
  'new-link': (control, value, id, source) => openFileForm(null, 'link', source),
  'new-folder': (control, value, id, source) => openFileForm(null, 'folder', source),
  'edit-file': (control, value, id, source) => openFileForm(get('files', id), '', source),
  'pick-files': async () => addPicked(await desktop.pick('files')),
  'pick-folder': async () => addPicked(await desktop.pick('folder')),
  async 'copy-files'() { const project = projectOf(state.db, state.projectId); addPicked(await desktop.keep(project.dir), 'kept'); },
  async relink(control, value, id) {
    const file = get('files', id);
    const [entry] = await desktop.pick(file.kind === 'folder' ? 'folder' : 'file');
    if (!entry) return;
    state.missing.delete(file.path);
    commit(`Found ${entry.name}`, db => Object.assign(find(db, 'files', id), { path: entry.path, size: entry.size, modified: entry.modified }));
  },
  'open-file'(control, value, id) {
    const file = get('files', id);
    if (file?.kind === 'link') { if (state.desktop) desktop.openUrl(file.url); else window.open(file.url, '_blank', 'noreferrer'); return; }
    desktop.open(file?.path || control.dataset.path);
  },
  'reveal-file': (control, value, id) => desktop.reveal(get('files', id).path),
  'copy-path': (control, value, id) => copy(get('files', id).url || get('files', id).path || get('files', id).name, 'Copied'),
  'file-task'(control, value, id, source) { const known = adopt(id, control.dataset.path); if (known) taskFor(known, get('files', known).name, source); },
  'file-to-board'(control, value, id) { const known = adopt(id, control.dataset.path); if (known) place('file', known, null, get('files', known).project); },
  'delete-file'(control, value, id) { if (state.fileId === id) state.fileId = ''; commit('Removed from Daymark. The file itself is untouched.', db => removeRecord(db, 'files', id)); },

  zoom(control, value) { state.zoom = zooms[Math.max(0, Math.min(zooms.length - 1, zooms.indexOf(state.zoom) + Number(value)))]; render(); },
  'add-card': (control, value, id, source) => openCardForm(null, source),
  'edit-card': (control, value, id, source) => openCardForm(currentBoard().nodes.find(node => node.id === id), source),
  place: (control, value, id) => place(value, id),
  connect: (control, value, id, source) => openConnectForm(currentBoard().nodes.find(node => node.id === id), source),
  'connect-form': (control, value, id, source) => openConnectForm(currentBoard().nodes.find(node => node.id === id), source),
  disconnect: (control, value, id) => commit('Connection removed', db => { const board = ensureBoard(db, state.projectId); board.edges = board.edges.filter(edge => edge.id !== id); }),
  'node-task'(control, value, id, source) {
    const node = currentBoard().nodes.find(item => item.id === id);
    if (node.kind === 'task') openTaskForm(get('tasks', node.ref), source);
    else openTaskForm(null, source, { title: node.kind === 'text' ? node.text : `Work on ${resolveNode(state.db, node).title}`, links: node.ref ? [node.ref] : [], from: node.id });
  },
  'remove-node': (control, value, id) => commit('Taken off the board', db => { const board = ensureBoard(db, state.projectId); board.nodes = board.nodes.filter(node => node.id !== id); board.edges = board.edges.filter(edge => edge.from !== id && edge.to !== id); }),

  'reset-demo': () => replaceWorkspace('Sample projects restored', createSample()),
  'clear-workspace': () => replaceWorkspace('Everything cleared', emptyWorkspace()),
  export() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(state.db, null, 2)], { type: 'application/json' }));
    link.download = `daymark-${today}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  },
  import() {
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = 'application/json,.json';
    picker.addEventListener('change', async () => {
      try {
        const raw = JSON.parse(await picker.files[0].text());
        if (!Array.isArray(raw?.projects)) throw new Error('not a workspace');
        replaceWorkspace('Copy opened', repair(raw));
      } catch { toast('That file is not a Daymark copy. Nothing was changed.'); }
    });
    picker.click();
  },
  'choose-root': () => desktop.chooseRoot(),
  'open-root': () => desktop.open(state.desktop.root),
  'use-sample': () => desktop.useSample(),
};

/* ---------- Notes ---------- */

export function saveNote(form) {
  const note = get('notes', form.dataset.id);
  if (!note) return null;
  const data = new FormData(form);
  note.title = data.get('title').replace(/\n/g, ' ');
  note.project = data.get('project');
  note.blocks.forEach((block, index) => {
    block.text = data.get(`block-${index}`) ?? block.text;
    if (block.type === 'check') block.done = data.has(`done-${index}`);
  });
  persist();
  return note;
}
export function addBlock(form, type, after) {
  const note = saveNote(form);
  if (!note) return;
  const index = after ?? note.blocks.length;
  note.blocks.splice(index, 0, { type, text: '', ...(type === 'check' ? { done: false } : {}) });
  persist();
  document.activeElement?.blur();
  render();
  app.querySelector(`[data-block="${index}"]`)?.focus();
}

/* ---------- Forms ---------- */

export const submit = {
  'task-form'(form, values) {
    const task = get('tasks', form.dataset.id);
    const old = new Map((task?.checklist || []).map(step => [step.label, step.done]));
    const done = values.stage === 'done';
    const record = {
      title: values.title.trim(), project: values.project, type: values.type, date: values.date, time: parseTime(values.time) || '09:00', duration: parseDuration(values.duration), priority: values.priority, stage: values.stage, status: done ? 'done' : 'open',
      doneOn: done ? task?.doneOn || today : '', description: values.description.trim(), url: parseUrl(values.url) || '', tags: cleanTags(values.tags), checklist: values.steps.split('\n').map(label => label.trim()).filter(Boolean).map(label => ({ label, done: old.get(label) || false })),
    };
    state.lastProject = record.project;
    closeDialog();
    if (task) {
      commit('Task saved', db => { const number = task.project === record.project ? task.number : nextNumber(db, record.project); Object.assign(find(db, 'tasks', task.id), record, { number }); }, done && task.status !== 'done' ? { log: `Completed “${record.title}”`, project: record.project } : {});
      return;
    }
    const links = form.dataset.links.split(' ').filter(Boolean);
    commit(record.date ? `Task planned for ${friendlyDate(record.date)}` : 'Task added', db => {
      const id = newId();
      db.tasks.push({ ...blankTask(), ...record, id, links, number: nextNumber(db, record.project) });
      const from = form.dataset.from && boardOf(db, record.project).nodes.find(node => node.id === form.dataset.from);
      if (!from) return;
      const board = ensureBoard(db, record.project);
      const card = { id: newId(), kind: 'task', ref: id, text: '', ...freeSpot(board.nodes, from) };
      board.nodes.push(card);
      board.edges.push({ id: newId(), from: from.id, to: card.id });
    });
  },
  'project-form'(form, values) {
    const project = projectOf(state.db, form.dataset.id);
    const record = { name: values.name.trim(), summary: values.summary.trim(), target: values.target, tone: values.tone, art: artworks.some(([key]) => key === values.art) ? values.art : '' };
    closeDialog();
    if (project) { commit('Project saved', db => Object.assign(projectOf(db, project.id), record)); return; }
    const id = newId();
    commit(`Created ${record.name}`, db => db.projects.push({ ...record, id, key: newKey(db, record.name), archived: false, dir: '' }), { project: id, log: 'Started the project' });
    navigate('project', { record: id });
  },
  'file-form'(form, values) {
    const file = get('files', form.dataset.id);
    const url = values.url === undefined ? '' : parseUrl(values.url);
    const record = { name: values.name.trim() || new URL(url).hostname.replace(/^www\./, ''), url, parent: values.parent, tags: cleanTags(values.tags), note: values.note.trim() };
    closeDialog();
    if (file) { commit('Details saved', db => Object.assign(find(db, 'files', file.id), record)); return; }
    const added = fileRecord(record, form.dataset.project, { kind: form.dataset.kind });
    commit(`Added ${record.name}`, db => db.files.push(added), form.dataset.kind === 'link' ? { project: added.project, log: `Added ${record.name}` } : {});
    openFile(added.id);
  },
  'tag-form'(form, values) { closeDialog(); commit('Tags saved', db => { find(db, 'notes', form.dataset.id).tags = cleanTags(values.tags); }); },
  'card-form'(form, values) {
    closeDialog();
    const { id } = form.dataset;
    commit(id ? 'Card saved' : 'Card added', db => {
      const board = ensureBoard(db, state.projectId);
      if (id) board.nodes.find(node => node.id === id).text = values.text.trim();
      else board.nodes.push({ id: newId(), kind: 'text', ref: '', text: values.text.trim(), ...freeSpot(board.nodes) });
    });
  },
  'connect-form'(form, values) { closeDialog(); connect(form.dataset.id, values.to); },
  'log-form'(form, values) {
    const text = values.text.trim();
    if (!text) { form.elements.text.focus(); return; }
    const project = form.dataset.id || values.project || activeProjects(state.db)[0].id;
    form.elements.text.value = '';
    commit('Added to the log', db => db.log.push({ id: newId(), project, at: new Date().toISOString(), kind: 'note', text }));
    app.querySelector('#log-form textarea')?.focus({ preventScroll: true });
  },
  'profile-form': (form, values) => commit('Name saved', db => { db.settings = { ...db.settings, name: values.name.trim() }; }),
  'note-form': () => {},
};
