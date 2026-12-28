// How a record looks. Each has one definition here, so it reads the same on every screen.
import { dateFormat, friendlyDate, friendlyTime, localDate, plural, safe, scheduleLabel, sorted, timeSpan, today, types } from './core.js';
import { boardOf, initialsOf, peopleOn, projectOf, repeats, stageLabel, taskKey } from './data/workspace.js';
import { button, card, checkControl, chip, emblem, empty, faces, icon, iconButton, poster, progress as progressBar, row, steps, track } from './ui.js';
import { formatDuration, formatSize } from './parse.js';

const slipDate = new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });
const context = (kind, id) => `data-context="${kind}" data-id="${safe(id)}"`;
export const more = (kind, id, name, { size = 'sm' } = {}) => iconButton(`Actions for ${name}`, 'more', { size, attrs: `data-popover="${kind}" data-id="${safe(id)}" aria-haspopup="menu" aria-expanded="false"` });
// One idea on a mind map. `place` is where the layout put it; `record` is the task, note, or file it became.
export function branch({ id, text, level, tone = '', record, kind, place, at = 1, of = 1, folded = false, below = 0, left = false, selected = false, editing = null }) {
  const done = kind === 'task' && record?.status === 'done';
  const mark = record ? icon(done ? 'check' : { task: 'task', note: 'doc', file: record.kind === 'link' ? 'globe' : 'file' }[kind], 14) : '';
  const says = record ? `<span class="sr-only">, ${done ? 'finished task' : { task: 'task', note: 'page', file: 'file' }[kind]}</span>` : '';
  return `<div class="branch ${tone}" role="treeitem" id="branch-${safe(id || 'root')}" data-branch="${safe(id)}" data-level="${level}" data-side="${level ? left ? 'left' : 'right' : 'middle'}" data-parent="${safe(place.parent?.id || '')}" data-context="${id ? 'branch' : 'mindmap'}" data-id="${safe(id || place.map || '')}" ${done ? 'data-done' : ''}
    tabindex="${selected && !editing ? 0 : -1}" aria-level="${level + 1}" aria-posinset="${at}" aria-setsize="${of}" aria-selected="${selected}" ${below ? `aria-expanded="${!folded}"` : ''} style="--x:${place.x}px;--y:${place.y}px;--w:${place.w}px;--h:${place.h}px;--lines:${place.lines}">
    ${editing ? `<input id="branch-input-${editing.key}" value="${safe(editing.text)}" aria-label="${id ? 'Idea' : 'Idea in the middle'}" placeholder="New idea" maxlength="200" autocomplete="off">` : `${mark}<span class="branch-text">${safe(text || 'Untitled')}</span>${says}`}
    ${below ? `<button type="button" class="branch-fold" tabindex="-1" data-action="branch-fold" data-id="${safe(id)}" aria-label="${folded ? `Open ${below} below` : 'Fold'}" title="${folded ? 'Open' : 'Fold'}">${folded ? below : icon('minus', 14)}</button>` : ''}</div>`;
}
const highPriority = `${icon('flag', 14)}<span class="sr-only">High priority</span>`;
const time = task => `<time ${task.date ? `datetime="${safe(task.date)}T${safe(task.time)}"` : ''}>${scheduleLabel(task)}</time>`;
export const repeatLabel = task => repeats.find(([key]) => key === task.repeat)?.[1] || '';
const stepsOf = task => ({ total: task.checklist.length, done: task.checklist.filter(item => item.done).length });
export const projectDot = project => `<span class="dot ${project?.tone || ''}"></span>`;
export const tagList = tags => tags.length ? `<span class="tags">${tags.map(tag => `<span class="chip" data-tag>#${safe(tag)}</span>`).join('')}</span>` : '';
export const isLate = task => Boolean(task.date) && task.date < today && task.status !== 'done';

// A half-hour card has room for one line. Its place shows the time, so the title gets the line.
const roomy = height => height >= 40;
const shortTitle = (title, when) => `${safe(title)}<span class="sr-only">, ${when}</span>`;

// Who is on it, as faces.
export const face = person => ({ name: person.name, initials: initialsOf(person.name), tone: person.tone });
export const facesOf = (db, task, options) => faces(peopleOn(db, task).map(face), options);

export const stageChip = task => { const stage = task.status === 'done' ? 'done' : task.stage || 'todo'; return chip(stageLabel(task), { stage, glyph: stage === 'done' ? 'check' : undefined }); };

// When a checklist has to be cut, keep the next open step in view.
const aroundNext = (list, room) => { const from = Math.max(0, Math.min(list.findIndex(item => !item.done) - 1, list.length - room)); return list.slice(from, from + room); };

/* What a card on the calendar holds. Each kind of work looks like itself, and shows as much as its length has room for:
   a call shows its people, design and focus a picture, a review its file, and a task its steps. */
function eventBody(db, task, height) {
  const title = safe(task.title);
  if (!roomy(height)) return { className: 'event event-short', title: shortTitle(task.title, timeSpan(task)) };
  const who = peopleOn(db, task).map(face);
  const { total, done } = stepsOf(task);
  // What is left once the title, its time, and the padding have their place.
  let room = height - 26 - 16 - (task.title.length > 17 ? 34 : 17);
  const take = size => room >= size && (room -= size, true);
  const body = { className: 'event', title, when: timeSpan(task) };
  if (room < 0) return { ...body, className: 'event event-short', when: friendlyTime(task.time) };
  // An hour is enough for the faces if the title keeps to one line.
  if (task.type === 'meeting' && room < 44 && height >= 88) { body.className = 'event event-tight'; room += task.title.length > 17 ? 17 : 0; room = Math.max(room, 36); }
  if (task.type === 'meeting' && take(36)) body.lead = `<span class="event-lead">${faces(who, { size: 'md', max: 3 })}<i class="event-badge">${icon(task.url ? 'video' : 'chat', 16)}</i></span>`;
  if (['design', 'focus'].includes(task.type) && room >= 74) {
    const foot = who.length && room >= 118 ? 34 : 0;
    body.lead = `<span class="event-art" style="--art:${room - foot}px">${poster(task.id, task.type === 'focus' ? 'rings' : 'shapes')}</span>`;
    room = foot;
  }
  const linked = task.type === 'review' && db.files.find(file => task.links.includes(file.id));
  if (linked && take(44)) body.below = `<span class="event-file">${icon(fileGlyph(linked), 14)}<span>${safe(linked.name)}</span></span>`;
  if (total && !body.lead && take(38)) {
    body.below = `${body.below || ''}<span class="event-done"><small>Done <b>${done}/${total}</b></small>${progressBar(Math.round(done * 100 / total), false)}</span>`;
    const lines = Math.min(total, Math.floor((room - (who.length ? 30 : 0)) / 20));
    if (lines > 0) { body.checks = aroundNext(task.checklist, lines); room -= lines * 20; }
  }
  if (who.length && task.type !== 'meeting') { if (take(30)) body.footer = faces(who, { size: 'sm', max: 4 }); else if (room >= 8 && !body.checks && !body.below) body.html = `<span class="event-corner">${faces(who, { size: 'sm', max: 2 })}</span>`; }
  return body;
}

export function taskCard(db, task, density, extra = {}) {
  const { label, tone, icon: glyph } = types[task.type];
  const project = safe(projectOf(db, task.project)?.name || '');
  const { total, done } = stepsOf(task);
  const base = { title: safe(task.title), tone, glyph, open: `data-task="${safe(task.id)}"`, attrs: `id="${density}-${safe(task.id)}" ${context('task', task.id)} ${task.status === 'done' ? 'data-done' : ''}` };
  const progress = total ? Math.round(done * 100 / total) : undefined;
  const next = task.checklist.find(item => !item.done);
  const linked = db.files.find(file => task.links.includes(file.id));
  // One thing worth reaching from the card: a link, then a file, then the next step.
  const inset = task.url ? { glyph: 'link', text: new URL(task.url).hostname } : linked ? { glyph: fileGlyph(linked), text: linked.name } : next ? { glyph: 'right', text: next.label } : undefined;
  // A screen reader hears these one after another, so each says which task it is for.
  const act = word => `data-id="${safe(task.id)}" aria-label="${word}: ${safe(task.title)}" data-action=`;
  const move = task.url && task.status !== 'done' ? button('Open link', { size: 'sm', variant: 'inverse', glyph: 'link', href: safe(task.url), attrs: `target="_blank" rel="noreferrer" aria-label="Open link: ${safe(task.title)}"` })
    : task.status === 'done' ? button('Reopen', { size: 'sm', glyph: 'undo', attrs: `${act('Reopen')}"status"` })
    : task.stage === 'progress' ? button('Finish', { size: 'sm', variant: 'inverse', glyph: 'check', attrs: `${act('Finish')}"status"` })
    : button('Start', { size: 'sm', variant: 'inverse', trailing: 'right', attrs: `${act('Start')}"start"` });
  const variants = {
    queue: () => ({ surface: 'tone', size: 'sm', className: 'card-task', arrow: true, overline: `${task.date ? `${friendlyDate(task.date, dateFormat)} · <time datetime="${safe(task.date)}T${safe(task.time)}">${timeSpan(task)}</time>` : 'No date'}${task.priority === 'high' ? ` ${highPriority}` : ''}`, note: safe(task.description), inset, controls: more('task', task.id, task.title),
      html: `<div class="card-status">${stageChip(task)}${total ? task.type === 'task' ? steps(done, total) : progressBar(progress) : `<small>${project}</small>`}</div>`,
      footer: `<span class="card-steps">${facesOf(db, task, { size: 'md' })}${total ? `<small>${project}</small>` : ''}</span>${move}` }),
    board: () => ({ surface: 'tone', size: 'sm', className: 'card-task', overline: `${safe(taskKey(db, task))} · ${project}`, note: safe(task.description), percent: progress, controls: more('task', task.id, task.title),
      footer: `<span class="card-steps">${facesOf(db, task)}<span>${time(task)}</span></span>${stageChip(task)}` }),
    event: () => ({ surface: 'tone', size: 'xs', style: extra.style, glyph: '', ...eventBody(db, task, extra.height),
      controls: `${iconButton(`Move ${task.title}`, 'grip', { size: 'sm', className: 'drag-handle', attrs: `data-drag="${safe(task.id)}" aria-describedby="timeline-keys"` })}${roomy(extra.height) ? more('task', task.id, task.title) : ''}` }),
  };
  return card({ ...base, ...variants[density]() });
}

const doing = (task, word, action, extra) => iconButton(`${word}: ${task.title}`, extra.glyph, { variant: 'secondary', ...extra, attrs: `data-id="${safe(task.id)}" data-action="${action}"` });

/* The one thing to do now, lying on the canvas a little crooked: what it is, its next step, and a button to do it. */
export function nextUp(db, task, { note = '' } = {}) {
  const { total, done } = stepsOf(task);
  const step = task.checklist.find(item => !item.done);
  const { label, tone } = types[task.type];
  const begun = task.stage === 'progress';
  const act = (word, action, glyph) => `<button type="button" class="next-go" data-id="${safe(task.id)}" data-action="${action}" aria-label="${word}: ${safe(task.title)}" title="${word}"><span>${icon(glyph, 20)}</span></button>`;
  return card({
    title: safe(task.title), surface: 'tone', size: 'md', tone, className: 'next-up', heading: 'h2', overline: `${label} · ${safe(projectOf(db, task.project)?.name || '')}`, open: `data-task="${safe(task.id)}"`, attrs: `id="agenda-${safe(task.id)}" ${context('task', task.id)}`,
    note: safe(task.description),
    html: `${begun ? step ? act('Tick off the next step', 'step', 'check') : act('Finish', 'status', 'check') : act('Start', 'start', 'play')}
      ${step ? `<p class="next-step"><small>Next step</small><strong>${safe(step.label)}</strong>${track(done, total)}</p>` : ''}`,
    footer: `<span class="time-pill">${icon('clock', 16)}${safe(note || friendlyTime(task.time))}</span>${begun && step ? doing(task, 'Finish', 'status', { glyph: 'check', className: 'card-done' }) : ''}${facesOf(db, task, { size: 'md' })}`,
  });
}

/* Anything else today, on the canvas. */
export function planCard(db, task, { showDate = false } = {}) {
  const finished = task.status === 'done';
  const { total } = stepsOf(task);
  return card({
    title: safe(task.title), surface: 'panel', size: 'md', tone: types[task.type].tone, className: 'plan-card', heading: 'h2', badge: finished ? 'check' : types[task.type].icon, open: `data-task="${safe(task.id)}"`, attrs: `id="plan-${safe(task.id)}" ${context('task', task.id)}`,
    note: safe(task.description || projectOf(db, task.project)?.name || ''), checks: total && !finished ? aroundNext(task.checklist, 3) : undefined,
    footer: `${finished ? chip('Done', { tone: 'mint', glyph: 'check' }) : `<span class="time-pill">${icon('clock', 16)}${showDate ? `${friendlyDate(task.date, dateFormat)}, ` : ''}${friendlyTime(task.time)}</span>`}
      <span class="card-acts">${facesOf(db, task)}${more('task', task.id, task.title, { size: 'md' })}${doing(task, finished ? 'Reopen' : 'Finish', 'status', { glyph: finished ? 'undo' : 'check', variant: finished ? 'secondary' : 'inverse' })}</span>`,
  });
}

/* Something coming up, in the list beside the canvas. The first one says when it starts. */
export function slip(db, item, { first = false } = {}) {
  const task = item.task;
  const { label, tone, icon: glyph } = task ? types[task.type] : { label: safe(item.event.calendar), tone: '', icon: 'calendar' };
  const { date } = task || item.event;
  const when = task ? friendlyTime(task.time) : eventTime(item.event);
  const people = task ? facesOf(db, task) : '';
  return card({
    title: safe((task || item.event).title), surface: task ? 'tone' : 'panel', size: 'sm', tone, className: 'slip', heading: 'h3', glyph, overline: label, tag: `<time datetime="${safe(date)}">${friendlyDate(date, slipDate)}</time>`,
    open: task ? `data-task="${safe(task.id)}"` : `data-event="${safe(item.event.id)}"`, attrs: task ? `id="slip-${safe(task.id)}" ${context('task', task.id)}` : `id="slip-${safe(item.event.id)}"`,
    html: first ? `<span class="slip-start">${icon('clock', 16)}Starts at ${when}</span>` : '', footer: first ? '' : `<span>${when}</span>${people}`,
  });
}

export function taskRow(db, task, { check = false, scope = 'row', project = true } = {}) {
  const { icon: glyph, tone } = types[task.type];
  return row({
    title: safe(task.title), attrs: `data-task="${safe(task.id)}"`, caption: `${safe(taskKey(db, task))}${project ? ` · ${safe(projectOf(db, task.project)?.name || '')}` : ''}`,
    lead: emblem(glyph, { size: 'sm', tone }),
    before: check ? checkControl(`Mark ${task.title} ${task.status === 'done' ? 'open' : 'complete'}`, task.status === 'done', `data-action="status" data-id="${safe(task.id)}"`) : '',
    trail: `${facesOf(db, task)}${task.repeat ? `${icon('refresh', 14)}<span class="sr-only">Repeats ${repeatLabel(task).toLowerCase()}</span>` : ''}${task.priority === 'high' ? highPriority : ''}${isLate(task) ? chip('Late', { tone: 'peach' }) : stageChip(task)}<span class="text">${time(task)}</span>`,
    context: `id="${scope}-${safe(task.id)}" ${context('task', task.id)}`, after: check ? more('task', task.id, task.title) : '',
  });
}
export const taskRows = (db, tasks, scope = 'record', options = {}) => tasks.length ? `<div class="list">${tasks.map(task => taskRow(db, task, { scope, ...options })).join('')}</div>` : '<p>No tasks match this view.</p>';

export function projectStats(db, id) {
  const tasks = db.tasks.filter(task => !task.archived && task.project === id);
  const completed = tasks.filter(task => task.status === 'done').length;
  return { tasks, completed, percent: tasks.length ? Math.round(completed * 100 / tasks.length) : 0 };
}
export const contents = (db, id) => [[db.files, 'file'], [db.notes, 'page'], [db.designs, 'canvas']].map(([list, word]) => plural(list.filter(item => item.project === id).length, word)).concat(plural(boardOf(db, id).nodes.filter(node => node.kind !== 'group').length, 'board card')).join(' · ');

// Shown wherever something needs a project and there is none.
export const startFirst = (what, glyph) => empty('Start with a project', `${what} belong to a project: one thing you are making.`, button('New project', { glyph: 'plus', attrs: 'data-action="new-project"' }), glyph, { steps: ['Name the thing you want to make.', 'Add its files, notes, and tasks.', 'Give a task a day, and it shows up on Today.'], topic: 'project' });

export function projectCard(db, project, { base, href }) {
  const { tasks, completed, percent } = projectStats(db, project.id);
  const coming = sorted(tasks.filter(task => task.status === 'open' && task.date))[0];
  return card({
    title: safe(project.name), surface: 'tone', size: 'lg', tone: project.tone, glyph: 'spark', overline: `${safe(project.key)} · ${tasks.length ? `${completed} of ${plural(tasks.length, 'task')}` : 'No tasks yet'}`,
    caption: coming ? `Next: ${safe(coming.title)}` : contents(db, project.id), percent: tasks.length ? percent : undefined, media: project.art ? `<img class="card-media" src="${base}assets/project-${project.art}.webp" width="560" height="500" alt="">` : '',
    tab: project.target ? { label: project.target < today ? 'Was due' : 'Due', value: friendlyDate(project.target, dateFormat) } : { label: 'Open', value: String(tasks.length - completed) },
    href: href(project.id), open: `data-route="project" data-record="${safe(project.id)}"`, attrs: `id="project-${safe(project.id)}" ${context('project', project.id)}`, controls: more('project', project.id, project.name),
  });
}

// Something from an added calendar. It can be read and turned into a task, not changed.
export const eventTime = event => event.time ? friendlyTime(event.time) : 'All day';
export const eventCard = (event, { style, height }) => card({ title: roomy(height) ? safe(event.title) : shortTitle(event.title, eventTime(event)), size: 'xs', className: `event event-outside ${roomy(height) ? '' : 'event-short'}`, when: roomy(height) ? event.time && event.duration ? timeSpan(event) : eventTime(event) : '',
  lead: height >= 116 && event.place ? `<span class="event-lead"><span class="event-place">${icon('pin', 14)}<span>${safe(event.place)}</span></span></span>` : '', caption: height >= 92 && (height < 116 || !event.place) ? safe(event.place || event.calendar) : '', style, open: `data-event="${safe(event.id)}"`, attrs: `id="outside-${safe(event.id)}"` });

export const fileGlyph = file => ({ folder: 'folder', link: 'globe' })[file.kind] || 'file';
export const fileFacts = file => file.kind === 'link' ? file.url : [file.kind === 'folder' ? 'Folder' : formatSize(file.size), file.modified ? friendlyDate(localDate(new Date(file.modified)), dateFormat) : ''].filter(Boolean).join(' · ');

// One entry point for anything that can be connected: used by panels, search, the board, and the map.
export function anyRow(db, { table, item }, { pathFor, scope = 'link', trail = '' }) {
  if (table === 'tasks') return taskRow(db, item, { scope, project: false });
  const glyph = table === 'notes' ? 'doc' : table === 'designs' ? 'canvas' : fileGlyph(item);
  const target = table === 'notes' ? { href: `${pathFor('notes')}?id=${encodeURIComponent(item.id)}`, attrs: `data-route="notes" data-record="${safe(item.id)}"` } : table === 'designs' ? { href: `${pathFor('canvas')}?id=${encodeURIComponent(item.id)}`, attrs: `data-route="canvas" data-record="${safe(item.id)}"` } : { attrs: `data-file="${safe(item.id)}"` };
  return row({ title: safe(item.title || item.name || 'Untitled'), caption: table === 'notes' ? 'Page' : table === 'designs' ? 'Canvas' : safe(fileFacts(item)), lead: emblem(glyph, { size: 'sm', tone: table === 'files' ? 'sky' : '' }), context: `id="${scope}-${safe(item.id)}" ${context(table === 'notes' ? 'note' : table === 'designs' ? 'design' : 'file', item.id)}`, trail, ...target });
}

export const refGlyph = (kind, item) => kind === 'task' ? types[item.type].icon : kind === 'file' ? fileGlyph(item) : { note: 'doc', design: 'canvas' }[kind];
export const refTitle = item => item.title || item.name || 'Untitled';
// What a record says about itself where it is shown inside something else: on a canvas, or in a page.
export function recordFace(db, { kind, item }) {
  const project = projectOf(db, item.project)?.name || '';
  if (kind === 'task') return { title: item.title, label: `${types[item.type].label} · ${stageLabel(item)}`, foot: scheduleLabel(item), glyph: types[item.type].icon, tone: types[item.type].tone, done: item.status === 'done' };
  return { title: refTitle(item), label: { note: 'Page', design: 'Canvas', file: { folder: 'Folder', link: 'Web link' }[item.kind] || 'File' }[kind], foot: project, glyph: refGlyph(kind, item), tone: kind === 'file' ? 'sky' : '' };
}
