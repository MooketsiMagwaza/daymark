// How a record looks. A task has one definition here and four densities, so it reads the same on every screen.
import { dateFormat, friendlyDate, friendlyTime, projects, safe, scheduleLabel, types } from './data.js';
import { taskKey, taskStage } from './suite-data.js';
import { button, card, checkControl, chip, emblem, icon, iconButton, row } from './ui.js';
import { formatDuration } from './parse.js';

export const projectOf = name => projects.find(project => project.name === name);
const steps = task => {
  const list = task.checklist || [];
  return { total: list.length, done: list.filter(item => item.done).length };
};
const context = (kind, id) => `data-context="${kind}" data-id="${safe(id)}"`;
const more = (kind, record, name) => iconButton(`Actions for ${name}`, 'more', { size: 'sm', attrs: `data-popover="${kind}" data-id="${safe(record.id)}" aria-haspopup="menu" aria-expanded="false"` });
const time = task => `<time ${task.date ? `datetime="${safe(task.date)}T${safe(task.time)}"` : ''}>${scheduleLabel(task)}</time>`;

export function taskCard(task, density, extra = {}) {
  const { label, tone, icon: glyph } = types[task.type];
  const team = projectOf(task.project)?.team;
  const { total, done } = steps(task);
  const base = {
    title: safe(task.title), tone, glyph,
    attrs: `id="${density}-${safe(task.id)}" ${context('task', task.id)} ${task.status === 'done' ? 'data-done' : ''}`,
    open: `data-task="${safe(task.id)}"`,
  };
  const variants = {
    agenda: () => ({ surface: 'paper', size: 'md', tag: chip(label, { tone }), arrow: true,
      facts: [['Scheduled', extra.showDate ? time(task) : friendlyTime(task.time)], ['Project', safe(task.project)], ['Duration', formatDuration(task.duration)]] }),
    queue: () => ({ surface: 'tone', size: 'sm', overline: time(task), note: safe(task.description || ''),
      team, teamLabel: `${task.project} team`, caption: safe(task.project), controls: more('task', task, safe(task.title)),
      percent: total ? Math.round(done * 100 / total) : undefined,
      footer: task.type === 'meeting' ? button('Join demo room', { size: 'sm', variant: 'inverse', glyph: 'video', attrs: `data-action="join-meeting" data-id="${safe(task.id)}"` }) : '' }),
    board: () => ({ surface: 'tone', size: 'sm', overline: safe(taskKey(task)), team, teamLabel: `${task.project} team`, caption: safe(task.project),
      controls: more('task', task, safe(task.title)),
      footer: `<span>${time(task)}</span>${chip(taskStage(task))}` }),
    event: () => ({ surface: 'tone', size: 'xs', className: 'event', overline: friendlyTime(task.time), style: extra.style,
      team: extra.height >= 84 ? team : undefined, teamLabel: `${task.project} team`,
      caption: extra.height >= 84 ? (total ? `${done}/${total} steps` : safe(task.project)) : '',
      controls: `${iconButton(`Move ${task.title}`, 'grip', { size: 'sm', className: 'drag-handle', attrs: `data-drag="${safe(task.id)}" aria-describedby="timeline-keys"` })}${extra.height >= 40 ? more('task', task, safe(task.title)) : ''}` }),
  };
  return card({ ...base, ...variants[density]() });
}

export function taskRow(task, { check = false, scope = 'row' } = {}) {
  const { icon: glyph, tone } = types[task.type];
  return row({
    title: safe(task.title), attrs: `data-task="${safe(task.id)}"`,
    caption: `${safe(taskKey(task))} · ${safe(task.project)}`,
    lead: check ? '' : emblem(glyph, { size: 'sm', tone }),
    before: check ? checkControl(`Mark ${task.title} ${task.status === 'done' ? 'open' : 'complete'}`, task.status === 'done', `data-action="status" data-id="${safe(task.id)}"`) : '',
    trail: `${task.priority === 'high' ? icon('flag', 14) + '<span class="sr-only">High priority</span>' : ''}${chip(taskStage(task))}<span class="text">${time(task)}</span>`,
    context: `id="${scope}-${safe(task.id)}" ${context('task', task.id)}`,
  }).replace(/<\/div>$/, check ? `${more('task', task, safe(task.title))}</div>` : '</div>');
}

export const taskRows = (tasks, scope = 'record') => tasks.length ? `<div class="list">${tasks.map(task => taskRow(task, { scope })).join('')}</div>` : '<p>No issues match this view.</p>';

export function projectStats(state, name) {
  const tasks = state.tasks.filter(task => !task.archived && task.project === name);
  const completed = tasks.filter(task => task.status === 'done').length;
  return { tasks, completed, percent: tasks.length ? Math.round(completed * 100 / tasks.length) : 0 };
}

export function projectCard(state, project, base) {
  const { tasks, completed, percent } = projectStats(state, project.name);
  return card({
    title: safe(project.name), surface: 'tone', size: 'lg', tone: project.tone, glyph: 'spark', overline: `${project.key} · ${completed} of ${tasks.length} issues complete`,
    team: project.team, teamLabel: `${project.name} team`, caption: `Led by ${safe(project.owner)}`,
    media: `<img class="card-media" src="${base}assets/project-${project.art}.webp" width="560" height="500" alt="">`,
    footer: `<span class="progress" role="img" aria-label="Progress: ${percent}%"><i style="--value:${percent}%"></i><small>${percent}%</small></span>`,
    open: `data-project-detail="${safe(project.name)}"`, attrs: `id="project-${project.key}" ${context('project', project.name)}`,
  });
}

export function relatedLinks(item, pathFor) {
  return `<div class="links">${item.task ? button('Open linked issue', { size: 'sm', glyph: 'task', attrs: `data-task="${safe(item.task)}"` }) : ''}${item.note ?
    button('Open linked note', { size: 'sm', glyph: 'doc', href: `${pathFor('notes')}?id=${encodeURIComponent(item.note)}`, attrs: `data-route="notes" data-record="${safe(item.note)}"` }) : ''}</div>`;
}

export { dateFormat, friendlyDate };
