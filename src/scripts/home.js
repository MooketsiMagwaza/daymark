// Today. On a computer: the board of the week, the latest canvases, and where the hours went. On a phone: one number, two buttons, the week, and what is next.
import { defaults, friendlyDate, friendlyTime, icon, plural, safe, sorted, today } from './core.js';
import { activeProjects, activeTasks, needsSomeone, nextFor, projectOf } from './data/workspace.js';
import { face } from './records.js';
import { renderFirstSteps, showsFirstSteps } from './help.js';
import { formatDuration } from './parse.js';
import { thumbnail } from './studio/render.js';
import { dock, modeSwitch, monthNav, schedule, spanButton, weekOf } from './timeline.js';
import { avatar, button, card, faces, iconButton, sectionHeader, textLink, toolbar } from './ui.js';

const longDay = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });
const partOfDay = () => { const hour = new Date().getHours(); return hour < 5 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'; };
const sum = tasks => tasks.reduce((total, task) => total + task.duration, 0);
const stages = [['todo', 'To do', 'lilac', task => task.status === 'open' && task.stage !== 'progress'], ['progress', 'In progress', 'peach', task => task.status === 'open' && task.stage === 'progress'], ['done', 'Done', 'mint', task => task.status === 'done']];

export function createHome(state, { pathFor }) {
  const week = () => { const dates = weekOf({ ...state, scheduleView: 'full', week: 0 }); const all = activeTasks(state.db); return dates.map(date => ({ date, tasks: all.filter(task => task.date === date) })); };

  // The shortcut to start empty is available only before the first change.
  const sample = () => state.fresh && state.tour < 0;
  const startOwn = () => button('Start my own', { size: 'lg', trailing: 'right', attrs: 'data-action="start-own"' });
  function firstVisit() {
    if (!sample()) return '';
    const next = nextFor(state.db);
    return `<div class="solo-start"><strong>Sample projects</strong>
      ${next ? `<button type="button" data-task="${safe(next.id)}"><span>Up next</span> ${safe(next.title)} ${icon('upRight', 14)}</button>` : ''}
      ${startOwn()}</div>`;
  }

  // The hours of the week, one line for each day, in the three states work can be in.
  function insights() {
    const days = week();
    const tasks = days.flatMap(day => day.tasks);
    const most = Math.max(60, ...days.map(day => sum(day.tasks)));
    const top = Math.ceil(most / 120) * 2;
    const done = tasks.filter(task => task.status === 'done');
    const share = tasks.length ? Math.round(done.length * 100 / tasks.length) : 0;
    return `<section class="board-foot-part insights" aria-labelledby="insights-title">${sectionHeader(`Insights <em>${icon('activity', 16)}${share}% done</em>`, button('This week', { variant: 'ghost', trailing: 'right', attrs: 'data-metric="week"' }), { id: 'insights-title' })}
      <div class="tile insight-tile"><dl><div><dt>Planned</dt><dd>${formatDuration(sum(tasks))}</dd></div><div><dt>Tasks</dt><dd>${tasks.length}</dd></div>
        ${stages.map(([, label, tone, is]) => `<div class="insight-key ${tone}"><dt><i></i>${label}</dt><dd>${tasks.filter(is).length}</dd></div>`).join('')}</dl>
        <div class="insight-chart" role="img" aria-label="Hours planned each day this week: ${days.map(day => `${friendlyDate(day.date, weekday)} ${formatDuration(sum(day.tasks))}`).join(', ')}"><span class="insight-scale">${[top, top / 2, 0].map(hour => `<small>${hour}h</small>`).join('')}</span>${days.map(day => `<span ${day.date === today ? 'data-now' : ''} title="${friendlyDate(day.date, longDay)}: ${formatDuration(sum(day.tasks))}"><b>${stages.map(([, , tone, is]) => [tone, sum(day.tasks.filter(is))]).filter(([, time]) => time).map(([tone, time]) => `<i class="${tone}" style="--bar:${(time / (top * 60) * 100).toFixed(1)}%"></i>`).join('')}</b><small>${friendlyDate(day.date, weekday).slice(0, 1)}</small></span>`).join('')}</div></div></section>`;
  }

  // The two canvases someone last drew on.
  function latest() {
    const { db } = state;
    const open = new Set(activeProjects(db).map(project => project.id));
    const list = db.designs.filter(design => open.has(design.project)).sort((left, right) => right.edited.localeCompare(left.edited));
    const [first] = list;
    const head = sectionHeader(`Last canvases <b class="count">${list.length}</b>`, textLink('Open canvas', pathFor('canvas'), 'data-route="canvas"', 'upRight'), { id: 'latest-title' });
    if (!first) return `<section class="board-foot-part latest" aria-labelledby="latest-title">${head}<div class="tile latest-tile latest-none"><p>Nothing drawn yet. A canvas is for what is easier to draw than to write.</p>${button('New canvas', { glyph: 'plus', attrs: 'data-action="new-design"' })}</div></section>`;
    const project = projectOf(db, first.project);
    const people = db.people.filter(person => activeTasks(db).some(task => task.project === first.project && task.people.includes(person.id)));
    const tones = ['yellow', 'peach', 'sky'];
    return `<section class="board-foot-part latest" aria-labelledby="latest-title">${head}<div class="tile latest-tile"><header><span><strong>${safe(first.title || 'Untitled')}</strong><small>${safe(project.name)}${people.length ? ` · ${(people.length === 1 ? '1 person' : `${people.length} people`)}` : ''}</small></span>${faces(people.map(face), { size: 'md', max: 5 })}</header>
      <div class="latest-art">${list.slice(0, 2).map((design, index) => `<a href="${pathFor('canvas')}?id=${encodeURIComponent(design.id)}" data-route="canvas" data-record="${safe(design.id)}" class="${tones[index]}">${thumbnail(db, design, { prefix: `home-${design.id}` })}<span>${safe(design.title || 'Untitled')}</span></a>`).join('')}</div></div></section>`;
  }

  function board() {
    const { db } = state;
    const projects = activeProjects(db);
    const stuck = needsSomeone(db).length;
    const now = activeTasks(db).filter(task => task.date === today);
    const path = [friendlyDate(today, longDay), plural(now.length, 'task'), ...(sum(now) ? [`${formatDuration(sum(now))} planned`] : [])];
    const head = `<header class="page-header board-header"><div><h1 tabindex="-1"><i class="nav-shape lilac" data-shape="round" aria-hidden="true"></i>Today${faces(db.people.map(face), { max: 4 })}</h1><p class="board-path">${path.map(part => `<span>${part}</span>`).join('')}</p></div>
      <label class="search-box board-search">${icon('search', 18)}<input type="search" id="timeline-search" spellcheck="false" autocomplete="off" maxlength="80" placeholder="Filter the board" aria-label="Filter tasks" value="${safe(state.timelineQuery)}"></label>
      <div class="page-actions">${iconButton(stuck ? `${stuck} to sort out` : 'Nothing to sort out', 'bell', { size: 'lg', variant: 'secondary', className: stuck ? 'unread' : '', attrs: 'data-metric="sort"' })}<span class="joined">${button('New task', { variant: projects.length && !showsFirstSteps(db) ? 'primary' : 'secondary', size: 'lg', attrs: 'data-action="new"' })}${button('More', { size: 'lg', variant: 'ghost', trailing: 'down', attrs: 'data-popover="make" title="Make something else" aria-expanded="false"' })}</span></div></header>`;
    if (!projects.length) return `${head}${start()}`;
    return `${head}${firstVisit()}${toolbar(`${modeSwitch(state)}${spanButton(state)}`, monthNav(state))}
      <div class="board-week">${schedule(state, { invite: true })}${showsFirstSteps(db) ? `<div class="board-steps">${renderFirstSteps(db)}</div>` : ''}</div>
      ${dock(state, { find: false })}
      ${showsFirstSteps(db) ? '' : `<div class="board-foot">${latest()}${insights()}</div>`}`;
  }

  // Nothing here yet, or everything is finished.
  function start() {
    const { db } = state;
    return `<div class="overview-start"><section aria-label="First steps">${db.projects.length ? card({ title: 'No open projects', surface: 'panel', size: 'md', heading: 'h2', html: `<p>Everything you made is finished or archived. It is all still there.</p><div class="actions">${button('New project', { glyph: 'plus', attrs: 'data-action="new-project"' })}${button('See finished projects', { href: pathFor('projects'), attrs: 'data-route="projects"' })}</div>` }) : db.settings.guide ? renderFirstSteps(db) : card({ title: 'Your first project', note: 'Give it a name, then add your first task.', surface: 'paper', size: 'md', heading: 'h2', footer: button('New project', { variant: 'primary', glyph: 'plus', attrs: 'data-action="new-project"' }) })}</section>
      <section aria-label="Ways to look around">${state.desktop ? '' : card({ title: 'Add sample projects', note: 'Take the tour with editable examples. Your own work stays here.', surface: 'tone', tone: 'lilac', size: 'md', heading: 'h2', open: 'data-action="sample-tour"' })}
        ${card({ title: 'How a project goes', note: 'From the first idea to finished, in seven short steps.', surface: 'tone', tone: 'sky', size: 'md', heading: 'h2', href: pathFor('help'), open: 'data-route="help"' })}</section></div>`;
  }

  function pocket() {
    const { db } = state;
    const { settings } = db;
    const name = settings.name === defaults.name ? '' : `, ${safe(settings.name.split(/\s+/)[0])}`;
    const now = activeTasks(db).filter(task => task.date === today);
    const done = now.filter(task => task.status === 'done').length;
    const time = sum(now.filter(task => task.status === 'open'));
    const stuck = needsSomeone(db).length;
    const head = `<header class="pocket-head"><div><h1 tabindex="-1">${sample() ? 'Today' : 'Hey' + name + '!'}</h1><p>${sample() ? 'Sample projects' : partOfDay()}</p></div>${sample() ? startOwn() : ''}${iconButton(stuck ? `${stuck} to sort out` : 'Nothing to sort out', 'bell', { size: 'lg', className: stuck ? 'unread' : '', attrs: 'data-metric="sort"' })}${sample() ? '' : `<a href="${pathFor('settings')}" data-route="settings"><span class="sr-only">Settings</span>${avatar(settings.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(), { size: 'xl', tone: db.people.find(person => person.name === settings.name)?.tone || 'lilac' })}</a>`}</header>`;
    if (!activeProjects(db).length) return `<div class="pocket">${head}${start()}</div>`;
    const days = week();
    const most = Math.max(60, ...days.map(day => sum(day.tasks)));
    const next = nextFor(db, [today]);
    const list = [...new Set([next, ...sorted(activeTasks(db).filter(task => task.status === 'open' && task.date >= today))])].filter(Boolean).slice(0, 2);
    const row = task => `<button type="button" class="pocket-task" data-task="${safe(task.id)}" data-context="task" data-id="${safe(task.id)}"><i>${icon({ meeting: 'video', design: 'design', focus: 'focus', review: 'eye' }[task.type] || 'task', 20)}</i><span><strong>${safe(task.title)}</strong><small>${safe(projectOf(db, task.project)?.name || '')}</small></span><span><strong>${friendlyTime(task.time)}</strong><small>${task.date === today ? 'Today' : friendlyDate(task.date, weekday)}</small></span></button>`;
    return `<div class="pocket">${head}
      <p class="pocket-sum"><small>Left to do today</small><strong>${formatDuration(time).replace(/ (.+)/, ' <span>$1</span>')}</strong><b>${done} of ${now.length} done</b></p>
      <div class="pocket-pair"><button type="button" data-action="new"><i>${icon('plus', 20)}</i><span>New task</span></button><button type="button" data-action="search"><span>Search</span><i>${icon('search', 20)}</i></button></div>
      <section class="pocket-week mint" aria-label="This week"><header><strong>This week</strong><small>${formatDuration(sum(days.flatMap(day => day.tasks)))} planned</small></header><button type="button" class="pocket-more" data-metric="week" aria-label="More about this week"><span class="lilac">More${icon('down', 14)}</span></button>
        <div class="pocket-bars" role="img" aria-label="Hours each day, planned and done: ${days.map(day => `${friendlyDate(day.date, weekday)} ${formatDuration(sum(day.tasks))}`).join(', ')}">${days.map(day => { const all = sum(day.tasks); const made = sum(day.tasks.filter(task => task.status === 'done')); return `<span ${day.date === today ? 'data-now' : ''}><b><i style="--bar:${Math.max(all ? 12 : 4, all * 100 / most).toFixed(1)}%"></i><i data-done style="--bar:${(made * 100 / most).toFixed(1)}%"></i></b><small>${friendlyDate(day.date, weekday).slice(0, 2)}</small></span>`; }).join('')}</div>
        <footer><span data-done>Done</span><span>Planned</span></footer></section>
      <section class="pocket-list" aria-label="Next">${list.map(row).join('') || '<p>Nothing else planned.</p>'}<footer>${textLink('View all', pathFor('tasks'), 'data-route="tasks"', 'down')}</footer></section></div>`;
  }

  return () => state.phone ? pocket() : board();
}
