// Browser runtime: state, navigation, record changes, and the interaction contract in docs/design/INTERACTIONS.md.
import { Idiomorph } from 'idiomorph';
import { createInitialState, createViews } from './workspace.js';
import { activityData, addDays, demoDay, friendlyDate, friendlyTime, icon, minutes, projects, routeLabels, safe, scheduleLabel, timelineEnd, timelineStart, toTime, types } from './data.js';
import { channels, taskKey, taskStage } from './suite-data.js';
import { projectOf, projectStats, relatedLinks, taskRows } from './records.js';
import { timelineRecords } from './timeline.js';
import { formatDuration, parseDuration, parseTime } from './parse.js';
import { checkField, checkForm, tidyField } from './forms.js';
import { finishDrag, isDragging, keyboardSlot, setupDrag } from './drag.js';
import { announce, closeDialog, closePopover, dialogOpener, hideToast, isDialogOpen, keepDraftsWith, openDialog, openPopover, popoverAnchor, toast } from './overlays.js';
import { avatar, button, field, iconButton, input, kbd, menu, row, segments, select, textarea } from './ui.js';

const base = document.body.dataset.base;
const app = document.querySelector('#app');
const storageKey = 'daymark.demo.v1';
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const undoStack = [];
let storageWarned = false;

/* ---------- State and rendering ---------- */

function restore() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; }
  catch { return {}; }
}
function safeState(route, saved) {
  try {
    const valid = Array.isArray(saved.tasks) ? { ...saved, tasks: saved.tasks.filter(task => task?.id && task.title && types[task.type]) } : saved;
    return createInitialState(route, valid);
  } catch { return createInitialState(route); }
}
const currentRoute = () => {
  const requested = location.pathname.slice(base.length).replace(/\/$/, '');
  return Object.hasOwn(routeLabels, requested) ? requested : 'home';
};
const recordId = () => new URLSearchParams(location.search).get('id');
const state = safeState(currentRoute(), restore());
const { pathFor, renderPage } = createViews(state, base);
const findTask = id => state.tasks.find(task => task.id === id);

function persist() {
  const { tasks, preferences, notificationsRead, suite } = state;
  try { localStorage.setItem(storageKey, JSON.stringify({ tasks, preferences, notificationsRead, suite })); }
  catch {
    if (!storageWarned) toast('This browser is not saving changes. They last until you close the tab.');
    storageWarned = true;
  }
}

function applyPreferences() {
  const { theme, palette, motion, artwork, compact } = state.preferences;
  Object.assign(document.documentElement.dataset, {
    theme: theme === 'system' ? (systemTheme.matches ? 'dark' : 'light') : theme, palette,
    motion: motion ? 'on' : 'off', artwork: artwork ? 'on' : 'off', compact: compact ? 'on' : 'off',
  });
}

// Patch the page in place. Focus, scroll, caret, and running transitions survive because their elements do.
function render() {
  closePopover(false);
  applyPreferences();
  document.title = state.route === 'home' ? 'Daymark · Give work a place to land' : `${routeLabels[state.route]} · Daymark`;
  Idiomorph.morph(app, renderPage(), { morphStyle: 'innerHTML', ignoreActiveValue: true });
}

function change(message, undo) {
  undoStack.push(undo);
  if (undoStack.length > 30) undoStack.shift();
  persist();
  render();
  if (message) toast(message, { undo: true });
  else hideToast();
}
function undoLast() {
  const undo = undoStack.pop();
  if (!undo) { announce('Nothing to undo'); return; }
  undo();
  persist();
  if (isDialogOpen()) closeDialog({ returnFocus: false });
  render();
  toast('Undone');
}
function patchTask(id, patch, message) {
  const task = findTask(id);
  if (!task) return;
  const before = structuredClone(task);
  Object.assign(task, patch);
  change(message, () => { const index = state.tasks.findIndex(item => item.id === id); if (index >= 0) state.tasks[index] = before; });
}
function removeFrom(list, item, message) {
  const index = list.indexOf(item);
  if (index < 0) return;
  list.splice(index, 1);
  if (isDialogOpen()) closeDialog({ returnFocus: false });
  change(message, () => list.splice(index, 0, item));
}

/* ---------- Navigation: the screen is ready in the same frame as the click ---------- */

function selectRecord(route, id) {
  if (!id) return;
  if (route === 'notes') state.noteId = id;
  if (route === 'chat') state.channel = id;
  if (route === 'mail') {
    const item = state.suite.mail.find(mail => mail.id === id);
    if (!item) return;
    Object.assign(state, { mailId: id, mailFolder: item.folder });
    if (!item.read) { item.read = true; persist(); }
  }
}
function showRoute(route, { focus = true, record, scroll = 0 } = {}) {
  const sameRoute = state.route === route;
  if (isDialogOpen()) closeDialog({ returnFocus: false, dismissed: true });
  Object.assign(state, { route, mobileNav: false });
  selectRecord(route, record);
  render();
  const main = app.querySelector('#main');
  if (!sameRoute) {
    scrollTo(0, scroll);
    main.classList.remove('page-enter');
    void main.offsetWidth;
    main.classList.add('page-enter');
  }
  if (focus) main.focus({ preventScroll: true });
  if (route === 'chat') scrollLog();
  if (route === 'tasks' && record && findTask(record)) openTask(findTask(record));
}
function navigate(route, { record, focus } = {}) {
  const url = pathFor(route) + (record ? `?id=${encodeURIComponent(record)}` : '');
  history.replaceState({ scroll: scrollY }, '');
  if (location.pathname + location.search !== url) history.pushState({ scroll: 0 }, '', url);
  showRoute(route, { record, focus });
}
history.scrollRestoration = 'manual';
addEventListener('popstate', event => showRoute(currentRoute(), { record: recordId(), scroll: event.state?.scroll || 0 }));
const scrollLog = () => { const log = app.querySelector('.messages'); if (log) log.scrollTop = log.scrollHeight; };

/* ---------- Dialog contents ---------- */

const draftKey = form => `${form.id}:${form.dataset.id || ''}`;
const formValues = form => Object.fromEntries(new FormData(form));
const isDirty = form => [...form.elements].some(control => control.name && (control.tagName === 'SELECT' ? [...control.options].some(option => option.selected !== option.defaultSelected) && control.selectedIndex !== 0 : control.value !== control.defaultValue));
keepDraftsWith(form => {
  if (!isDirty(form)) return;
  state.drafts[draftKey(form)] = formValues(form);
  toast('Draft kept. Open the form again to continue.');
});

function openTaskForm(task, trigger, preset = {}) {
  const draft = state.drafts[`task-form:${task?.id || ''}`];
  const last = state.lastChoice || {};
  const values = {
    title: '', project: state.project || last.project || projects[0].name, type: last.type || 'task', duration: 60, priority: 'normal', description: '',
    date: state.route === 'timeline' ? addDays(demoDay, state.week * 7) : demoDay, time: '09:00', stage: 'todo',
    ...preset, ...task, ...(task?.status === 'done' ? { stage: 'done' } : {}),
  };
  const shown = { ...values, time: friendlyTime(values.time || '09:00'), duration: formatDuration(values.duration), ...draft };
  const isMeeting = !task && preset.type === 'meeting';
  openDialog({
    title: task ? 'Edit issue' : isMeeting ? 'New meeting' : 'New issue',
    body: `<form id="task-form" class="form" data-id="${safe(task?.id)}" novalidate>
      ${field('Title', input('title', { value: shown.title, attrs: 'maxlength="64" autofocus autocomplete="off" placeholder="Review the launch brief"' }), { name: 'title' })}
      <div class="form-grid">${field('Project', select('project', projects.map(item => [item.name, item.name]), shown.project), { name: 'project' })}
        ${field('Type', select('type', Object.entries(types).map(([key, item]) => [key, item.label]), shown.type), { name: 'type' })}
        ${field('Date', input('date', { type: 'date', value: shown.date, attrs: 'min="2000-01-01" max="2099-12-31"' }), { name: 'date', optional: true, help: 'Leave empty to schedule later.' })}
        ${field('Start', input('time', { value: shown.time, attrs: 'autocomplete="off"' }), { name: 'time', help: 'Try 9:30 or 2pm.' })}</div>
      <details ${task || draft ? 'open' : ''}><summary>More options</summary><div class="form-grid">
        ${field('Duration', input('duration', { value: shown.duration, attrs: 'autocomplete="off"' }), { name: 'duration', help: 'Try 45m or 1h 30m.' })}
        ${field('Status', select('stage', [['todo', 'To do'], ['progress', 'In progress'], ['done', 'Done']], shown.stage), { name: 'stage' })}
        ${field('Priority', select('priority', [['normal', 'Normal'], ['high', 'High']], shown.priority), { name: 'priority' })}</div>
        ${field('Notes', textarea('description', shown.description, { attrs: 'maxlength="480"' }), { name: 'description', optional: true })}</details></form>`,
    footer: `${button('Cancel', { attrs: 'data-action="discard"' })}${button(task ? 'Save changes' : isMeeting ? 'Create meeting' : 'Create issue', { variant: 'primary', type: 'submit', attrs: 'form="task-form"' })}`,
  }, trigger);
}

const facts = entries => `<dl class="facts">${entries.map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('')}</dl>`;

function openTask(task, trigger) {
  const kind = types[task.type];
  const id = safe(task.id);
  const checklist = task.checklist || [];
  openDialog({
    kind: 'panel', tone: kind.tone, kicker: `${safe(taskKey(task))} · ${kind.label}`, title: safe(task.title),
    body: `${facts([['Status', task.archived ? 'Archived' : taskStage(task)], ['Project', safe(task.project)], ['Scheduled', scheduleLabel(task)], ['Duration', formatDuration(task.duration)], ['Priority', task.priority === 'high' ? 'High' : 'Normal']])}
      <section><h3>Notes</h3><p>${safe(task.description || 'No notes yet.')}</p></section>
      ${checklist.length ? `<section><h3>Checklist</h3><div class="checklist">${checklist.map((item, index) => `<label><input type="checkbox" data-change="checklist" data-id="${id}" data-index="${index}" ${item.done ? 'checked' : ''} ${task.archived ? 'disabled' : ''}><span>${safe(item.label)}</span></label>`).join('')}</div></section>` : ''}`,
    footer: task.archived ? button('Restore', { variant: 'primary', attrs: `data-action="archive-task" data-id="${id}"` }) :
      `${iconButton('More actions', 'more', { variant: 'secondary', attrs: `data-popover="task" data-id="${id}" aria-haspopup="menu" aria-expanded="false"` })}${button('Edit', { attrs: `data-action="edit" data-id="${id}"` })}${button(task.status === 'done' ? 'Reopen' : 'Mark complete', { variant: 'primary', glyph: 'check', attrs: `data-action="status" data-id="${id}"` })}`,
  }, trigger);
}

function openProject(name, trigger) {
  const project = projectOf(name);
  if (!project) return;
  const { tasks, completed, percent } = projectStats(state, name);
  const notes = state.suite.notes.filter(note => note.project === name);
  openDialog({
    kind: 'panel', tone: project.tone, kicker: `${project.key} · Project`, title: safe(name),
    body: `<p>${project.summary}</p>${facts([['Lead', safe(project.owner)], ['Progress', `${percent}%`], ['Complete', `${completed} of ${tasks.length} issues`]])}
      <section><h3>Issues</h3>${taskRows(tasks, 'panel')}</section>
      ${notes.length ? `<section><h3>Notes</h3><div class="list">${notes.map(note => row({ title: safe(note.title || 'Untitled'), lead: icon('doc', 16), href: `${pathFor('notes')}?id=${encodeURIComponent(note.id)}`, attrs: `data-route="notes" data-record="${safe(note.id)}"` })).join('')}</div></section>` : ''}`,
    footer: button('Open issue list', { variant: 'primary', trailing: 'right', attrs: `data-action="project" data-value="${safe(name)}"` }),
  }, trigger);
}

const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
function openMetric(key, value, trigger) {
  const count = (list, word) => `${list.length} ${list.length === 1 ? word : `${word}s`}`;
  let title;
  let body;
  if (key === 'overview-open' || key === 'overview-done') {
    const status = key === 'overview-done' ? 'done' : 'open';
    const end = addDays(demoDay, state.period === 'today' ? 0 : 6);
    const tasks = state.tasks.filter(task => !task.archived && task.status === status && task.date >= demoDay && task.date <= end);
    title = status === 'done' ? 'Done' : 'Open';
    body = `<p>${count(tasks, 'issue')} scheduled ${state.period === 'today' ? 'today' : 'this week'}. Archived issues are not counted.</p>${taskRows(tasks)}`;
  } else if (key.startsWith('schedule-')) {
    const { tasks: all } = timelineRecords(state);
    const tasks = key === 'schedule-day' ? all.filter(task => task.date === value) : all;
    const done = tasks.filter(task => task.status === 'done').length;
    const total = tasks.reduce((sum, task) => sum + task.duration, 0);
    title = { 'schedule-progress': 'Progress', 'schedule-mix': 'Work mix', 'schedule-plan': 'Planned time', 'schedule-day': friendlyDate(value || demoDay) }[key];
    const detail = { 'schedule-progress': `${done} of ${tasks.length} visible issues are complete.`, 'schedule-mix': facts(Object.entries(types).map(([type, kind]) => [kind.label, tasks.filter(task => task.type === type).length])) }[key] || `${formatDuration(total)} planned. Overlapping issues each count.`;
    body = `${detail.startsWith('<') ? detail : `<p>${detail}</p>`}${taskRows(tasks)}`;
  } else {
    const range = key === 'overview-focus' ? 'previous' : key.startsWith('activity-') ? state.activityRange : 'current';
    let rows = activityData[range].map((entry, index) => [dayNames[index], entry]);
    if (key === 'activity-day') rows = [rows[Number(value)]];
    if (key === 'focus-goal' && state.period === 'today') rows = rows.slice(0, 1);
    const show = { 'activity-focus': [0], 'overview-focus': [0], 'focus-goal': [0], 'activity-collab': [1] }[key] || [0, 1];
    const labels = ['Focus', 'Collaboration'];
    const hours = rows.reduce((sum, [, entry]) => sum + entry[0], 0);
    title = { 'activity-focus': 'Focus time', 'activity-collab': 'Collaboration', 'activity-total': 'Total tracked', 'overview-focus': 'Focus last week', 'focus-goal': 'Focus goal', 'activity-day': rows[0][0] }[key];
    body = `<p>${key === 'focus-goal' ? `${hours} of ${state.period === 'today' ? 5 : 36} target hours. ` : ''}From the fixed sample log, not from scheduled time.</p>
      <table class="table"><thead><tr><th>Day</th>${show.map(index => `<th class="number">${labels[index]}</th>`).join('')}</tr></thead><tbody>${rows.map(([day, entry]) => `<tr><td>${day}</td>${show.map(index => `<td class="number">${entry[index]}h</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  openDialog({ kind: 'panel', kicker: 'Where this number comes from', title, body }, trigger);
}

function openThread(id, trigger) {
  const message = state.suite.messages.find(item => item.id === id);
  if (!message) return;
  const line = item => `<article class="message">${avatar(item.initials)}<div><header><strong>${safe(item.author)}</strong><time>${safe(item.time)}</time></header><p>${safe(item.text)}</p></div></article>`;
  openDialog({
    kind: 'panel', kicker: `# ${safe(message.channel)}`, title: 'Thread',
    body: `<div>${line(message)}${relatedLinks(message, pathFor)}${state.suite.messages.filter(reply => reply.parent === id).map(line).join('')}</div>
      <form id="thread-form" class="form" data-id="${safe(id)}" novalidate>${field('Reply', textarea('text', state.drafts[`thread-form:${id}`]?.text || '', { rows: 2, attrs: 'maxlength="1400" autofocus' }), { name: 'text', help: 'Ctrl+Enter sends.' })}</form>`,
    footer: button('Send reply', { variant: 'primary', type: 'submit', attrs: 'form="thread-form"' }),
  }, trigger);
}

function openMail(trigger, id) {
  const item = state.suite.mail.find(mail => mail.id === id);
  const draft = state.drafts[`mail-form:${id || ''}`] || {};
  openDialog({
    kicker: 'Simulated. Nothing is sent.', title: item ? 'Reply' : 'New message',
    body: `<form id="mail-form" class="form" data-id="${safe(id)}" novalidate>${field('To', input('person', { value: draft.person ?? item?.person, attrs: `maxlength="90" ${item ? '' : 'autofocus'}` }), { name: 'person' })}
      ${field('Subject', input('subject', { value: draft.subject ?? (item ? `Re: ${item.subject}` : ''), attrs: 'maxlength="110"' }), { name: 'subject' })}
      ${field('Message', textarea('body', draft.body, { rows: 6, attrs: `maxlength="2600" ${item ? 'autofocus' : ''}` }), { name: 'body' })}</form>`,
    footer: `${button('Cancel', { attrs: 'data-action="discard"' })}${button('Save to outbox', { variant: 'primary', type: 'submit', attrs: 'form="mail-form"' })}`,
  }, trigger);
}

function openMeeting(task, trigger) {
  const names = { AM: state.preferences.name, JL: 'Jules Lee', SK: 'Sam Kim', NV: 'Nora Vega' };
  openDialog({
    title: safe(task.title), kicker: 'Simulated room. No camera or microphone is used.', tone: 'yellow',
    body: `<div class="room">${(projectOf(task.project)?.team || []).map(person => `<div class="empty panel">${avatar(person, { size: 'lg' })}<strong>${safe(names[person])}</strong></div>`).join('')}</div>`,
    footer: `${['Microphone', 'Camera'].map(name => button(`${name} off`, { attrs: `data-action="room-toggle" data-value="${name}" aria-pressed="false"` })).join('')}${button('Leave room', { variant: 'primary', attrs: 'data-action="dismiss"' })}`,
  }, trigger);
}

const shortcuts = [['New issue', ['C']], ['Search', ['Ctrl', 'K']], ['Undo', ['Ctrl', 'Z']], ['Send or save', ['Ctrl', 'Enter']], ['Overview', ['G', 'O']], ['Projects', ['G', 'P']], ['Timeline', ['G', 'T']], ['Issues', ['G', 'I']], ['Notes', ['G', 'N']], ['Chat', ['G', 'C']], ['Mail', ['G', 'M']], ['Settings', ['G', 'S']], ['Item menu', ['Shift', 'F10']], ['This list', ['?']]];
function openShortcuts(trigger) {
  openDialog({ title: 'Keyboard shortcuts', body: `<div class="shortcuts">${shortcuts.map(([label, keys]) => `<div><span>${label}</span>${kbd(keys)}</div>`).join('')}</div>` }, trigger);
}

function searchResults(query = '') {
  const term = query.trim().toLowerCase();
  const has = text => text.toLowerCase().includes(term);
  const group = (title, rows) => rows.length ? `<section><h3>${title}</h3><div class="list list-plain">${rows.join('')}</div></section>` : '';
  const issues = state.tasks.filter(task => !task.archived && has(`${taskKey(task)} ${task.title} ${task.project}`)).slice(0, term ? 6 : 4);
  const notes = term ? state.suite.notes.filter(note => has(`${note.title} ${note.blocks.map(block => block.text).join(' ')}`)).slice(0, 4) : [];
  const pages = Object.entries(routeLabels).filter(([route, label]) => route !== 'home' && has(label));
  return group('Issues', issues.map(task => row({ title: safe(task.title), caption: `${safe(taskKey(task))} · ${safe(task.project)}`, lead: icon(types[task.type].icon, 16), attrs: `data-task="${safe(task.id)}"` }))) +
    group('Notes', notes.map(note => row({ title: safe(note.title || 'Untitled'), caption: safe(note.project), lead: icon('doc', 16), href: `${pathFor('notes')}?id=${encodeURIComponent(note.id)}`, attrs: `data-route="notes" data-record="${safe(note.id)}"` }))) +
    group('Go to', pages.map(([route, label]) => row({ title: label, lead: icon('right', 16), href: pathFor(route), attrs: `data-route="${route}"` }))) +
    (term ? group('Create', [row({ title: `New issue “${safe(query.trim())}”`, lead: icon('plus', 16), attrs: `data-action="new-named" data-value="${safe(query.trim())}"` })]) : '');
}
function openSearch(trigger) {
  if (isDialogOpen()) return;
  openDialog({ kind: 'search', bare: true, body: `<h2 class="sr-only" id="dialog-title">Search</h2><div class="search-head"><label class="search-box">${icon('search', 20)}<input id="search-input" type="search" aria-label="Search issues, notes, and pages" placeholder="Search issues, notes, and pages" autocomplete="off" autofocus></label></div><div id="search-results" class="search-results">${searchResults()}</div>` }, trigger);
}

/* ---------- Menus: the ⋯ button and right-click open the same one ---------- */

const item = (label, glyph, action, id, extra = {}) => ({ label, glyph, attrs: `data-action="${action}" data-id="${safe(id)}"`, ...extra });
const menus = {
  task(id) {
    const task = findTask(id);
    if (!task) return null;
    if (task.archived) return [item('Restore', 'archive', 'archive-task', id), '-', item('Delete', 'trash', 'delete-task', id, { danger: true })];
    return [{ label: 'Open', glyph: 'upRight', attrs: `data-task="${safe(id)}"` }, item(task.date ? 'Edit or reschedule' : 'Schedule', 'calendar', 'edit', id), item(task.status === 'done' ? 'Reopen' : 'Mark complete', 'check', 'status', id), item(task.priority === 'high' ? 'Clear priority' : 'Mark as priority', 'flag', 'priority', id), item('Copy link', 'link', 'copy-link', id), '-', item('Archive', 'archive', 'archive-task', id), item('Delete', 'trash', 'delete-task', id, { danger: true })];
  },
  project: id => projectOf(id) && [{ label: 'Open project', glyph: 'upRight', attrs: `data-project-detail="${safe(id)}"` }, { label: 'View issues', glyph: 'task', attrs: `data-action="project" data-value="${safe(id)}"` }, { label: 'New issue here', glyph: 'plus', attrs: `data-action="new" data-project="${safe(id)}"` }],
  note: id => [item('New note', 'plus', 'new-note', id), '-', item('Delete note', 'trash', 'delete-note', id, { danger: true })],
  message(id) {
    const message = state.suite.messages.find(entry => entry.id === id);
    return message && [{ label: 'Reply in thread', glyph: 'chat', attrs: `data-record-detail="message" data-id="${safe(id)}"` }, item('Copy text', 'doc', 'copy-message', id), ...(message.origin ? ['-', item('Delete', 'trash', 'delete-message', id, { danger: true })] : [])];
  },
  mail(id) {
    const mail = state.suite.mail.find(entry => entry.id === id);
    return mail && [...(mail.folder === 'inbox' ? [item('Reply', 'mail', 'compose-mail', id), item(mail.read ? 'Mark as unread' : 'Mark as read', 'check', 'mail-read', id)] : []), '-', item('Delete', 'trash', 'delete-mail', id, { danger: true })];
  },
};
const infos = {
  profile: () => ['Profile', `<strong>${safe(state.preferences.name)}</strong><p>Demo workspace in this browser.</p>${button('Settings', { glyph: 'settings', href: pathFor('settings'), attrs: 'data-route="settings"' })}`],
  notifications: () => ['Notifications', state.notificationsRead ? '<strong>You’re caught up</strong><p>New activity will appear here.</p>' : `<strong>Your demo workspace is ready</strong><p>Everything here is sample data. Change anything; reset it in Settings.</p>${button('Mark as read', { attrs: 'data-action="read"' })}`],
  chart: anchor => { const [focus, together] = activityData[state.activityRange][anchor.dataset.index]; return ['Day details', `<strong>${dayNames[anchor.dataset.index]}</strong><p>${focus}h focus · ${together}h collaboration</p>${button('View source', { size: 'sm', attrs: `data-metric="activity-day" data-value="${anchor.dataset.index}"` })}`]; },
  plan: anchor => ['Day details', `<strong>${friendlyDate(anchor.dataset.date)}</strong><p>${anchor.dataset.planned} planned · ${anchor.dataset.done} complete</p>${button('View issues', { size: 'sm', attrs: `data-metric="schedule-day" data-value="${anchor.dataset.date}"` })}`],
  'timeline-settings': () => ['View options', `<div class="form">${segments([['workweek', 'Workweek'], ['full', 'Full week']], state.scheduleView, 'schedule-view', 'Days shown')}${segments([['regular', 'Comfortable'], ['compact', 'Compact']], state.timelineDensity, 'timeline-density', 'Row height')}${button(state.timelineArchive ? 'Back to the schedule' : 'Show archive', { glyph: 'archive', attrs: 'data-action="timeline-archive"' })}${button('Reset view', { glyph: 'refresh', attrs: 'data-action="timeline-reset"' })}</div>`],
};
function openFor(kind, trigger, id, point) {
  if (menus[kind]) {
    const entries = menus[kind](id);
    if (entries) openPopover(trigger, { kind: 'menu', label: 'Actions', body: menu('Actions', entries), point });
    return;
  }
  const [label, body] = infos[kind](trigger);
  openPopover(trigger, { label, body });
}

/* ---------- Actions ---------- */

const localId = () => globalThis.crypto?.randomUUID?.() ?? `local-${Date.now()}`;
const localTime = () => new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date());
const setView = patch => { Object.assign(state, patch); render(); };
const setPreference = (key, value) => { state.preferences[key] = value; persist(); render(); };
async function copy(text, message) {
  try { await navigator.clipboard.writeText(text); toast(message); }
  catch { toast('Copying is blocked in this browser'); }
}
function refreshTask(id) {
  if (isDialogOpen() && document.querySelector('#dialog').dataset.kind === 'panel' && findTask(id)) openTask(findTask(id));
}

const actions = {
  menu() { setView({ mobileNav: !state.mobileNav }); app.querySelector(state.mobileNav ? '.sidebar [aria-current]' : '.mobile-toggle')?.focus(); },
  new: (control, value, id, source) => openTaskForm(null, source, control.dataset.project ? { project: control.dataset.project } : {}),
  'new-named': (control, value, id, source) => { closeDialog({ returnFocus: false }); openTaskForm(null, source, { title: value }); },
  'new-meeting': control => openTaskForm(null, control, { type: 'meeting' }),
  edit: (control, value, id, source) => openTaskForm(findTask(id), source),
  search: openSearch,
  shortcuts: openShortcuts,
  dismiss: () => closeDialog({ dismissed: true }),
  discard() { const form = document.querySelector('#dialog form'); if (form) delete state.drafts[draftKey(form)]; closeDialog(); },
  undo: undoLast,
  read() { state.notificationsRead = true; persist(); render(); announce('Notifications marked as read'); },
  period: (control, value) => setView({ period: value }),
  filter: (control, value) => setView({ filter: value }),
  'issue-mode': (control, value) => setView({ issueMode: value }),
  'clear-filters': () => setView({ project: '', filter: 'all' }),
  project(control, value) { closeDialog({ returnFocus: false }); Object.assign(state, { project: value, filter: 'all' }); navigate('tasks'); },
  week: (control, value) => setView({ timelineArchive: false, week: value === '0' ? 0 : Math.max(-52, Math.min(52, state.week + Number(value))) }),
  'schedule-view': (control, value) => setView({ scheduleView: value }),
  'timeline-density': (control, value) => setView({ timelineDensity: value }),
  'timeline-mode': (control, value) => setView({ timelineMode: value, timelineArchive: false }),
  'timeline-type': (control, value) => setView({ timelineType: state.timelineType === value ? 'all' : value }),
  'timeline-archive': () => setView({ timelineArchive: !state.timelineArchive }),
  'timeline-priority': () => setView({ priorityOnly: !state.priorityOnly }),
  'timeline-reset': () => setView({ timelineQuery: '', timelineType: 'all', priorityOnly: false, timelineMode: 'cards', timelineArchive: false, timelineDensity: 'regular', scheduleView: 'workweek' }),
  'activity-range': (control, value) => setView({ activityRange: value }),
  theme: (control, value) => setPreference('theme', value),
  palette: (control, value) => setPreference('palette', value),
  status(control, value, id) {
    const task = findTask(id);
    const done = task.status !== 'done';
    patchTask(id, { status: done ? 'done' : 'open', stage: done ? 'done' : 'todo' }, done ? 'Issue completed' : 'Issue reopened');
    refreshTask(id);
  },
  priority(control, value, id) { const high = findTask(id).priority !== 'high'; patchTask(id, { priority: high ? 'high' : 'normal' }, high ? 'Marked as priority' : 'Priority cleared'); refreshTask(id); },
  'archive-task'(control, value, id) { const archived = !findTask(id).archived; if (isDialogOpen()) closeDialog({ returnFocus: false }); patchTask(id, { archived }, archived ? 'Issue archived' : 'Issue restored'); },
  'delete-task': (control, value, id) => removeFrom(state.tasks, findTask(id), 'Issue deleted'),
  'copy-link': (control, value, id) => copy(new URL(`${pathFor('tasks')}?id=${encodeURIComponent(id)}`, location.href).href, 'Link copied. It works in this browser.'),
  'join-meeting': (control, value, id, source) => openMeeting(findTask(id), source),
  'room-toggle'(control, value) { const on = control.getAttribute('aria-pressed') === 'false'; control.setAttribute('aria-pressed', String(on)); control.textContent = `${value} ${on ? 'on' : 'off'}`; },
  'new-note'() {
    const note = { id: localId(), title: '', project: projects[0].name, origin: true, blocks: [{ type: 'text', text: '' }] };
    state.suite.notes.push(note);
    persist();
    navigate('notes', { record: note.id, focus: false });
    app.querySelector('.note-title')?.focus();
  },
  'note-block': (control, value) => addBlock(control.form, value),
  'delete-note': (control, value, id) => removeFrom(state.suite.notes, state.suite.notes.find(note => note.id === id), 'Note deleted'),
  'delete-mail': (control, value, id) => removeFrom(state.suite.mail, state.suite.mail.find(mail => mail.id === id), 'Message deleted'),
  'delete-message': (control, value, id) => removeFrom(state.suite.messages, state.suite.messages.find(message => message.id === id), 'Message deleted'),
  'copy-message': (control, value, id) => copy(state.suite.messages.find(message => message.id === id).text, 'Text copied'),
  'mail-folder': (control, value) => setView({ mailFolder: value, mailId: '' }),
  'mail-read'(control, value, id) { const mail = state.suite.mail.find(entry => entry.id === id); mail.read = !mail.read; persist(); render(); announce(mail.read ? 'Marked as read' : 'Marked as unread'); },
  'compose-mail': (control, value, id, source) => openMail(source, id),
  'reset-demo'() {
    const before = structuredClone({ tasks: state.tasks, suite: state.suite });
    const fresh = createInitialState();
    Object.assign(state, { tasks: fresh.tasks, suite: fresh.suite, noteId: '', mailId: '' });
    change('Sample workspace restored', () => Object.assign(state, before));
  },
};

function saveNote(form) {
  const note = state.suite.notes.find(entry => entry.id === form.dataset.id);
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
function addBlock(form, type, after) {
  const note = saveNote(form);
  if (!note) return;
  const index = after ?? note.blocks.length;
  note.blocks.splice(index, 0, { type, text: '' });
  persist();
  document.activeElement?.blur();
  render();
  app.querySelector(`[data-block="${index}"]`)?.focus();
}
function moveTask(task, date, time) {
  if (task.date === date && task.time === time) return;
  patchTask(task.id, { date, time }, `Moved to ${friendlyDate(date)} at ${friendlyTime(time)}`);
  document.getElementById(`event-${task.id}`)?.classList.add('placed');
}

/* ---------- Click ---------- */

document.addEventListener('click', event => {
  const control = event.target.closest('button, a');
  if (!control) return;
  // The second click of a double-click never acts twice.
  if (event.detail > 1 && /^(new|compose|status|undo|join)/.test(control.dataset.action || '')) return;
  if (control.classList.contains('skip-link')) { event.preventDefault(); app.querySelector('#main')?.focus(); return; }
  const { action, value, id, route, record, metric, projectDetail, recordDetail, task, drag } = control.dataset;
  if (route) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (route === 'tasks') Object.assign(state, { project: '', filter: 'all' });
    navigate(route, { record });
    return;
  }
  const inPopover = control.closest('#popover');
  const source = inPopover ? popoverAnchor() || control : control.closest('#dialog') ? dialogOpener() || control : control;
  if (control.dataset.popover) { openFor(control.dataset.popover, control, id); return; }
  if (inPopover) closePopover(false);
  if (metric) openMetric(metric, value, source);
  else if (projectDetail) openProject(projectDetail, source);
  else if (recordDetail) openThread(id, source);
  else if (task && findTask(task)) openTask(findTask(task), source);
  else if (drag && !isDragging()) openTask(findTask(drag), source);
  else if (action) actions[action]?.(control, value, id, source);
});

/* ---------- Right-click, Shift+F10, and long-press ---------- */

document.addEventListener('contextmenu', event => {
  const target = event.target.closest('[data-context]');
  if (!target || event.shiftKey && event.button === 2 || event.target.closest('input, textarea') || String(getSelection()).trim()) return;
  event.preventDefault();
  finishDrag(false);
  const trigger = target.matches('button') ? target : target.querySelector('.card-open, .row-main, button') || target;
  const keyboard = event.clientX === 0 && event.clientY === 0;
  openFor(target.dataset.context, trigger, target.dataset.id, keyboard ? undefined : { x: event.clientX, y: event.clientY });
});

/* ---------- Typing ---------- */

document.addEventListener('input', event => {
  const { target } = event;
  if (target.id === 'search-input') document.querySelector('#search-results').innerHTML = searchResults(target.value);
  if (target.id === 'timeline-search') setView({ timelineQuery: target.value });
  if (target.form?.id === 'note-form') saveNote(target.form);
  if (['chat-form', 'profile-form'].includes(target.form?.id)) state.drafts[draftKey(target.form)] = formValues(target.form);
  if (target.getAttribute('aria-invalid') === 'true') checkField(target);
});
document.addEventListener('focusout', event => {
  const { target } = event;
  if (!target.form || !target.name || event.relatedTarget?.closest?.('[data-action="dismiss"], [data-action="discard"]')) return;
  // An untouched field is not an error yet.
  if (target.value !== target.defaultValue || target.getAttribute('aria-invalid') === 'true') { checkField(target); tidyField(target); }
});
document.addEventListener('change', event => {
  const { target } = event;
  if (target.form?.id === 'note-form') { saveNote(target.form); render(); }
  if (target.form?.id === 'task-form' && target.name === 'date') checkField(target.form.elements.time);
  if (target.dataset.change === 'project') setView({ project: target.value });
  if (target.dataset.change === 'setting') setPreference(target.name, target.checked);
  if (target.dataset.change === 'checklist') {
    const task = findTask(target.dataset.id);
    const checklist = structuredClone(task.checklist);
    checklist[target.dataset.index].done = target.checked;
    patchTask(task.id, { checklist });
    announce(target.checked ? 'Step complete' : 'Step reopened');
  }
});

const submit = {
  'task-form'(form, values) {
    const task = findTask(form.dataset.id);
    const record = { title: values.title.trim(), project: values.project, type: values.type, date: values.date, time: parseTime(values.time) || '09:00', duration: parseDuration(values.duration), priority: values.priority, stage: values.stage, status: values.stage === 'done' ? 'done' : 'open', description: values.description.trim() };
    state.lastChoice = { project: record.project, type: record.type };
    closeDialog();
    if (task) { patchTask(task.id, record, 'Issue updated'); return; }
    const created = { ...record, id: localId(), issueNumber: Math.max(199, ...state.tasks.map(entry => entry.issueNumber || 0)) + 1, origin: state.route };
    state.tasks.push(created);
    change(created.date ? `Issue created for ${friendlyDate(created.date)}` : 'Issue created without a date', () => state.tasks.splice(state.tasks.indexOf(created), 1));
  },
  'chat-form'(form, values) {
    if (!values.text.trim()) { form.elements.text.focus(); return; }
    post({ channel: form.dataset.id, text: values.text });
    form.elements.text.value = '';
    render();
    scrollLog();
    form.elements.text.focus({ preventScroll: true });
  },
  'thread-form'(form, values) {
    const parent = state.suite.messages.find(message => message.id === form.dataset.id);
    post({ channel: parent.channel, parent: parent.id, text: values.text });
    render();
    openThread(parent.id);
  },
  'mail-form'(form, values) {
    const mail = { id: localId(), person: values.person.trim(), subject: values.subject.trim(), body: values.body.trim(), time: localTime(), initials: values.person.trim().slice(0, 1).toUpperCase(), folder: 'outbox', read: true, origin: true };
    state.suite.mail.unshift(mail);
    closeDialog({ returnFocus: false });
    navigate('mail', { record: mail.id });
    change('Saved to the demo outbox', () => state.suite.mail.splice(state.suite.mail.indexOf(mail), 1));
  },
  'profile-form'(form, values) {
    const before = state.preferences.name;
    state.preferences.name = values.name.trim();
    change('Name saved', () => { state.preferences.name = before; });
  },
  'note-form': () => {},
};
function post({ channel, parent, text }) {
  const author = state.preferences.name;
  state.suite.messages.push({ id: localId(), channel, parent, author, initials: author.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(), text: text.trim(), time: localTime(), origin: true });
  persist();
  announce('Message posted');
}
document.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  if (!checkForm(form)) return;
  delete state.drafts[draftKey(form)];
  submit[form.id]?.(form, formValues(form));
});

/* ---------- Keyboard ---------- */

const goTo = { o: 'dashboard', p: 'projects', t: 'timeline', i: 'tasks', n: 'notes', c: 'chat', m: 'mail', a: 'activity', s: 'settings' };
let goUntil = 0;
document.addEventListener('keydown', event => {
  const { target, key } = event;
  const command = event.metaKey || event.ctrlKey;
  const typing = target.closest('input:not([type="checkbox"]), textarea, select');
  if (command && key.toLowerCase() === 'k') { event.preventDefault(); openSearch(document.activeElement); return; }
  if (command && key === 'Enter' && target.form) { event.preventDefault(); target.form.requestSubmit(); return; }
  if (command && key.toLowerCase() === 'z' && !event.shiftKey && !typing) { event.preventDefault(); undoLast(); return; }
  if (key === 'Escape') {
    if (isDragging()) finishDrag(false);
    else if (popoverAnchor()) { event.preventDefault(); closePopover(true); }
    else if (!isDialogOpen() && state.mobileNav) actions.menu();
    return;
  }
  if (target.id === 'search-input' && ['ArrowDown', 'Enter'].includes(key)) {
    const first = document.querySelector('#search-results .row-main');
    event.preventDefault();
    if (key === 'Enter') first?.click(); else first?.focus();
    return;
  }
  if (target.closest('#search-results') && ['ArrowDown', 'ArrowUp'].includes(key)) {
    event.preventDefault();
    const rows = [...document.querySelectorAll('#search-results .row-main')];
    (rows[rows.indexOf(target) + (key === 'ArrowDown' ? 1 : -1)] || document.querySelector('#search-input')).focus();
    return;
  }
  if (target.dataset.block && !command && !event.shiftKey) {
    const index = Number(target.dataset.block);
    const note = state.suite.notes.find(entry => entry.id === target.form.dataset.id);
    const block = note.blocks[index];
    if (key === 'Enter') { event.preventDefault(); addBlock(target.form, block.type === 'check' ? 'check' : 'text', index + 1); }
    if (key === 'Backspace' && !target.value && note.blocks.length > 1) {
      event.preventDefault();
      note.blocks.splice(index, 1);
      persist();
      target.blur();
      render();
      app.querySelector(`[data-block="${Math.max(0, index - 1)}"]`)?.focus();
    }
    return;
  }
  if (target.dataset.drag && key.startsWith('Arrow')) {
    event.preventDefault();
    const task = findTask(target.dataset.drag);
    const date = addDays(task.date, { ArrowLeft: -1, ArrowRight: 1 }[key] || 0);
    if (!timelineRecords(state).dates.includes(date)) { announce('That is the edge of this week'); return; }
    moveTask(task, date, keyboardSlot(task, key));
    return;
  }
  if (typing || command || event.altKey || isDialogOpen() || popoverAnchor() || state.route === 'home') return;
  if (performance.now() < goUntil && goTo[key]) { event.preventDefault(); goUntil = 0; navigate(goTo[key]); }
  else if (key === 'g') goUntil = performance.now() + 1200;
  else if (key === 'c') { event.preventDefault(); openTaskForm(null, document.activeElement); }
  else if (key === '/') { event.preventDefault(); openSearch(document.activeElement); }
  else if (key === '?') openShortcuts(document.activeElement);
});

/* ---------- Start ---------- */

setupDrag({ findTask, onMove: moveTask });
systemTheme.addEventListener('change', applyPreferences);
matchMedia('(max-width: 860px)').addEventListener('change', () => { if (state.mobileNav) setView({ mobileNav: false }); });
// Another tab saved: take its version unless this one is mid-edit.
addEventListener('storage', event => {
  if (event.key !== storageKey || isDialogOpen() || document.activeElement?.closest('textarea, input')) return;
  const { tasks, suite, preferences, notificationsRead } = safeState(state.route, restore());
  Object.assign(state, { tasks, suite, preferences, notificationsRead });
  render();
});
showRoute(state.route, { focus: false, record: recordId() });
