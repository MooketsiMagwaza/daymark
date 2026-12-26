import {
  addDays, dateFormat, demoDay, friendlyDate, friendlyTime, icon, iconButton, minutes,
  monthFormat, projects, safe, sorted, timelineEnd, timelineSlotSize, timelineStart, toTime, types,
} from './data.js';

const weekdayFormat = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });
const typeEntries = Object.entries(types);
const typeIcons = Object.fromEntries(typeEntries.map(([key, type]) => [key, icon(type.icon, 13)]));
const calendarTones = { sync: 'calendar-yellow', design: 'calendar-blue', roadmap: 'calendar-violet', audit: 'calendar-pink', demo: 'calendar-blue', retro: 'calendar-green' };

function morphArrow() {
  return `<span class="morph-action" aria-hidden="true">
    <svg class="icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
      <path class="morph-stem" d="M6 18 L18 6"/><path class="morph-tip" d="M8 6 L18 6 L18 16"/>
    </svg></span>`;
}

function matchesQuery(task, query) {
  return [task.title, task.project, types[task.type].label].some(text => text.toLowerCase().includes(query));
}

function taskTime(task) {
  return `<time datetime="${safe(task.date)}T${safe(task.time)}">${friendlyTime(task.time)}</time>`;
}

function durationLabel(total) {
  const hours = Math.floor(total / 60);
  const remaining = total % 60;
  return [hours && `${hours}h`, remaining && `${remaining}m`].filter(Boolean).join(' ') || '0m';
}

function teamChips(task) {
  const team = projects.find(project => project.name === task.project)?.team || [];
  return `<span class="queue-team" aria-label="${safe(task.project)} team">${team.map(person => `<i data-person="${person}" aria-hidden="true">${person}</i>`).join('')}</span>`;
}

function calendarCard(task, top, height, layer) {
  const kind = types[task.type];
  const checklist = task.checklist || [];
  return `<article class="timeline-card ${kind.tone} ${calendarTones[task.id] || ''} ${task.status === 'done' ? 'completed' : ''} ${task.type === 'focus' && height >= 61 ? 'art-card' : ''}" data-event="${safe(task.id)}" style="--top:${top}px;--height:${height}px;--offset:${Math.min(3, layer) * 9}px;--layer:${layer + 1}">
    <button type="button" class="timeline-open" data-task="${safe(task.id)}"><span class="calendar-card-time">${typeIcons[task.type]}${taskTime(task)}</span><strong>${safe(task.title)}</strong>${height >= 57 ? `<small>${safe(task.project)}</small>` : ''}
      ${height >= 70 ? `<span class="calendar-card-footer">${teamChips(task)}${checklist.length ? `<small>${checklist.filter(item => item.done).length}/${checklist.length} steps</small>` : ''}</span>` : ''}
    </button>
    <button type="button" class="drag-handle" data-drag="${safe(task.id)}" aria-label="Move ${safe(task.title)}" aria-describedby="timeline-keys">${icon('grip', 14)}</button>
    ${height >= 40 ? iconButton(`Actions for ${safe(task.title)}`, 'more', `data-popover="event" data-id="${safe(task.id)}" aria-expanded="false"`, 'calendar-event-menu') : ''}
  </article>`;
}

function calendarGrid(tasks, dates, slot, mode) {
  const hours = (timelineEnd - timelineStart) / 60;
  return `<p class="sr-only" id="timeline-keys">On the move handle, use the left and right arrows to change day and the up and down arrows to change time in thirty-minute steps. Enter opens details.</p>
    <div class="timeline-scroll" tabindex="0" role="region" aria-label="Scrollable timeline">
      <div class="timeline-grid" style="--slot:${slot}px;--days:${dates.length};--hours:${hours}" data-mode="${mode}">
        <div class="timeline-corner"><span>Time</span></div>
        ${dates.map(date => `<div class="day-head ${date === demoDay ? 'is-today' : ''}"><strong>${Number(date.slice(-2))}</strong><span>${friendlyDate(date, weekdayFormat)}</span></div>`).join('')}
        <div class="time-rail">${Array.from({length: hours}, (_, index) => `<div>${friendlyTime(toTime(timelineStart + index * 60)).replace(':00', '')}</div>`).join('')}</div>
        ${dates.map(date => {
          const items = tasks.filter(task => task.date === date);
          const layerEnds = [];
          return `<div class="day-column ${date === demoDay ? 'is-today' : ''}" data-date="${date}">
            ${items.map(task => {
              const top = (minutes(task.time) - timelineStart) * slot / 60;
              const height = Math.min(hours * slot - top, Math.max(mode === 'blocks' ? 26 : 35, task.duration * slot / 60));
              const firstClearLayer = layerEnds.findIndex(end => end <= top);
              const layer = firstClearLayer < 0 ? layerEnds.length : firstClearLayer;
              layerEnds[layer] = top + height;
              return calendarCard(task, top, height, layer);
            }).join('')}
          </div>`;
        }).join('')}
      </div>
    </div>`;
}

function timelineList(tasks, archived) {
  return `<div class="timeline-records">
    ${!tasks.length ? `<div class="timeline-empty"><strong>${archived ? 'The archive is empty' : 'No tasks in this view'}</strong><p>${archived ? 'Archived tasks are kept here and can be restored.' : 'Change the date range or clear your filters.'}</p></div>` :
      `<table><thead><tr><th>Task</th><th>Day and time</th><th>Duration</th><th>${archived ? 'Restore' : 'Status'}</th></tr></thead>
        <tbody>${tasks.map(task => `<tr><td><button type="button" class="record-title ${types[task.type].tone}" data-task="${safe(task.id)}"><i></i><span><strong>${safe(task.title)}</strong><small>${safe(task.project)}</small></span></button></td>
          <td>${friendlyDate(task.date, dateFormat)} · ${taskTime(task)}</td><td>${durationLabel(task.duration)}</td>
          <td>${archived ? `<button type="button" class="button secondary restore-task" data-action="archive-task" data-id="${safe(task.id)}">Restore</button>` : `<span class="record-status">${task.status === 'done' ? 'Complete' : 'Open'}</span>`}</td></tr>`).join('')}</tbody></table>`}
  </div>`;
}

function typeBreakdown(tasks) {
  const values = typeEntries.map(([key, kind]) => ({
    ...kind, count: tasks.filter(task => task.type === key).length,
  }));
  let offset = 0;
  const slices = values.filter(value => value.count).map(value => {
    const start = offset;
    offset += value.count / tasks.length * 100;
    return `var(--mix-${value.tone}) ${start}% ${offset}%`;
  });
  return `<div class="type-breakdown">
    <div class="mix-ring" aria-hidden="true" style="--mix-gradient:${slices.length ? `conic-gradient(${slices.join(',')})` : 'var(--stat-track)'}"><span>${tasks.length}<small>tasks</small></span></div>
    <dl>${values.map(value => `<div class="${value.tone}"><dt><i></i>${value.label}</dt><dd>${value.count}</dd></div>`).join('')}</dl>
  </div>`;
}

function timelineStats(tasks, dates) {
  const done = tasks.filter(task => task.status === 'done').length;
  const percent = tasks.length ? Math.round(done * 100 / tasks.length) : 0;
  const byDay = dates.map(date => {
    const dayTasks = tasks.filter(task => task.date === date);
    const finished = dayTasks.filter(task => task.status === 'done').reduce((total, task) => total + task.duration, 0);
    const scheduled = dayTasks.reduce((total, task) => total + task.duration, 0);
    return { date, finished, scheduled };
  });
  const maxDay = Math.max(60, ...byDay.map(day => day.scheduled));
  const planned = byDay.reduce((total, day) => total + day.scheduled, 0);
  return `<div class="timeline-stats" aria-label="Schedule analytics">
    <section class="timeline-stat"><div class="stat-heading"><h2><button type="button" data-metric="schedule-progress">Task progress ${icon('upRight', 13)}</button></h2></div>
      <div class="completion-gauge" aria-hidden="true" style="--completion:${percent}"><div><strong>${percent}%</strong><small>complete</small></div></div>
      <div class="completion-legend"><span><strong>${done}</strong> Completed</span><span><strong>${tasks.length - done}</strong> Remaining</span></div>
    </section>
    <section class="timeline-stat"><div class="stat-heading"><h2><button type="button" data-metric="schedule-mix">Work mix ${icon('upRight', 13)}</button></h2></div>${typeBreakdown(tasks)}</section>
    <section class="timeline-stat"><div class="stat-heading"><h2>Daily plan</h2><button type="button" data-metric="schedule-plan">${durationLabel(planned)} total ${icon('upRight', 12)}</button></div>
      <div class="daily-plan-bars">${byDay.map(day => `<button class="daily-plan-day" type="button" data-popover="plan" data-day="${friendlyDate(day.date)}" data-date="${day.date}" data-planned="${durationLabel(day.scheduled)}" data-done="${durationLabel(day.finished)}" aria-expanded="false" aria-label="${friendlyDate(day.date)}, ${durationLabel(day.scheduled)} planned, ${durationLabel(day.finished)} complete"><span class="daily-plan-bar"><i style="--planned:${day.scheduled * 100 / maxDay}%;--done:${day.scheduled ? day.finished * 100 / day.scheduled : 0}%"></i></span><small>${friendlyDate(day.date, weekdayFormat)}</small></button>`).join('')}</div>
    </section>
  </div>`;
}

function queueCard(task) {
  const kind = types[task.type];
  const checklist = task.checklist || [];
  const done = checklist.filter(item => item.done).length;
  const progress = checklist.length ? Math.round(done * 100 / checklist.length) : 0;
  return `<article class="queue-card ${kind.tone} queue-${task.type} ${task.id === 'audit' ? 'queue-secondary-design' : ''}">
    <button class="queue-open" type="button" data-task="${safe(task.id)}" aria-label="Open ${safe(task.title)}">
      <span class="queue-card-time">${typeIcons[task.type]} ${friendlyDate(task.date, dateFormat)} · ${taskTime(task)}${task.priority === 'high' ? '<span class="queue-priority">Priority</span>' : ''}</span>
      <strong>${safe(task.title)}</strong>
      ${morphArrow()}
      <span class="queue-note">${safe(task.description || task.project)}</span>
      <span class="queue-meta">${teamChips(task)}<small>${safe(task.project)}</small></span>
      ${checklist.length && task.type !== 'meeting' ? `<span class="queue-progress"><span>${done ? 'In progress' : 'Ready'}</span><i style="--progress:${progress}%"></i><small>${progress}%</small></span>` : ''}
    </button>
    ${task.type === 'meeting' ? `<div class="meeting-strip"><span>${icon('video', 13)} Studio room</span><button type="button" data-action="join-meeting" data-id="${safe(task.id)}">Join meeting ${icon('right', 12)}</button></div>` : ''}
  </article>`;
}

function timelineFilter(type, selected, label, tone) {
  return `<button class="timeline-filter ${tone || ''}" type="button" data-action="timeline-type" data-value="${type}" aria-pressed="${type === selected}">${label}</button>`;
}

export function timelineRecords(state) {
  const weekStart = addDays(demoDay, state.week * 7);
  const dayCount = state.scheduleView === 'workweek' ? 5 : 7;
  const dates = Array.from({ length: dayCount }, (_, index) => addDays(weekStart, index));
  const query = state.timelineQuery.trim().toLowerCase();
  const visible = task => (state.timelineType === 'all' || task.type === state.timelineType) && matchesQuery(task, query);
  const allScheduled = state.tasks.filter(task => !task.archived && dates.includes(task.date));
  return { dates, visible, allScheduled, tasks: sorted(allScheduled.filter(visible)) };
}

export function renderTimeline(state, { segments }) {
  const { dates, visible, allScheduled, tasks } = timelineRecords(state);
  const weekStart = dates[0];
  const end = dates.at(-1);
  const archive = sorted(state.tasks.filter(task => task.archived));
  const queue = tasks.filter(task => task.status === 'open' && (!state.priorityOnly || task.priority === 'high'))
    .sort((left, right) => Number(right.priority === 'high') - Number(left.priority === 'high'));
  const dateRange = `${friendlyDate(weekStart, dateFormat)} – ${friendlyDate(end, dateFormat)}`;
  const settingsButton = '<button class="timeline-option" type="button" data-popover="timeline-settings" aria-expanded="false">';
  return `<div class="timeline-studio">
    <section class="timeline-panel" aria-label="Weekly timeline">
      <div class="timeline-toolbar">
        <div class="timeline-heading"><p class="eyebrow" id="timeline-label">TIMELINE</p><h1 aria-labelledby="timeline-label timeline-month" id="timeline-month">${friendlyDate(weekStart, monthFormat)}</h1></div>
        ${segments([['cards','Cards'],['blocks','Blocks'],['table','Table']], state.timelineMode, 'timeline-mode', 'Timeline layout')}
        <div class="week-controls">${iconButton('Previous week','left','data-action="week" data-value="-1"')}<button class="button secondary" type="button" data-action="week" data-value="0" title="Return to the demo week">${dateRange}</button>${iconButton('Next week','chevron','data-action="week" data-value="1"')}${iconButton('Copy timeline link','link','data-action="copy-timeline"','timeline-copy')}</div>
      </div>
      <div class="calendar-subbar">
        <label class="timeline-search">${icon('search', 15)}<input type="search" id="timeline-search" spellcheck="false" autocomplete="off" maxlength="80" placeholder="Find a task or project" aria-label="Filter timeline tasks" value="${safe(state.timelineQuery)}"></label>
        <div class="calendar-subbar-end"><small aria-live="polite">${state.timelineArchive ? `${archive.length} archived` : `${tasks.length} of ${allScheduled.length} scheduled`}</small>${segments([['workweek','Workweek'],['full','Full week']], state.scheduleView, 'schedule-view', 'Calendar date range')}</div>
      </div>
      ${state.timelineArchive ? timelineList(archive.filter(visible), true) : state.timelineMode === 'table' ? timelineList(tasks, false) : calendarGrid(tasks, dates, timelineSlotSize(state), state.timelineMode)}
      <div class="calendar-dock">
        ${settingsButton}${icon('settings', 15)} <span>Timeline settings</span></button>
        <div class="dock-colors" aria-label="Filter by task type">${typeEntries.map(([key, kind]) => `<button class="${kind.tone}" type="button" title="${kind.label}" aria-label="Filter to ${kind.label.toLowerCase()}" aria-pressed="${state.timelineType === key}" data-action="timeline-type" data-value="${key}"></button>`).join('')}</div>
        <button type="button" class="timeline-option timeline-artwork" data-action="timeline-artwork" aria-pressed="${state.preferences.artwork}">${icon('design', 14)} Card artwork</button>
        <span class="dock-hint">${state.timelineMode === 'table' || state.timelineArchive ? '' : 'Drag a handle to reschedule'}</span>
        <button class="timeline-option archive-toggle" type="button" data-action="timeline-archive" aria-pressed="${state.timelineArchive}">${icon('archive', 15)} ${state.timelineArchive ? 'Back to schedule' : 'Archived'} <span>${archive.length}</span></button>
      </div>
      ${timelineStats(tasks, dates)}
    </section>
    <aside class="timeline-queue" aria-labelledby="queue-title">
      <div class="queue-controls"><div class="queue-date"><span>Task type</span><small>${dateRange}</small></div>
        <div class="queue-filters" role="group" aria-label="Filter schedule by task type">${timelineFilter('all', state.timelineType, 'All')}${typeEntries.map(([key, kind]) => timelineFilter(key, state.timelineType, kind.label, kind.tone)).join('')}</div>
      </div>
      <div class="queue-header"><h2 id="queue-title">Up next <span>${queue.length}</span></h2><button type="button" data-action="timeline-priority" aria-pressed="${state.priorityOnly}">${icon('flag', 13)} Priority</button></div>
      <div class="queue-list">${queue.length ? queue.map(queueCard).join('') : '<div class="queue-empty"><strong>No open tasks here</strong><p>Adjust your filters or add a task.</p><button class="button secondary" type="button" data-action="new">Add task</button></div>'}</div>
    </aside>
    <div class="timeline-tools" role="group" aria-label="Timeline shortcuts">
      ${iconButton('Add to timeline', 'plus', 'data-action="new"', 'rail-new')}
      ${iconButton('Return to demo week', 'calendar', 'data-action="week" data-value="0"')}
      ${iconButton('Calendar display settings', 'settings', 'data-popover="timeline-settings" aria-expanded="false"')}
      ${iconButton('Copy schedule link', 'link', 'data-action="copy-timeline"')}
      ${iconButton(state.timelineArchive ? 'Back to the schedule' : 'Show archived issues', 'archive', `data-action="timeline-archive" aria-pressed="${state.timelineArchive}"`)}
    </div>
  </div>`;
}
