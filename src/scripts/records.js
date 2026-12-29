// How a record looks. Each has one definition here, so it reads the same on every screen.
import { dateFormat, friendlyDate, friendlyTime, localDate, plural, safe, scheduleLabel, sorted, today, types } from './core.js';
import { boardOf, initialsOf, peopleOn, projectOf, repeats, stageLabel, taskKey } from './data/workspace.js';
import { button, card, checkControl, chip, emblem, empty, faces, icon, iconButton, row, steps, track } from './ui.js';
import { formatDuration, formatSize } from './parse.js';

const context = (kind, id) => `data-context="${kind}" data-id="${safe(id)}"`;
export const more = (kind, id, name, { size = 'sm' } = {}) => iconButton(`Actions for ${name}`, 'more', { size, attrs: `data-popover="${kind}" data-id="${safe(id)}" aria-haspopup="menu" aria-expanded="false"` });
// One idea on a mind map. `place` is where the layout put it; `record` is the task, note, or file it became.
export function branch({ id, text, level, tone = '', record, kind, place, at = 1, of = 1, folded = false, below = 0, left = false, selected = false, editing = null }) {
  const done = kind === 'task' && record?.status === 'done';
  const mark = record ? icon(done ? 'check' : { task: 'task', note: 'doc', file: record.kind === 'link' ? 'globe' : 'file' }[kind], 14) : '';
  const says = record ? `<span class="sr-only">, ${done ? 'finished task' : { task: 'task', note: 'note', file: 'file' }[kind]}</span>` : '';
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
    agenda: () => ({ surface: 'paper', size: 'md', inline: true, tag: `${task.priority === 'high' ? chip('High priority', { glyph: 'flag', tone: 'peach' }) : ''}${chip(label, { tone })}`,
      facts: [['When', extra.showDate ? time(task) : friendlyTime(task.time)], ['Project', project], ['Duration', formatDuration(task.duration)]],
      footer: `<span class="card-steps">${facesOf(db, task)}${total ? `${steps(done, total)}<small>${done} of ${plural(total, 'step')}</small>` : `<small>${stageLabel(task)}</small>`}</span>${move}` }),
    queue: () => ({ surface: 'tone', size: 'sm', className: 'card-task', arrow: true, overline: `${time(task)}${task.priority === 'high' ? ` ${highPriority}` : ''}`, note: safe(task.description), inset, percent: progress, controls: more('task', task.id, task.title),
      footer: `<span><small>Project</small>${project}</span>${move}` }),
    board: () => ({ surface: 'tone', size: 'sm', className: 'card-task', overline: `${safe(taskKey(db, task))} · ${project}`, note: safe(task.description), percent: progress, controls: more('task', task.id, task.title),
      footer: `<span class="card-steps">${facesOf(db, task)}<span>${time(task)}</span></span>${stageChip(task)}` }),
    event: () => ({ surface: 'tone', size: 'xs', className: 'event', style: extra.style,
      ...(roomy(extra.height) ? { overline: friendlyTime(task.time) } : { glyph: '', className: 'event event-short', title: shortTitle(task.title, friendlyTime(task.time)) }),
      ...(extra.height < 72 && roomy(extra.height) ? { className: 'event event-short' } : {}), caption: extra.height >= 88 && !(total && extra.height >= 144) ? project : '', percent: extra.height >= 108 ? progress : undefined,
      checks: total && extra.height >= 144 ? aroundNext(task.checklist, Math.floor((extra.height - 96) / 22)) : undefined,
      controls: `${iconButton(`Move ${task.title}`, 'grip', { size: 'sm', className: 'drag-handle', attrs: `data-drag="${safe(task.id)}" aria-describedby="timeline-keys"` })}${roomy(extra.height) ? more('task', task.id, task.title) : ''}` }),
  };
  return card({ ...base, ...variants[density]() });
}

/* The one thing to do now: a sentence, the task itself, and the place to do its next step. */
export function nextUp(db, task, { note = '' } = {}) {
  const { total, done } = stepsOf(task);
  const step = task.checklist.find(item => !item.done);
  const { label, tone, icon: glyph } = types[task.type];
  const project = projectOf(db, task.project);
  const linked = db.files.find(file => task.links.includes(file.id));
  const id = `data-id="${safe(task.id)}"`;
  const act = (word, action, extra) => button(word, { ...extra, attrs: `${id} data-action="${action}" aria-label="${word}: ${safe(task.title)}"` });
  const begun = task.stage === 'progress';
  return `<article class="next-up" id="agenda-${safe(task.id)}" ${context('task', task.id)}>
    <div class="next-say">${chip(note || label, { tone, glyph: begun ? 'refresh' : 'clock' })}<h2>${safe(task.title)}.</h2>
      <p>${safe(task.description || project?.summary || '')}</p>
      ${linked ? `<button type="button" class="next-file" data-file="${safe(linked.id)}">${icon(fileGlyph(linked), 16)}<span>${safe(linked.name)}</span></button>` : ''}
      ${total ? `<div class="next-steps">${track(done, total)}<small>${done} of ${plural(total, 'step')} done</small></div>` : ''}</div>
    ${card({ title: `<span class="sr-only">${safe(task.title)}, </span>${safe(friendlyTime(task.time))}`, surface: 'tone', size: 'sm', tone, className: 'card-task next-slip', heading: 'strong', overline: `${label} · ${safe(taskKey(db, task))}`, glyph, open: `data-task="${safe(task.id)}"`,
      html: `<dl class="slip-facts"><div><dt>Project</dt><dd>${safe(project?.name || '')}</dd></div><div><dt>Takes</dt><dd>${formatDuration(task.duration)}</dd></div></dl>`, footer: `${facesOf(db, task, { size: 'md' }) || '<small>Nobody yet</small>'}${task.priority === 'high' ? chip('High priority', { glyph: 'flag' }) : ''}` })}
    <div class="next-slot"><small>${step ? 'Next step' : begun ? 'Last thing' : 'Ready when you are'}</small><strong>${safe(step?.label || (begun ? 'Call it finished' : 'Start it'))}</strong>
      ${begun ? step ? act('Tick it off', 'step', { variant: 'inverse', size: 'lg', glyph: 'check' }) : '' : act('Start', 'start', { variant: 'inverse', size: 'lg', trailing: 'right' })}
      ${begun ? act('Finish', 'status', { variant: step ? 'ghost' : 'inverse', size: step ? 'md' : 'lg', glyph: step ? undefined : 'check' }) : task.url ? button('Open the link', { variant: 'ghost', glyph: 'link', href: safe(task.url), attrs: 'target="_blank" rel="noreferrer"' }) : act('Another day', 'edit', { variant: 'ghost' })}</div>
  </article>`;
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
export const contents = (db, id) => [[db.files, 'file'], [db.notes, 'note']].map(([list, word]) => plural(list.filter(item => item.project === id).length, word)).concat(plural(boardOf(db, id).nodes.filter(node => node.kind !== 'group').length, 'board card')).join(' · ');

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
export const eventCard = (event, { style, height }) => card({ title: roomy(height) ? safe(event.title) : shortTitle(event.title, eventTime(event)), size: 'xs', className: `event event-outside ${roomy(height) ? '' : 'event-short'}`, overline: roomy(height) ? eventTime(event) : '', caption: height >= 72 ? safe(event.place || event.calendar) : '', style, open: `data-event="${safe(event.id)}"`, attrs: `id="outside-${safe(event.id)}"` });
export const eventRow = (event, { showDate = false } = {}) => row({ title: safe(event.title), caption: `${showDate ? `${friendlyDate(event.date)} · ` : ''}${eventTime(event)} · ${safe(event.calendar)}`, lead: icon('calendar', 16), attrs: `data-event="${safe(event.id)}"`, context: `id="outside-row-${safe(event.id)}"` });

export const fileGlyph = file => ({ folder: 'folder', link: 'globe' })[file.kind] || 'file';
export const fileFacts = file => file.kind === 'link' ? file.url : [file.kind === 'folder' ? 'Folder' : formatSize(file.size), file.modified ? friendlyDate(localDate(new Date(file.modified)), dateFormat) : ''].filter(Boolean).join(' · ');

// One entry point for anything that can be connected: used by panels, search, the board, and the map.
export function anyRow(db, { table, item }, { pathFor, scope = 'link', trail = '' }) {
  if (table === 'tasks') return taskRow(db, item, { scope, project: false });
  const glyph = table === 'notes' ? 'doc' : fileGlyph(item);
  const target = table === 'notes' ? { href: `${pathFor('notes')}?id=${encodeURIComponent(item.id)}`, attrs: `data-route="notes" data-record="${safe(item.id)}"` } : { attrs: `data-file="${safe(item.id)}"` };
  return row({ title: safe(item.title || item.name || 'Untitled'), caption: table === 'notes' ? 'Note' : safe(fileFacts(item)), lead: emblem(glyph, { size: 'sm', tone: table === 'files' ? 'sky' : '' }), context: `id="${scope}-${safe(item.id)}" ${context(table === 'notes' ? 'note' : 'file', item.id)}`, trail, ...target });
}
