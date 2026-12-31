// What each data-action does. The name in the markup is the name here.
import { artworks, defaults, friendlyDate, friendlyTime, newId, plural, today, tones } from './core.js';
import { activeProjects, boardOf, cleanTags, closeProject, emptyWorkspace, find, finishTask, logChange, mergeWorkspace, newKey, nextDate, nextNumber, projectOf, removeProject, removeRecord, reopenProject, tables } from './data/workspace.js';
import { historyCommands } from './history.js';
import { tourSteps } from './help.js';
import { createSample, sampleProject, sampleName, tourSample } from './data/seed.js';
import { freeSpot, membersOf, resolveNode, zooms } from './board.js';
import { readCalendar } from './data/calendar.js';
import { canvasColor, canvasTone, groupSize, sizeOf } from './data/format.js';
import { changeSpan, projectDates } from './timeline.js';
import { calendarUrl } from './forms.js';
import { same } from './data/patch.js';
import { linkFor, team } from './team.js';
import { parseDuration, parseTime, parseUrl } from './parse.js';
import { announce, closeDialog, isDialogOpen, toast } from './overlays.js';
import { app, commit, navigate, openFile, pathFor, persist, render, selectFile, setView, state, store, toggleSidebar, undoLast } from './runtime.js';
import { draftKey, freeTime, likelyProject, openCalendarForm, openBranchForm, openCardForm, openConnectForm, openEntryForm, openFileForm, openFinishForm, openFoundFiles, openInviteForm, openLink, openPasswordForm, openPersonForm, openProjectForm, openSearch, openShortcuts, openTagForm, openTask, openTaskForm } from './dialogs.js';
import { keepAll, openStored, readForBackup, restoreFiles } from './keep.js';
import { desktop } from './desktop.js';
import { under } from './data/mindmap.js';
import { addBranch, centerMap, change as changeMap, current as currentMap, editBranch, focusBranch, foldBranch, removeBranch, shiftBranch } from './mind-edit.js';
import { makePage, pageCommands } from './page-edit.js';
import { shelfCommands } from './library-edit.js';
import { resolveRef } from './data/workspace.js';
import { studioCommands } from './studio/actions.js';
import { afterConfirmation, confirmChange, replaceAfterConfirmation } from './confirm.js';

const get = (table, id) => find(state.db, table, id);
// The project whose files are on the screen.
const shelfProject = () => state.route === 'library' ? state.shelf.project : state.route === 'project' ? state.projectId : '';
const copy = async (text, message) => { try { await navigator.clipboard.writeText(text); toast(message); } catch { toast('Copying is blocked here'); } };
const leaveDialog = () => { if (isDialogOpen()) closeDialog({ returnFocus: false }); };
export function refreshTask(id) { if (isDialogOpen() && document.querySelector('#dialog').dataset.kind === 'panel' && get('tasks', id)) openTask(get('tasks', id)); }

export function patchTask(id, patch, message, log) {
  const task = get('tasks', id);
  // A new date is a new starting point for a monthly repeat.
  if ('date' in patch) patch = { ...patch, repeatDay: patch.date === task.date ? task.repeatDay : 0 };
  commit(message, db => Object.assign(find(db, 'tasks', id), patch), { log, project: task.project });
}
export function moveTask(task, date, time) {
  if (task.date === date && task.time === time) return;
  patchTask(task.id, { date, time }, `Moved to ${friendlyDate(date)} at ${friendlyTime(time)}`);
  document.getElementById(`event-${task.id}`)?.classList.add('placed');
}
export function openRef(ref, source) {
  const found = resolveRef(state.db, ref);
  if (!found) { toast('That is not here any more'); return; }
  if (found.kind === 'task') openTask(found.item, source); else if (found.kind === 'file') openFile(found.item.id); else navigate(found.kind === 'note' ? 'notes' : 'canvas', { record: found.item.id });
}
export const renameDesign = title => commit(null, db => { find(db, 'designs', state.studio.id).title = title.trim(); });
const branchOf = id => currentMap().items.find(item => item.id === id);
const setPreference = (key, value) => {
  state.db.settings[key] = value;
  try {
    if (!state.fresh || !store.saveAppearance?.(key, state.db.settings)) persist();
  } catch { toast('Appearance changed for this tab. Browser storage is unavailable.'); }
  render();
};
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
// Moves or resizes a card. A group takes the cards inside it along.
export const moveNode = (id, spot) => commit(null, db => {
  const { nodes } = ensureBoard(db, state.projectId);
  const node = nodes.find(item => item.id === id);
  if (node.kind === 'group' && 'x' in spot) for (const member of membersOf(nodes, node)) Object.assign(member, { x: Math.max(0, member.x + spot.x - node.x), y: Math.max(0, member.y + spot.y - node.y) });
  Object.assign(node, spot);
});

// Dropping a task on a day schedules it. Dropping anything else makes a task for it, connected on the board.
export function schedule(source, date) {
  const board = currentBoard();
  const node = source.node ? board.nodes.find(item => item.id === source.node) : board.nodes.find(item => item.ref === source.ref);
  const { kind, ref } = source.node ? node : source;
  if (kind === 'group') return;
  if (kind === 'task') {
    const task = get('tasks', ref);
    const time = freeTime(date, task.duration, task.id);
    patchTask(ref, { date, time, ...(task.status === 'done' ? { status: 'open', stage: 'todo', doneOn: '' } : {}) }, `Planned for ${friendlyDate(date)} at ${friendlyTime(time)}`);
    return;
  }
  const title = kind === 'text' ? node.text.split('\n')[0] : `Work on ${resolveNode(state.db, { kind, ref })?.title || 'this'}`;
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
export const blankTask = () => ({ type: 'task', people: [], date: '', time: '09:00', duration: 60, status: 'open', stage: 'todo', doneOn: '', priority: 'normal', description: '', url: '', archived: false, checklist: [], links: [], tags: [], repeat: '', repeatDay: 0 });

/* ---------- Files ---------- */

export const fileRecord = (entry, project, extra = {}) => ({ id: newId(), project, parent: '', kind: 'file', name: '', path: '', store: '', url: '', size: null, modified: '', mode: 'linked', tags: [], note: '', ...entry, ...extra });
// The closest saved folder that holds this path, so a file shows up where it really is.
const folderOf = (path, project) => path && state.db.files.filter(file => file.project === project && file.kind === 'folder' && file.path && path.startsWith(file.path) && /[\\/]/.test(path[file.path.length] || '')).sort((left, right) => right.path.length - left.path.length)[0]?.id || '';
// Something seen inside a linked folder becomes a record the first time it is used.
function adopt(id, path) {
  if (get('files', id)) return id;
  const entry = Object.values(state.folders).flatMap(list => list || []).find(item => item.path === path);
  if (!entry) return '';
  const known = state.db.files.find(file => file.path === path && file.project === shelfProject());
  if (known) return known.id;
  const record = fileRecord(entry, shelfProject(), { parent: folderOf(path, shelfProject()) });
  state.db.files.push(record);
  state.fileId = record.id;
  persist();
  return record.id;
}
export function addFiles(entries, project = shelfProject(), { mode = 'linked', spot = null } = {}) {
  const known = new Map(state.db.files.filter(file => file.project === project && file.path).map(file => [file.path, file]));
  const fresh = entries.filter(entry => !entry.path || !known.has(entry.path)).map(entry => fileRecord(entry, project, { mode, parent: folderOf(entry.path, project) || (project === state.shelf.project && !state.shelf.folder.startsWith('disk:') ? state.shelf.folder : '') }));
  if (!fresh.length) {
    // Dropping a file that is already here still puts it where it was dropped.
    if (spot && entries.length === 1) place('file', known.get(entries[0].path).id, spot, project);
    else if (entries.length) toast('Already in this project');
    return;
  }
  commit(fresh.length === 1 ? `Added ${fresh[0].name}` : `Added ${fresh.length} files`, db => {
    db.files.push(...fresh);
    if (!spot) return;
    const { nodes } = ensureBoard(db, project);
    fresh.forEach((file, index) => nodes.push({ id: newId(), kind: 'file', ref: file.id, text: '', ...(index ? freeSpot(nodes, nodes.at(-1)) : spot) }));
  }, { project, log: fresh.length === 1 ? `Added ${fresh[0].name}` : `Added ${fresh.length} files` });
  if (shelfProject() === project && (state.route === 'library' || state.view === 'files')) selectFile(fresh[0].id);
}
// The file is somewhere else now. If it is a folder, everything saved inside it moves along.
function useFound(id, entry) {
  const old = get('files', id).path;
  commit(`Found ${entry.name}`, db => {
    Object.assign(find(db, 'files', id), { path: entry.path, size: entry.size, modified: entry.modified });
    for (const file of db.files) if (old && file.path.startsWith(old) && /[\\/]/.test(file.path[old.length] || '')) file.path = entry.path + file.path.slice(old.length);
  });
  desktop.recheck().then(() => { if (state.fileId === id) desktop.preview(id); });
}
const taskFor = (id, title, source) => openTaskForm(null, source, { title: `Work on ${title}`, project: get('files', id)?.project || get('notes', id)?.project, links: [id] });

// The person's name and appearance are theirs, not part of the sample.
const startEmpty = message => replaceWorkspace(message, emptyWorkspace(), db => { db.settings = { ...db.settings, guide: true, name: db.settings.name === sampleName ? defaults.name : db.settings.name }; });
const replaceWorkspace = (message, next, also = () => {}) => {
  Object.assign(state, { noteId: '', fileId: '', project: '', projectId: '' });
  commit(message, db => { for (const table of tables) db[table] = next[table]; also(db); });
};

function downloadCopy(blob, extension) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `daymark-${today}.${extension}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

function chooseFile(accept, use, multiple = false) {
  const picker = document.createElement('input');
  Object.assign(picker, { type: 'file', accept, multiple });
  picker.addEventListener('change', () => use(multiple ? [...picker.files] : picker.files[0]));
  picker.click();
}

const timelineDefaults = { project: '', timelineQuery: '', timelineType: 'all', priorityOnly: false, timelineMode: 'cards', timelineArchive: false, timelineDensity: 'regular' };

export const actions = {
  'print-sample'(control, value, id = 'form-01') {
    if (state.desktop || state.team) return;
    const copy = sampleProject(id);
    if (!copy) return;
    if (!projectOf(state.db, id)) commit(`${copy.projects[0].name} added`, db => mergeWorkspace(db, copy));
    Object.assign(state, { filter: 'all', taskMode: 'list' });
    navigate('project', { record: id });
  },
  menu() { setView({ mobileNav: !state.mobileNav }); app.querySelector(state.mobileNav ? '.sidebar [aria-current]' : '.mobile-toggle')?.focus(); },
  search: control => openSearch(control),
  shortcuts: control => openShortcuts(control),
  dismiss: () => closeDialog({ dismissed: true }),
  'confirm-delete'(control) {
    if (control.closest('#dialog[open][data-kind="confirm"]')) closeDialog({ confirmed: true });
  },
  discard() { const form = document.querySelector('#dialog form'); if (form) delete state.drafts[draftKey(form)]; closeDialog(); },
  undo: undoLast,
  'undo-last'() {
    state.mobileNav = false;
    undoLast();
    app.querySelector('.mobile-toggle')?.focus({ preventScroll: true });
  },

  period: (control, value) => setView({ period: value }),
  filter: (control, value) => setView({ filter: value }),
  'task-mode': (control, value) => setView({ taskMode: value }),
  'clear-filters': () => setView({ project: '', filter: 'all' }),
  'log-kind': (control, value) => setView({ logKind: value }),
  'map-kind': (control, value) => setView({ mapHidden: state.mapHidden.includes(value) ? state.mapHidden.filter(kind => kind !== value) : [...state.mapHidden, value] }),
  week: (control, value) => setView(state.scheduleView === 'day' ? { timelineArchive: false, day: value === '0' ? 0 : Math.max(-728, Math.min(728, state.day + Number(value))) } : { timelineArchive: false, week: value === '0' ? 0 : Math.max(-104, Math.min(104, state.week + Number(value))) }),
  'schedule-view': (control, value) => setView(changeSpan(state, value)),
  'open-day'(control, value) { Object.assign(state, { scheduleView: 'day', timelineArchive: false, day: Math.round((Date.parse(value) - Date.parse(today)) / 864e5) }); navigate('timeline'); },
  'page-list': () => setView({ pageList: !state.pageList }),
  'calendar-insights': () => setView({ calendarInsights: !state.calendarInsights }),
  'sidebar-toggle': toggleSidebar,
  'calendar-queue': () => setView(state.phone ? { phoneQueue: !state.phoneQueue } : { queueOpen: !state.queueOpen }),
  'queue-view': (control, value) => setView({ queueView: value }),
  'timeline-day': (control, value) => setView({ day: Math.round((Date.parse(value) - Date.parse(today)) / 864e5) }),
  'timeline-density': (control, value) => setView({ timelineDensity: value }),
  'timeline-mode': (control, value) => setView({ timelineMode: value, timelineArchive: false }),
  'timeline-type': (control, value) => setView({ timelineType: state.timelineType === value ? 'all' : value }),
  'timeline-archive': () => setView({ timelineArchive: !state.timelineArchive, phoneQueue: false }),
  'timeline-priority': () => setView({ priorityOnly: !state.priorityOnly }),
  'timeline-reset': () => setView(timelineDefaults),
  theme: (control, value) => setPreference('theme', value),
  palette: (control, value) => setPreference('palette', value),

  new: (control, value, id, source) => openTaskForm(null, source, { ...(control.dataset.project && { project: control.dataset.project }), ...(control.dataset.type && { type: control.dataset.type }), ...(control.dataset.date && { date: control.dataset.date, time: control.dataset.time }) }),
  'new-named': (control, value, id, source) => { closeDialog({ returnFocus: false }); openTaskForm(null, source, { title: value }); },
  edit: (control, value, id, source) => openTaskForm(get('tasks', id), source),
  status(control, value, id) {
    const task = get('tasks', id);
    const done = task.status !== 'done';
    if (done) { const next = nextDate(task); commit(next ? `Task done. Next one: ${friendlyDate(next)}` : 'Task done', db => finishTask(db, id), { log: `Completed “${task.title}”`, project: task.project }); }
    else patchTask(id, { status: 'open', stage: 'todo', doneOn: '' }, 'Task reopened');
    refreshTask(id);
  },
  // Ticks the next open step, without opening the task.
  step(control, value, id) {
    const checklist = structuredClone(get('tasks', id).checklist);
    const next = checklist.find(item => !item.done);
    if (!next) return;
    next.done = true;
    patchTask(id, { checklist }, `Done: ${next.label}`);
    refreshTask(id);
  },
  'plan-today'(control, value, id) { const time = freeTime(today, get('tasks', id).duration, id); patchTask(id, { date: today, time }, `Moved to today at ${friendlyTime(time)}`); },
  'person-add': (control, value, id, source) => openPersonForm(source),
  'person-remove': afterConfirmation('people', (id, person) => commit(`Removed ${person.name}`, db => removeRecord(db, 'people', id))),
  start(control, value, id) { patchTask(id, { stage: 'progress' }, 'Started'); refreshTask(id); },
  priority(control, value, id) { const high = get('tasks', id).priority !== 'high'; patchTask(id, { priority: high ? 'high' : 'normal' }, high ? 'Marked as high priority' : 'High priority cleared'); refreshTask(id); },
  'archive-task'(control, value, id) { const archived = !get('tasks', id).archived; leaveDialog(); patchTask(id, { archived }, archived ? 'Task archived' : 'Task restored'); },
  'delete-task': afterConfirmation('tasks', id => commit('Task deleted', db => removeRecord(db, 'tasks', id)), openTask),
  'copy-link': (control, value, id) => value ? copy(value, 'Link copied') : copy(new URL(`${pathFor('tasks')}?id=${encodeURIComponent(id)}`, location.href).href, 'Link copied. It works in this browser.'),

  'new-project': (control, value, id, source) => openProjectForm(null, source),
  'edit-project': (control, value, id, source) => openProjectForm(projectOf(state.db, id), source),
  'open-view': (control, value, id) => navigate('project', { record: id, view: value }),
  'project-view': (control, value) => navigate('project', { view: value, focus: false }),
  'project-timeline'(control, value, id) {
    Object.assign(state, timelineDefaults, projectDates(state, id), { project: id, queueView: 'planned', queueOpen: true, phoneQueue: false });
    navigate('timeline');
  },
  'archive-project'(control, value, id) { const { archived, finishedOn } = projectOf(state.db, id); commit(finishedOn ? 'Project reopened' : archived ? 'Project restored' : 'Project archived', db => archived ? reopenProject(db, id) : closeProject(db, id), finishedOn ? { project: id, log: 'Reopened the project' } : {}); },
  'finish-project': (control, value, id, source) => openFinishForm(projectOf(state.db, id), source),
  'delete-project': afterConfirmation('projects', (id, { name }) => {
    if (state.route === 'project' && state.projectId === id) navigate('projects');
    if (state.project === id) state.project = '';
    if (state.shelf.project === id) Object.assign(state.shelf, { project: '', folder: '' });
    commit(`Deleted ${name}`, db => removeProject(db, id));
  }),

  'new-note'(control, value, id, source) {
    const { project = shelfProject() || likelyProject(), folder = '' } = control?.dataset || {};
    if (!project) { openProjectForm(null, source, { kicker: 'A page belongs to a project, so start with one.' }); return; }
    makePage('', true, project, folder);
  },
  ...pageCommands,
  ...historyCommands,
  ...shelfCommands,
  ...studioCommands,
  'open-ref': (control, value, id, source) => openRef(value, source),
  'new-mindmap'() {
    const map = { id: newId(), project: state.projectId, title: 'New mind map', folder: '', items: [] };
    commit(null, db => db.mindmaps.push(map));
    setView({ mindId: map.id, branch: '', folded: {} });
    centerMap();
    editBranch('');
  },
  'delete-mindmap': afterConfirmation('mindmaps', id => { commit('Mind map deleted', db => removeRecord(db, 'mindmaps', id)); setView({ mindId: '', branch: '' }); }),
  'rename-mindmap'(control, value, id) {
    const map = get('mindmaps', id);
    if (!map) return;
    if (state.route !== 'project' || state.view !== 'mindmap' || currentMap()?.id !== id) {
      navigate('project', { record: map.project, view: 'mindmap', map: id });
    }
    focusBranch('');
    editBranch('');
  },
  'map-tool': (control, value) => setView({ mapTool: state.mapTool === value ? '' : value }),
  'branch-add': (control, value) => addBranch(value === 'beside'),
  'branch-fold': (control, value, id) => foldBranch(id || state.branch),
  'branch-edit': (control, value, id) => { focusBranch(id); editBranch(id); },
  'branch-shift': (control, value, id) => shiftBranch(value, id),
  'branch-remove': (control, value, id) => removeBranch(id),
  // The branches under it become its steps. The branch stays and follows the task.
  'branch-task'(control, value, id) {
    const map = currentMap();
    const steps = under(map, id).filter(item => item.text).map(item => ({ label: item.text, done: false }));
    const task = { ...blankTask(), id: newId(), project: map.project, number: nextNumber(state.db, map.project), title: branchOf(id).text.slice(0, 90), checklist: steps };
    commit(steps.length ? `Task made, with ${plural(steps.length, 'step')}` : 'Task made', db => { db.tasks.push(task); find(db, 'mindmaps', map.id).items.find(item => item.id === id).ref = `task:${task.id}`; });
    focusBranch(id);
  },
  'branch-note'(control, value, id) {
    const map = currentMap();
    const { depth, text } = branchOf(id);
    const list = under(map, id).map(item => `${'  '.repeat(item.depth - depth - 1)}- ${item.text}`).join('\n');
    const note = { id: newId(), project: map.project, title: text, tags: [], blocks: [{ type: 'text', text: list }] };
    commit('Note made', db => { db.notes.unshift(note); find(db, 'mindmaps', map.id).items.find(item => item.id === id).ref = `note:${note.id}`; });
    focusBranch(id);
  },
  'branch-open'(control, value, id, source) {
    const [kind, ref] = branchOf(id).ref.split(/:(.*)/s);
    if (kind === 'task') openTask(get('tasks', ref), source); else if (kind === 'note') navigate('notes', { record: ref }); else openFile(ref);
  },
  'branch-link': (control, value, id, source) => openBranchForm(currentMap(), id, source),
  'branch-unlink': (control, value, id) => { changeMap('Link removed. The record is still there', map => { map.items.find(item => item.id === id).ref = ''; }); focusBranch(id); },
  // A branch and everything on it, laid out from left to right below what is on the board.
  'branch-board'(control, value, id) {
    // The Library can target a map outside the current project.
    const map = value ? get('mindmaps', value) : currentMap();
    if (!map) return;
    const picked = id ? [branchOf(id), ...under(map, id)] : [{ id: '', depth: 0, text: map.title, ref: '' }, ...map.items];
    commit('Put on the board', db => {
      const board = ensureBoard(db, map.project);
      const top = Math.max(0, ...board.nodes.map(node => node.y + sizeOf(node).h)) + 48;
      const path = [];
      let line = 0;
      picked.forEach((item, index) => {
        const level = item.depth - picked[0].depth;
        const [kind, ref] = item.ref.split(/:(.*)/s);
        let node = item.ref && board.nodes.find(entry => entry.ref === ref);
        if (index && level <= picked[index - 1].depth - picked[0].depth) line += 1;
        if (!node) { node = { id: newId(), kind: item.ref ? kind : 'text', ref: ref || '', text: item.ref ? '' : item.text, x: 48 + level * 288, y: top + line * 128 }; board.nodes.push(node); }
        path[level] = node;
        if (level && !board.edges.some(edge => edge.from === path[level - 1].id && edge.to === node.id)) board.edges.push({ id: newId(), from: path[level - 1].id, to: node.id });
      });
    });
  },
  'edit-tags': (control, value, id, source) => openTagForm(get('notes', id), source),
  'note-task': (control, value, id, source) => taskFor(id, get('notes', id).title || 'this page', source),
  'note-to-board': (control, value, id) => place('note', id, null, get('notes', id).project),
  'delete-note': afterConfirmation('notes', id => commit('Page deleted', db => removeRecord(db, 'notes', id))),

  'edit-entry': (control, value, id, source) => openEntryForm(get('log', id), source),
  'copy-entry': (control, value, id) => copy(get('log', id).text, 'Text copied'),
  'delete-entry': afterConfirmation('log', id => commit('Entry deleted', db => removeRecord(db, 'log', id))),

  async folder(control, value, id) {
    const open = !state.openFolders[id];
    state.openFolders[id] = open;
    if (open && state.desktop && value) state.folders[value] = await desktop.list(value);
    render();
  },
  'new-link': (control, value, id, source) => openFileForm(null, 'link', source),
  'new-folder': (control, value, id, source) => openFileForm(null, 'folder', source),
  'edit-file': (control, value, id, source) => openFileForm(get('files', id), '', source),
  'upload-files'() { const project = shelfProject(); chooseFile('', async files => { const kept = await keepAll(files); if (kept.length) addFiles(kept, project); }, true); },
  'pick-files': async () => addFiles(await desktop.pick('files')),
  'pick-folder': async () => addFiles(await desktop.pick('folder')),
  async 'copy-files'() { const project = projectOf(state.db, shelfProject()); addFiles(await desktop.keep(project.dir), project.id, { mode: 'kept' }); },
  async relink(control, value, id) {
    const file = get('files', id);
    const [entry] = await desktop.pick(file.kind === 'folder' ? 'folder' : 'file');
    if (entry) useFound(id, entry);
  },
  async 'find-moved'(control, value, id, source) {
    const file = get('files', id);
    toast('Looking for it…');
    const { exact, close } = await desktop.findMoved(file);
    if (exact.length === 1) useFound(id, exact[0]);
    else if (exact.length || close.length) { toast(`${exact.length + close.length} possible places`); openFoundFiles(file, [...exact, ...close], source); }
    else toast('Not found near where it was. Use “Choose it” to point to it.');
  },
  async 'use-found'(control, value, id) { const [entry] = await desktop.describe([control.dataset.path]); leaveDialog(); if (entry) useFound(id, entry); },
  'open-file'(control, value, id) {
    const file = get('files', id);
    if (file?.kind === 'link') { if (state.desktop) desktop.openUrl(file.url); else window.open(file.url, '_blank', 'noreferrer'); return; }
    if (file?.store && !state.desktop) { openStored(file); return; }
    desktop.open(file?.path || control.dataset.path);
  },
  'reveal-file': (control, value, id) => desktop.reveal(get('files', id).path),
  'copy-path': (control, value, id) => copy(get('files', id).url || get('files', id).path || get('files', id).name, 'Copied'),
  'file-task'(control, value, id, source) { const known = adopt(id, control.dataset.path); if (known) taskFor(known, get('files', known).name, source); },
  'file-to-board'(control, value, id) { const known = adopt(id, control.dataset.path); if (known) place('file', known, null, get('files', known).project); },
  'delete-file': afterConfirmation('files', (id, file) => {
    const message = file.kind === 'folder' ? 'Folder removed' : file.store ? 'File deleted' : 'Removed from Daymark. The file itself is untouched.';
    commit(message, db => {
      removeRecord(db, 'files', id);
      if (!find(db, 'files', state.fileId)) state.fileId = '';
      if (!find(db, 'files', state.shelf.folder)) state.shelf.folder = '';
    });
  }),

  zoom(control, value) { state.zoom = zooms[Math.max(0, Math.min(zooms.length - 1, zooms.indexOf(state.zoom) + Number(value)))]; render(); },
  'add-card': (control, value, id, source) => openCardForm(null, source),
  'add-group': (control, value, id, source) => openCardForm(null, source, 'group'),
  'usual-size': (control, value, id) => moveNode(id, { w: undefined, h: undefined }),
  'edit-card': (control, value, id, source) => openCardForm(currentBoard().nodes.find(node => node.id === id), source),
  place: (control, value, id) => place(value, id),
  connect: (control, value, id, source) => openConnectForm(currentBoard().nodes.find(node => node.id === id), source),
  'connect-form': (control, value, id, source) => openConnectForm(currentBoard().nodes.find(node => node.id === id), source),
  disconnect: (control, value, id) => commit('Connection removed', db => { const board = ensureBoard(db, state.projectId); board.edges = board.edges.filter(edge => edge.id !== id); }),
  'node-task'(control, value, id, source) {
    const node = currentBoard().nodes.find(item => item.id === id);
    if (node.kind === 'task') openTaskForm(get('tasks', node.ref), source);
    else openTaskForm(null, source, { title: node.kind === 'text' ? node.text.split('\n')[0].slice(0, 90) : `Work on ${resolveNode(state.db, node).title}`, links: node.ref ? [node.ref] : [], from: node.id });
  },
  async 'remove-node'(control, value, id, source) {
    const node = boardOf(state.db, state.projectId).nodes.find(item => item.id === id);
    if (node?.kind === 'text' && !await confirmChange({ label: 'Delete card', name: node.text.slice(0, 160), detail: 'This deletes the text and its connections from the board.' }, source)) return;
    commit('Taken off the board', db => { const board = ensureBoard(db, state.projectId); board.nodes = board.nodes.filter(node => node.id !== id); board.edges = board.edges.filter(edge => edge.from !== id && edge.to !== id); });
  },

  'calendar-file'(control, value, id) {
    chooseFile('.ics,text/calendar', async file => {
      const { events, name, cut } = await readCalendar(await file.text()).catch(() => ({}));
      if (!events) { toast('That file is not a calendar. Nothing was changed.'); return; }
      if (!events.length) { toast('No events there between three months ago and a year from now.'); return; }
      const known = id && get('calendars', id);
      commit(`${known ? 'Updated' : 'Added'} ${known?.name || name || file.name.replace(/\.ics$/i, '')}${cut ? '. Only the first 5,000 events are shown.' : ''}`, db => {
        const update = { events, updated: new Date().toISOString() };
        if (known) Object.assign(find(db, 'calendars', id), update);
        else db.calendars.push({ id: newId(), name: name || file.name.replace(/\.ics$/i, ''), url: '', hidden: false, ...update });
      });
    });
  },
  'calendar-address': (control, value, id, source) => openCalendarForm(source),
  'calendar-hide'(control, value, id) { const { hidden, name } = get('calendars', id); commit(`${hidden ? 'Showing' : 'Hiding'} ${name}`, db => { find(db, 'calendars', id).hidden = !hidden; }); },
  'calendar-refresh': async (control, value, id) => { if (await desktop.readCalendars([id], true)) toast('Calendar is up to date'); },
  'calendar-remove': afterConfirmation('calendars', (id, { name }) => commit(`Removed ${name}`, db => { db.calendars = db.calendars.filter(calendar => calendar.id !== id); })),
  'event-task'(control, value, id, source) {
    const at = id.lastIndexOf(':');
    const event = get('calendars', id.slice(0, at))?.events[Number(id.slice(at + 1))];
    if (event) openTaskForm(null, source, { title: event.title.slice(0, 90), type: 'meeting', date: event.date, ...(event.time ? { time: event.time, duration: Math.min(600, Math.max(15, event.duration)) } : {}) });
  },

  'reset-demo': control => replaceAfterConfirmation(control, 'Reset demo', 'This replaces all your projects, files, people and calendars with the sample.', () => replaceWorkspace('Sample projects restored', createSample())),
  'clear-workspace': control => replaceAfterConfirmation(control, 'Clear everything', 'This removes all projects, files, people and calendars, including your own work.', () => startEmpty('Everything cleared')),
  export() { downloadCopy(new Blob([JSON.stringify(state.db, null, 2)], { type: 'application/json' }), 'json'); },
  async 'backup-zip'(control) {
    if (state.team || state.desktop || control.disabled) return;
    control.disabled = true;
    const timer = setTimeout(() => toast('Preparing the ZIP with your files…'), 200);
    try {
      const { makeBackup } = await import('./data/backup.js');
      const blob = await makeBackup(state.db, readForBackup);
      if (location.hostname === 'appassets.androidplatform.net' && blob.size > 25 * 1024 * 1024) throw new Error('Android saves up to 25 MB. Export JSON and save large files separately.');
      downloadCopy(blob, 'zip');
      toast('ZIP ready. Keep it somewhere private.');
    } catch (error) { toast(error.name === 'Error' ? error.message : 'Could not make the ZIP. Check your files and connection.'); }
    finally { clearTimeout(timer); control.disabled = false; }
  },
  import(control) {
    chooseFile('application/zip,.zip,application/json,.json', async file => {
      if (!file || state.team || state.desktop) return;
      try {
        const { readBackup, readCopy } = await import('./data/backup.js');
        const zip = await file.slice(0, 2).text() === 'PK';
        if (!zip && file.size > 25 * 1024 * 1024) throw new Error('Choose a Daymark JSON copy under 25 MB.');
        const { db, files } = zip ? await readBackup(file) : { db: readCopy(JSON.parse(await file.text())), files: [] };
        await replaceAfterConfirmation(control, 'Open copy', `“${file.name}” will replace all your work, drafts and settings with ${plural(db.projects.length, 'project')} from this copy.`, () => {
          state.drafts = {};
          replaceWorkspace('Copy opened', db, next => { next.settings = db.settings; });
        }, () => restoreFiles(files));
      } catch (error) {
        toast(error.name === 'Error' && !error.code ? error.message : error.name === 'QuotaExceededError' ? 'No room for these files. Free space and try again.' : 'That file is not a Daymark copy. Nothing was changed.');
      }
    });
  },
  // Adds an exported copy to the folder that is open. What is already here stays as it is.
  merge() {
    chooseFile('application/json,.json', async file => {
      try {
        const { readCopy } = await import('./data/backup.js');
        const copy = readCopy(JSON.parse(await file.text()));
        const fresh = copy.projects.filter(project => !projectOf(state.db, project.id)).length;
        if (!fresh) { toast('Those projects are already here. Nothing was changed.'); return; }
        commit(`Added ${fresh} ${fresh === 1 ? 'project' : 'projects'}`, db => mergeWorkspace(db, copy));
      } catch { toast('That file is not a Daymark copy. Nothing was changed.'); }
    });
  },

  help(control, value) { leaveDialog(); navigate('help', { record: value }); },
  'hide-guide'() { setPreference('guide', false); toast('Hidden. Settings can bring it back, and Help has the same steps.'); },
  tour(control, value) {
    const steps = tourSteps(state.db);
    if (!steps.length) { toast('The tour needs a project to show. Start one first.'); return; }
    leaveDialog();
    state.tour = value === 'start' ? 0 : Math.max(0, Math.min(steps.length - 1, state.tour + Number(value)));
    const { route, view } = steps[state.tour];
    // Only the board stop needs to pick a project. Count its contents once.
    let record;
    if (route === 'project') {
      const sizes = new Map(activeProjects(state.db).map(item => [item.id, 0]));
      for (const table of ['tasks', 'notes', 'files']) for (const { project } of state.db[table]) {
        if (sizes.has(project)) sizes.set(project, sizes.get(project) + 1);
      }
      for (const [id, size] of sizes) if (!record || size > sizes.get(record)) record = id;
    }
    if (route === 'library') state.shelf.query = '';
    Object.assign(state, { project: '', filter: 'all' });
    navigate(route, { record, view, focus: false });
    app.querySelector('[data-spotlight]')?.scrollIntoView({ block: state.phone && route !== 'dashboard' ? 'start' : 'nearest' });
    app.querySelector('#tour')?.scrollTo(0, 0);
    app.querySelector('#tour-title')?.focus({ preventScroll: true });
  },
  'tour-end'() { setView({ tour: -1 }); app.querySelector('h1')?.focus({ preventScroll: true }); toast('Help has the tour whenever you want it again.'); },
  'sample-tour'() {
    leaveDialog();
    if (!activeProjects(state.db).length) commit('Sample work added', db => mergeWorkspace(db, tourSample(db)));
    if (activeProjects(state.db).length) actions.tour(null, 'start');
  },
  'add-sample'() { const sample = createSample(); if (sample.projects.every(project => projectOf(state.db, project.id))) toast('The sample is already here.'); else commit('Sample projects added', db => mergeWorkspace(db, sample)); },

  'leave-demo': () => team.leaveDemo(),
  'sign-out': () => team.signOut(),
  password: (control, value, id, source) => openPasswordForm(source),
  invite: (control, value, id, source) => openInviteForm(source),
  'invite-cancel': afterConfirmation('invites', id => team.act('DELETE', '/api/invites', { id }, 'That link no longer works')),
  async 'member-reset'(control, value, id, source) {
    const answer = await team.act('POST', '/api/members/reset', { id });
    if (answer) openLink({ title: 'Send them this link', note: `For ${get('people', id).name} to choose a new password. It works once, for a day.`, link: linkFor('reset', answer.token) }, source);
  },
  'member-remove': afterConfirmation('members', (id, person) => team.act('DELETE', '/api/members', { id }, `${person.name} can no longer sign in. Their name stays on their tasks.`)),
  'start-own'() {
    state.tour = -1;
    if (!state.fresh || store.changed) {
      navigate('projects');
      openProjectForm(null, app.querySelector('.page-actions [data-action="new-project"]'));
      return;
    }
    startEmpty('Ready for your first project');
    navigate('dashboard');
  },

  'choose-root': () => desktop.chooseRoot(),
  'open-root': () => desktop.open(state.desktop.root),
  'use-sample': () => desktop.useSample(),
};

/* ---------- Forms ---------- */

export const submit = {
  'task-form'(form, values) {
    const task = get('tasks', form.dataset.id);
    const old = new Map((task?.checklist || []).map(step => [step.label, step.done]));
    const done = values.stage === 'done';
    const record = {
      title: values.title.trim(), project: values.project, type: values.type, date: values.date, time: parseTime(values.time) || '09:00', duration: parseDuration(values.duration), priority: values.priority, stage: values.stage, status: done ? 'done' : 'open',
      doneOn: done ? task?.doneOn || today : '', description: values.description.trim(), url: parseUrl(values.url) || '', tags: cleanTags(values.tags), people: state.db.people.filter(person => `person-${person.id}` in values).map(person => person.id), repeat: values.repeat, repeatDay: task && task.date === values.date ? task.repeatDay : 0, checklist: values.steps.split('\n').map(label => label.trim()).filter(Boolean).map(label => ({ label, done: old.get(label) || false })),
    };
    state.lastProject = record.project;
    closeDialog();
    if (task) {
      const finishing = done && task.status !== 'done';
      const next = finishing && nextDate(record);
      // What was left as it was in the form may have been changed by someone else since it opened.
      const opened = state.opened?.id === task.id ? state.opened : null;
      if (opened) for (const key of Object.keys(record)) if (key !== 'project' && same(record[key], opened[key])) delete record[key];
      commit(next ? `Task done. Next one: ${friendlyDate(next)}` : 'Task saved', db => {
        const number = task.project === record.project ? task.number : nextNumber(db, record.project);
        Object.assign(find(db, 'tasks', task.id), record, { number });
        if (finishing) finishTask(db, task.id);
      }, finishing ? { log: `Completed “${values.title.trim()}”`, project: record.project } : {});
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
  'finish-form'(form, values) {
    const { id } = form.dataset;
    const text = values.closing.trim();
    closeDialog();
    commit(`Finished ${projectOf(state.db, id).name}`, db => {
      closeProject(db, id, today);
      logChange(db, id, 'Finished the project');
      if (text) db.log.push({ id: newId(), project: id, at: new Date().toISOString(), kind: 'note', text, by: db.settings.me || '' });
    });
    navigate('project', { record: id, view: 'log' });
  },
  'file-form'(form, values) {
    const file = get('files', form.dataset.id);
    const url = values.url === undefined ? '' : parseUrl(values.url);
    const record = { name: values.name.trim() || new URL(url).hostname.replace(/^www\./, ''), url, parent: values.parent, tags: cleanTags(values.tags), note: values.note.trim() };
    closeDialog();
    if (file) { commit('Details saved', db => Object.assign(find(db, 'files', file.id), record)); return; }
    const added = fileRecord(record, form.dataset.project, { kind: form.dataset.kind });
    commit(`Added ${record.name}`, db => db.files.push(added), form.dataset.kind === 'link' ? { project: added.project, log: `Added ${record.name}` } : {});
    if (state.route === 'library') selectFile(added.id); else openFile(added.id);
  },
  'tag-form'(form, values) { closeDialog(); commit('Tags saved', db => { find(db, 'notes', form.dataset.id).tags = cleanTags(values.tags); }); },
  'card-form'(form, values) {
    closeDialog();
    const { id, kind } = form.dataset;
    const word = kind === 'group' ? 'Group' : 'Card';
    commit(currentBoard().nodes.some(node => node.id === id) ? `${word} saved` : `${word} added`, db => {
      const board = ensureBoard(db, state.projectId);
      let node = board.nodes.find(item => item.id === id);
      const text = values.text.trim();
      if (!node) {
        const isGroup = form.dataset.kind === 'group';
        node = { id: newId(), kind: form.dataset.kind, ref: '', text, ...freeSpot(board.nodes, null, isGroup ? groupSize : undefined), ...(isGroup ? groupSize : {}) };
        board.nodes.push(node);
      }
      if (node.text !== text) { node.text = text; delete node.source; }
      // A colour from another app that has no name here stays unless a new one is chosen.
      if (canvasTone(node.extra?.color) !== values.tone) { const { color, ...rest } = node.extra || {}; node.extra = values.tone ? { ...rest, color: canvasColor[values.tone] } : rest; }
    });
  },
  async 'calendar-form'(form, values) {
    const calendar = { id: newId(), name: values.name.trim(), url: parseUrl(calendarUrl(values.url)), updated: '', hidden: false, events: [] };
    closeDialog();
    toast('Reading the calendar…');
    const read = await desktop.fetchCalendar(calendar.url);
    if (!read) return;
    commit(`Added ${calendar.name || read.name || 'calendar'}`, db => db.calendars.push({ ...calendar, name: calendar.name || read.name || new URL(calendar.url).hostname, events: read.events, updated: new Date().toISOString() }));
  },
  'branch-form'(form, values) { closeDialog(); changeMap('Linked', map => { map.items.find(item => item.id === form.dataset.id).ref = values.to; }); focusBranch(form.dataset.id); },
  'connect-form'(form, values) { closeDialog(); connect(form.dataset.id, values.to); },
  'entry-form'(form, values) {
    const text = values.text.trim();
    if (!text) { form.elements.text.focus(); return; }
    closeDialog();
    commit('Entry saved', db => { find(db, 'log', form.dataset.id).text = text; });
  },
  'log-form'(form, values) {
    const text = values.text.trim();
    if (!text) { form.elements.text.focus(); return; }
    const project = form.dataset.id || values.project || activeProjects(state.db)[0].id;
    form.elements.text.value = '';
    commit('Added to the log', db => db.log.push({ id: newId(), project, at: new Date().toISOString(), kind: 'note', text, by: db.settings.me || '' }));
    app.querySelector('#log-form textarea')?.focus({ preventScroll: true });
  },
  'person-form'(form, values) {
    const name = values.name.trim();
    closeDialog();
    commit(`Added ${name}`, db => db.people.push({ id: newId(), name, tone: tones[db.people.length % tones.length][0] }));
  },
  'profile-form': (form, values) => commit('Name saved', db => { db.settings = { ...db.settings, name: values.name.trim() }; const me = state.team && find(db, 'people', db.settings.me); if (me) me.name = values.name.trim(); }),
  'door-form': (form, values) => team.open(form, values),
  async 'invite-form'(form, { role }) {
    const answer = await team.act('POST', '/api/invites', { role });
    if (answer) openLink({ title: 'Send them this link', note: 'It works once, for a week.', link: linkFor('join', answer.token) });
  },
  async 'password-form'(form, values) { if (await team.act('POST', '/api/password', values, 'Password changed')) closeDialog(); },
  'note-form': () => {},
};
