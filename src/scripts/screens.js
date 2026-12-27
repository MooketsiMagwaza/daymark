// Every screen except the landing page, board, map, and timeline. Each one arranges components; none defines its own.
import { addDays, colorModes, dateFormat, defaults, friendlyDate, icon, localDate, palettes, plural, safe, sorted, today } from './core.js';
import { activeProjects, activeTasks, connections, eventsOn, projectOf } from './data/workspace.js';
import { anyRow, contents, eventRow, fileFacts, fileGlyph, isLate, more, projectCard, projectDot, projectStats, startFirst, tagList, taskCard, taskRow } from './records.js';
import { renderFirstSteps, showsFirstSteps } from './help.js';
import { renderBoard } from './board.js';
import { renderMindmaps } from './mindmap.js';
import { renderMap } from './map.js';
import { renderTimeline } from './timeline.js';
import { formatDuration } from './parse.js';
import { formatted, plain } from './markdown.js';
import { banner, button, card, empty, emblem, field, input, pageHeader, panel, row, sectionHeader, segments, select, textLink, toggle, toolbar } from './ui.js';

const longDay = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
const clock = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });
const localDay = at => { const date = new Date(at); return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-'); };

export function createScreens(state, { pathFor, projectHref, base }) {
  const primary = (label, action, attrs = '') => button(label, { variant: 'primary', glyph: 'plus', attrs: `data-action="${action}" ${attrs}` });
  // An empty screen repeats the header's button, but quietly: the header holds the main one.
  const adding = (label, action, attrs = '') => button(label, { glyph: 'plus', attrs: `data-action="${action}" ${attrs}` });
  // Tasks and notes need a project, so without one the header offers that instead.
  const mainAction = (label, action) => activeProjects(state.db).length ? primary(label, action) : primary('New project', 'new-project');
  const routeAttrs = (route, id) => `data-route="${route}"${id ? ` data-record="${safe(id)}"` : ''}`;
  const split = (label, rows, main, { mainClass = '', mainId = '', bare = false } = {}) => `<div class="split"><aside class="split-list" aria-label="${label}">${bare ? rows : `<div class="list list-plain">${rows}</div>`}</aside><section class="split-main ${mainClass}" ${mainId ? `id="${mainId}"` : ''}>${main}</section></div>`;
  const savedText = () => state.desktop ? 'Saved as a Markdown file' : 'Saved in this browser';

  function dashboard() {
    const { db } = state;
    const isWeek = state.period === 'week';
    const all = activeTasks(db);
    const range = all.filter(task => task.date && task.date >= today && task.date <= (isWeek ? addDays(today, 6) : today));
    const open = sorted(range.filter(task => task.status === 'open'));
    const events = eventsOn(db, Array.from({ length: isWeek ? 7 : 1 }, (_, index) => addDays(today, index)));
    const late = all.filter(isLate);
    const loose = all.filter(task => !task.date && task.status === 'open');
    const done = range.length - open.length;
    const planned = range.reduce((sum, task) => sum + task.duration, 0);
    const next = activeProjects(db).filter(project => project.target >= today).sort((left, right) => left.target.localeCompare(right.target))[0];
    const daysLeft = next && Math.round((Date.parse(next.target) - Date.parse(today)) / 864e5);
    const history = Array.from({ length: 7 }, (_, index) => all.filter(task => task.doneOn === addDays(today, index - 6)).length);
    const finished = history.reduce((sum, count) => sum + count, 0);
    const most = Math.max(1, ...history);
    const stat = (metric, value, label) => `<button type="button" data-metric="${metric}"><strong class="stat-value">${value}</strong><span class="stat-label">${label}</span></button>`;
    const active = activeProjects(db);
    const suggestions = loose.length ? { action: button(`Choose from ${loose.length} without a date`, { attrs: 'data-metric="loose"' }), copy: 'Give a day to something you already have, or add a new task.' } : { action: '', copy: 'Add something you want to get done, and give it a day.' };
    const starting = showsFirstSteps(db);
    const header = switcher => `<header class="page-header overview-header"><div><p>${friendlyDate(today, longDay)}</p><h1 class="greeting" tabindex="-1">${db.settings.name === defaults.name ? 'Hello.' : `Hi, ${safe(db.settings.name.split(/\s+/)[0])}.`}</h1></div>
        ${switcher ? `<div class="page-actions">${switcher}</div>` : ''}</header>`;
    if (!active.length) return `${header('')}<div class="overview-start"><section aria-label="First steps">${db.projects.length ? card({ title: 'No open projects', surface: 'paper', size: 'md', heading: 'h2', html: `<p>Everything you made is finished or archived. It is all still there.</p><div class="actions">${primary('New project', 'new-project')}${button('See finished projects', { href: pathFor('projects'), attrs: 'data-route="projects"' })}</div>` }) : renderFirstSteps(db)}</section>
        <section aria-label="Ways to look around">${state.desktop ? '' : card({ title: 'See it filled in', note: 'Load three sample projects and take the tour. You can undo it.', surface: 'glass', size: 'md', heading: 'h2', glyph: 'spark', open: 'data-action="sample-tour"' })}
          ${card({ title: 'How a project goes', note: 'From the first idea to finished, in seven short steps.', surface: 'glass', size: 'md', heading: 'h2', glyph: 'map', href: pathFor('help'), open: 'data-route="help"' })}</section></div>`;
    return `${header(segments([['today', 'Today'], ['week', 'Next 7 days']], state.period, 'period', 'Overview period'))}
      <div class="overview">
        <section aria-label="Progress">
          <button class="figure" type="button" data-metric="done"><strong>${range.length ? Math.round(done * 100 / range.length) : 0}%</strong><span>${isWeek ? 'of the next 7 days done' : 'of today done'}</span><small>${range.length ? `${done} of ${plural(range.length, 'task')}` : 'No tasks planned'}</small></button>
          ${card({ title: isWeek ? 'Next 7 days' : 'Today', surface: 'tone', size: 'sm', tone: 'yellow', heading: 'h2', html: `<div class="stats">${stat('open', open.length, 'Open')}${stat('done', done, 'Done')}${stat('planned', formatDuration(planned), 'Planned')}</div>` })}
          ${next ? card({ title: safe(next.name), surface: 'glass', size: 'sm', overline: daysLeft ? `Due in ${plural(daysLeft, 'day')}` : 'Due today', glyph: 'flag', href: projectHref(next.id), open: routeAttrs('project', next.id) }) : ''}
        </section>
        <section ${starting && !range.length ? 'aria-label="First steps"' : 'aria-labelledby="agenda-title"'}>${starting ? renderFirstSteps(db) : ''}${starting && !range.length ? '' : `${sectionHeader(isWeek ? 'Next 7 days' : 'Today’s agenda', textLink('Timeline', pathFor('timeline'), 'data-route="timeline"'), { id: 'agenda-title' })}
          <div class="card-stack">${open.length ? open.slice(0, 3).map(task => taskCard(db, task, 'agenda', { showDate: isWeek })).join('') : empty(done ? 'All done' : 'Nothing planned', done ? `Everything for ${isWeek ? 'these days' : 'today'} is finished. ${loose.length ? 'You could look at what has no day yet.' : 'Enjoy the rest of it.'}` : suggestions.copy, `${adding('New task', 'new')}${suggestions.action}`, done ? 'check' : 'calendar', { topic: done ? '' : 'plan' })}</div>`}
          ${events.length ? card({ title: 'From your calendars', surface: 'paper', size: 'sm', heading: 'h3', html: `<div class="list list-plain">${events.slice(0, 4).map(event => eventRow(event, { showDate: isWeek })).join('')}</div>` }) : ''}
          ${open.length > 3 ? textLink(`${open.length - 3} more on the timeline`, pathFor('timeline'), 'data-route="timeline"') : ''}
        </section>
        <section aria-label="Needs a decision">
          ${card({ title: 'Needs a decision', surface: 'paper', size: 'sm', heading: 'h2', html: `<div class="list list-plain">
            ${row({ title: late.length ? `${plural(late.length, 'late task')}` : 'Nothing late', caption: late.length ? 'Reschedule or finish' : 'You are up to date', lead: icon('clock', 16), attrs: 'data-metric="late"' })}
            ${row({ title: loose.length ? `${loose.length} without a date` : 'Nothing without a date', caption: loose.length ? 'Give them a day, or leave them' : 'Every open task has a day', lead: icon('calendar', 16), attrs: 'data-metric="loose"' })}
            ${row({ title: 'Write in the log', caption: 'What happened, what you decided', lead: icon('log', 16), href: pathFor('log'), attrs: 'data-route="log"' })}
          </div>` })}
          ${card({ title: `${finished} finished`, surface: 'glass', size: 'sm', overline: 'Last 7 days', open: 'data-metric="finished"', html: `<span class="mini-chart" aria-hidden="true">${history.map(count => `<i style="--bar:${Math.max(6, count * 100 / most)}%"></i>`).join('')}</span>` })}
        </section>
      </div>`;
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
        <div><p>${safe(entry.text)}</p><small>${clock.format(new Date(entry.at))}${project ? ` · ${safe(projectOf(state.db, entry.project)?.name || '')}` : ''}</small></div>${entry.kind === 'note' ? more('entry', entry.id, 'log entry') : ''}</article>`).join('')}</section>`).join('');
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
    const actions = { tasks: primary('New task', 'new', `data-project="${safe(item.id)}"`), files: button('Add files', { variant: 'primary', glyph: 'plus', attrs: 'data-popover="add-files" aria-haspopup="menu" aria-expanded="false"' }), board: button('Open in timeline', { glyph: 'calendar', attrs: `data-action="project-timeline" data-id="${safe(item.id)}"` }), mindmap: primary('New mind map', 'new-mindmap'), notes: primary('New note', 'new-note'), log: '' };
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
    return `<header class="page-header project-header">${emblem('spark', { tone: item.tone })}<div><h1 tabindex="-1">${safe(item.name)}</h1><p>${safe(item.summary || 'No summary yet.')}</p></div><div class="page-actions">${item.archived ? button(item.finishedOn ? 'Reopen' : 'Restore', { attrs: `data-action="archive-project" data-id="${safe(item.id)}"` }) : actions[view]}${more('project', item.id, item.name, { size: 'md' })}</div></header>
      <div class="project-bar">${segments([['tasks', 'Tasks'], ['files', 'Files'], ['board', 'Board'], ['mindmap', 'Mind map'], ['notes', 'Notes'], ['log', 'Log']], view, 'project-view', 'Project sections')}
        <p>${tasks.length ? `${completed} of ${plural(tasks.length, 'task')} done · ${percent}%` : 'No tasks yet'}${item.target ? ` · Due ${friendlyDate(item.target, dateFormat)}` : ''}</p></div>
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

  function settings() {
    const { settings: preferences } = state.db;
    const setting = (label, caption, control) => `<div class="setting"><span><strong>${label}</strong><small>${caption}</small></span>${control}</div>`;
    const { calendars } = state.db;
    const calendarRows = calendars.map(calendar => row({ title: safe(calendar.name), caption: `${plural(calendar.events.length, 'event')} · ${calendar.hidden ? 'Hidden' : calendar.url ? `Updated ${friendlyDate(calendar.updated ? localDate(new Date(calendar.updated)) : today, dateFormat)}` : `Read ${friendlyDate(calendar.updated ? localDate(new Date(calendar.updated)) : today, dateFormat)}`}`, lead: icon('calendar', 16), context: `id="calendar-${safe(calendar.id)}" data-context="calendar" data-id="${safe(calendar.id)}"`, after: more('calendar', calendar.id, calendar.name) })).join('');
    return `${pageHeader('Settings', { caption: 'Saved as you change them.' })}<div class="settings">
      ${panel('You', `<form id="profile-form">${field('Name', input('name', { value: state.drafts['profile-form:']?.name ?? preferences.name, attrs: 'maxlength="42" autocomplete="name"' }), { name: 'name' })}${button('Save', { type: 'submit' })}</form>`)}
      ${panel('Appearance', `${setting('Color mode', 'System follows your device.', segments(colorModes, preferences.theme, 'theme', 'Color mode'))}
        ${setting('Accent', 'Used for the main action and selection.', segments(palettes, preferences.palette, 'palette', 'Accent'))}
        ${toggle('motion', 'Motion', 'Your device’s reduced-motion setting always wins.', preferences.motion)}
        ${toggle('artwork', 'Artwork', 'Hills on Overview and objects on project cards.', preferences.artwork)}
        ${toggle('compact', 'Compact lists', 'Show more rows in the same space.', preferences.compact)}
        ${toggle('letters', 'Single-letter shortcuts', 'C, G, and ? without Ctrl. Turn this off if you use a screen reader or dictation.', preferences.letters)}`)}
      ${panel('Calendars', `${calendars.length ? `<div class="list list-plain">${calendarRows}</div>` : ''}${setting('Add a calendar file', 'An .ics file from Google Calendar, Outlook, or Apple Calendar. Daymark shows its events and never changes them.', button('Choose file', { attrs: 'data-action="calendar-file"' }))}
        ${state.desktop ? setting('Follow a calendar address', 'Read again a few times a day. Daymark contacts only that address.', button('Add address', { attrs: 'data-action="calendar-address"' })) : ''}`)}
      ${state.desktop && !state.desktop.root ? panel('Your files', setting('You are looking at the sample', 'Nothing here is saved. Choose a folder to start your own.', button('Choose folder', { variant: 'primary', attrs: 'data-action="choose-root"' }))) : state.desktop ? panel('Your files', `${setting('Daymark folder', `<span class="path">${safe(state.desktop.root)}</span>`, button('Open folder', { attrs: 'data-action="open-root"' }))}
        ${setting('Use a different folder', 'Nothing is moved. Daymark reads the folder you choose.', button('Choose folder', { attrs: 'data-action="choose-root"' }))}
        ${setting('Bring in work from the demo', 'Adds the projects from an exported copy to this folder.', button('Choose copy', { attrs: 'data-action="merge"' }))}`)
        : panel('This demo', `${setting('Save a copy', 'Everything in one file.', button('Export', { attrs: 'data-action="export"' }))}
        ${setting('Open a copy', 'Replaces what is here. You can undo it.', button('Import', { attrs: 'data-action="import"' }))}
        ${setting('Start empty', 'Removes the sample projects. You can undo it.', button('Clear everything', { variant: 'danger', attrs: 'data-action="clear-workspace"' }))}
        ${setting('Reset the sample', 'Brings back the original projects. You can undo it.', button('Reset demo', { variant: 'danger', attrs: 'data-action="reset-demo"' }))}`)}
      ${panel('Help', `${setting('Guide and questions', 'How everything works, from start to finish.', button('Open Help', { href: pathFor('help'), attrs: 'data-route="help"' }))}
        ${toggle('guide', 'First steps on Overview', 'Shown until each one is done.', preferences.guide)}
        ${setting('Keyboard shortcuts', 'See every shortcut.', button('View shortcuts', { attrs: 'data-action="shortcuts"' }))}`)}
    </div>`;
  }

  function welcome() {
    return `<div class="welcome-body"><img src="${base}assets/mark.svg" width="56" height="56" alt=""><h1 class="greeting" tabindex="-1">Choose a home for your projects.</h1>
      <p>Daymark keeps notes, boards, and plans as ordinary files in one folder you pick. Files you link stay where they are.</p>
      <div class="card-stack">${card({ title: 'Choose a folder', note: 'An empty folder, or one Daymark has used before.', surface: 'paper', size: 'md', glyph: 'folder', open: 'data-action="choose-root"' })}
        ${card({ title: 'Look around first', note: 'Opens three sample projects. Nothing is saved, and you can choose a folder later in Settings.', surface: 'glass', size: 'md', glyph: 'spark', open: 'data-action="use-sample"' })}</div></div>`;
  }

  return { dashboard, projects, project, tasks, notes, log, settings, welcome, map: () => renderMap(state.db, state), timeline: () => renderTimeline(state) };
}
