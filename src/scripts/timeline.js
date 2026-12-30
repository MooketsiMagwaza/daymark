import { addDays, dateFormat, friendlyDate, friendlyTime, icon, minutes, mondayOf, monthFormat, plural, safe, sorted, timelineEnd, timelineSlotSize, timelineStart, today, toTime, types } from './core.js';
import { activeProjects, activeTasks, eventsOn, projectOf } from './data/workspace.js';
import { formatDuration } from './parse.js';
import { eventCard, eventTime, stageChip, startFirst, taskCard } from './records.js';
import { button, empty, filterChip, iconButton, pageHeader, segments, select } from './ui.js';

const total = list => list.reduce((sum, task) => sum + task.duration, 0);
const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });
const kinds = Object.entries(types);

// The first two and a half hours from ten o'clock, on the first day from today with nothing in them.
function room(tasks, events, dates) {
  const busy = [...tasks, ...events].filter(item => item.time);
  for (const date of dates.filter(day => day >= today)) for (let from = 10 * 60; from <= 15 * 60; from += 30) {
    if (busy.every(item => item.date !== date || minutes(item.time) >= from + 150 || minutes(item.time) + item.duration <= from)) return { date, time: from };
  }
  return null;
}

function calendar(db, tasks, dates, slot, mode, invite = false) {
  const free = invite && room(tasks, eventsOn(db, dates), dates);
  const hours = (timelineEnd - timelineStart) / 60;
  const events = eventsOn(db, dates);
  const clock = new Date();
  const nowTop = Math.round((clock.getHours() * 60 + clock.getMinutes() - timelineStart) * slot / 60);
  // All-day events, and those outside the hours shown, sit in a strip above the hours.
  const inHours = event => event.time && minutes(event.time) < timelineEnd && minutes(event.time) + Math.max(15, event.duration) > timelineStart;
  const strip = events.filter(event => !inHours(event));
  return `<div class="calendar on-paper" id="calendar" tabindex="0" role="region" aria-label="Calendar">
    <p class="sr-only" id="timeline-keys">Left and right arrows change the day. Up and down arrows change the time by thirty minutes.</p>
    <div class="calendar-grid" style="--slot:${slot}px;--days:${dates.length};--hours:${hours}" data-mode="${mode}">
      <div class="calendar-corner"></div>
      ${dates.map(date => `<div class="day-head ${date === today ? 'is-today' : ''}"><strong>${Number(date.slice(-2))}</strong><span>${friendlyDate(date, weekday)}</span></div>`).join('')}
      ${strip.length ? `<div class="all-day-label">All day</div>${dates.map(date => `<div class="all-day">${strip.filter(event => event.date === date).map(event => button(event.time ? `${eventTime(event)} ${event.title}` : event.title, { size: 'sm', attrs: `data-event="${safe(event.id)}" id="outside-${safe(event.id)}"` })).join('')}</div>`).join('')}` : ''}
      <div class="time-rail">${dates.includes(today) && nowTop >= 0 && nowTop <= hours * slot ? `<b class="now-label" style="--top:${nowTop}px">${friendlyTime(toTime(clock.getHours() * 60 + clock.getMinutes())).replace(/ [AP]M/, '')}</b>` : ''}${Array.from({ length: hours }, (_, index) => `<div>${friendlyTime(toTime(timelineStart + index * 60)).replace(':00', '')}</div>`).join('')}</div>
      ${dates.map(date => {
        const ends = [];
        return `<div class="day-column ${date === today ? 'is-today' : ''}" data-date="${date}" id="day-${date}">${[...tasks.filter(task => task.date === date), ...events.filter(event => event.date === date && inHours(event)).map(event => ({ ...event, outside: true }))].sort((left, right) => left.time.localeCompare(right.time)).map(task => {
          const from = Math.max(timelineStart, minutes(task.time));
          const top = (from - timelineStart) * slot / 60;
          const height = Math.min(hours * slot - top, Math.max(32, (task.duration - (from - minutes(task.time))) * slot / 60 - 4));
          const clear = ends.findIndex(end => end <= top);
          const layer = clear < 0 ? ends.length : clear;
          ends[layer] = top + height;
          const style = `--top:${top}px;--height:${height}px;--offset:${Math.min(3, layer) * 12}px;--layer:${layer + 1}`;
          return task.outside ? eventCard(task, { height, style }) : taskCard(db, task, 'event', { height, style, letters: { 1: 60, 5: 24 }[dates.length] || 16 });
        }).join('')}${free?.date === date ? `<button type="button" class="event-add" data-action="new" data-date="${date}" data-time="${toTime(free.time)}" style="--top:${(free.time - timelineStart) * slot / 60}px;--height:${150 * slot / 60 - 8}px"><i>${icon('plus', 20)}</i><span>Add new task</span></button>` : ''}${date === today && nowTop >= 0 && nowTop <= hours * slot ? `<div class="now-stem" style="--top:${nowTop}px" aria-hidden="true"></div>` : ''}</div>`;
      }).join('')}
    </div></div>`;
}

function table(db, tasks, archived) {
  if (!tasks.length) return `<div class="calendar">${archived ? empty('The archive is empty', 'Archive a task from its ⋯ menu to put it away without deleting it. It waits here until you restore it.', button('Back to the schedule', { attrs: 'data-action="timeline-archive"' }), 'archive') : empty('No tasks in this view', 'Move to other dates with the arrows above, or clear the filters.', button('Clear filters', { attrs: 'data-action="timeline-reset"' }), 'calendar')}</div>`;
  return `<div class="calendar"><table class="table"><thead><tr><th>Task</th><th>Project</th><th>Scheduled</th><th class="number">Duration</th><th>${archived ? '<span class="sr-only">Action</span>' : 'Status'}</th></tr></thead><tbody>
    ${tasks.map(task => `<tr data-context="task" data-id="${safe(task.id)}"><td><button type="button" class="table-title" data-task="${safe(task.id)}"><span class="dot ${types[task.type].tone}"></span>${safe(task.title)}</button></td><td>${safe(projectOf(db, task.project)?.name || '')}</td><td>${task.date ? `${friendlyDate(task.date, dateFormat)} · ${friendlyTime(task.time)}` : 'No date'}</td><td class="number">${formatDuration(task.duration)}</td>
      <td>${archived ? button('Restore', { size: 'sm', attrs: `data-action="archive-task" data-id="${safe(task.id)}"` }) : stageChip(task)}</td></tr>`).join('')}</tbody></table></div>`;
}

// The seven days around what is shown. In day view, `state.day` counts from today; otherwise `state.week` counts weeks.
export const weekOf = state => { const start = state.scheduleView === 'day' ? mondayOf(addDays(today, state.day)) : addDays(mondayOf(today), state.week * 7); return Array.from({ length: 7 }, (_, index) => addDays(start, index)); };
const daysApart = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
// Changing between day and week keeps the same part of the calendar in view.
export function changeSpan(state, view) {
  if (view === 'day' && state.scheduleView !== 'day') return { scheduleView: view, day: state.week ? daysApart(today, weekOf(state)[0]) : 0 };
  if (view !== 'day' && state.scheduleView === 'day') return { scheduleView: view, week: Math.floor(daysApart(mondayOf(today), addDays(today, state.day)) / 7) };
  return { scheduleView: view };
}
export const isNow = state => state.scheduleView === 'day' ? !state.day : !state.week;

export function timelineRecords(state) {
  const week = weekOf(state);
  const dates = state.scheduleView === 'day' ? [addDays(today, state.day)] : state.scheduleView === 'workweek' ? week.slice(0, 5) : week;
  const query = state.timelineQuery.trim().toLowerCase();
  const name = task => projectOf(state.db, task.project)?.name || '';
  const visible = task => (!state.project || task.project === state.project) && (!state.priorityOnly || task.priority === 'high') && (state.timelineType === 'all' || task.type === state.timelineType) && [task.title, name(task), types[task.type].label].some(text => text.toLowerCase().includes(query));
  const allScheduled = activeTasks(state.db).filter(task => dates.includes(task.date));
  return { dates, visible, allScheduled, tasks: sorted(allScheduled.filter(visible)) };
}

/* The parts of the calendar. Today and the calendar screen are both made of them. */
export const modeSwitch = state => segments([['cards', 'Card'], ['blocks', 'Blocks'], ['table', 'Table']], state.timelineMode, 'timeline-mode', 'How tasks are shown');
const spans = { day: '1 day', workweek: 'Workweek', full: '1 week' };
export const spanButton = state => button(spans[state.scheduleView], { trailing: 'down', attrs: `data-popover="timeline-settings" aria-label="${spans[state.scheduleView]}, view options" aria-expanded="false"` });
export function monthNav(state, heading = 'strong') {
  const { dates } = timelineRecords(state);
  const [month, year] = friendlyDate(dates[0], monthFormat).split(' ');
  const unit = state.scheduleView === 'day' ? 'day' : 'week';
  return `<div class="month-nav">${iconButton(`Previous ${unit}`, 'left', { attrs: 'data-action="week" data-value="-1"' })}<${heading} ${heading === 'h1' ? 'tabindex="-1"' : ''}>${month}, <span class="year">${year}</span></${heading}>${iconButton(`Next ${unit}`, 'chevron', { attrs: 'data-action="week" data-value="1"' })}${isNow(state) ? '' : button('Today', { size: 'sm', attrs: 'data-action="week" data-value="0"' })}</div>`;
}
export function schedule(state, { invite = false } = {}) {
  const { dates, visible, tasks } = timelineRecords(state);
  if (state.timelineArchive) return table(state.db, sorted(state.db.tasks.filter(task => task.archived)).filter(visible), true);
  return state.timelineMode === 'table' ? table(state.db, tasks, false) : calendar(state.db, tasks, dates, invite ? Math.min(84, timelineSlotSize(state)) : timelineSlotSize(state), state.timelineMode, invite);
}
// The bar under the calendar: what is shown, what to make, and what was put away.
export function dock(state, { find = true } = {}) {
  const archived = state.db.tasks.filter(task => task.archived).length;
  const on = [state.timelineType !== 'all', state.project, state.timelineQuery, state.priorityOnly].filter(Boolean).length;
  const make = (label, glyph, action) => iconButton(label, glyph, { attrs: `data-action="${action}"` });
  return `<div class="dock" role="group" aria-label="What is shown">${button('Filters', { variant: 'ghost', glyph: 'filter', attrs: 'data-popover="timeline-settings" aria-label="Filters and view options" aria-expanded="false"' })}${on ? `<b class="count" data-on>${on}</b>` : ''}
    <span class="dock-kinds"><small aria-hidden="true">Color:</small>${kinds.map(([key, kind]) => filterChip(kind.label, { tone: kind.tone, pressed: state.timelineType === key, attrs: `title="${kind.label}" data-action="timeline-type" data-value="${key}"` })).join('')}</span>
    <span class="dock-make">${make('New page', 'doc', 'new-note')}${make('New canvas', 'canvas', 'new-design')}${make('Add a link', 'link', 'new-link')}</span>
    ${find ? `<label class="search-box">${icon('search', 16)}<input type="search" id="timeline-search" spellcheck="false" autocomplete="off" maxlength="80" placeholder="Filter" aria-label="Filter tasks" value="${safe(state.timelineQuery)}"></label>` : ''}
    <label class="dock-project"><span class="sr-only">Project</span>${select('project', [['', 'All projects'], ...activeProjects(state.db).map(item => [item.id, item.name])], state.project, { id: 'timeline-project', attrs: 'data-change="project"' })}</label>
    ${button(state.timelineArchive ? 'Close the archive' : 'Archive', { variant: 'ghost', glyph: 'archive', attrs: 'data-action="timeline-archive"' })}${archived && !state.timelineArchive ? `<b class="count">${archived}</b>` : ''}</div>`;
}

export function renderTimeline(state) {
  const { dates, tasks } = timelineRecords(state);
  const isDay = state.scheduleView === 'day';
  const head = state.timelineArchive ? pageHeader('Archive', { caption: plural(state.db.tasks.filter(task => task.archived).length, 'task'), actions: button('Back to the schedule', { attrs: 'data-action="timeline-archive"' }) })
    : `<header class="page-header timeline-header">${monthNav(state, 'h1')}<div class="page-actions">${state.phone ? '' : `<p>${tasks.length ? `${plural(tasks.length, 'task')}, ${formatDuration(total(tasks))} planned` : 'Nothing planned'}</p>${modeSwitch(state)}`}${spanButton(state)}</div></header>`;
  return `<div class="timeline"><section class="timeline-main" aria-label="Schedule">
      ${head}
      ${isDay && !state.timelineArchive ? `<div class="day-picker">${segments(weekOf(state).map(date => [date, `${friendlyDate(date, weekday)} ${Number(date.slice(-2))}`]), dates[0], 'timeline-day', 'Day shown')}</div>` : ''}
      ${activeProjects(state.db).length || state.timelineArchive ? schedule(state) : `<div class="calendar">${startFirst('Tasks', 'calendar')}</div>`}
      ${state.phone ? '' : dock(state)}
    </section>
  </div>`;
}
