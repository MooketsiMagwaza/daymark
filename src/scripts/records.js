// How a record looks. Each has one definition here, so it reads the same on every screen.
import { dateFormat, friendlyDate, friendlyTime, localDate, plural, safe, scheduleLabel, sorted, timeSpan, today, types } from './core.js';
import { boardOf, initialsOf, peopleOn, projectOf, repeats, stageLabel, taskKey } from './data/workspace.js';
import { button, card, checkControl, chip, emblem, empty, faces, icon, iconButton, poster, progress as progressBar, row, steps, track } from './ui.js';
import { formatDuration, formatSize } from './parse.js';

const context = (kind, id) => `data-context="${kind}" data-id="${safe(id)}"`;
export const more = (kind, id, name, { size = 'sm' } = {}) => iconButton(`Actions for ${name}`, 'more', { size, attrs: `data-popover="${kind}" data-id="${safe(id)}" aria-haspopup="menu" aria-expanded="false"` });
// One idea on a mind map. `place` is where the layout put it; `record` is the task, note, or file it became.
export function branch({ id, art = '', illustrated, compact, text, level, tone = '', record, kind, place, at = 1, of = 1, folded = false, below = 0, left = false, selected = false, editing = null }) {
  const done = kind === 'task' && record?.status === 'done';
  const mark = record ? icon(done ? 'check' : { task: 'task', note: 'doc', file: record.kind === 'link' ? 'globe' : 'file' }[kind], 14) : '';
  const illustration = illustrated ? {
    lilac: '<svg viewBox="0 0 148 80" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"><path d="M20 52l10-26M45 66l12-32M72 50l9-24M97 65l13-34M123 52l8-22"/></svg>',
    mint: '<svg viewBox="0 0 130 80"><circle cx="46" cy="40" r="36" fill="currentColor"/><circle cx="86" cy="40" r="36" fill="var(--print-lime)"/></svg>',
    sky: '<svg viewBox="0 0 148 80"><path d="M74 19 26 9v52l48 10 48-10V9L74 19v52" fill="var(--card-paper)" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/></svg>',
    peach: record ? icon('doc', 42) : '<b>Aa</b>',
    yellow: done ? icon('check', 42) : icon('plane', 42),
  }[tone] : '';
  const says = record ? `<span class="sr-only">, ${done ? 'finished task' : { task: 'task', note: 'page', file: 'file' }[kind]}</span>` : '';
  return `<div class="branch ${tone}" role="treeitem" ${illustrated ? 'data-picture' : ''} ${compact ? 'data-small' : ''} id="branch-${safe(id || 'root')}" data-branch="${safe(id)}" data-level="${level}" data-side="${level ? left ? 'left' : 'right' : 'middle'}" data-parent="${safe(place.parent?.id || '')}" data-context="${id ? 'branch' : 'mindmap'}" data-id="${safe(id || place.map || '')}" ${done ? 'data-done' : ''}
    tabindex="${selected && !editing ? 0 : -1}" aria-level="${level + 1}" aria-posinset="${at}" aria-setsize="${of}" aria-selected="${selected}" ${below ? `aria-expanded="${!folded}"` : ''} style="--x:${place.x}px;--y:${place.y}px;--w:${place.w}px;--h:${place.h}px;--lines:${place.lines}">
    ${illustration ? `<span class="idea-art" aria-hidden="true">${illustration}</span>` : ''}
    ${art ? `<img class="branch-art" src="${art}" draggable="false" alt="">` : ''}
    ${editing ? `<input id="branch-input-${editing.key}" value="${safe(editing.text)}" aria-label="${id ? 'Idea' : 'Idea in the middle'}" placeholder="New idea" maxlength="200" autocomplete="off">` : `${illustrated ? '' : mark}<span class="branch-text">${safe(text || 'Untitled')}</span>${says}`}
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

/* What a card on the calendar holds: its project, its name, who and when, and then what this kind of work is about.
   A call has its address and a button to join, design and focus a picture, a review its file and what to look at, a task its steps.
   Each shows as much as its length has room for. */
function eventBody(db, task, height, letters = 24) {
  if (!roomy(height)) return { className: 'event event-short', title: shortTitle(task.title, timeSpan(task)) };
  const project = projectOf(db, task.project);
  const who = peopleOn(db, task).map(face);
  const { total, done } = stepsOf(task);
  const body = { className: 'event', title: safe(task.title) };
  // What is left once the padding, the project, and the name have their place.
  let room = height - 22 - 16 - (task.title.length > letters ? 36 : 18);
  const take = size => room >= size && (room -= size, true);
  if (room < 4) return { ...body, className: 'event event-short', when: timeSpan(task) };
  body.overline = `${task.status === 'done' ? `${icon('check', 12)}<span class="sr-only">Done, </span>` : ''}${safe(project?.name || types[task.type].label)}`;
  // The hours are written down the side, so the card leaves out morning and afternoon.
  const when = timeSpan(task).replace(/ [AP]M/g, '');
  if (!take(30)) { if (take(16)) body.when = when; return body; }
  const parts = [`<span class="event-line">${who.length ? faces(who, { size: 'sm', max: 4 }) : `<span>${formatDuration(task.duration)}</span>`}<small class="card-when">${when}</small></span>`];
  const file = db.files.find(item => task.links.includes(item.id));
  const fileLine = () => file && take(42) && parts.push(`<span class="event-file">${icon(fileGlyph(file), 14)}<span>${safe(file.name)}</span></span>`);
  if (task.url && task.status !== 'done' && take(42)) parts.push(`<span class="event-file"><span>${safe(task.url.replace(/^https?:\/\/(www\.)?/, ''))}</span>${button('Join', { size: 'sm', href: safe(task.url), attrs: `target="_blank" rel="noreferrer" aria-label="Join: ${safe(task.title)}"` })}</span>`);
  if (['design', 'focus'].includes(task.type) && room >= 48) {
    if (room >= 100) fileLine();
    const object = (task.type === 'design' || task.stage === 'progress') && project?.art;
    body.lead = `<span class="event-art" ${object ? `data-object="${safe(object)}"` : ''} style="--art:${room}px">${object ? '' : poster(task.id, task.type === 'focus' ? 'rings' : 'shapes')}</span>`;
  } else {
    if (task.type === 'review') fileLine();
    if (total && take(36)) {
      parts.push(`<span class="event-done"><small>Complete: <b>${done}/${total}</b></small>${progressBar(Math.round(done * 100 / total), false)}</span>`);
      const lines = Math.min(total, Math.floor(room / 20));
      if (lines > 0) { body.checks = aroundNext(task.checklist, lines); room -= lines * 20; }
    }
    if (task.description && room >= 34) body.note = safe(task.description);
  }
  body.below = parts.join('');
  return body;
}

export function taskCard(db, task, density, extra = {}) {
  const { label, tone, icon: glyph } = types[task.type];
  const project = safe(projectOf(db, task.project)?.name || '');
  const { total, done } = stepsOf(task);
  const base = { title: safe(task.title), tone, glyph, open: `data-task="${safe(task.id)}"`, attrs: `id="${density}-${safe(task.id)}" ${context('task', task.id)} ${task.status === 'done' ? 'data-done' : ''}` };
  const progress = total ? Math.round(done * 100 / total) : undefined;
  // A screen reader hears these one after another, so each says which task it is for.
  const act = word => `data-id="${safe(task.id)}" aria-label="${word}: ${safe(task.title)}" data-action=`;
  const move = density === 'queue' && !task.date && task.status === 'open' ? button('Schedule', { size: 'sm', variant: 'inverse', glyph: 'calendar', attrs: `${act('Schedule')}"edit"` })
    : task.url && task.status !== 'done' ? button('Open link', { size: 'sm', variant: 'inverse', glyph: 'link', href: safe(task.url), attrs: `target="_blank" rel="noreferrer" aria-label="Open link: ${safe(task.title)}"` })
    : task.status === 'done' ? button('Reopen', { size: 'sm', glyph: 'undo', attrs: `${act('Reopen')}"status"` })
    : task.stage === 'progress' ? button('Finish', { size: 'sm', variant: 'inverse', glyph: 'check', attrs: `${act('Finish')}"status"` })
    : button('Start', { size: 'sm', variant: 'inverse', trailing: 'right', attrs: `${act('Start')}"start"` });
  const variants = {
    queue: () => ({ surface: 'tone', size: 'sm', className: 'card-task', overline: `${task.date ? `${friendlyDate(task.date, dateFormat)} · <time datetime="${safe(task.date)}T${safe(task.time)}">${timeSpan(task)}</time>` : 'No date'}${task.priority === 'high' ? ` ${highPriority}` : ''}`, controls: more('task', task.id, task.title),
      html: `<div class="card-status">${stageChip(task)}${total ? task.type === 'task' ? steps(done, total) : progressBar(progress) : `<small>${project}</small>`}</div>`,
      footer: `<span class="card-steps">${facesOf(db, task, { size: 'md' })}${total ? `<small>${project}</small>` : ''}</span>${move}` }),
    board: () => ({ surface: 'tone', size: 'sm', className: 'card-task', overline: `${safe(taskKey(db, task))} · ${project}`, note: safe(task.description), percent: progress, controls: more('task', task.id, task.title),
      footer: `<span class="card-steps">${facesOf(db, task)}<span>${time(task)}</span></span>${stageChip(task)}` }),
    event: () => ({ surface: 'tone', size: 'xs', style: extra.style, open: base.open + (extra.editable ? ' aria-describedby="timeline-edit"' : ''), glyph: undefined, ...eventBody(db, task, extra.height, extra.letters),
      controls: `${extra.editable ? iconButton(`Move ${task.title}`, 'grip', { size: 'sm', className: 'drag-handle', attrs: `data-drag="${safe(task.id)}" aria-describedby="timeline-keys"` }) : ''}${roomy(extra.height) ? more('task', task.id, task.title) : ''}` }),
  };
  return card({ ...base, ...variants[density]() });
}

// A one-tap checklist. Opening the title still goes to the full record.
export function checklistTask(task) {
  const done = task.status === 'done';
  return `<div class="print-job ${types[task.type].tone}" id="row-${safe(task.id)}" ${context('task', task.id)} ${done ? 'data-done' : ''}>
    <button type="button" data-task="${safe(task.id)}"><small>${task.date ? `${friendlyDate(task.date, dateFormat)} · ${friendlyTime(task.time)}` : 'No date'}</small><strong>${safe(task.title)}</strong></button>
    ${more('task', task.id, task.title, { size: 'md' })}${checkControl(`Mark ${task.title} ${done ? 'open' : 'complete'}`, done, `data-action="status" data-id="${safe(task.id)}"`)}</div>`;
}

export function taskRow(db, task, { check = false, scope = 'row', project = true, day = true } = {}) {
  const { icon: glyph, tone } = types[task.type];
  return row({
    title: safe(task.title), attrs: `data-task="${safe(task.id)}"`, caption: `${safe(taskKey(db, task))}${project ? ` · ${safe(projectOf(db, task.project)?.name || '')}` : ''}`,
    lead: emblem(glyph, { size: 'sm', tone }),
    before: check ? checkControl(`Mark ${task.title} ${task.status === 'done' ? 'open' : 'complete'}`, task.status === 'done', `data-action="status" data-id="${safe(task.id)}"`) : '',
    trail: `${facesOf(db, task)}${task.repeat ? `${icon('refresh', 14)}<span class="sr-only">Repeats ${repeatLabel(task).toLowerCase()}</span>` : ''}${task.priority === 'high' ? highPriority : ''}${isLate(task) ? chip('Late', { tone: 'peach' }) : stageChip(task)}<span class="text">${day || !task.date ? time(task) : `<time datetime="${safe(task.date)}T${safe(task.time)}">${timeSpan(task)}</time>`}</span>`,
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

export const projectImage = (base, art) => `${base}assets/project-${art}.svg`;

export function projectCard(db, project, { base, href }) {
  const { tasks, completed, percent } = projectStats(db, project.id);
  const coming = sorted(tasks.filter(task => task.status === 'open' && task.date))[0];
  return card({
    title: safe(project.name), surface: 'tone', size: 'lg', tone: project.tone, glyph: 'spark', overline: `${safe(project.key)} · ${tasks.length ? `${completed} of ${plural(tasks.length, 'task')}` : 'No tasks yet'}`,
    caption: coming ? `Next: ${safe(coming.title)}` : contents(db, project.id), percent: tasks.length ? percent : undefined, media: project.art ? `<img class="card-media" src="${projectImage(base, project.art)}" width="560" height="500" alt="">` : '',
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
