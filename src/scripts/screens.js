// Every screen except the landing page, board, map, and timeline. Each one arranges components; none defines its own.
import { addDays, colorModes, dateFormat, defaults, friendlyDate, friendlyTime, icon, localDate, minutes, palettes, plural, safe, skies, sorted, today, types } from './core.js';
import { find, activeProjects, activeTasks, connections, eventsOn, initialsOf, meIn, needsSomeone, nextFor, projectOf } from './data/workspace.js';
import { anyRow, contents, face, fileFacts, fileGlyph, more, nextUp, projectCard, projectDot, planCard, projectStats, slip, startFirst, tagList, taskCard, taskRow } from './records.js';
import { renderFirstSteps, showsFirstSteps } from './help.js';
import { renderBoard } from './board.js';
import { renderMindmaps } from './mindmap.js';
import { renderMap } from './map.js';
import { renderTimeline } from './timeline.js';
import { formatDuration } from './parse.js';
import { formatted, plain } from './markdown.js';
import { avatar, banner, button, card, chip, empty, emblem, faces, field, figure, iconButton, input, pageHeader, panel, ring, row, sectionHeader, segments, select, shares, textLink, toggle, toolbar, toolDock } from './ui.js';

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
  const savedText = () => state.team ? 'Saved for everyone' : state.desktop ? 'Saved as a Markdown file' : 'Saved in this browser';

  const quickTools = () => [
    { label: 'New task', glyph: 'task', tone: 'lilac', attrs: 'data-action="new"' },
    { label: 'New note', glyph: 'doc', tone: 'yellow', attrs: 'data-action="new-note"' },
    { label: 'Add a web link', glyph: 'globe', tone: 'sky', attrs: 'data-action="new-link"' },
    { label: 'New meeting', glyph: 'video', tone: 'peach', attrs: 'data-action="new" data-type="meeting"' },
    { label: 'New project', glyph: 'folder', tone: 'mint', attrs: 'data-action="new-project"' },
  ];

  // Today is a canvas with the day laid out on it, and the calendar beside it.
  function dashboard() {
    const { db } = state;
    const isWeek = state.period === 'week';
    const all = activeTasks(db);
    const active = activeProjects(db);
    const days = Array.from({ length: isWeek ? 7 : 1 }, (_, index) => addDays(today, index));
    const range = sorted(all.filter(task => days.includes(task.date)));
    const done = range.filter(task => task.status === 'done').length;
    const name = db.settings.name === defaults.name ? '' : `, ${safe(db.settings.name.split(/\s+/)[0])}`;
    const head = (extra = '') => `<header class="page-header overview-header"><div><h1 class="greeting" tabindex="-1">${partOfDay()}${name}</h1><p>${friendlyDate(today, longDay)}</p></div>${extra}</header>`;
    if (!active.length) return `${head()}<div class="overview-start"><section aria-label="First steps">${db.projects.length ? card({ title: 'No open projects', surface: 'panel', size: 'md', heading: 'h2', html: `<p>Everything you made is finished or archived. It is all still there.</p><div class="actions">${primary('New project', 'new-project')}${button('See finished projects', { href: pathFor('projects'), attrs: 'data-route="projects"' })}</div>` }) : renderFirstSteps(db)}</section>
        <section aria-label="Ways to look around">${state.desktop ? '' : card({ title: 'See it filled in', note: 'Load three sample projects and take the tour. You can undo it.', surface: 'tone', tone: 'lilac', size: 'md', heading: 'h2', badge: 'spark', open: 'data-action="sample-tour"' })}
          ${card({ title: 'How a project goes', note: 'From the first idea to finished, in seven short steps.', surface: 'tone', tone: 'sky', size: 'md', heading: 'h2', badge: 'map', href: pathFor('help'), open: 'data-route="help"' })}</section></div>`;

    const starting = showsFirstSteps(db);
    const next = nextFor(db, days);
    const loose = all.filter(task => !task.date && task.status === 'open');
    const stuck = needsSomeone(db);
    const reviews = range.filter(task => task.status === 'open' && task.type === 'review' && task !== next && task.people.includes(meIn(db)?.id));

    // The day in order. The next thing is always on it; when there is too much, the earliest finished work goes first.
    let shown = next && !range.includes(next) ? [next, ...range] : range;
    while (shown.length > 6) { const spare = shown.findIndex(task => task.status === 'done'); shown = spare >= 0 ? shown.toSpliced(spare, 1) : shown.slice(0, 6).includes(next) ? shown.slice(0, 6) : [next, ...shown.slice(0, 5)]; }
    const hidden = range.filter(task => !shown.includes(task)).length;
    const canvas = shown.length ? `<div class="flow" style="--count:${shown.length}">${shown.map((task, index) => `<div class="flow-spot" style="--at:${index + 1}">${task === next ? nextUp(db, task, { note: nowLabel(task) }) : planCard(db, task, { showDate: isWeek })}</div>${index ? `<i class="flow-link" style="--at:${index}" aria-hidden="true"></i>` : ''}`).join('')}</div>`
      : `<div class="flow-empty">${empty('Nothing planned', loose.length ? 'Give a day to something you already have, or add a new task.' : 'Add something you want to get done, and give it a day.', `${adding('New task', 'new')}${loose.length ? button(`Choose from ${loose.length} without a date`, { attrs: 'data-metric="loose"' }) : ''}`, 'calendar')}</div>`;

    // Beside it: the week, and what comes after what is on the canvas.
    const week = Array.from({ length: 6 }, (_, index) => addDays(today, index));
    const coming = [...sorted(all.filter(task => task.status === 'open' && task.date >= today && !shown.includes(task))).map(task => ({ task, at: `${task.date} ${task.time}` })), ...eventsOn(db, Array.from({ length: 7 }, (_, index) => addDays(today, index))).map(event => ({ event, at: `${event.date} ${event.time || '00:00'}` }))].sort((left, right) => left.at.localeCompare(right.at)).slice(0, 5);
    const strip = `<div class="day-strip-small" role="group" aria-label="Open a day in the calendar">${week.map(date => `<button type="button" data-action="open-day" data-value="${date}" ${date === today ? 'aria-current="date"' : ''}><small>${friendlyDate(date, weekday)}</small><strong>${Number(date.slice(-2))}</strong><i ${all.some(task => task.date === date && task.status === 'open') ? 'data-busy' : ''}></i><span class="sr-only">, ${plural(all.filter(task => task.date === date && task.status === 'open').length, 'open task')}</span></button>`).join('')}</div>`;

    // Below: the people, the hours, and what needs a decision.
    const line = ({ task, why }) => row({ title: safe(task.title), caption: why === 'late' ? `Was planned for ${friendlyDate(task.date, dateFormat)}` : why === 'review' ? 'Waiting for you to look' : `${safe(projectOf(db, task.project)?.name || '')} · no day yet`, lead: `<span class="state" data-state="${why}"></span>`, attrs: `data-task="${safe(task.id)}"`, context: `id="stuck-${safe(task.id)}" data-context="task" data-id="${safe(task.id)}"`,
      after: why === 'late' ? button('Move to today', { size: 'sm', attrs: `data-action="plan-today" data-id="${safe(task.id)}"` }) : why === 'review' ? button('Open', { size: 'sm', attrs: `data-task="${safe(task.id)}"` }) : button('Give it a day', { size: 'sm', attrs: `data-action="edit" data-id="${safe(task.id)}"` }) });
    const lines = [...stuck.filter(item => item.why === 'late'), ...reviews.map(task => ({ task, why: 'review' })), ...stuck.filter(item => item.why === 'loose')];
    const doing = person => { const own = sorted(all.filter(task => task.status === 'open' && task.people.includes(person.id) && task.date)); return own.find(task => task.stage === 'progress') || own.find(task => task.date >= today) || own[0]; };
    const soon = all.filter(task => task.date >= today && task.date <= addDays(today, 6));
    const hours = soon.reduce((sum, task) => sum + task.duration, 0);
    const mix = Object.values(types).map(kind => ({ ...kind, sum: soon.filter(task => types[task.type] === kind).reduce((sum, task) => sum + task.duration, 0) })).filter(kind => kind.sum).sort((left, right) => right.sum - left.sum).slice(0, 4);
    const history = Array.from({ length: 7 }, (_, index) => ({ date: addDays(today, index - 6), count: all.filter(task => task.doneOn === addDays(today, index - 6)).length }));
    const finished = history.reduce((sum, day) => sum + day.count, 0);
    const most = Math.max(1, ...history.map(day => day.count));

    return `<div class="overview"><section class="overview-canvas" aria-label="${isWeek ? 'The next 7 days' : 'Today'}">
        ${head(`<div class="overview-side">${segments([['today', 'Today'], ['week', 'Next 7 days']], state.period, 'period', 'Days shown')}<div class="figures">${figure(range.length, 'Planned', { tone: 'sky', attrs: 'data-metric="planned"' })}${figure(done, 'Done', { tone: 'mint', attrs: 'data-metric="done"' })}${figure(stuck.length, 'To sort out', { attrs: 'data-metric="sort"' })}</div></div>`)}
        ${starting ? `<div class="overview-steps">${renderFirstSteps(db)}</div>` : ''}
        ${canvas}${hidden ? textLink(`${hidden} more in the calendar`, pathFor('timeline'), 'data-route="timeline"') : ''}</section>
      <aside class="agenda" aria-labelledby="agenda-title">${sectionHeader('Coming up', iconButton('Open the calendar', 'upRight', { variant: 'secondary', attrs: 'data-action="open-day" data-value="' + today + '"' }), { id: 'agenda-title' })}${strip}
        <div class="card-stack">${coming.map((item, index) => slip(db, item, { first: !index })).join('')}<button type="button" class="slip-slot" data-action="new">${icon('plus', 16)}<span>${coming.length ? 'Plan something else' : 'Nothing else planned. Add something'}</span></button></div></aside>
      <section class="bento" aria-label="People, hours, and what needs a decision">
        ${db.people.length ? card({ title: 'People', size: 'md', heading: 'h2', className: 'bento-people', html: `<ul class="crew">${db.people.slice(0, 6).map(person => { const task = doing(person); return `<li id="who-${safe(person.id)}"><button type="button" ${task ? `data-task="${safe(task.id)}"` : 'disabled'}>${avatar(initialsOf(person.name), { size: 'xl', tone: person.tone })}<strong>${safe(person.name)}</strong><small>${task ? `${task.stage === 'progress' ? 'Now: ' : ''}${safe(task.title)}` : 'Free'}</small></button></li>`; }).join('')}</ul>` }) : ''}
        ${card({ title: '<span class="sr-only">Planned in the next 7 days: </span>' + formatDuration(hours), size: 'md', heading: 'h2', className: 'bento-hours', overline: 'Next 7 days', html: mix.length ? shares(mix.map(kind => ({ label: kind.label, value: formatDuration(kind.sum), share: kind.sum, tone: kind.tone }))) : '<p class="quiet">Nothing planned yet.</p>' })}
        ${card({ title: 'Needs someone', size: 'md', heading: 'h2', className: 'bento-stuck', tag: '', html: lines.length ? `<div class="list list-plain">${lines.slice(0, 3).map(line).join('')}</div>${lines.length > 3 ? button(`${lines.length - 3} more`, { size: 'sm', variant: 'ghost', attrs: 'data-metric="sort"' }) : ''}` : `<p class="all-clear"><span class="state" data-state="clear">${icon('check', 14)}</span>Nothing is late, and everything has a day.</p>` })}
        ${card({ title: `${finished}<small> finished</small>`, size: 'md', heading: 'h2', className: 'bento-done', overline: 'Last 7 days', open: 'data-metric="finished"', html: `<span class="columns" aria-hidden="true">${history.map(day => `<span ${day.date === today ? 'data-now' : ''}><i style="--bar:${Math.max(8, day.count * 100 / most)}%"></i><small>${friendlyDate(day.date, weekday).slice(0, 1)}</small></span>`).join('')}</span>` })}
      </section></div>${toolDock('Add something', quickTools())}`;
  }

  function projects() {
    const { db } = state;
    const active = activeProjects(db);
    const archived = db.projects.filter(project => project.archived && !project.finishedOn);
    const finished = db.projects.filter(project => project.archived && project.finishedOn).sort((left, right) => right.finishedOn.localeCompare(left.finishedOn));
    const shelf = (title, list, caption) => list.length ? `<section class="after">${sectionHeader(title)}<div class="list">${list.map(project => row({ title: safe(project.name), caption: caption(project), lead: projectDot(project), href: projectHref(project.id), attrs: routeAttrs('project', project.id), context: `id="archived-${safe(project.id)}" data-context="project" data-id="${safe(project.id)}"`, after: more('project', project.id, project.name) })).join('')}</div></section>` : '';
    const coming = sorted(activeTasks(db).filter(task => task.status === 'open' && task.date)).slice(0, 5);
    return `${pageHeader('Projects', { caption: 'Each one holds its files, notes, board, and plan.', actions: primary('New project', 'new-project') })}
      ${active.length ? `<div class="project-deck">${active.map(project => projectCard(db, project, { base, href: projectHref })).join('')}</div>` : (db.projects.length ? empty('No open projects', 'The ones you closed are below.', adding('New project', 'new-project'), 'folder') : empty('No projects yet', 'A project keeps the files, notes, and plan for one thing you are making.', adding('New project', 'new-project'), 'folder', { steps: ['Name the thing you want to make.', 'Link the files you already have.', 'Plan the first task.'], topic: 'project' }))}
      ${coming.length ? `<section class="after">${sectionHeader('Coming up', textLink('All tasks', pathFor('tasks'), 'data-route="tasks"'))}<div class="list">${coming.map(task => taskRow(db, task, { check: true, scope: 'coming' })).join('')}</div></section>` : ''}
      ${shelf('Finished', finished, project => `Finished ${friendlyDate(project.finishedOn, dateFormat)} · ${contents(db, project.id)}`)}
      ${shelf('Archived', archived, project => contents(db, project.id))}`;
  }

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
    return state.taskMode === 'list' ? `<section class="list" aria-label="Tasks">${tasks.map(task => taskRow(state.db, task, { check: true, project })).join('')}</section>` : `<section class="card-grid" aria-label="Tasks">${tasks.map(task => taskCard(state.db, task, 'board')).join('')}</section>`;
  }
  const taskTools = extra => toolbar(`${segments([['all', 'All'], ['open', 'Open'], ['done', 'Done']], state.filter, 'filter', 'Task status')}${extra}`, segments([['list', 'List'], ['cards', 'Cards']], state.taskMode, 'task-mode', 'Task layout'));

  function noteRow(note, current) {
    return row({ title: safe(note.title || 'Untitled'), caption: state.route === 'project' ? safe(plain(note.blocks.find(block => block.text)?.text || '') || 'Empty note') : safe(projectOf(state.db, note.project)?.name || ''), lead: emblem('doc', { size: 'sm' }), href: `${pathFor('notes')}?id=${encodeURIComponent(note.id)}`, attrs: routeAttrs('notes', note.id), current, context: `id="note-${safe(note.id)}" data-context="note" data-id="${safe(note.id)}"` });
  }

  // Saved items and, in the desktop app, what is really inside a linked folder.
  function tree(project) {
    const { db } = state;
    const files = db.files.filter(file => file.project === project.id);
    const known = new Set(files.map(file => file.path).filter(Boolean));
    const byName = (left, right) => Number(right.kind === 'folder') - Number(left.kind === 'folder') || left.name.localeCompare(right.name, undefined, { numeric: true });
    const line = (file, depth, extra = {}) => {
      const open = state.openFolders[file.id];
      const isFolder = file.kind === 'folder';
      return row({
        title: safe(file.name), lead: icon(fileGlyph(file), 16), attrs: `data-tree="${safe(file.id)}" ${extra.disk ? `data-path="${safe(file.path)}" data-kind="${file.kind}"` : ''}`, current: state.fileId === file.id, style: `--depth:${depth}`, className: 'tree-row',
        before: isFolder ? `<button type="button" class="twist" data-action="folder" data-id="${safe(file.id)}" data-value="${safe(file.path)}" aria-expanded="${Boolean(open)}" aria-label="${open ? 'Close' : 'Open'} ${safe(file.name)}">${icon('chevron', 14)}</button>` : '<span class="twist"></span>',
        trail: `${state.missing.has(file.path) ? `${icon('alert', 14)}<span class="sr-only">Missing</span>` : ''}${file.tags?.length ? `<span class="text">${file.tags.map(tag => `#${safe(tag)}`).join(' ')}</span>` : ''}`,
        context: extra.disk ? `id="tree-${safe(file.id)}"` : `id="tree-${safe(file.id)}" data-context="file" data-id="${safe(file.id)}"`,
      }) + (isFolder && open ? children(file, depth + 1) : '');
    };
    const children = (folder, depth) => {
      const saved = files.filter(file => file.parent === folder.id);
      const real = (state.folders[folder.path] || []).filter(file => !known.has(file.path)).map(file => ({ ...file, id: `disk:${file.path}` }));
      const list = [...saved.map(file => [file, {}]), ...real.map(file => [file, { disk: true }])].sort(([left], [right]) => byName(left, right));
      return list.length ? list.map(([file, extra]) => line(file, depth, extra)).join('') : `<p class="tree-empty" style="--depth:${depth}">${state.folders[folder.path] === null ? 'This folder could not be read.' : 'Empty'}</p>`;
    };
    const parents = new Set(files.map(file => file.id));
    return files.filter(file => !file.parent || !parents.has(file.parent)).sort(byName).map(file => line(file, 0)).join('');
  }

  // Filled in by desktop.js once the file has been read. The browser demo has no real files to show.
  function preview(file) {
    const { preview: shown } = state;
    if (!shown || shown.path !== file.path || !file.path) return '';
    if (shown.kind === 'image') return `<figure class="preview"><img src="${safe(shown.url)}" alt="${safe(file.name)}"></figure>`;
    if (shown.kind === 'text') return `<figure class="preview"><pre tabindex="0" aria-label="${safe(file.name)}">${safe(shown.text)}</pre>${shown.cut ? '<figcaption>The first part of the file. Open it to see the rest.</figcaption>' : ''}</figure>`;
    return '';
  }

  function fileDetail(project) {
    const { db } = state;
    const disk = state.fileId.startsWith('disk:') ? Object.values(state.folders).flatMap(list => list || []).find(item => `disk:${item.path}` === state.fileId) : null;
    const file = disk ? { ...disk, id: state.fileId, tags: [], note: '' } : db.files.find(item => item.id === state.fileId && item.project === project.id);
    if (!file) return empty('Choose a file', 'Select one from the list to see where it is and what it belongs to. From there you can plan time for it or put it on the board.', '', 'folder', { topic: 'files' });
    const id = safe(file.id);
    const related = disk ? [] : connections(db, file.id);
    const placed = !disk && db.boards.some(board => board.nodes.some(node => node.ref === file.id));
    const attrs = action => `data-action="${action}" data-id="${id}" ${disk ? `data-path="${safe(file.path)}"` : ''}`;
    const canOpen = file.kind === 'link' || (state.desktop && !state.missing.has(file.path));
    return `<div class="file-head">${emblem(fileGlyph(file), { tone: 'sky' })}<div><h2>${safe(file.name)}</h2><p>${safe(fileFacts(file))}</p></div>${disk ? '' : more('file', file.id, file.name, { size: 'md' })}</div>
      ${state.missing.has(file.path) ? banner('This was moved or deleted outside Daymark.', `${button('Find it', { size: 'sm', attrs: attrs('find-moved') })}${button('Choose it', { size: 'sm', attrs: attrs('relink') })}`, { tone: 'peach' }) : ''}
      <div class="actions">${canOpen ? button('Open', { variant: 'primary', glyph: 'upRight', ...(file.kind === 'link' && !state.desktop ? { href: safe(file.url), attrs: 'target="_blank" rel="noreferrer"' } : { attrs: attrs('open-file') }) }) : ''}
        ${placed ? button('Show on board', { glyph: 'board', attrs: `data-action="project-view" data-value="board"` }) : button('Put on board', { glyph: 'board', attrs: attrs('file-to-board') })}
        ${button('Plan time for it', { glyph: 'calendar', attrs: attrs('file-task') })}</div>
      ${preview(file)}${file.tags.length ? tagList(file.tags) : ''}
      ${file.note ? `<p class="letter">${safe(file.note)}</p>` : ''}
      <dl class="facts"><div><dt>${file.kind === 'link' ? 'Address' : 'Location'}</dt><dd class="path">${safe(file.url || file.path || 'Only in Daymark')}</dd></div>${file.kind === 'link' ? '' : `<div><dt>Storage</dt><dd>${file.mode === 'kept' ? 'A copy in your Daymark folder' : file.path || file.kind === 'folder' ? 'Linked. The original stays where it is' : 'Details only. The desktop app links the file itself'}</dd></div>`}</dl>
      ${related.length ? `<section>${sectionHeader('Connected to', '', { level: 3 })}<div class="list">${related.map(entry => anyRow(db, entry, { pathFor, scope: 'file-link' })).join('')}</div></section>` : ''}`;
  }

  function logEntries(entries, { project = true } = {}) {
    const days = new Map();
    for (const entry of [...entries].sort((left, right) => right.at.localeCompare(left.at))) { const day = localDay(entry.at); days.set(day, [...(days.get(day) || []), entry]); }
    return [...days].map(([day, list]) => `<section class="log-day" id="log-${day}"><h2>${day === today ? 'Today' : day === addDays(today, -1) ? 'Yesterday' : friendlyDate(day, longDay)}</h2>
      ${list.map(entry => `<article class="log-entry" id="entry-${safe(entry.id)}" data-kind="${entry.kind}" ${entry.kind === 'note' ? `data-context="entry" data-id="${safe(entry.id)}"` : ''}>${entry.kind === 'note' ? emblem('log', { size: 'sm' }) : `<span class="log-mark">${icon('check', 14)}</span>`}
        <div><p>${safe(entry.text)}</p><small>${clock.format(new Date(entry.at))}${project ? ` · ${safe(projectOf(state.db, entry.project)?.name || '')}` : ''}${find(state.db, 'people', entry.by) ? ` · ${safe(find(state.db, 'people', entry.by).name)}` : ''}</small></div>${entry.kind === 'note' ? more('entry', entry.id, 'log entry') : ''}</article>`).join('')}</section>`).join('');
  }
  function logView(entries, options, target) {
    const { db } = state;
    const shown = entries.filter(entry => state.logKind === 'all' || entry.kind === state.logKind);
    const draftKey = `log-form:${target || ''}`;
    const draft = state.drafts[draftKey] || {};
    return `<form id="log-form" class="composer" data-id="${safe(target || '')}"><textarea class="input" id="log-text-${safe(target || 'all')}" name="text" rows="1" maxlength="2000" aria-label="Write in the log" placeholder="What happened? What did you decide?">${safe(draft.text || '')}</textarea>
        ${target ? '' : `<label><span class="sr-only">Project</span>${select('project', activeProjects(db).map(project => [project.id, project.name]), draft.project || state.project, { id: 'log-project' })}</label>`}${button('Add', { variant: 'primary', type: 'submit' })}</form>
      ${toolbar(segments([['all', 'All'], ['note', 'Your entries'], ['change', 'Changes']], state.logKind, 'log-kind', 'Log entries'))}
      ${shown.length ? `<div class="log">${logEntries(shown, options)}</div>` : empty(...{ note: ['No entries of yours yet', 'Write one above: what you did, or what you decided and why.'], change: ['No changes yet', 'Finished tasks and added files appear here by themselves.'], all: ['Nothing here yet', 'Write one sentence above when something happens. Finished tasks appear by themselves.'] }[state.logKind], '', 'log', { topic: 'log' })}`;
  }

  function project() {
    const { db, view } = state;
    const item = projectOf(db, state.projectId);
    if (!item) return empty('This project isn’t here', 'It may have been deleted, or the link is from another workspace.', button('All projects', { variant: 'primary', href: pathFor('projects'), attrs: 'data-route="projects"' }), 'folder');
    const { percent, completed, tasks } = projectStats(db, item.id);
    const actions = { tasks: primary('New task', 'new', `data-project="${safe(item.id)}"`), files: button('Add files', { variant: 'primary', glyph: 'plus', attrs: 'data-popover="add-files" aria-haspopup="menu" aria-expanded="false"' }), board: button('Open in calendar', { glyph: 'calendar', attrs: `data-action="project-timeline" data-id="${safe(item.id)}"` }), mindmap: primary('New mind map', 'new-mindmap'), notes: primary('New note', 'new-note'), log: '' };
    const notes = db.notes.filter(note => note.project === item.id);
    const files = db.files.filter(file => file.project === item.id);
    const status = item.finishedOn ? banner(`Finished ${friendlyDate(item.finishedOn, dateFormat)}. Everything is still here.`, '', { glyph: 'flag', tone: item.tone })
      : item.archived ? banner('Archived. It is out of your lists, and nothing was removed.', '', { glyph: 'archive' })
        : tasks.length && completed === tasks.length ? banner('Every task is done. Is the project finished?', button('Finish project', { size: 'sm', attrs: `data-action="finish-project" data-id="${safe(item.id)}"` }), { glyph: 'flag', tone: item.tone }) : '';
    const views = {
      tasks: () => `${tasks.length ? taskTools('') : ''}${taskCollection(openFirst(tasks.filter(byStatus)), { project: false, create: adding('New task', 'new', `data-project="${safe(item.id)}"`) })}`,
      files: () => files.length ? split('Files', `<div class="list list-plain tree" id="tree">${tree(item)}</div>`, fileDetail(item), { mainId: `file-${safe(state.fileId || 'none')}`, bare: true })
        : empty('No files yet', state.desktop ? 'Link a folder you already use. Nothing is moved or copied.' : 'Add a web link or a folder. The desktop app can link real folders on your computer.', button('Add files', { glyph: 'plus', attrs: 'data-popover="add-files" aria-haspopup="menu" aria-expanded="false"' }), 'folder', { steps: state.desktop ? ['Link a folder, or drag files in from your file manager.', 'Select a file to preview it.', 'Plan time for it, or put it on the board.'] : ['Add a page you keep going back to.', 'Add a folder to group what belongs together.', 'Plan time for it, or put it on the board.'], topic: 'files' }),
      board: () => renderBoard(db, item, state),
      mindmap: () => renderMindmaps(db, item, state),
      notes: () => notes.length ? `<div class="list">${notes.map(note => noteRow(note, false)).join('')}</div>` : noNotes(),
      log: () => logView(db.log.filter(entry => entry.project === item.id), { project: false }, item.id),
    };
    const crew = db.people.filter(person => tasks.some(task => task.people.includes(person.id)));
    const left = item.target && Math.round((Date.parse(item.target) - Date.parse(today)) / 864e5);
    const due = !item.target ? '' : item.archived ? friendlyDate(item.target, dateFormat) : left < 0 ? `${plural(-left, 'day')} late` : left ? plural(left, 'day') : 'Today';
    return `<header class="page-header project-header ${item.tone}">${ring(percent, `${percent}%`, { size: 'lg', label: 'Done' })}<div><h1 tabindex="-1">${safe(item.name)}</h1><p>${safe(item.summary || 'No summary yet.')}</p></div>
        <dl class="project-facts"><div><dt>Tasks done</dt><dd>${tasks.length ? `${completed} of ${tasks.length}` : 'None yet'}</dd></div>${due ? `<div><dt>${left < 0 && !item.archived ? 'Due' : 'Due in'}</dt><dd>${due}</dd></div>` : ''}${crew.length ? `<div><dt>People</dt><dd>${faces(crew.map(face), { size: 'md' })}</dd></div>` : ''}</dl>
        ${item.art ? `<img class="project-object" src="${base}assets/project-${item.art}.webp" width="560" height="500" alt="">` : ''}
        <div class="page-actions">${item.archived ? button(item.finishedOn ? 'Reopen' : 'Restore', { attrs: `data-action="archive-project" data-id="${safe(item.id)}"` }) : actions[view]}${more('project', item.id, item.name, { size: 'md' })}</div></header>
      <div class="project-bar">${segments([['tasks', 'Tasks'], ['files', 'Files'], ['board', 'Board'], ['mindmap', 'Mind map'], ['notes', 'Notes'], ['log', 'Log']], view, 'project-view', 'Project sections')}</div>
      ${status}${views[view]()}`;
  }

  /* ---------- Across projects ---------- */

  function tasks() {
    const { db } = state;
    const list = openFirst(activeTasks(db).filter(task => (!state.project || task.project === state.project) && byStatus(task)));
    return `${pageHeader('Tasks', { caption: plural(list.length, 'task'), actions: mainAction('New task', 'new') })}
      ${!activeTasks(db).length ? '' : taskTools(`<label><span class="sr-only">Project</span>${select('project', [['', 'All projects'], ...activeProjects(db).map(item => [item.id, item.name])], state.project, { id: 'project-filter', attrs: 'data-change="project"' })}</label>`)}
      ${taskCollection(list, { create: adding('New task', 'new') })}`;
  }

  const noNotes = () => empty('No notes yet', 'Notes hold what does not fit in a task: a plan, a question, a decision.', adding('New note', 'new-note'), 'doc', { steps: ['Give the note a title.', 'Write. It saves as you type.', 'Put it on the board next to what it is about.'], topic: 'notes' });

  function notes() {
    const { db } = state;
    const visible = new Set(activeProjects(db).map(item => item.id));
    const list = db.notes.filter(note => visible.has(note.project) || note.id === state.noteId);
    const note = list.find(item => item.id === state.noteId) || list[0];
    const names = { check: 'Checklist item', heading: 'Heading', text: 'Paragraph', list: 'List' };
    const related = note ? connections(db, note.id) : [];
    const editor = note ? `<form id="note-form" class="note-form" data-id="${safe(note.id)}">
        <div class="note-meta"><label><span class="sr-only">Project</span>${select('project', db.projects.map(item => [item.id, item.name]), note.project, { id: `note-project-${safe(note.id)}` })}</label><span class="save-state">${savedText()}</span>${more('note', note.id, 'this note', { size: 'md' })}</div>
        <textarea class="note-title" id="title-${safe(note.id)}" name="title" rows="1" maxlength="90" aria-label="Note title" placeholder="Untitled">${safe(note.title)}</textarea>
        <div class="note-blocks">${note.blocks.map((block, index) => `<div class="note-block note-${block.type}">${block.type === 'check' ? `<input type="checkbox" name="done-${index}" aria-label="Complete item ${index + 1}" ${block.done ? 'checked' : ''}>` : ''}
          <div class="note-text" ${formatted(block.text) ? 'data-formatted' : ''}><textarea id="block-${safe(note.id)}-${index}" name="block-${index}" data-block="${index}" rows="1" maxlength="20000" aria-label="${names[block.type]} ${index + 1}" placeholder="Write something">${safe(block.text)}</textarea><div class="note-view">${formatted(block.text)}</div></div></div>`).join('')}</div>
        <div class="note-tools">${['text', 'heading', 'check', 'list'].map(type => button(names[type], { size: 'sm', glyph: 'plus', attrs: `data-action="note-block" data-value="${type}"` })).join('')}</div>
        ${note.tags.length ? tagList(note.tags) : ''}
        ${related.length ? `<section class="note-links">${sectionHeader('Connected to', '', { level: 3 })}<div class="list">${related.map(entry => anyRow(db, entry, { pathFor, scope: 'note-link' })).join('')}</div></section>` : ''}
      </form>` : '';
    return `${pageHeader('Notes', { caption: 'From every project.', actions: mainAction('New note', 'new-note') })}${!note ? (activeProjects(db).length ? noNotes() : startFirst('Notes', 'doc')) : split('Notes', list.map(item => noteRow(item, item === note)).join(''), editor, { mainClass: 'on-paper', mainId: note ? `editor-${safe(note.id)}` : '' })}`;
  }

  const log = () => `${pageHeader('Log', { caption: 'What you wrote, and what you finished.', ...(activeProjects(state.db).length ? {} : { actions: primary('New project', 'new-project') }) })}${activeProjects(state.db).length ? logView(state.db.log, {}, '') : startFirst('Log entries', 'log')}`;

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
    return `${pageHeader('Settings', { caption: 'Saved as you change them.' })}<div class="settings">
      ${panel('You', `<form id="profile-form">${field('Name', input('name', { value: state.drafts['profile-form:']?.name ?? preferences.name, attrs: 'maxlength="42" autocomplete="name"' }), { name: 'name' })}${button('Save', { type: 'submit' })}</form>`)}
      ${state.team ? people() : ''}
      ${panel('Appearance', `${setting('Color mode', 'System follows your device.', segments(colorModes, preferences.theme, 'theme', 'Color mode'))}
        ${setting('Accent', 'Used for the main action and selection.', segments(palettes, preferences.palette, 'palette', 'Accent'))}
        ${setting('Backdrop', 'The colour around the app, in light mode.', segments(skies, preferences.sky, 'sky', 'Backdrop'))}
        ${toggle('motion', 'Motion', 'Your device’s reduced-motion setting always wins.', preferences.motion)}
        ${toggle('artwork', 'Artwork', 'The landscape, and objects on projects.', preferences.artwork)}
        ${toggle('compact', 'Compact lists', 'Show more rows in the same space.', preferences.compact)}
        ${toggle('letters', 'Single-letter shortcuts', 'C, G, and ? without Ctrl. Turn this off if you use a screen reader or dictation.', preferences.letters)}`)}
      ${state.team ? '' : people()}
      ${panel('Calendars', `${calendars.length ? `<div class="list list-plain">${calendarRows}</div>` : ''}${setting('Add a calendar file', 'An .ics file from Google Calendar, Outlook, or Apple Calendar. Daymark shows its events and never changes them.', button('Choose file', { attrs: 'data-action="calendar-file"' }))}
        ${state.desktop ? setting('Follow a calendar address', 'Read again a few times a day. Daymark contacts only that address.', button('Add address', { attrs: 'data-action="calendar-address"' })) : ''}`)}
      ${state.desktop && !state.desktop.root ? panel('Your files', setting('You are looking at the sample', 'Nothing here is saved. Choose a folder to start your own.', button('Choose folder', { variant: 'primary', attrs: 'data-action="choose-root"' }))) : state.desktop ? panel('Your files', `${setting('Daymark folder', `<span class="path">${safe(state.desktop.root)}</span>`, button('Open folder', { attrs: 'data-action="open-root"' }))}
        ${setting('Use a different folder', 'Nothing is moved. Daymark reads the folder you choose.', button('Choose folder', { attrs: 'data-action="choose-root"' }))}
        ${setting('Bring in work from the demo', 'Adds the projects from an exported copy to this folder.', button('Choose copy', { attrs: 'data-action="merge"' }))}`)
        : state.team ? `${panel('Your account', `${setting('Signed in', safe(state.team.user.email), button('Sign out', { attrs: 'data-action="sign-out"' }))}${setting('Password', 'Changing it signs you out everywhere else.', button('Change password', { attrs: 'data-action="password"' }))}`)}
        ${panel('The team’s work', `${setting('Save a copy', 'Everything in one file, readable without Daymark.', button('Export', { attrs: 'data-action="export"' }))}${state.team.user.role === 'viewer' ? '' : `${setting('Bring in a copy', 'Adds the projects from an exported file. What is here stays.', button('Choose copy', { attrs: 'data-action="merge"' }))}${setting('Add the sample', 'Three projects with a week of work. You can undo it.', button('Add sample', { attrs: 'data-action="add-sample"' }))}`}`)}`
        : panel('This demo', `${state.served ? setting('Work with your team', 'Leaves the demo. What you did here stays in this browser.', button('Sign in', { variant: 'primary', attrs: 'data-action="leave-demo"' })) : ''}${setting('Save a copy', 'Everything in one file.', button('Export', { attrs: 'data-action="export"' }))}
        ${setting('Open a copy', 'Replaces what is here. You can undo it.', button('Import', { attrs: 'data-action="import"' }))}
        ${setting('Start empty', 'Removes the sample projects. You can undo it.', button('Clear everything', { variant: 'danger', attrs: 'data-action="clear-workspace"' }))}
        ${setting('Reset the sample', 'Brings back the original projects. You can undo it.', button('Reset demo', { variant: 'danger', attrs: 'data-action="reset-demo"' }))}`)}
      ${panel('Help', `${setting('Guide and questions', 'How everything works, from start to finish.', button('Open Help', { href: pathFor('help'), attrs: 'data-route="help"' }))}
        ${toggle('guide', 'First steps on Today', 'Shown until each one is done.', preferences.guide)}
        ${setting('Keyboard shortcuts', 'See every shortcut.', button('View shortcuts', { attrs: 'data-action="shortcuts"' }))}`)}
    </div>`;
  }

  // The front door of a team server: set it up, join, sign in, or choose a new password.
  function signin() {
    const { mode = 'sign-in', team, email = '', problem = '', role } = state.door || {};
    const text = (label, name, options = {}) => field(label, input(name, { ...options, attrs: `required ${options.attrs || ''}` }), { name, help: options.help });
    const mail = () => text('Email', 'email', { type: 'email', value: email, attrs: `autocomplete="username" maxlength="200" ${mode === 'reset' ? 'readonly' : ''}` });
    const fresh = () => text(mode === 'reset' ? 'New password' : 'Password', 'password', { type: 'password', help: 'At least 10 characters.', attrs: 'autocomplete="new-password" maxlength="200"' });
    const name = () => text('Your name', 'name', { attrs: 'autocomplete="name" maxlength="42"' });
    const [title, note, fields, action] = {
      'sign-in': [team ? `Welcome back to ${safe(team)}.` : 'Welcome back.', 'Everything is where your team left it.', () => mail() + text('Password', 'password', { type: 'password', attrs: 'autocomplete="current-password" maxlength="200"' }), 'Sign in'],
      setup: ['Give your team a home.', 'Nobody owns this server yet. The setup code is in its log.', () => text('Setup code', 'code', { attrs: 'autocomplete="off" spellcheck="false"' }) + text('Team name', 'team', { attrs: 'maxlength="42" autocomplete="organization"' }) + name() + mail() + fresh(), 'Create the team'],
      join: [`Join ${safe(team)}.`, role === 'viewer' ? 'You can look at everything, and an owner can give you more.' : 'Your name and face go on the tasks you do.', () => name() + mail() + fresh(), 'Join the team'],
      reset: ['Choose a new password.', 'You will be signed out everywhere else.', () => mail() + fresh(), 'Save and sign in'],
    }[mode];
    return `<div class="door"><div class="door-words"><img src="${base}assets/mark.svg" width="56" height="56" alt=""><h1 class="greeting" tabindex="-1">${title}</h1><p>${note}</p>
        <div class="door-try">${button('Look around with sample data', { glyph: 'spark', attrs: 'data-action="try-demo"' })}<small>No account. It stays in this browser.</small></div></div>
      ${card({ title: action, surface: 'paper', size: 'md', heading: 'h2', html: `<form id="door-form" class="form" novalidate>${fields()}<p id="door-problem" class="door-problem peach" role="alert" ${problem ? '' : 'hidden'}>${safe(problem)}</p>${button(action, { variant: 'primary', type: 'submit' })}${mode === 'sign-in' ? '<small>Forgot it? An owner of your team can make you a new link.</small>' : ''}</form>` })}</div>`;
  }

  function welcome() {
    return `<div class="welcome-body"><img src="${base}assets/mark.svg" width="56" height="56" alt=""><h1 class="greeting" tabindex="-1">Choose a home for your projects.</h1>
      <p>Daymark keeps notes, boards, and plans as ordinary files in one folder you pick. Files you link stay where they are.</p>
      <div class="card-stack">${card({ title: 'Choose a folder', note: 'An empty folder, or one Daymark has used before.', surface: 'paper', size: 'md', glyph: 'folder', open: 'data-action="choose-root"' })}
        ${card({ title: 'Look around first', note: 'Opens three sample projects. Nothing is saved, and you can choose a folder later in Settings.', surface: 'glass', size: 'md', glyph: 'spark', open: 'data-action="use-sample"' })}</div></div>`;
  }

  return { dashboard, projects, project, tasks, notes, log, settings, welcome, signin, map: () => renderMap(state.db, state), timeline: () => renderTimeline(state) };
}
