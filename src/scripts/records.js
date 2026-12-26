// How a record looks. Each has one definition here, so it reads the same on every screen.
import { dateFormat, friendlyDate, friendlyTime, plural, safe, scheduleLabel, today, types } from './core.js';
import { boardOf, projectOf, repeats, stageLabel, taskKey } from './data/workspace.js';
import { button, card, checkControl, chip, emblem, icon, iconButton, row } from './ui.js';
import { formatDuration, formatSize } from './parse.js';

const context = (kind, id) => `data-context="${kind}" data-id="${safe(id)}"`;
export const more = (kind, id, name, { size = 'sm' } = {}) => iconButton(`Actions for ${name}`, 'more', { size, attrs: `data-popover="${kind}" data-id="${safe(id)}" aria-haspopup="menu" aria-expanded="false"` });
const time = task => `<time ${task.date ? `datetime="${safe(task.date)}T${safe(task.time)}"` : ''}>${scheduleLabel(task)}</time>`;
export const repeatLabel = task => repeats.find(([key]) => key === task.repeat)?.[1] || '';
const steps = task => ({ total: task.checklist.length, done: task.checklist.filter(item => item.done).length });
export const projectDot = project => `<span class="dot ${project?.tone || ''}"></span>`;
export const tagList = tags => tags.length ? `<span class="tags">${tags.map(tag => `<span class="chip" data-tag>#${safe(tag)}</span>`).join('')}</span>` : '';
export const isLate = task => Boolean(task.date) && task.date < today && task.status !== 'done';

// A half-hour card has room for one line. Its place shows the time, so the title gets the line.
const roomy = height => height >= 40;
const shortTitle = (title, when) => `${safe(title)}<span class="sr-only">, ${when}</span>`;

export function taskCard(db, task, density, extra = {}) {
  const { label, tone, icon: glyph } = types[task.type];
  const project = safe(projectOf(db, task.project)?.name || '');
  const { total, done } = steps(task);
  const base = { title: safe(task.title), tone, glyph, open: `data-task="${safe(task.id)}"`, attrs: `id="${density}-${safe(task.id)}" ${context('task', task.id)} ${task.status === 'done' ? 'data-done' : ''}` };
  const progress = total ? Math.round(done * 100 / total) : undefined;
  const variants = {
    agenda: () => ({ surface: 'paper', size: 'md', tag: chip(label, { tone }), arrow: true,
      facts: [['When', extra.showDate ? time(task) : friendlyTime(task.time)], ['Project', project], ['Duration', formatDuration(task.duration)]] }),
    queue: () => ({ surface: 'tone', size: 'sm', overline: time(task), note: safe(task.description), caption: project, percent: progress, controls: more('task', task.id, task.title),
      footer: task.url ? button('Open link', { size: 'sm', variant: 'inverse', glyph: 'link', href: safe(task.url), attrs: 'target="_blank" rel="noreferrer"' }) : '' }),
    board: () => ({ surface: 'tone', size: 'sm', overline: safe(taskKey(db, task)), note: safe(task.description), caption: project, controls: more('task', task.id, task.title),
      footer: `<span>${time(task)}</span>${chip(stageLabel(task))}` }),
    event: () => ({ surface: 'tone', size: 'xs', className: 'event', style: extra.style,
      ...(roomy(extra.height) ? { overline: friendlyTime(task.time) } : { glyph: '', className: 'event event-short', title: shortTitle(task.title, friendlyTime(task.time)) }),
      caption: extra.height >= 72 ? (total ? `${done}/${total} steps` : project) : '',
      controls: `${iconButton(`Move ${task.title}`, 'grip', { size: 'sm', className: 'drag-handle', attrs: `data-drag="${safe(task.id)}" aria-describedby="timeline-keys"` })}${roomy(extra.height) ? more('task', task.id, task.title) : ''}` }),
  };
  return card({ ...base, ...variants[density]() });
}

export function taskRow(db, task, { check = false, scope = 'row', project = true } = {}) {
  const { icon: glyph, tone } = types[task.type];
  return row({
    title: safe(task.title), attrs: `data-task="${safe(task.id)}"`, caption: `${safe(taskKey(db, task))}${project ? ` · ${safe(projectOf(db, task.project)?.name || '')}` : ''}`,
    lead: emblem(glyph, { size: 'sm', tone }),
    before: check ? checkControl(`Mark ${task.title} ${task.status === 'done' ? 'open' : 'complete'}`, task.status === 'done', `data-action="status" data-id="${safe(task.id)}"`) : '',
    trail: `${task.repeat ? `${icon('refresh', 14)}<span class="sr-only">Repeats ${repeatLabel(task).toLowerCase()}</span>` : ''}${task.priority === 'high' ? `${icon('flag', 14)}<span class="sr-only">High priority</span>` : ''}${isLate(task) ? chip('Late', { tone: 'peach' }) : chip(stageLabel(task))}<span class="text">${time(task)}</span>`,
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

export function projectCard(db, project, { base, href }) {
  const { tasks, completed, percent } = projectStats(db, project.id);
  return card({
    title: safe(project.name), surface: 'tone', size: 'lg', tone: project.tone, glyph: 'spark', overline: `${safe(project.key)} · ${completed} of ${plural(tasks.length, 'task')} done`,
    caption: contents(db, project.id), media: project.art ? `<img class="card-media" src="${base}assets/project-${project.art}.webp" width="560" height="500" alt="">` : '',
    footer: `<span class="progress" role="img" aria-label="Progress: ${percent}%"><i style="--value:${percent}%"></i><small>${percent}%</small></span>`,
    href: href(project.id), open: `data-route="project" data-record="${safe(project.id)}"`, attrs: `id="project-${safe(project.id)}" ${context('project', project.id)}`, controls: more('project', project.id, project.name),
  });
}

// Something from an added calendar. It can be read and turned into a task, not changed.
export const eventTime = event => event.time ? friendlyTime(event.time) : 'All day';
export const eventCard = (event, { style, height }) => card({ title: roomy(height) ? safe(event.title) : shortTitle(event.title, eventTime(event)), size: 'xs', className: `event event-outside ${roomy(height) ? '' : 'event-short'}`, overline: roomy(height) ? eventTime(event) : '', caption: height >= 72 ? safe(event.place || event.calendar) : '', style, open: `data-event="${safe(event.id)}"`, attrs: `id="outside-${safe(event.id)}"` });
export const eventRow = (event, { showDate = false } = {}) => row({ title: safe(event.title), caption: `${showDate ? `${friendlyDate(event.date)} · ` : ''}${eventTime(event)} · ${safe(event.calendar)}`, lead: icon('calendar', 16), attrs: `data-event="${safe(event.id)}"`, context: `id="outside-row-${safe(event.id)}"` });

export const fileGlyph = file => ({ folder: 'folder', link: 'globe' })[file.kind] || 'file';
export const fileFacts = file => file.kind === 'link' ? file.url : [file.kind === 'folder' ? 'Folder' : formatSize(file.size), file.modified ? friendlyDate(file.modified.slice(0, 10), dateFormat) : ''].filter(Boolean).join(' · ');

// One entry point for anything that can be connected: used by panels, search, the board, and the map.
export function anyRow(db, { table, item }, { pathFor, scope = 'link', trail = '' }) {
  if (table === 'tasks') return taskRow(db, item, { scope, project: false });
  const glyph = table === 'notes' ? 'doc' : fileGlyph(item);
  const target = table === 'notes' ? { href: `${pathFor('notes')}?id=${encodeURIComponent(item.id)}`, attrs: `data-route="notes" data-record="${safe(item.id)}"` } : { attrs: `data-file="${safe(item.id)}"` };
  return row({ title: safe(item.title || item.name || 'Untitled'), caption: table === 'notes' ? 'Note' : safe(fileFacts(item)), lead: emblem(glyph, { size: 'sm', tone: table === 'files' ? 'sky' : '' }), context: `id="${scope}-${safe(item.id)}" ${context(table === 'notes' ? 'note' : 'file', item.id)}`, trail, ...target });
}
