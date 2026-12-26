import { addDays, dateFormat, demoDay, friendlyDate, friendlyTime, icon, minutes, monthFormat, safe, sorted, timelineEnd, timelineSlotSize, timelineStart, toTime, types } from './data.js';
import { formatDuration } from './parse.js';
import { taskCard } from './records.js';
import { taskStage } from './suite-data.js';
import { button, chip, empty, filterChip, iconButton, pageHeader, panel, progress, sectionHeader, segments, toolbar } from './ui.js';

const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });
const kinds = Object.entries(types);

function calendar(tasks, dates, slot, mode) {
  const hours = (timelineEnd - timelineStart) / 60;
  return `<div class="calendar on-paper" id="calendar" tabindex="0" role="region" aria-label="Week calendar">
    <p class="sr-only" id="timeline-keys">Left and right arrows change the day. Up and down arrows change the time by thirty minutes.</p>
    <div class="calendar-grid" style="--slot:${slot}px;--days:${dates.length};--hours:${hours}" data-mode="${mode}">
      <div class="calendar-corner"></div>
      ${dates.map(date => `<div class="day-head ${date === demoDay ? 'is-today' : ''}"><strong>${Number(date.slice(-2))}</strong>${friendlyDate(date, weekday)}</div>`).join('')}
      <div class="time-rail">${Array.from({ length: hours }, (_, index) => `<div>${friendlyTime(toTime(timelineStart + index * 60)).replace(':00', '')}</div>`).join('')}</div>
      ${dates.map(date => {
        const ends = [];
        return `<div class="day-column ${date === demoDay ? 'is-today' : ''}" data-date="${date}" id="day-${date}">${tasks.filter(task => task.date === date).map(task => {
          const top = (minutes(task.time) - timelineStart) * slot / 60;
          const height = Math.min(hours * slot - top, Math.max(32, task.duration * slot / 60));
          const clear = ends.findIndex(end => end <= top);
          const layer = clear < 0 ? ends.length : clear;
          ends[layer] = top + height;
          return taskCard(task, 'event', { height, style: `--top:${top}px;--height:${height}px;--offset:${Math.min(3, layer) * 12}px;--layer:${layer + 1}` });
        }).join('')}</div>`;
      }).join('')}
    </div></div>`;
}

function table(tasks, archived) {
  if (!tasks.length) return `<div class="calendar">${archived ? empty('The archive is empty', 'Archived issues are kept here and can be restored.', '', 'archive') : empty('No issues in this view', 'Change the week or clear the filters.', button('Clear filters', { attrs: 'data-action="timeline-reset"' }), 'calendar')}</div>`;
  return `<div class="calendar"><table class="table"><thead><tr><th>Issue</th><th>Project</th><th>Scheduled</th><th class="number">Duration</th><th>${archived ? '<span class="sr-only">Action</span>' : 'Status'}</th></tr></thead><tbody>
    ${tasks.map(task => `<tr data-context="task" data-id="${safe(task.id)}"><td><button type="button" class="text-link" data-task="${safe(task.id)}"><span class="dot ${types[task.type].tone}"></span>${safe(task.title)}</button></td><td>${safe(task.project)}</td><td>${task.date ? `${friendlyDate(task.date, dateFormat)} · ${friendlyTime(task.time)}` : 'No date'}</td><td class="number">${formatDuration(task.duration)}</td>
      <td>${archived ? button('Restore', { size: 'sm', attrs: `data-action="archive-task" data-id="${safe(task.id)}"` }) : chip(taskStage(task))}</td></tr>`).join('')}</tbody></table></div>`;
}

function stats(tasks, dates) {
  const done = tasks.filter(task => task.status === 'done').length;
  const percent = tasks.length ? Math.round(done * 100 / tasks.length) : 0;
  const total = list => list.reduce((sum, task) => sum + task.duration, 0);
  const plan = dates.map(date => {
    const list = tasks.filter(task => task.date === date);
    return { date, planned: total(list), done: total(list.filter(task => task.status === 'done')) };
  });
  const longest = Math.max(60, ...plan.map(day => day.planned));
  const source = metric => button('Details', { size: 'sm', variant: 'ghost', attrs: `data-metric="${metric}"` });
  return `<div class="timeline-stats" aria-label="Schedule totals">
    ${panel('Progress', `<div class="stat-pair"><strong class="stat-value">${done} of ${tasks.length}</strong><span class="stat-label">issues complete</span></div>${progress(percent)}`, { action: source('schedule-progress') })}
    ${panel('Work mix', `<div class="mix" aria-hidden="true">${kinds.map(([key, kind]) => `<i class="${kind.tone}" style="--count:${tasks.filter(task => task.type === key).length}"></i>`).join('')}</div><dl class="mix-legend">${kinds.map(([key, kind]) => `<div><span class="dot ${kind.tone}"></span><dt>${kind.label}</dt><dd>${tasks.filter(task => task.type === key).length}</dd></div>`).join('')}</dl>`, { action: source('schedule-mix') })}
    ${panel(`Planned ${formatDuration(total(tasks))}`, `<div class="plan">${plan.map(day => `<button type="button" data-popover="plan" data-date="${day.date}" data-planned="${formatDuration(day.planned)}" data-done="${formatDuration(day.done)}" aria-expanded="false" aria-label="${friendlyDate(day.date)}, ${formatDuration(day.planned)} planned, ${formatDuration(day.done)} complete"><span class="plan-bar"><i style="--planned:${day.planned * 100 / longest}%;--done:${day.planned ? day.done * 100 / day.planned : 0}%"></i></span>${friendlyDate(day.date, weekday)}</button>`).join('')}</div>`, { action: source('schedule-plan') })}
  </div>`;
}

export function timelineRecords(state) {
  const start = addDays(demoDay, state.week * 7);
  const dates = Array.from({ length: state.scheduleView === 'workweek' ? 5 : 7 }, (_, index) => addDays(start, index));
  const query = state.timelineQuery.trim().toLowerCase();
  const visible = task => (state.timelineType === 'all' || task.type === state.timelineType) && [task.title, task.project, types[task.type].label].some(text => text.toLowerCase().includes(query));
  const allScheduled = state.tasks.filter(task => !task.archived && dates.includes(task.date));
  return { dates, visible, allScheduled, tasks: sorted(allScheduled.filter(visible)) };
}

export function renderTimeline(state) {
  const { dates, visible, tasks } = timelineRecords(state);
  const archive = sorted(state.tasks.filter(task => task.archived));
  const queue = tasks.filter(task => task.status === 'open' && (!state.priorityOnly || task.priority === 'high'))
    .sort((left, right) => Number(right.priority === 'high') - Number(left.priority === 'high'));
  const range = `${friendlyDate(dates[0], dateFormat)} – ${friendlyDate(dates.at(-1), dateFormat)}`;
  const body = state.timelineArchive ? table(archive.filter(visible), true) : state.timelineMode === 'table' ? table(tasks, false) : calendar(tasks, dates, timelineSlotSize(state), state.timelineMode);
  return `<div class="timeline"><section class="timeline-main" aria-label="Week timeline">
      ${pageHeader(state.timelineArchive ? 'Archive' : friendlyDate(dates[0], monthFormat), { actions: `${iconButton('Previous week', 'left', { attrs: 'data-action="week" data-value="-1"' })}${button(range, { attrs: 'data-action="week" data-value="0" title="Return to the sample week"' })}${iconButton('Next week', 'chevron', { attrs: 'data-action="week" data-value="1"' })}${iconButton('View options', 'settings', { attrs: 'data-popover="timeline-settings" aria-expanded="false"' })}` })}
      ${toolbar(`<label class="search-box">${icon('search', 16)}<input type="search" id="timeline-search" spellcheck="false" autocomplete="off" maxlength="80" placeholder="Filter issues" aria-label="Filter issues" value="${safe(state.timelineQuery)}"></label>${kinds.map(([key, kind]) => filterChip(kind.label, { tone: kind.tone, pressed: state.timelineType === key, attrs: `data-action="timeline-type" data-value="${key}"` })).join('')}`,
        segments([['cards', 'Cards'], ['blocks', 'Blocks'], ['table', 'Table']], state.timelineMode, 'timeline-mode', 'Timeline layout'))}
      ${body}${stats(tasks, dates)}
    </section>
    <aside class="queue" aria-labelledby="queue-title">${sectionHeader(`Up next <small>${queue.length}</small>`, filterChip('Priority', { pressed: state.priorityOnly, attrs: 'data-action="timeline-priority"' }), { id: 'queue-title' })}
      <div class="card-stack" id="queue-list">${queue.length ? queue.map(task => taskCard(task, 'queue')).join('') : empty('Nothing up next', 'Open issues for this week appear here.', button('New issue', { attrs: 'data-action="new"' }), 'calendar')}</div></aside>
  </div>`;
}
