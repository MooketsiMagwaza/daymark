// The contents of every panel, form, and menu.
import { artworks, friendlyDate, friendlyTime, icon, mainNav, minutes, plural, routeLabels, safe, scheduleLabel, sorted, timelineEnd, timelineStart, today, tones, toTime, types } from './core.js';
import { activeProjects, activeTasks, boardOf, connections, eventsOn, find, initialsOf, needsSomeone, peopleOn, projectOf, repeats, stageLabel, taskKey } from './data/workspace.js';
import { addDays } from './core.js';
import { anyRow, contents, eventTime, fileFacts, fileGlyph, isLate, projectStats, repeatLabel, tagList, taskRows } from './records.js';
import { resolveNode } from './board.js';
import { openMap, refOf } from './mindmap.js';
import { allTopics } from './help-content.js';
import { isNow, timelineRecords, weekOf } from './timeline.js';
import { canvasTone } from './data/format.js';
import { formatted, plain } from './markdown.js';
import { formatDuration } from './parse.js';
import { isDialogOpen, keepDraftsWith, openDialog, openPopover, toast } from './overlays.js';
import { navigate, pathFor, projectHref, state } from './runtime.js';
import { ask } from './team.js';
import { studioMenus } from './studio/actions.js';
import { pageMenus } from './page-edit.js';
import { icons } from './pages.js';
import { avatar, button, faces, field, iconButton, input, kbd, menu, pick, row, segments, select, textarea } from './ui.js';

export const draftKey = form => `${form.id}:${form.dataset.id || ''}`;
export const formValues = form => Object.fromEntries(new FormData(form));
const isDirty = form => [...form.elements].some(control => control.name && (control.tagName === 'SELECT' ? [...control.options].some(option => option.selected !== option.defaultSelected) && control.selectedIndex !== 0 : control.type === 'checkbox' ? control.checked !== control.defaultChecked : control.value !== control.defaultValue));
keepDraftsWith(form => {
  // A password is never kept.
  if (!isDirty(form) || form.querySelector('[type="password"]')) return;
  state.drafts[draftKey(form)] = formValues(form);
  toast('Draft kept. Open the form again to continue.');
});
const facts = entries => `<dl class="facts">${entries.map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
const actions = (submit, form) => `${button('Cancel', { attrs: 'data-action="discard"' })}${button(submit, { variant: 'primary', type: 'submit', attrs: `form="${form}"` })}`;
const projectOptions = () => activeProjects(state.db).map(project => [project.id, project.name]);
export const likelyProject = () => { const known = id => activeProjects(state.db).some(project => project.id === id) && id; return (state.route === 'project' && known(state.projectId)) || (state.route === 'library' && known(state.shelf.project)) || known(state.project) || known(state.lastProject) || activeProjects(state.db)[0]?.id || ''; };

// The first gap on a day, starting at nine, or from now if the day is today.
export function freeTime(date, duration = 60, ignore = '') {
  const now = new Date();
  const busy = [...state.db.tasks.filter(task => task.date === date && !task.archived && task.id !== ignore), ...eventsOn(state.db, [date]).filter(event => event.time)].map(task => [minutes(task.time), minutes(task.time) + task.duration]);
  const from = Math.max(9 * 60, date === today ? Math.ceil((now.getHours() * 60 + now.getMinutes()) / 30) * 30 : 0);
  for (let start = from; start + duration <= timelineEnd; start += 30) if (!busy.some(([begin, end]) => start < end && start + duration > begin)) return toTime(start);
  return toTime(Math.max(timelineStart, Math.min(from, timelineEnd - duration)));
}

export function openProjectForm(project, trigger, { kicker = '' } = {}) {
  const values = { name: '', summary: '', target: '', tone: tones[state.db.projects.length % tones.length][0], art: artworks[state.db.projects.length % 3][0], ...project, ...state.drafts[`project-form:${project?.id || ''}`] };
  openDialog({
    title: project ? 'Edit project' : 'New project', kicker,
    body: `<form id="project-form" class="form" data-id="${safe(project?.id)}" novalidate>
      ${field('Name', input('name', { value: values.name, attrs: 'maxlength="48" autofocus autocomplete="off" placeholder="Garden shed"' }), { name: 'name' })}
      ${field('What is it for?', textarea('summary', values.summary, { rows: 2, attrs: 'maxlength="200"' }), { name: 'summary', optional: true, help: 'One sentence is enough.' })}
      <div class="form-grid">${field('Color', select('tone', tones, values.tone), { name: 'tone' })}${field('Due date', input('target', { type: 'date', value: values.target }), { name: 'target', optional: true })}
        ${field('Artwork', select('art', artworks, values.art), { name: 'art' })}</div></form>`,
    footer: actions(project ? 'Save changes' : 'Create project', 'project-form'),
  }, trigger);
}

// The end of a project: what it came to, and a last word for the log.
export function openFinishForm(project, trigger) {
  const { db } = state;
  const { tasks, completed } = projectStats(db, project.id);
  const spent = tasks.filter(task => task.status === 'done').reduce((sum, task) => sum + task.duration, 0);
  const open = tasks.length - completed;
  openDialog({
    title: `Finish ${safe(project.name)}`, kicker: 'It leaves your lists. Everything stays, and you can reopen it.',
    body: `<form id="finish-form" class="form" data-id="${safe(project.id)}" novalidate>
      ${facts([['Tasks finished', `${completed} of ${tasks.length}`], ['Time planned for them', formatDuration(spent) || '0m'], ['Also here', contents(db, project.id)]])}
      ${open ? `<p>${plural(open, 'task')} still open. ${open === 1 ? 'It stays' : 'They stay'} as ${open === 1 ? 'it is' : 'they are'}.</p>` : ''}
      ${field('What did you make or learn?', textarea('closing', state.drafts[`finish-form:${project.id}`]?.closing || '', { rows: 3, attrs: 'maxlength="2000" autofocus' }), { name: 'closing', optional: true, help: 'This goes in the log.' })}</form>`,
    footer: actions('Finish project', 'finish-form'),
  }, trigger);
}

const whoField = on => `<fieldset class="who"><legend>Who is on it?</legend>${state.db.people.map(person => pick(`person-${person.id}`, person.name, on.includes(person.id), avatar(initialsOf(person.name), { size: 'sm', tone: person.tone }))).join('')}</fieldset>`;
export function openTaskForm(task, trigger, preset = {}) {
  if (!task && !activeProjects(state.db).length) { openProjectForm(null, trigger, { kicker: 'A task belongs to a project, so start with one.' }); return; }
  state.opened = task ? structuredClone(task) : null;
  const draft = state.drafts[`task-form:${task?.id || ''}`];
  const day = preset.date ?? (state.route === 'timeline' && !isNow(state) ? timelineRecords(state).dates[0] : today);
  const values = { title: '', project: likelyProject(), type: 'task', duration: 60, priority: 'normal', repeat: '', description: '', url: '', tags: [], checklist: [], date: day, time: day ? freeTime(day) : '09:00', stage: 'todo', ...preset, ...task, ...(task?.status === 'done' ? { stage: 'done' } : {}) };
  const shown = { ...values, time: friendlyTime(values.time), duration: formatDuration(values.duration), tags: values.tags.join(', '), steps: values.checklist.map(step => step.label).join('\n'), ...draft };
  const options = projectOptions();
  if (task && !options.some(([id]) => id === task.project)) options.push([task.project, projectOf(state.db, task.project)?.name || 'Archived']);
  openDialog({
    title: task ? 'Edit task' : 'New task',
    body: `<form id="task-form" class="form" data-id="${safe(task?.id)}" data-links="${safe((values.links || []).join(' '))}" data-from="${safe(preset.from || '')}" novalidate>
      ${field('Title', input('title', { value: shown.title, attrs: 'maxlength="90" autofocus autocomplete="off" placeholder="Sand the first panel"' }), { name: 'title' })}
      <div class="form-grid">${field('Project', select('project', options, shown.project), { name: 'project' })}
        ${field('Type', select('type', Object.entries(types).map(([key, item]) => [key, item.label]), shown.type), { name: 'type' })}
        ${field('Date', input('date', { type: 'date', value: shown.date, attrs: 'min="2000-01-01" max="2099-12-31"' }), { name: 'date', optional: true, help: 'Leave empty to decide later.' })}
        ${field('Start', input('time', { value: shown.time, attrs: 'autocomplete="off"' }), { name: 'time', help: 'Try 9:30 or 7pm.' })}</div>
      ${state.db.people.length ? whoField(draft ? state.db.people.filter(person => `person-${person.id}` in draft).map(person => person.id) : values.people || []) : ''}
      <details ${task || draft ? 'open' : ''}><summary>More options</summary><div class="form-grid">
        ${field('Duration', input('duration', { value: shown.duration, attrs: 'autocomplete="off"' }), { name: 'duration', help: 'Try 45m or 1h 30m.' })}
        ${field('Status', select('stage', [['todo', 'To do'], ['progress', 'In progress'], ['done', 'Done']], shown.stage), { name: 'stage' })}
        ${field('Priority', select('priority', [['normal', 'Normal'], ['high', 'High']], shown.priority), { name: 'priority' })}
        ${field('Repeats', select('repeat', repeats, shown.repeat), { name: 'repeat', help: 'The next one appears when this is done.' })}</div>
        ${field('Tags', input('tags', { value: shown.tags, attrs: 'autocomplete="off"' }), { name: 'tags', optional: true, help: 'Separate with commas.' })}
        ${field('Link', input('url', { value: shown.url, attrs: 'autocomplete="off" inputmode="url" placeholder="meet.google.com/…"' }), { name: 'url', optional: true, help: 'A call, a page, or an email in your browser.' })}
        ${field('Steps', textarea('steps', shown.steps, { rows: 2 }), { name: 'steps', optional: true, help: 'One on each line.' })}
        ${field('Notes', textarea('description', shown.description, { rows: 2, attrs: 'maxlength="2000"' }), { name: 'description', optional: true })}</details></form>`,
    footer: actions(task ? 'Save changes' : 'Create task', 'task-form'),
  }, trigger);
}

export function openTask(task, trigger) {
  const { db } = state;
  const kind = types[task.type];
  const id = safe(task.id);
  const related = connections(db, task.id);
  openDialog({
    kind: 'panel', tone: kind.tone, kicker: `${safe(taskKey(db, task))} · ${kind.label}`, title: safe(task.title),
    body: `${facts([['Status', task.archived ? 'Archived' : isLate(task) ? `${stageLabel(task)}, late` : stageLabel(task)], ['Project', `<a class="text-link" href="${projectHref(task.project)}" data-route="project" data-record="${safe(task.project)}">${safe(projectOf(db, task.project)?.name || '')}</a>`], ['When', scheduleLabel(task)], ...(peopleOn(db, task).length ? [['Who', `<span class="card-steps">${faces(peopleOn(db, task).map(person => ({ ...person, initials: initialsOf(person.name) })))}${safe(peopleOn(db, task).map(person => person.name.split(' ')[0]).join(', '))}</span>`]] : []), ['Duration', formatDuration(task.duration)], ...(task.repeat ? [['Repeats', repeatLabel(task)]] : []), ['Priority', task.priority === 'high' ? 'High' : 'Normal'], ...(task.url ? [['Link', `<a class="text-link" href="${safe(task.url)}" target="_blank" rel="noreferrer">${safe(new URL(task.url).hostname)} ${icon('upRight', 14)}</a>`]] : [])])}
      ${task.description ? `<section><h3>Notes</h3>${formatted(task.description) ? `<div class="rich">${formatted(task.description)}</div>` : `<p>${safe(task.description)}</p>`}</section>` : ''}
      ${task.checklist.length ? `<section><h3>Steps</h3><div class="checklist">${task.checklist.map((step, index) => `<label><input type="checkbox" data-change="checklist" data-id="${id}" data-index="${index}" ${step.done ? 'checked' : ''} ${task.archived ? 'disabled' : ''}><span>${safe(step.label)}</span></label>`).join('')}</div></section>` : ''}
      ${related.length ? `<section><h3>Connected to</h3><div class="list">${related.map(entry => anyRow(db, entry, { pathFor, scope: 'panel' })).join('')}</div></section>` : ''}
      ${tagList(task.tags)}`,
    footer: task.archived ? button('Restore', { variant: 'primary', attrs: `data-action="archive-task" data-id="${id}"` }) :
      `${iconButton('More actions', 'more', { variant: 'secondary', attrs: `data-popover="task" data-id="${id}" aria-haspopup="menu" aria-expanded="false"` })}${button('Edit', { attrs: `data-action="edit" data-id="${id}"` })}${task.status === 'open' && task.stage !== 'progress' ? button('Start', { glyph: 'play', attrs: `data-action="start" data-id="${id}"` }) : ''}${button(task.status === 'done' ? 'Reopen' : 'Mark done', { variant: 'primary', glyph: task.status === 'done' ? 'undo' : 'check', attrs: `data-action="status" data-id="${id}"` })}`,
  }, trigger);
}

const folderOptions = (project, except) => {
  const files = state.db.files.filter(file => file.project === project && file.kind === 'folder');
  const inside = id => { for (let at = id, steps = 0; at && steps < 50; at = find(state.db, 'files', at)?.parent, steps += 1) if (at === except) return true; return false; };
  return [['', 'Top level'], ...files.filter(file => !except || !inside(file.id)).map(file => [file.id, file.name])];
};
export function openFileForm(file, kind, trigger) {
  const isLink = (file?.kind || kind) === 'link';
  const project = file?.project || likelyProject();
  const { shelf } = state;
  const values = { name: '', url: '', parent: shelf.project === project && !shelf.folder.startsWith('disk:') ? shelf.folder : '', note: '', ...file, tags: file?.tags.join(', ') || '', ...state.drafts[`file-form:${file?.id || kind}`] };
  openDialog({
    title: file ? 'Edit details' : isLink ? 'Add a web link' : 'New folder',
    body: `<form id="file-form" class="form" data-id="${safe(file?.id || kind)}" data-kind="${file?.kind || kind}" data-project="${safe(project)}" novalidate>
      ${isLink ? field('Address', input('url', { value: values.url, attrs: 'autofocus autocomplete="off" inputmode="url" placeholder="example.com/page"' }), { name: 'url' }) : ''}
      ${field(isLink ? 'Name' : 'Name', input('name', { value: values.name, attrs: `maxlength="120" autocomplete="off" ${isLink ? '' : 'autofocus'}` }), { name: 'name', optional: isLink, help: file?.path ? 'Changes the name shown here, not the file itself.' : '' })}
      <div class="form-grid">${field('In folder', select('parent', folderOptions(project, file?.id), values.parent), { name: 'parent' })}${field('Tags', input('tags', { value: values.tags, attrs: 'autocomplete="off"' }), { name: 'tags', optional: true, help: 'Separate with commas.' })}</div>
      ${field('Note', textarea('note', values.note, { rows: 2, attrs: 'maxlength="500"' }), { name: 'note', optional: true })}</form>`,
    footer: actions(file ? 'Save changes' : isLink ? 'Add link' : 'Create folder', 'file-form'),
  }, trigger);
}
export function openPersonForm(trigger) {
  openDialog({ title: 'Add someone', kicker: 'So you can put them on a task. They are not told.', body: `<form id="person-form" class="form" novalidate>${field('Name', input('name', { value: state.drafts['person-form:']?.name, attrs: 'maxlength="42" autofocus autocomplete="off"' }), { name: 'name' })}</form>`, footer: actions('Add person', 'person-form') }, trigger);
}
export function openInviteForm(trigger) {
  openDialog({ title: 'Invite someone', kicker: 'One link for one person.', body: `<form id="invite-form" class="form" novalidate>${field('What they can do', select('role', [['member', 'Member: add and change everything'], ['viewer', 'Viewer: look, but not change'], ['owner', 'Owner: also invite and remove people']], 'member', { attrs: 'autofocus' }), { name: 'role' })}</form>`, footer: actions('Make link', 'invite-form') }, trigger);
}
// Shown once: the server keeps no copy of the link.
export function openLink({ title, note, link }, trigger) {
  openDialog({ title, kicker: note, body: `<div class="form">${field('Link', input('link', { value: link, attrs: 'readonly autofocus' }), { name: 'link', help: 'You will not see this link again.' })}</div>`, footer: `${button('Done', { attrs: 'data-action="dismiss"' })}${button('Copy link', { variant: 'primary', glyph: 'link', attrs: `data-action="copy-link" data-value="${safe(link)}"` })}` }, trigger);
}
export function openPasswordForm(trigger) {
  openDialog({ title: 'Change password', body: `<form id="password-form" class="form" novalidate>${field('Current password', input('current', { type: 'password', attrs: 'autofocus autocomplete="current-password" maxlength="200"' }), { name: 'current' })}${field('New password', input('password', { type: 'password', attrs: 'autocomplete="new-password" maxlength="200"' }), { name: 'password', help: 'At least 10 characters.' })}</form>`, footer: actions('Change password', 'password-form') }, trigger);
}
export function openTagForm(note, trigger) {
  openDialog({ title: 'Tags', body: `<form id="tag-form" class="form" data-id="${safe(note.id)}" novalidate>${field('Tags', input('tags', { value: note.tags.join(', '), attrs: 'autofocus autocomplete="off"' }), { name: 'tags', optional: true, help: 'Separate with commas.' })}</form>`, footer: actions('Save tags', 'tag-form') }, trigger);
}
export function openEntryForm(entry, trigger) {
  const text = state.drafts[`entry-form:${entry.id}`]?.text ?? entry.text;
  openDialog({ title: 'Edit entry', body: `<form id="entry-form" class="form" data-id="${safe(entry.id)}" novalidate>${field('Entry', textarea('text', text, { rows: 4, attrs: 'maxlength="2000" autofocus' }), { name: 'text', help: 'It keeps its date and time.' })}</form>`, footer: actions('Save entry', 'entry-form') }, trigger);
}
export function openCardForm(node, trigger, kind = node?.kind || 'text') {
  const isGroup = kind === 'group';
  const key = node?.id || (isGroup ? 'group' : '');
  const values = { text: node?.text, tone: canvasTone(node?.extra?.color), ...state.drafts[`card-form:${key}`] };
  const word = isGroup ? 'group' : 'card';
  openDialog({ title: `${node ? 'Edit' : 'New'} ${word}`, kicker: isGroup && !node ? 'Cards inside a group move with it.' : '', body: `<form id="card-form" class="form" data-id="${safe(key)}" data-kind="${kind}" novalidate>${isGroup ? field('Name', input('text', { value: values.text, attrs: 'maxlength="60" autofocus autocomplete="off"' }), { name: 'text' }) : field('Text', textarea('text', values.text, { rows: 3, attrs: 'maxlength="2000" autofocus' }), { name: 'text', help: 'Ctrl+Enter saves.' })}
    ${field('Color', select('tone', [['', 'None'], ...tones], values.tone), { name: 'tone' })}</form>`, footer: actions(node ? `Save ${word}` : `Add ${word}`, 'card-form') }, trigger);
}

/* ---------- Calendars ---------- */

export function openEvent(id, trigger) {
  const [calendar, index] = [id.slice(0, id.lastIndexOf(':')), Number(id.slice(id.lastIndexOf(':') + 1))];
  const source = find(state.db, 'calendars', calendar);
  const event = source?.events[index];
  if (!event) return;
  openDialog({
    kind: 'panel', kicker: `Calendar · ${safe(source.name)}`, title: safe(event.title),
    body: `${facts([['When', `${friendlyDate(event.date)} · ${eventTime(event)}`], ...(event.time ? [['Duration', formatDuration(event.duration)]] : []), ...(event.place ? [['Where', formatted(event.place) || safe(event.place)]] : [])])}<p>This comes from a calendar, so it can only be changed there.</p>`,
    footer: button('Add as a task', { glyph: 'plus', attrs: `data-action="event-task" data-id="${safe(id)}"` }),
  }, trigger);
}
export function openCalendarForm(trigger) {
  const draft = state.drafts['calendar-form:'] || {};
  openDialog({ title: 'Follow a calendar', kicker: 'Look for “secret address in iCal format” in your calendar’s settings.', body: `<form id="calendar-form" class="form" novalidate>${field('Address', input('url', { value: draft.url, attrs: 'autofocus autocomplete="off" inputmode="url" placeholder="https://…/basic.ics"' }), { name: 'url', help: 'Anyone with this address can read the calendar. It is saved in your Daymark folder.' })}${field('Name', input('name', { value: draft.name, attrs: 'maxlength="60" autocomplete="off"' }), { name: 'name', optional: true })}</form>`, footer: actions('Add calendar', 'calendar-form') }, trigger);
}

// Several files could be the missing one, so the person decides.
export function openFoundFiles(file, entries, trigger) {
  openDialog({ title: `Where is ${safe(file.name)}?`, kicker: 'These look like it.', body: `<div class="list">${entries.map(entry => row({ title: safe(entry.path), caption: safe(fileFacts(entry)), lead: icon(fileGlyph(entry), 16), attrs: `data-action="use-found" data-id="${safe(file.id)}" data-path="${safe(entry.path)}"` })).join('')}</div>`, footer: button('Choose another', { attrs: `data-action="relink" data-id="${safe(file.id)}"` }) }, trigger);
}
export function openConnectForm(node, trigger) {
  const board = boardOf(state.db, state.projectId);
  const linked = new Set(board.edges.flatMap(edge => edge.from === node.id ? [edge.to] : edge.to === node.id ? [edge.from] : []));
  const options = board.nodes.filter(item => item.id !== node.id && !linked.has(item.id)).map(item => [item.id, resolveNode(state.db, item)?.title]).filter(([, title]) => title);
  if (!options.length) { toast(board.nodes.length < 2 ? 'Add another card to connect to' : 'It is connected to every card'); return; }
  openDialog({ title: 'Connect card', kicker: 'Or drag the link button onto another card.', body: `<form id="connect-form" class="form" data-id="${safe(node.id)}" novalidate>${field('Connect to', select('to', options, options[0][0], { attrs: 'autofocus' }), { name: 'to' })}</form>`, footer: actions('Connect', 'connect-form') }, trigger);
}

export function openBranchForm(map, id, trigger) {
  const own = (table, kind, word) => state.db[table].filter(item => item.project === map.project && !(table === 'tasks' && item.archived)).map(item => [`${kind}:${item.id}`, `${item.title || item.name || 'Untitled'} (${word})`]);
  const options = [...own('files', 'file', 'file'), ...own('notes', 'note', 'note'), ...own('tasks', 'task', 'task')];
  if (!options.length) { toast('Add a file, page, or task to this project first'); return; }
  openDialog({ title: 'Link branch', body: `<form id="branch-form" class="form" data-id="${safe(id)}" novalidate>${field('Link to', select('to', options, options[0][0], { attrs: 'autofocus' }), { name: 'to' })}</form>`, footer: actions('Link', 'branch-form') }, trigger);
}

export function openMetric(key, value, trigger) {
  const { db } = state;
  const all = activeTasks(db);
  const isWeek = state.period === 'week';
  const end = isWeek ? addDays(today, 6) : today;
  const range = sorted(all.filter(task => task.date && task.date >= today && task.date <= end));
  const when = isWeek ? 'in the next 7 days' : 'today';
  const minutesOf = tasks => formatDuration(tasks.reduce((sum, task) => sum + task.duration, 0));
  let tasks;
  let title;
  let detail;
  if (key === 'week') {
    const dates = weekOf({ week: 0 });
    tasks = sorted(all.filter(task => dates.includes(task.date)));
    const done = tasks.filter(task => task.status === 'done');
    title = 'This week';
    detail = tasks.length ? facts([['Tasks done', `${done.length} of ${tasks.length}`], ['Time planned', minutesOf(tasks)], ['Time left', minutesOf(tasks.filter(task => task.status === 'open'))]]) : 'No tasks planned this week.';
  } else if (key.startsWith('schedule-')) {
    const { tasks: visible } = timelineRecords(state);
    tasks = key === 'schedule-day' ? visible.filter(task => task.date === value) : visible;
    title = { 'schedule-progress': 'Progress', 'schedule-mix': 'Work mix', 'schedule-plan': 'Planned time', 'schedule-day': friendlyDate(value || today) }[key];
    detail = key === 'schedule-progress' ? `${tasks.filter(task => task.status === 'done').length} of ${plural(tasks.length, 'visible task')} done.` : key === 'schedule-mix' ? facts(Object.entries(types).map(([type, kind]) => [kind.label, tasks.filter(task => task.type === type).length])) : `${minutesOf(tasks)} planned. Tasks at the same time each count.`;
  } else {
    [title, tasks, detail] = {
      open: () => { const list = range.filter(task => task.status === 'open'); return ['Open', list, `${plural(list.length, 'open task')} ${when}.`]; },
      done: () => { const list = range.filter(task => task.status === 'done'); return ['Done', list, `${list.length} of ${plural(range.length, 'task')} ${when}.`]; },
      planned: () => ['Planned', range, `${minutesOf(range)} ${when}, finished work included.`],
      late: () => { const list = sorted(all.filter(isLate)); return ['Late', list, list.length ? 'Their day has passed. Open one to reschedule it.' : 'Nothing is late.']; },
      sort: () => { const list = needsSomeone(db).map(item => item.task); return ['To sort out', list, list.length ? 'Late, or without a day.' : 'Nothing is late, and everything has a day.']; },
      loose: () => { const list = all.filter(task => !task.date && task.status === 'open'); return ['Without a date', list, list.length ? 'Open one to give it a day.' : 'Every open task has a date.']; },
      finished: () => { const list = all.filter(task => task.doneOn && task.doneOn >= addDays(today, -6)).sort((left, right) => right.doneOn.localeCompare(left.doneOn)); return ['Finished', list, `${plural(list.length, 'task')} in the last 7 days.`]; },
    }[key]();
  }
  openDialog({ kind: 'panel', kicker: 'Where this number comes from', title, body: `${detail.startsWith('<') ? detail : `<p>${detail}</p>`}${tasks.length ? taskRows(db, tasks, 'metric') : ''}` }, trigger);
}

const shortcuts = [['New task', ['C']], ['Search', ['Ctrl', 'K']], ['Undo', ['Ctrl', 'Z']], ['Send or save', ['Ctrl', 'Enter']], ['Today', ['G', 'O']], ['Projects', ['G', 'P']], ['Calendar', ['G', 'T']], ['Tasks', ['G', 'A']], ['Pages', ['G', 'N']], ['Canvas', ['G', 'V']], ['Library', ['G', 'F']], ['People', ['G', 'U']], ['Map', ['G', 'M']], ['Log', ['G', 'L']], ['Settings', ['G', 'S']], ['Help', ['G', 'H']], ['Move a board card', ['Arrows']], ['Resize a board card', ['Shift', 'Arrows']], ['Bold in a note', ['Ctrl', 'B']], ['Italic in a note', ['Ctrl', 'I']], ['Item menu', ['Shift', 'F10']], ['This list', ['?']]];
export function openShortcuts(trigger) {
  openDialog({ title: 'Keyboard shortcuts', body: `<div class="shortcuts">${shortcuts.map(([label, keys]) => `<div><span>${label}</span>${kbd(keys)}</div>`).join('')}</div>` }, trigger);
}

const searchPage = note => row({ title: safe(note.title || 'Untitled'), caption: safe(projectOf(state.db, note.project)?.name || ''), lead: icon('doc', 16), href: `${pathFor('notes')}?id=${encodeURIComponent(note.id)}`, attrs: `data-route="notes" data-record="${safe(note.id)}"` });

function searchResults(query) {
  const { db } = state;
  const term = query.trim().toLowerCase();
  const has = text => text.toLowerCase().includes(term);
  const tags = item => item.tags.map(tag => `#${tag}`).join(' ');
  const visible = new Set(activeProjects(db).map(project => project.id));
  const group = (title, rows) => rows.length ? `<section><h3>${title}</h3><div class="list list-plain">${rows.join('')}</div></section>` : '';
  const projects = activeProjects(db).filter(project => has(`${project.name} ${project.key} ${project.summary}`)).slice(0, 4);
  const tasks = activeTasks(db).filter(task => has(`${taskKey(db, task)} ${task.title} ${task.description} ${tags(task)}`)).slice(0, term ? 6 : 3);
  const notes = [];
  // Avoid rendering every block as Markdown on each keystroke in large teams.
  const indexed = state.team?.status === 'saved' && db.notes.length > 1000;
  if (term) for (const note of db.notes) {
    if (!visible.has(note.project)) continue;
    if (has(note.title) || has(tags(note)) || (indexed ? note.blocks.some(block => has(block.text)) : has(note.blocks.map(block => plain(block.text)).join(' ')))) notes.push(note);
    if (notes.length === 4) break;
  }
  const files = term ? db.files.filter(file => visible.has(file.project) && has(`${file.name} ${file.url} ${file.note} ${tags(file)}`)).slice(0, 5) : [];
  const maps = term ? db.mindmaps.filter(map => visible.has(map.project) && has(`${map.title} ${map.items.map(entry => entry.text).join(' ')}`)).slice(0, 4) : [];
  const designs = term ? db.designs.filter(design => visible.has(design.project) && has(`${design.title} ${design.items.map(entry => entry.text || entry.name || '').join(' ')}`)).slice(0, 4) : [];
  const log = term ? db.log.filter(entry => entry.kind === 'note' && visible.has(entry.project) && has(entry.text)).slice(-3).reverse() : [];
  const pages = [...mainNav.map(([route]) => route), 'projects', 'log', 'settings', 'help'].filter(route => has(routeLabels[route]));
  const help = term.length > 2 ? allTopics.filter(item => has(`${item.title} ${item.text} ${item.steps.join(' ')}`)).sort((left, right) => Number(right.title.toLowerCase().includes(term)) - Number(left.title.toLowerCase().includes(term))).slice(0, 3) : [];
  const nameOf = item => safe(projectOf(db, item.project)?.name || '');
  return group('Projects', projects.map(project => row({ title: safe(project.name), caption: safe(project.summary), lead: `<span class="dot ${project.tone}"></span>`, href: projectHref(project.id), attrs: `data-route="project" data-record="${safe(project.id)}"` }))) +
    group('Tasks', tasks.map(task => row({ title: safe(task.title), caption: `${safe(taskKey(db, task))} · ${nameOf(task)}`, lead: icon(types[task.type].icon, 16), attrs: `data-task="${safe(task.id)}"` }))) +
    `<section id="search-pages" ${notes.length ? '' : 'hidden'}><h3>Pages</h3><div class="list list-plain">${notes.map(searchPage).join('')}</div></section>` +
    group('Canvases', designs.map(design => row({ title: safe(design.title || 'Untitled'), caption: nameOf(design), lead: icon('canvas', 16), href: `${pathFor('canvas')}?id=${encodeURIComponent(design.id)}`, attrs: `data-route="canvas" data-record="${safe(design.id)}"` }))) +
    group('Mind maps', maps.map(map => row({ title: safe(map.title || 'Untitled'), caption: nameOf(map), lead: icon('mindmap', 16), href: projectHref(map.project, 'mindmap'), attrs: `data-mindmap="${safe(map.id)}" data-record="${safe(map.project)}"` }))) +
    group('Files', files.map(file => row({ title: safe(file.name), caption: nameOf(file), lead: icon(fileGlyph(file), 16), attrs: `data-file="${safe(file.id)}"` }))) +
    group('Log', log.map(entry => row({ title: safe(entry.text), caption: nameOf(entry), lead: icon('log', 16), href: projectHref(entry.project, 'log'), attrs: `data-route="project" data-record="${safe(entry.project)}" data-view="log"` }))) +
    group('Help', help.map(item => row({ title: item.title, caption: item.text, lead: icon('help', 16), attrs: `data-action="help" data-value="${item.id}"` }))) +
    group('Go to', pages.map(route => row({ title: routeLabels[route], lead: icon('right', 16), href: pathFor(route), attrs: `data-route="${route}"` }))) +
    (term && !term.startsWith('#') ? group('Create', [row({ title: `New task “${safe(query.trim())}”`, lead: icon('plus', 16), attrs: `data-action="new-named" data-value="${safe(query.trim())}"` })]) : '');
}

// Keep local hits and keyboard focus intact when additional team matches arrive.
let pendingSearch;
export function updateSearch(input) {
  pendingSearch?.abort();
  const query = input.value.trim();
  const results = document.querySelector('#search-results');
  results.innerHTML = searchResults(query);
  const session = state.team;
  if (!session || session.status === 'offline' || query.length < 2 || query.length > 120 || query.startsWith('#')) return;
  const request = new AbortController();
  pendingSearch = request;
  const { signal } = request;
  const current = () => !signal.aborted && isDialogOpen() && input.isConnected && input.value.trim() === query && session === state.team;
  const timer = setTimeout(async () => {
    if (!current()) return;
    const timeout = setTimeout(() => request.abort(), 4000);
    try {
      const { ids } = await ask('POST', '/api/search', { query }, signal);
      if (!current() || !ids?.length) return;
      const pages = results.querySelector('#search-pages');
      const extra = new Set(ids);
      for (const hit of pages.querySelectorAll('[data-record]')) extra.delete(hit.dataset.record);
      if (!extra.size) return;
      const active = new Set(activeProjects(state.db).map(project => project.id));
      const notes = state.db.notes.filter(note => extra.has(note.id) && active.has(note.project));
      if (notes.length) {
        pages.querySelector('.list').insertAdjacentHTML('beforeend', notes.map(searchPage).join(''));
        pages.hidden = false;
      }
    } catch { /* The local results still work when the team server is unavailable. */ }
    finally { clearTimeout(timeout); }
  }, 160);
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  input.closest('dialog').addEventListener('close', () => request.abort(), { once: true, signal });
}

export function openSearch(trigger, query = '') {
  if (isDialogOpen()) return;
  openDialog({ kind: 'search', bare: true, body: `<h2 class="sr-only" id="dialog-title">Search</h2><div class="search-head"><label class="search-box">${icon('search', 20)}<input id="search-input" type="search" aria-label="Search projects, tasks, pages, canvases, and files" placeholder="Search everything" autocomplete="off" value="${safe(query)}" autofocus></label>${iconButton('Close search', 'close', { size: 'lg', attrs: 'data-action="dismiss"' })}</div><div id="search-results" class="search-results"></div>` }, trigger);
  updateSearch(document.querySelector('#search-input'));
}

/* ---------- Menus: the ⋯ button and right-click open the same one ---------- */

const item = (label, glyph, action, id, extra = {}) => ({ label, glyph, attrs: `data-action="${action}" data-id="${safe(id)}" ${extra.attrs || ''}`, danger: extra.danger });
const menus = {
  make: () => [item('Page', 'doc', 'new-note', ''), item('Canvas', 'canvas', 'new-design', ''), item('Web link', 'globe', 'new-link', ''), '-', item('Project', 'folder', 'new-project', '')],
  task(id) {
    const task = find(state.db, 'tasks', id);
    if (!task) return null;
    if (task.archived) return [item('Restore', 'archive', 'archive-task', id), '-', item('Delete', 'trash', 'delete-task', id, { danger: true })];
    return [{ label: 'Open', glyph: 'upRight', attrs: `data-task="${safe(id)}"` }, item(task.date ? 'Edit or reschedule' : 'Give it a day', 'calendar', 'edit', id), item(task.status === 'done' ? 'Reopen' : 'Mark done', task.status === 'done' ? 'undo' : 'check', 'status', id), item(task.priority === 'high' ? 'Clear high priority' : 'Mark as high priority', 'flag', 'priority', id), ...(state.desktop ? [] : [item('Copy link', 'link', 'copy-link', id)]), '-', item('Archive', 'archive', 'archive-task', id), item('Delete', 'trash', 'delete-task', id, { danger: true })];
  },
  project(id) {
    const project = projectOf(state.db, id);
    return project && [{ label: 'Open board', glyph: 'board', attrs: `data-route="project" data-record="${safe(id)}" data-view="board"` }, item('Show in calendar', 'calendar', 'project-timeline', id), { label: 'New task here', glyph: 'plus', attrs: `data-action="new" data-project="${safe(id)}"` }, item('Edit project', 'settings', 'edit-project', id), '-', ...(project.archived ? [] : [item('Finish project', 'flag', 'finish-project', id)]), item(project.finishedOn ? 'Reopen' : project.archived ? 'Restore' : 'Archive', project.finishedOn ? 'undo' : 'archive', 'archive-project', id), item('Delete', 'trash', 'delete-project', id, { danger: true })];
  },
  note: id => [...(state.team ? [item('Page history', 'log', 'page-history', id)] : []), item('Copy as Markdown', 'copy', 'page-copy', id), item('Move to…', 'folder', 'move-doc', id, { attrs: `data-value="note:${safe(id)}"` }), item('Edit tags', 'tag', 'edit-tags', id), item('Plan time for it', 'calendar', 'note-task', id), item('Put on board', 'board', 'note-to-board', id), '-', item('Delete page', 'trash', 'delete-note', id, { danger: true })],
  file(id) {
    const file = find(state.db, 'files', id);
    if (!file) return null;
    const open = [];
    if (file.kind === 'folder') open.push(item('Open folder', 'folder', 'shelf-open', file.project, { attrs: `data-value="${safe(id)}"` }));
    if (file.kind === 'link' || (state.desktop ? file.path : file.store)) open.push(item(file.kind === 'folder' ? 'Open on computer' : 'Open', 'upRight', 'open-file', id));
    return [...open, ...(state.desktop && file.path ? [item('Show in file manager', 'folder', 'reveal-file', id)] : []), item('Edit details', 'settings', 'edit-file', id), item('Move to…', 'folder', 'move-doc', id, { attrs: `data-value="file:${safe(id)}"` }), item('Copy location', 'link', 'copy-path', id), item('Plan time for it', 'calendar', 'file-task', id), item('Put on board', 'board', 'file-to-board', id), '-', item(file.store ? 'Delete' : 'Remove from Daymark', 'trash', 'delete-file', id, { danger: true })];
  },
  node(id) {
    const board = boardOf(state.db, state.projectId);
    const node = board.nodes.find(entry => entry.id === id);
    if (!node) return null;
    const edges = board.edges.filter(edge => edge.from === id || edge.to === id);
    return [item('Connect to…', 'link', 'connect-form', id), ...edges.slice(0, 5).map(edge => { const other = board.nodes.find(entry => entry.id === (edge.from === id ? edge.to : edge.from)); return item(`Disconnect ${(resolveNode(state.db, other)?.title || 'card').slice(0, 24)}`, 'minus', 'disconnect', edge.id); }), ...(node.kind === 'group' ? [item('Edit group', 'layers', 'edit-card', id), '-', item('Remove group, keep cards', 'trash', 'remove-node', id, { danger: true })] : [item(node.kind === 'task' ? 'Give it a day' : 'Plan time for it', 'calendar', 'node-task', id), ...(node.kind === 'text' ? [item('Edit card', 'doc', 'edit-card', id)] : []), ...(node.w ? [item('Usual size', 'minus', 'usual-size', id)] : []), '-', item(node.kind === 'text' ? 'Delete card' : 'Take off the board', 'trash', 'remove-node', id, { danger: true })])];
  },
  mindmap: id => [item('Rename', 'doc', 'rename-mindmap', id), item('Move to…', 'folder', 'move-doc', id, { attrs: `data-value="mindmap:${safe(id)}"` }), item('Put on board', 'board', 'branch-board', '', { attrs: `data-value="${safe(id)}"` }), '-', item('Delete mind map', 'trash', 'delete-mindmap', id, { danger: true })],
  branch(id) {
    const map = openMap(state);
    const branch = map?.items.find(entry => entry.id === id);
    if (!branch) return null;
    const record = branch.ref && refOf(state.db, branch.ref);
    const move = (label, glyph, value) => ({ label, glyph, attrs: `data-action="branch-shift" data-value="${value}" data-id="${safe(id)}"` });
    return [...(record ? [item(`Open ${{ note: 'page' }[branch.ref.split(':')[0]] || branch.ref.split(':')[0]}`, 'upRight', 'branch-open', id), item('Remove link', 'minus', 'branch-unlink', id)] : [item('Make a task', 'task', 'branch-task', id), item('Make a page', 'doc', 'branch-note', id), item('Link to…', 'link', 'branch-link', id)]),
      item('Put on board', 'board', 'branch-board', id), '-', item('Edit text', 'doc', 'branch-edit', id), move('Move up', 'up', 'up'), move('Move down', 'down', 'down'), move('Move under the one above', 'right', 'in'), move('Move out one level', 'left', 'out'), '-', item('Delete branch', 'trash', 'branch-remove', id, { danger: true })];
  },
  member: id => [item('Make a new password link', 'refresh', 'member-reset', id), '-', item('Remove from the team', 'close', 'member-remove', id, { danger: true })],
  calendar(id) {
    const calendar = find(state.db, 'calendars', id);
    return calendar && [item(calendar.hidden ? 'Show events' : 'Hide events', 'calendar', 'calendar-hide', id), calendar.url ? item('Read it again now', 'refresh', 'calendar-refresh', id) : item('Replace with a newer file', 'refresh', 'calendar-file', id), '-', item('Remove from Daymark', 'trash', 'calendar-remove', id, { danger: true })];
  },
  ...studioMenus,
  ...pageMenus,
  'add-doc'() {
    const { project, folder } = state.shelf;
    const attrs = `data-project="${safe(project)}" data-folder="${safe(folder.startsWith('disk:') ? '' : folder)}"`;
    return [item('Page', 'doc', 'new-note', '', { attrs }), item('Canvas', 'canvas', 'new-design', '', { attrs }), item('Folder', 'folder', 'new-folder', ''), item('Web link', 'globe', 'new-link', ''), ...(state.desktop ? ['-', item('Link files', 'file', 'pick-files', ''), item('Link a folder', 'folder', 'pick-folder', ''), item('Keep a copy of files', 'archive', 'copy-files', '')] : ['-', item('Files from this computer', 'file', 'upload-files', '')])];
  },
  entry: id => [item('Edit', 'doc', 'edit-entry', id), item('Copy text', 'doc', 'copy-entry', id), '-', item('Delete', 'trash', 'delete-entry', id, { danger: true })],
  edge: id => [item('Remove connection', 'trash', 'disconnect', id, { danger: true })],
};
const infos = {
  'page-icon': anchor => ['Symbol', `<div class="icon-grid">${icons.map(symbol => `<button type="button" data-action="page-icon" data-value="${symbol}" data-id="${safe(anchor.dataset.id)}">${symbol}</button>`).join('')}</div>${button('No symbol', { size: 'sm', variant: 'ghost', attrs: `data-action="page-icon" data-value="" data-id="${safe(anchor.dataset.id)}"` })}`],
  'timeline-settings': () => ['View options', `<div class="form">${segments([['day', 'Day'], ['workweek', 'Workweek'], ['full', 'Week']], state.scheduleView, 'schedule-view', 'Days shown')}${segments([['regular', 'Comfortable'], ['compact', 'Compact']], state.timelineDensity, 'timeline-density', 'Row height')}${button('Only high priority', { glyph: 'flag', attrs: `data-action="timeline-priority" aria-pressed="${state.priorityOnly}"` })}${button(state.timelineArchive ? 'Back to the schedule' : 'Show archive', { glyph: 'archive', attrs: 'data-action="timeline-archive"' })}${button('Reset view', { glyph: 'refresh', attrs: 'data-action="timeline-reset"' })}</div>`],
};
export function openFor(kind, trigger, id, point) {
  if (menus[kind]) {
    const entries = menus[kind](id);
    if (!entries?.length) return false;
    openPopover(trigger, { kind: 'menu', label: 'Actions', body: menu('Actions', entries), point });
    return true;
  }
  const [label, body] = infos[kind](trigger);
  openPopover(trigger, { label, body });
}
export function openMapItem(id, trigger) {
  const { db } = state;
  if (id.startsWith('tag:')) { openSearch(trigger, `#${id.slice(4)}`); return null; }
  if (projectOf(db, id)) return navigate('project', { record: id });
  if (find(db, 'tasks', id)) return openTask(find(db, 'tasks', id), trigger);
  if (find(db, 'notes', id)) return navigate('notes', { record: id });
  if (find(db, 'designs', id)) return navigate('canvas', { record: id });
  return 'file';
}
