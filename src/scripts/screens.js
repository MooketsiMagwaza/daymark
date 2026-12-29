// Every screen except the landing page, board, map, and timeline. Each one arranges components; none defines its own.
import { addDays, colorModes, dateFormat, defaults, friendlyDate, friendlyTime, icon, localDate, minutes, palettes, plural, safe, sorted, today, types } from './core.js';
import { find, activeProjects, activeTasks, connections, eventsOn, initialsOf, meIn, needsSomeone, nextFor, projectOf } from './data/workspace.js';
import { anyRow, contents, face, fileFacts, fileGlyph, more, nextUp, projectCard, projectDot, planCard, projectStats, slip, startFirst, tagList, taskCard, taskRow } from './records.js';
import { renderFirstSteps, showsFirstSteps } from './help.js';
import { renderBoard } from './board.js';
import { createLibrary } from './library.js';
import { noPages, pageRow, renderPages } from './pages.js';
import { renderMindmaps } from './mindmap.js';
import { renderMap } from './map.js';
import { renderTimeline } from './timeline.js';
import { formatDuration, formatSize } from './parse.js';
import { formatted, plain } from './markdown.js';
import { dayGroup, avatar, banner, button, card, chip, empty, emblem, faces, field, figure, iconButton, input, pageHeader, panel, ring, row, sectionHeader, segments, select, shares, textLink, toggle, toolbar, toolDock } from './ui.js';

const longDay = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });
const clock = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });
const localDay = at => { const date = new Date(at); return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-'); };

const partOfDay = () => { const hour = new Date().getHours(); return hour < 5 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'; };
// Where a task stands against the clock.
function nowLabel(task) {
  if (task.stage === 'progress') return 'In progress';
  if (task.date !== today) return `${friendlyDate(task.date)}, ${friendlyTime(task.time)}`;
  const now = new Date();
  const wait = minutes(task.time) - now.getHours() * 60 - now.getMinutes();
  return wait > 90 ? `Today at ${friendlyTime(task.time)}` : wait > 0 ? `Starts in ${plural(wait, 'minute')}` : wait > -task.duration ? 'Now' : `Was planned for ${friendlyTime(task.time)}`;
}

export function createScreens(state, { pathFor, projectHref, base }) {
  const primary = (label, action, attrs = '') => button(label, { variant: 'primary', glyph: 'plus', attrs: `data-action="${action}" ${attrs}` });
  // An empty screen repeats the header's button, but quietly: the header holds the main one.
  const adding = (label, action, attrs = '') => button(label, { glyph: 'plus', attrs: `data-action="${action}" ${attrs}` });
  // Tasks and notes need a project, so without one the header offers that instead.
  const mainAction = (label, action) => activeProjects(state.db).length ? primary(label, action) : primary('New project', 'new-project');
  const routeAttrs = (route, id) => `data-route="${route}"${id ? ` data-record="${safe(id)}"` : ''}`;
  const split = (label, rows, main, { mainClass = '', mainId = '', bare = false } = {}) => `<div class="split"><aside class="split-list" aria-label="${label}">${bare ? rows : `<div class="list list-plain">${rows}</div>`}</aside><section class="split-main ${mainClass}" ${mainId ? `id="${mainId}"` : ''}>${main}</section></div>`;
  // A screen is as tall as the window: its head stays, and the list under it scrolls.
  const scroller = body => `<div class="screen-scroll">${body}</div>`;
  const savedText = () => state.team ? 'Saved for everyone' : state.desktop ? 'Saved as a Markdown file' : 'Saved in this browser';

  // Today: one thing to do now, the rest of the day under it, and the days after it beside.
  function dashboard() {
    const { db } = state;
    const isWeek = state.period === 'week';
    const all = activeTasks(db);
    const active = activeProjects(db);
    const days = Array.from({ length: isWeek ? 7 : 1 }, (_, index) => addDays(today, index));
    const range = sorted(all.filter(task => days.includes(task.date)));
    const done = range.filter(task => task.status === 'done').length;
    const name = db.settings.name === defaults.name ? '' : `, ${safe(db.settings.name.split(/\s+/)[0])}`;
    const head = (extra = '', counts = '') => `<header class="page-header overview-header"><div><h1 class="greeting" tabindex="-1">${partOfDay()}${name}</h1><div class="overview-counts"><span>${friendlyDate(today, longDay)}</span>${counts}</div></div>${extra}</header>`;
    if (!active.length) return `${head()}<div class="overview-start"><section aria-label="First steps">${db.projects.length ? card({ title: 'No open projects', surface: 'panel', size: 'md', heading: 'h2', html: `<p>Everything you made is finished or archived. It is all still there.</p><div class="actions">${primary('New project', 'new-project')}${button('See finished projects', { href: pathFor('projects'), attrs: 'data-route="projects"' })}</div>` }) : renderFirstSteps(db)}</section>
        <section aria-label="Ways to look around">${state.desktop ? '' : card({ title: 'See it filled in', note: 'Load three sample projects and take the tour. You can undo it.', surface: 'tone', tone: 'lilac', size: 'md', heading: 'h2', badge: 'spark', open: 'data-action="sample-tour"' })}
          ${card({ title: 'How a project goes', note: 'From the first idea to finished, in seven short steps.', surface: 'tone', tone: 'sky', size: 'md', heading: 'h2', badge: 'map', href: pathFor('help'), open: 'data-route="help"' })}</section></div>`;

    const starting = showsFirstSteps(db);
    const next = nextFor(db, days);
    const loose = all.filter(task => !task.date && task.status === 'open');
    const stuck = needsSomeone(db);

    // What to do now, and the two after it. The rest of the day is one click away in the calendar.
    const others = (next ? range.filter(task => task !== next) : range).sort((left, right) => Number(left.status === 'done') - Number(right.status === 'done') || (left.date + left.time).localeCompare(right.date + right.time));
    const shown = others.slice(0, next ? 2 : 4);
    const hidden = others.length - shown.length;
    const canvas = next || shown.length ? `<div class="flow">${next ? nextUp(db, next, { note: nowLabel(next), base }) : ''}${shown.length ? `<div class="flow-rest">${shown.map(task => planCard(db, task, { showDate: isWeek })).join('')}</div>` : ''}</div>`
      : `<div class="flow-empty">${empty('Nothing planned', loose.length ? 'Give a day to something you already have, or add a new task.' : 'Add something you want to get done, and give it a day.', `${adding('New task', 'new')}${loose.length ? button(`Choose from ${loose.length} without a date`, { attrs: 'data-metric="loose"' }) : ''}`, 'calendar')}</div>`;
    const seen = new Set([next, ...others]);
    const coming = [...sorted(all.filter(task => task.status === 'open' && task.date >= today && !seen.has(task))).map(task => ({ task, at: `${task.date} ${task.time}` })), ...eventsOn(db, Array.from({ length: 7 }, (_, index) => addDays(today, index))).map(event => ({ event, at: `${event.date} ${event.time || '00:00'}` }))].sort((left, right) => left.at.localeCompare(right.at)).slice(0, 12);
    const comingDays = [...new Set(coming.map(item => (item.task || item.event).date))];

    const count = (number, label, metric) => button(`${number} ${label}`, { variant: 'ghost', size: 'sm', attrs: `data-metric="${metric}"` });
    return `<div class="overview"><section class="overview-canvas" aria-label="${isWeek ? 'The next 7 days' : 'Today'}">
        ${head(segments([['today', 'Today'], ['week', 'Next 7 days']], state.period, 'period', 'Days shown'), `${count(range.length, 'planned', 'planned')}${count(done, 'done', 'done')}${stuck.length ? count(stuck.length, 'to sort out', 'sort') : ''}`)}
        ${starting ? `<div class="overview-steps">${renderFirstSteps(db)}</div>` : ''}
        ${canvas}${hidden ? `<p class="flow-more">${textLink(`${hidden} more in the calendar`, pathFor('timeline'), 'data-route="timeline"')}</p>` : ''}</section>
      <aside class="agenda" aria-labelledby="agenda-title">${sectionHeader('Coming up', iconButton('Open the calendar', 'upRight', { attrs: `data-action="open-day" data-value="${today}"` }), { id: 'agenda-title' })}
        <div class="agenda-list">${comingDays.map(day => `<h3><span class="sr-only">${friendlyDate(day, longDay)}</span><strong aria-hidden="true">${Number(day.slice(-2))}</strong><span aria-hidden="true">${day === today ? 'Later today' : day === addDays(today, 1) ? 'Tomorrow' : friendlyDate(day, weekday)}</span></h3>${coming.filter(item => (item.task || item.event).date === day).map(item => slip(db, item)).join('')}`).join('') || '<p class="quiet">Nothing else planned.</p>'}</div></aside></div>`;
  }

  // Who is here, what each is doing, and where the hours go.
  function team() {
    const { db } = state;
    const all = activeTasks(db);
    const doing = person => { const own = sorted(all.filter(task => task.status === 'open' && task.people.includes(person.id) && task.date)); return own.find(task => task.stage === 'progress') || own.find(task => task.date >= today) || own[0]; };
    const soon = all.filter(task => task.date >= today && task.date <= addDays(today, 6));
    const hours = soon.reduce((sum, task) => sum + task.duration, 0);
    const mix = Object.values(types).map(kind => ({ ...kind, sum: soon.filter(task => types[task.type] === kind).reduce((sum, task) => sum + task.duration, 0) })).filter(kind => kind.sum).sort((left, right) => right.sum - left.sum).slice(0, 5);
    const history = Array.from({ length: 7 }, (_, index) => ({ date: addDays(today, index - 6), count: all.filter(task => task.doneOn === addDays(today, index - 6)).length }));
    const finished = history.reduce((sum, day) => sum + day.count, 0);
    const most = Math.max(1, ...history.map(day => day.count));
    const here = new Map((state.team?.here || []).map(({ id, place }) => [id, place]));
    const person = entry => {
      const task = doing(entry);
      const open = all.filter(item => item.status === 'open' && item.people.includes(entry.id));
      const after = sorted(open.filter(item => item !== task && item.date >= today)).slice(0, 3);
      const time = soon.filter(item => item.people.includes(entry.id) && item.status === 'open').reduce((sum, item) => sum + item.duration, 0);
      return card({ lean: true, title: `${safe(entry.name)}${here.has(entry.id) || meIn(db) === entry ? ` <small>${here.has(entry.id) ? 'Here now' : 'You'}</small>` : ''}`, size: 'md', surface: 'tone', tone: entry.tone, heading: 'h2', className: 'person-card', attrs: `id="who-${safe(entry.id)}"`, lead: avatar(initialsOf(entry.name), { size: 'xl', tone: entry.tone }),
        note: task ? `${task.stage === 'progress' ? 'Now: ' : 'Next: '}${safe(task.title)}` : 'Nothing planned', html: after.length ? `<ul class="person-next">${after.map(item => `<li><span>${safe(item.title)}</span><time datetime="${safe(item.date)}">${friendlyDate(item.date, dateFormat)}</time></li>`).join('')}</ul>` : '', open: task ? `data-task="${safe(task.id)}"` : '', footer: `<span class="time-pill">${icon('task', 16)}${plural(open.length, 'open task')}</span><small>${time ? `${formatDuration(time)} this week` : 'Free this week'}</small>` });
    };
    return `${pageHeader('People', { caption: 'What everyone is on, and where the week goes.', actions: state.team ? button('Manage the team', { attrs: 'data-route="settings"' }) : button('Add person', { variant: 'primary', glyph: 'plus', attrs: 'data-action="person-add"' }) })}
      <div class="crew-screen">${db.people.length ? `<section class="crew" aria-label="People">${db.people.map(person).join('')}</section>` : empty('Nobody here yet', 'Add the people you work with, so their faces are on the tasks they do.', adding('Add person', 'person-add'), 'people')}
        <section class="crew-week" aria-label="This week">
          ${card({ title: `<span class="sr-only">Planned in the next 7 days: </span>${formatDuration(hours) || '0h'}`, size: 'md', heading: 'h2', className: 'bento-hours', overline: 'Planned in the next 7 days', html: mix.length ? shares(mix.map(kind => ({ label: kind.label, value: formatDuration(kind.sum), share: kind.sum, tone: kind.tone }))) : '<p class="quiet">Nothing planned yet.</p>' })}
          ${card({ title: `${finished}<small> finished</small>`, size: 'md', heading: 'h2', className: 'bento-done', overline: 'Last 7 days', open: 'data-metric="finished"', html: `<span class="columns" aria-hidden="true">${history.map(day => `<span ${day.date === today ? 'data-now' : ''}><i style="--bar:${Math.max(8, day.count * 100 / most)}%"></i><small>${friendlyDate(day.date, weekday).slice(0, 1)}</small></span>`).join('')}</span>` })}
        </section></div>`;
  }

  function projects() {
    const { db } = state;
    const active = activeProjects(db);
    const archived = db.projects.filter(project => project.archived && !project.finishedOn);
    const finished = db.projects.filter(project => project.archived && project.finishedOn).sort((left, right) => right.finishedOn.localeCompare(left.finishedOn));
    const shelf = (title, list, caption) => list.length ? `<section class="after">${sectionHeader(title)}<div class="list">${list.map(project => row({ title: safe(project.name), caption: caption(project), lead: projectDot(project), href: projectHref(project.id), attrs: routeAttrs('project', project.id), context: `id="archived-${safe(project.id)}" data-context="project" data-id="${safe(project.id)}"`, after: more('project', project.id, project.name) })).join('')}</div></section>` : '';
    return `${pageHeader('Projects', { caption: 'Each one holds its files, pages, canvases, and plan.', actions: primary('New project', 'new-project') })}
      ${scroller(`${active.length ? `<div class="project-deck">${active.map(project => projectCard(db, project, { base, href: projectHref })).join('')}</div>` : (db.projects.length ? empty('No open projects', 'The ones you closed are below.', adding('New project', 'new-project'), 'folder') : empty('No projects yet', 'A project keeps the files, notes, and plan for one thing you are making.', adding('New project', 'new-project'), 'folder', { steps: ['Name the thing you want to make.', 'Link the files you already have.', 'Plan the first task.'], topic: 'project' }))}
      ${shelf('Finished', finished, project => `Finished ${friendlyDate(project.finishedOn, dateFormat)} · ${contents(db, project.id)}`)}
      ${shelf('Archived', archived, project => contents(db, project.id))}`)}`;
  }

  const { shelf, library } = createLibrary(state, { pathFor, projectHref, base });

  /* ---------- One project ---------- */

  const openFirst = list => sorted(list).sort((left, right) => Number(left.status === 'done') - Number(right.status === 'done'));
  const byStatus = task => state.filter === 'all' || task.status === state.filter;

  function taskCollection(tasks, { project = true, create }) {
    if (!tasks.length && project && !activeProjects(state.db).length) return startFirst('Tasks', 'task');
    if (!tasks.length && (state.filter !== 'all' || (project && state.project))) {
      const [title, copy] = { open: ['Nothing open', 'Every task here is done.'], done: ['Nothing finished yet', 'Tick a task’s box and it appears here.'], all: ['No tasks in this project', 'Choose another project, or add one here.'] }[state.filter];
      return empty(title, copy, button('Show all tasks', { attrs: 'data-action="clear-filters"' }));
    }
    if (!tasks.length) return empty('No tasks yet', 'A task is a piece of work you can finish in one sitting.', create, 'task', { steps: ['Give it a title. A date is optional.', 'Give it a day when you know when.', 'Tick its box when it is done.'], topic: 'tasks' });
    return state.taskMode === 'list' ? `<section class="day-groups" aria-label="Tasks">${taskDays(tasks, project)}</section>` : `<section class="card-grid" aria-label="Tasks">${tasks.map(task => taskCard(state.db, task, 'board')).join('')}</section>`;
  }
  // The list reads like the calendar turned on its side: a large date, then what is on it. Work without a day comes after, and finished work last.
  function taskDays(tasks, project) {
    const groups = new Map();
    for (const task of tasks) { const key = task.status === 'done' ? 'done' : task.date || 'none'; groups.set(key, [...(groups.get(key) || []), task]); }
    const late = groups.delete('none') ? tasks.filter(task => task.status !== 'done' && !task.date) : [];
    if (late.length) { const done = groups.get('done'); groups.delete('done'); groups.set('none', late); if (done) groups.set('done', done); }
    return [...groups].map(([key, list]) => {
      const body = list.map(task => taskRow(state.db, task, { check: true, project, day: key === 'done' })).join('');
      if (key === 'done') return dayGroup({ figure: list.length, label: 'done', name: 'Done', body });
      if (key === 'none') return dayGroup({ figure: list.length, label: 'no day', name: 'No date', body });
      return dayHead(key, body);
    }).join('');
  }
  const dayHead = (date, body, attrs = '') => dayGroup({ figure: Number(date.slice(-2)), label: date === today ? 'Today' : friendlyDate(date, weekday), name: date === today ? 'Today' : friendlyDate(date, longDay), now: date === today, body, attrs });
  const taskTools = extra => toolbar(`${segments([['all', 'All'], ['open', 'Open'], ['done', 'Done']], state.filter, 'filter', 'Task status')}${extra}`, segments([['list', 'List'], ['cards', 'Cards']], state.taskMode, 'task-mode', 'Task layout'));


  function logEntries(entries, { project = true } = {}) {
    const days = new Map();
    for (const entry of [...entries].sort((left, right) => right.at.localeCompare(left.at))) { const day = localDay(entry.at); days.set(day, [...(days.get(day) || []), entry]); }
    return [...days].map(([day, list]) => dayHead(day, `${list.map(entry => `<article class="log-entry" id="entry-${safe(entry.id)}" data-kind="${entry.kind}" ${entry.kind === 'note' ? `data-context="entry" data-id="${safe(entry.id)}"` : ''}>${entry.kind === 'note' ? emblem('log', { size: 'sm' }) : `<span class="log-mark">${icon('check', 14)}</span>`}
        <div><p>${safe(entry.text)}</p><small>${clock.format(new Date(entry.at))}${project ? ` · ${safe(projectOf(state.db, entry.project)?.name || '')}` : ''}${find(state.db, 'people', entry.by) ? ` · ${safe(find(state.db, 'people', entry.by).name)}` : ''}</small></div>${entry.kind === 'note' ? more('entry', entry.id, 'log entry') : ''}</article>`).join('')}`, `id="log-${day}"`)).join('');
  }
  function logView(entries, options, target) {
    const { db } = state;
    const shown = entries.filter(entry => state.logKind === 'all' || entry.kind === state.logKind);
    const draftKey = `log-form:${target || ''}`;
    const draft = state.drafts[draftKey] || {};
    return `<form id="log-form" class="composer" data-id="${safe(target || '')}"><textarea class="input" id="log-text-${safe(target || 'all')}" name="text" rows="1" maxlength="2000" aria-label="Write in the log" placeholder="What happened? What did you decide?">${safe(draft.text || '')}</textarea>
        ${target ? '' : `<label><span class="sr-only">Project</span>${select('project', activeProjects(db).map(project => [project.id, project.name]), draft.project || state.project, { id: 'log-project' })}</label>`}${button('Add', { variant: 'primary', type: 'submit' })}</form>
      ${toolbar(segments([['all', 'All'], ['note', 'Your entries'], ['change', 'Changes']], state.logKind, 'log-kind', 'Log entries'))}
      ${shown.length ? `<div class="day-groups">${logEntries(shown, options)}</div>` : empty(...{ note: ['No entries of yours yet', 'Write one above: what you did, or what you decided and why.'], change: ['No changes yet', 'Finished tasks and added files appear here by themselves.'], all: ['Nothing here yet', 'Write one sentence above when something happens. Finished tasks appear by themselves.'] }[state.logKind], '', 'log', { topic: 'log' })}`;
  }

  function project() {
    const { db, view } = state;
    const item = projectOf(db, state.projectId);
    if (!item) return empty('This project isn’t here', 'It may have been deleted, or the link is from another workspace.', button('All projects', { variant: 'primary', href: pathFor('projects'), attrs: 'data-route="projects"' }), 'folder');
    const { percent, completed, tasks } = projectStats(db, item.id);
    const actions = { tasks: primary('New task', 'new', `data-project="${safe(item.id)}"`), files: button('New', { variant: 'primary', glyph: 'plus', attrs: 'data-popover="add-doc" aria-haspopup="menu" aria-expanded="false"' }), board: button('Open in calendar', { glyph: 'calendar', attrs: `data-action="project-timeline" data-id="${safe(item.id)}"` }), mindmap: primary('New mind map', 'new-mindmap'), notes: primary('New page', 'new-note'), log: '' };
    const notes = db.notes.filter(note => note.project === item.id);
    const status = item.finishedOn ? banner(`Finished ${friendlyDate(item.finishedOn, dateFormat)}. Everything is still here.`, '', { glyph: 'flag', tone: item.tone })
      : item.archived ? banner('Archived. It is out of your lists, and nothing was removed.', '', { glyph: 'archive' })
        : tasks.length && completed === tasks.length ? banner('Every task is done. Is the project finished?', button('Finish project', { size: 'sm', attrs: `data-action="finish-project" data-id="${safe(item.id)}"` }), { glyph: 'flag', tone: item.tone }) : '';
    const views = {
      tasks: () => `${tasks.length ? taskTools('') : ''}${taskCollection(openFirst(tasks.filter(byStatus)), { project: false, create: adding('New task', 'new', `data-project="${safe(item.id)}"`) })}`,
      files: () => shelf(item),
      board: () => renderBoard(db, item, state),
      mindmap: () => renderMindmaps(db, item, state),
      notes: () => notes.length ? `<div class="list">${notes.map(note => pageRow(db, note, { pathFor, words: true })).join('')}</div>` : noPages(),
      log: () => logView(db.log.filter(entry => entry.project === item.id), { project: false }, item.id),
    };
    const crew = db.people.filter(person => tasks.some(task => task.people.includes(person.id)));
    const left = item.target && Math.round((Date.parse(item.target) - Date.parse(today)) / 864e5);
    const due = !item.target ? '' : item.archived ? friendlyDate(item.target, dateFormat) : left < 0 ? `${plural(-left, 'day')} late` : left ? plural(left, 'day') : 'Today';
    return `<header class="page-header project-header ${item.tone}">${ring(percent, `${percent}%`, { size: 'lg', label: 'Done' })}<div><h1 tabindex="-1">${safe(item.name)}</h1><p>${safe(item.summary || 'No summary yet.')}</p></div>
        <dl class="project-facts"><div><dt>Tasks done</dt><dd>${tasks.length ? `${completed} of ${tasks.length}` : 'None yet'}</dd></div>${due ? `<div><dt>${left < 0 && !item.archived ? 'Due' : 'Due in'}</dt><dd>${due}</dd></div>` : ''}${crew.length ? `<div><dt>People</dt><dd>${faces(crew.map(face), { size: 'md' })}</dd></div>` : ''}</dl>
        ${item.art ? `<img class="project-object" src="${base}assets/project-${item.art}.webp" width="560" height="500" alt="">` : ''}
        <div class="page-actions">${item.archived ? button(item.finishedOn ? 'Reopen' : 'Restore', { attrs: `data-action="archive-project" data-id="${safe(item.id)}"` }) : actions[view]}${more('project', item.id, item.name, { size: 'md' })}</div></header>
      <div class="project-bar">${segments([['tasks', 'Tasks'], ['files', 'Files'], ['board', 'Board'], ['mindmap', 'Mind map'], ['notes', 'Pages'], ['log', 'Log']], view, 'project-view', 'Project sections')}</div>
      ${status}${['board', 'mindmap', 'files'].includes(view) ? views[view]() : scroller(views[view]())}`;
  }

  /* ---------- Across projects ---------- */

  function tasks() {
    const { db } = state;
    const list = openFirst(activeTasks(db).filter(task => (!state.project || task.project === state.project) && byStatus(task)));
    return `${pageHeader('Tasks', { caption: plural(list.length, 'task') })}
      ${!activeTasks(db).length ? '' : taskTools(`<label><span class="sr-only">Project</span>${select('project', [['', 'All projects'], ...activeProjects(db).map(item => [item.id, item.name])], state.project, { id: 'project-filter', attrs: 'data-change="project"' })}</label>`)}
      ${scroller(taskCollection(list, { create: adding('New task', 'new') }))}`;
  }

  const log = () => `${pageHeader('Log', { caption: 'What you wrote, and what you finished.', ...(activeProjects(state.db).length ? {} : { actions: primary('New project', 'new-project') }) })}${scroller(activeProjects(state.db).length ? logView(state.db.log, {}, '') : startFirst('Log entries', 'log'))}`;

  // Without a team server these are only faces. With one, each account has a role.
  function people() {
    const { db, team } = state;
    const open = person => plural(activeTasks(db).filter(task => task.status === 'open' && task.people.includes(person.id)).length, 'open task');
    const roles = [['owner', 'Owner'], ['member', 'Member'], ['viewer', 'Viewer']];
    const owner = team?.user.role === 'owner';
    const here = new Set((team?.here || []).map(({ id }) => id));
    const line = person => {
      const member = team?.members.find(({ id }) => id === person.id);
      const label = member && roles.find(([key]) => key === member.role)[1];
      const caption = [member?.id === team?.user.id && member ? 'You' : '', here.has(person.id) && member?.id !== team.user.id ? 'Here now' : '', owner && team.emails[person.id] ? safe(team.emails[person.id]) : '', open(person), team && !member ? 'No account' : ''].filter(Boolean).join(' · ');
      const after = member ? owner ? `${select('role', roles, member.role, { id: `role-${safe(person.id)}`, attrs: `data-change="role" data-id="${safe(person.id)}" aria-label="Role of ${safe(person.name)}"` })}${more('member', person.id, person.name)}` : chip(label) : iconButton(`Remove ${person.name}`, 'close', { size: 'sm', attrs: `data-action="person-remove" data-id="${safe(person.id)}"` });
      return row({ title: safe(person.name), caption, lead: avatar(initialsOf(person.name), { tone: person.tone }), context: `id="person-${safe(person.id)}"`, after });
    };
    const list = db.people.length ? `<div class="list list-plain">${db.people.map(line).join('')}</div>` : '';
    if (!team) return panel('People', `${list}${setting('Add someone', 'So their face is on the tasks they do.', button('Add person', { attrs: 'data-action="person-add"' }))}`);
    const invites = team.invites.map(invite => setting(`${roles.find(([key]) => key === invite.role)[1]} link`, `Not used yet. Works until ${friendlyDate(localDate(new Date(invite.expires)), dateFormat)}.`, button('Cancel link', { attrs: `data-action="invite-cancel" data-id="${safe(invite.id)}"` }))).join('');
    return panel(safe(team.name), `${list}${owner ? `${setting('Invite someone', 'Makes a link that works once, for a week. Send it yourself: Daymark sends no email.', button('Invite', { variant: 'primary', glyph: 'plus', attrs: 'data-action="invite"' }))}${invites}` : ''}`);
  }
  const setting = (label, caption, control) => `<div class="setting"><span><strong>${label}</strong><small>${caption}</small></span>${control}</div>`;

  function settings() {
    const { settings: preferences } = state.db;
    const { calendars } = state.db;
    const calendarRows = calendars.map(calendar => row({ title: safe(calendar.name), caption: `${plural(calendar.events.length, 'event')} · ${calendar.hidden ? 'Hidden' : calendar.url ? `Updated ${friendlyDate(calendar.updated ? localDate(new Date(calendar.updated)) : today, dateFormat)}` : `Read ${friendlyDate(calendar.updated ? localDate(new Date(calendar.updated)) : today, dateFormat)}`}`, lead: icon('calendar', 16), context: `id="calendar-${safe(calendar.id)}" data-context="calendar" data-id="${safe(calendar.id)}"`, after: more('calendar', calendar.id, calendar.name) })).join('');
    return `${pageHeader('Settings', { caption: 'Saved as you change them.' })}<div class="screen-scroll"><div class="settings">
      ${panel('You', `<form id="profile-form">${field('Name', input('name', { value: state.drafts['profile-form:']?.name ?? preferences.name, attrs: 'maxlength="42" autocomplete="name"' }), { name: 'name' })}${button('Save', { type: 'submit' })}</form>`)}
      ${state.team ? people() : ''}
      ${panel('Appearance', `${setting('Color mode', 'System follows your device.', segments(colorModes, preferences.theme, 'theme', 'Color mode'))}
        ${setting('Accent', 'Used for the main action and selection.', segments(palettes, preferences.palette, 'palette', 'Accent'))}
        ${toggle('motion', 'Motion', 'Your device’s reduced-motion setting always wins.', preferences.motion)}
        ${toggle('artwork', 'Artwork', 'The landscape, and objects on projects.', preferences.artwork)}
        ${toggle('pointer', 'Daymark pointer', 'A drop in place of the arrow, with a ring that follows it.', preferences.pointer)}
        ${toggle('compact', 'Compact lists', 'Show more rows in the same space.', preferences.compact)}
        ${toggle('letters', 'Single-letter shortcuts', 'C, G, and ? without Ctrl. Turn this off if you use a screen reader or dictation.', preferences.letters)}`)}
      ${state.team ? '' : people()}
      ${panel('Calendars', `${calendars.length ? `<div class="list list-plain">${calendarRows}</div>` : ''}${setting('Add a calendar file', 'An .ics file from Google Calendar, Outlook, or Apple Calendar. Daymark shows its events and never changes them.', button('Choose file', { attrs: 'data-action="calendar-file"' }))}
        ${state.desktop ? setting('Follow a calendar address', 'Read again a few times a day. Daymark contacts only that address.', button('Add address', { attrs: 'data-action="calendar-address"' })) : ''}`)}
      ${state.desktop && !state.desktop.root ? panel('Your files', setting('You are looking at the sample', 'Nothing here is saved. Choose a folder to start your own.', button('Choose folder', { variant: 'primary', attrs: 'data-action="choose-root"' }))) : state.desktop ? panel('Your files', `${setting('Daymark folder', `<span class="path">${safe(state.desktop.root)}</span>`, button('Open folder', { attrs: 'data-action="open-root"' }))}
        ${setting('Use a different folder', 'Nothing is moved. Daymark reads the folder you choose.', button('Choose folder', { attrs: 'data-action="choose-root"' }))}
        ${setting('Bring in work from the demo', 'Adds the projects from an exported copy to this folder.', button('Choose copy', { attrs: 'data-action="merge"' }))}`)
        : state.team ? `${panel('Your account', `${setting('Signed in', safe(state.team.user.email), button('Sign out', { attrs: 'data-action="sign-out"' }))}${setting('Password', 'Changing it signs you out everywhere else.', button('Change password', { attrs: 'data-action="password"' }))}`)}
        ${panel('The team’s work', `${state.team.storage?.all ? setting('Files', `${formatSize(state.team.storage.used) || 'Nothing'} of ${formatSize(state.team.storage.all)} used. One file can be up to ${formatSize(state.team.storage.each)}.`, '') : ''}${setting('Save a copy', 'Everything written here, in one file. Files people added stay on the server.', button('Export', { attrs: 'data-action="export"' }))}${state.team.user.role === 'viewer' ? '' : `${setting('Bring in a copy', 'Adds the projects from an exported file. What is here stays.', button('Choose copy', { attrs: 'data-action="merge"' }))}${setting('Add the sample', 'Three projects with a week of work. You can undo it.', button('Add sample', { attrs: 'data-action="add-sample"' }))}`}`)}`
        : panel('This demo', `${state.served ? setting('Work with your team', 'Leaves the demo. What you did here stays in this browser.', button('Sign in', { variant: 'primary', attrs: 'data-action="leave-demo"' })) : ''}${setting('Save a copy', 'Everything you wrote, in one file. Files you added stay in this browser.', button('Export', { attrs: 'data-action="export"' }))}
        ${setting('Open a copy', 'Replaces what is here. You can undo it.', button('Import', { attrs: 'data-action="import"' }))}
        ${setting('Start empty', 'Removes the sample projects. You can undo it.', button('Clear everything', { variant: 'danger', attrs: 'data-action="clear-workspace"' }))}
        ${setting('Reset the sample', 'Brings back the original projects. You can undo it.', button('Reset demo', { variant: 'danger', attrs: 'data-action="reset-demo"' }))}`)}
      ${panel('Help', `${setting('Guide and questions', 'How everything works, from start to finish.', button('Open Help', { href: pathFor('help'), attrs: 'data-route="help"' }))}
        ${toggle('guide', 'First steps on Today', 'Shown until each one is done.', preferences.guide)}
        ${setting('Keyboard shortcuts', 'See every shortcut.', button('View shortcuts', { attrs: 'data-action="shortcuts"' }))}`)}
    </div></div>`;
  }

  // The front door of a team server: set it up, join, sign in, or choose a new password.
  function signin() {
    const { mode = 'sign-in', team, code = '', email = '', problem = '', role } = state.door || {};
    const text = (label, name, options = {}) => field(label, input(name, { ...options, attrs: `required ${options.attrs || ''}` }), { name, help: options.help });
    const mail = () => text('Email', 'email', { type: 'email', value: email, attrs: `autocomplete="username" maxlength="200" ${mode === 'reset' ? 'readonly' : ''}` });
    const fresh = () => text(mode === 'reset' ? 'New password' : 'Password', 'password', { type: 'password', help: 'At least 10 characters.', attrs: 'autocomplete="new-password" maxlength="200"' });
    const name = () => text('Your name', 'name', { attrs: 'autocomplete="name" maxlength="42"' });
    const [title, note, fields, action] = {
      'sign-in': [team ? `Welcome back to ${safe(team)}.` : 'Welcome back.', 'Everything is where your team left it.', () => mail() + text('Password', 'password', { type: 'password', attrs: 'autocomplete="current-password" maxlength="200"' }), 'Sign in'],
      setup: ['Give your team a home.', 'Nobody owns this server yet. The setup code was shown when it started.', () => text('Setup code', 'code', { value: code, attrs: 'autocomplete="off" spellcheck="false"' }) + text('Team name', 'team', { attrs: 'maxlength="42" autocomplete="organization"' }) + name() + mail() + fresh(), 'Create the team'],
      join: [`Join ${safe(team)}.`, role === 'viewer' ? 'You can look at everything, and an owner can give you more.' : 'Your name and face go on the tasks you do.', () => name() + mail() + fresh(), 'Join the team'],
      reset: ['Choose a new password.', 'You will be signed out everywhere else.', () => mail() + fresh(), 'Save and sign in'],
    }[mode];
    return `<div class="door"><div class="door-words"><img src="${base}assets/mark.svg" width="56" height="56" alt=""><h1 class="greeting" tabindex="-1">${title}</h1><p>${note}</p></div>
      ${card({ title: action, surface: 'paper', size: 'md', heading: 'h2', html: `<form id="door-form" class="form" novalidate>${fields()}<p id="door-problem" class="door-problem peach" role="alert" ${problem ? '' : 'hidden'}>${safe(problem)}</p>${button(action, { variant: 'primary', type: 'submit' })}${mode === 'sign-in' ? '<small>Forgot it? An owner of your team can make you a new link.</small>' : ''}</form>` })}</div>`;
  }

  function welcome() {
    return `<div class="welcome-body"><img src="${base}assets/mark.svg" width="56" height="56" alt=""><h1 class="greeting" tabindex="-1">Choose a home for your projects.</h1>
      <p>Daymark keeps pages, canvases, and plans as ordinary files in one folder you pick. Files you link stay where they are.</p>
      <div class="card-stack">${card({ title: 'Choose a folder', note: 'An empty folder, or one Daymark has used before.', surface: 'paper', size: 'md', glyph: 'folder', open: 'data-action="choose-root"' })}
        ${card({ title: 'Look around first', note: 'Opens three sample projects. Nothing is saved, and you can choose a folder later in Settings.', surface: 'glass', size: 'md', glyph: 'spark', open: 'data-action="use-sample"' })}</div></div>`;
  }

  return { dashboard, people: team, projects, project, tasks, notes: () => renderPages(state, { pathFor, savedText }), library, log, settings, welcome, signin, map: () => renderMap(state.db, state), timeline: () => renderTimeline(state) };
}
