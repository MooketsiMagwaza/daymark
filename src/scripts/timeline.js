import { addDays, dateFormat, friendlyDate, friendlyTime, icon, minutes, mondayOf, monthFormat, plural, safe, sorted, timelineEnd, timelineSlotSize, timelineStart, today, toTime, types } from './core.js';
import { activeProjects, activeTasks, eventsOn, projectOf } from './data/workspace.js';
import { formatDuration } from './parse.js';
import { eventCard, eventTime, stageChip, startFirst, taskCard } from './records.js';
import { bubbles, button, empty, gauge, filterChip, iconButton, pageHeader, panel, sectionHeader, segments, select } from './ui.js';

const total = list => list.reduce((sum, task) => sum + task.duration, 0);
const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });
const kinds = Object.entries(types);

function calendar(db, tasks, dates, slot, mode) {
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
          return task.outside ? eventCard(task, { height, style }) : taskCard(db, task, 'event', { height, style });
        }).join('')}${date === today && nowTop >= 0 && nowTop <= hours * slot ? `<div class="now-stem" style="--top:${nowTop}px" aria-hidden="true"></div>` : ''}</div>`;
      }).join('')}
    </div></div>`;
}

function table(db, tasks, archived) {
  if (!tasks.length) return `<div class="calendar">${archived ? empty('The archive is empty', 'Archive a task from its ⋯ menu to put it away without deleting it. It waits here until you restore it.', button('Back to the schedule', { attrs: 'data-action="timeline-archive"' }), 'archive') : empty('No tasks in this view', 'Move to other dates with the arrows above, or clear the filters.', button('Clear filters', { attrs: 'data-action="timeline-reset"' }), 'calendar')}</div>`;
  return `<div class="calendar"><table class="table"><thead><tr><th>Task</th><th>Project</th><th>Scheduled</th><th class="number">Duration</th><th>${archived ? '<span class="sr-only">Action</span>' : 'Status'}</th></tr></thead><tbody>
    ${tasks.map(task => `<tr data-context="task" data-id="${safe(task.id)}"><td><button type="button" class="table-title" data-task="${safe(task.id)}"><span class="dot ${types[task.type].tone}"></span>${safe(task.title)}</button></td><td>${safe(projectOf(db, task.project)?.name || '')}</td><td>${task.date ? `${friendlyDate(task.date, dateFormat)} · ${friendlyTime(task.time)}` : 'No date'}</td><td class="number">${formatDuration(task.duration)}</td>
      <td>${archived ? button('Restore', { size: 'sm', attrs: `data-action="archive-task" data-id="${safe(task.id)}"` }) : stageChip(task)}</td></tr>`).join('')}</tbody></table></div>`;
}

function stats(tasks, dates) {
  const done = tasks.filter(task => task.status === 'done').length;
  const percent = tasks.length ? Math.round(done * 100 / tasks.length) : 0;
  const plan = dates.map(date => {
    const list = tasks.filter(task => task.date === date);
    return { date, planned: total(list), done: total(list.filter(task => task.status === 'done')) };
  });
  const longest = Math.max(60, ...plan.map(day => day.planned));
  const source = metric => button('Details', { size: 'sm', variant: 'ghost', attrs: `data-metric="${metric}"` });
  return `<div class="timeline-stats" aria-label="Schedule totals">
    ${panel('Progress', `<div class="stat-chart">${gauge(percent, 'Tasks done')}<dl class="stat-side"><div><dt>Done</dt><dd>${done}</dd></div><div><dt>Left</dt><dd>${tasks.length - done}</dd></div></dl></div>`, { action: source('schedule-progress') })}
    ${panel('Work mix', `<div class="stat-chart">${bubbles(kinds.map(([key, kind]) => ({ tone: kind.tone, count: tasks.filter(task => task.type === key).length })))}<dl class="mix-legend">${kinds.map(([key, kind]) => `<div><dt><span class="dot ${kind.tone}"></span>${kind.label}</dt><dd>${tasks.filter(task => task.type === key).length}</dd></div>`).join('')}</dl></div>`, { action: source('schedule-mix') })}
    ${panel(`Planned ${formatDuration(total(tasks))}`, `<div class="plan">${plan.map(day => `<button type="button" data-popover="plan" data-date="${day.date}" data-planned="${formatDuration(day.planned)}" data-done="${formatDuration(day.done)}" aria-expanded="false" aria-label="${friendlyDate(day.date)}, ${formatDuration(day.planned)} planned, ${formatDuration(day.done)} complete"><span class="plan-bar"><i style="--planned:${day.planned * 100 / longest}%;--done:${day.planned ? day.done * 100 / day.planned : 0}%"></i></span>${friendlyDate(day.date, weekday)}</button>`).join('')}</div>`, { action: source('schedule-plan') })}
  </div>`;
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
  const visible = task => (!state.project || task.project === state.project) && (state.timelineType === 'all' || task.type === state.timelineType) && [task.title, name(task), types[task.type].label].some(text => text.toLowerCase().includes(query));
  const allScheduled = activeTasks(state.db).filter(task => dates.includes(task.date));
  return { dates, visible, allScheduled, tasks: sorted(allScheduled.filter(visible)) };
}

export function renderTimeline(state) {
  const { dates, visible, tasks } = timelineRecords(state);
  const archive = sorted(state.db.tasks.filter(task => task.archived));
  const queue = tasks.filter(task => task.status === 'open' && (!state.priorityOnly || task.priority === 'high'))
    .sort((left, right) => Number(right.priority === 'high') - Number(left.priority === 'high'));
  const isDay = state.scheduleView === 'day';
  const unit = isDay ? 'day' : 'week';
  const range = isDay ? friendlyDate(dates[0]) : `${friendlyDate(dates[0], dateFormat)} – ${friendlyDate(dates.at(-1), dateFormat)}`;
  const body = state.timelineArchive ? table(state.db, archive.filter(visible), true) : state.timelineMode === 'table' ? table(state.db, tasks, false) : calendar(state.db, tasks, dates, timelineSlotSize(state), state.timelineMode);
  const filtered = state.timelineQuery || state.timelineType !== 'all' || state.project || state.priorityOnly;
  const loose = activeTasks(state.db).filter(task => !task.date && task.status === 'open').length;
  const nothingNext = !activeProjects(state.db).length ? startFirst('Tasks', 'calendar')
    : filtered ? empty('Nothing matches', `No open task this ${unit} fits these filters.`, button('Clear filters', { attrs: 'data-action="timeline-reset"' }), 'calendar')
      : empty('Nothing up next', `Open tasks for this ${unit} appear here.`, `${button('New task', { glyph: 'plus', attrs: 'data-action="new"' })}${loose ? button(`Choose from ${loose} without a date`, { attrs: 'data-metric="loose"' }) : ''}`, 'calendar', { steps: ['Select an empty hour to plan something there.', 'Drag a task to move it.'], topic: 'plan' });
  const [month, year] = friendlyDate(dates[0], monthFormat).split(' ');
  const archived = archive.length;
  return `<div class="timeline"><section class="timeline-main on-paper" aria-label="Schedule">
      ${pageHeader(state.timelineArchive ? 'Archive' : `${month}, <span class="year">${year}</span>`, { caption: state.timelineArchive ? plural(archived, 'task') : tasks.length ? `${plural(tasks.length, 'task')}, ${formatDuration(total(tasks))} planned` : 'Nothing planned', actions: `${iconButton(`Previous ${unit}`, 'left', { variant: 'secondary', attrs: 'data-action="week" data-value="-1"' })}${button(range, { attrs: 'data-action="week" data-value="0" title="Return to today"' })}${iconButton(`Next ${unit}`, 'chevron', { variant: 'secondary', attrs: 'data-action="week" data-value="1"' })}` }).replace('<div class="page-actions">', `${segments([['cards', 'Cards'], ['blocks', 'Blocks'], ['table', 'Table']], state.timelineMode, 'timeline-mode', 'Timeline layout')}<div class="page-actions">`)}
      ${isDay && !state.timelineArchive ? `<div class="day-picker">${segments(weekOf(state).map(date => [date, `${friendlyDate(date, weekday)} ${Number(date.slice(-2))}`]), dates[0], 'timeline-day', 'Day shown')}</div>` : ''}
      ${body}
      <div class="dock" role="group" aria-label="What is shown">${button('View', { variant: 'ghost', glyph: 'settings', attrs: 'data-popover="timeline-settings" aria-label="View options" aria-expanded="false"' })}
        <span class="dock-kinds">${kinds.map(([key, kind]) => filterChip(kind.label, { tone: kind.tone, pressed: state.timelineType === key, attrs: `data-action="timeline-type" data-value="${key}"` })).join('')}</span>
        <label class="search-box">${icon('search', 16)}<input type="search" id="timeline-search" spellcheck="false" autocomplete="off" maxlength="80" placeholder="Filter" aria-label="Filter tasks" value="${safe(state.timelineQuery)}"></label>
        <label><span class="sr-only">Project</span>${select('project', [['', 'All projects'], ...activeProjects(state.db).map(item => [item.id, item.name])], state.project, { id: 'timeline-project', attrs: 'data-change="project"' })}</label>
        ${button(`Archived ${archived}`, { variant: 'ghost', glyph: 'archive', attrs: `data-action="timeline-archive" aria-pressed="${state.timelineArchive}"` })}</div>
    </section>
    ${stats(tasks, dates)}
    <aside class="queue" aria-labelledby="queue-title">${sectionHeader(`Up next <span class="year">${queue.length}</span>`, filterChip('High priority', { pressed: state.priorityOnly, attrs: 'data-action="timeline-priority"' }), { id: 'queue-title' })}
      <div class="card-stack" id="queue-list">${queue.length ? queue.map(task => taskCard(state.db, task, 'queue')).join('') : nothingNext}</div></aside>
  </div>`;
}
