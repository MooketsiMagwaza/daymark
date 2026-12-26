import { createViews } from './workspace.js';
import {
  activityData, createInitialState, types, projects, demoDay, routeLabels, timelineStart, timelineEnd,
  icon, iconButton, safe, addDays, friendlyDate, friendlyTime, minutes, toTime, dateFormat,
} from './data.js';

import { channels, projectProfiles, taskKey, taskStage } from './suite-data.js';
import { portrait, projectStats, projectVisual, relatedLinks } from './suite.js';
import { timelineRecords } from './timeline.js';

const base = document.body.dataset.base;
const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const popover = document.querySelector('#popover');
const toastElement = document.querySelector('#toast');
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const storageKey = 'daymark.demo.v1';

function restore() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; }
  catch { return {}; }
}

const state = createInitialState(currentRoute(), restore());
selectRouteRecord(state.route, new URLSearchParams(location.search).get('id'));
const { pathFor, renderPage } = createViews(state, base);
let loadTimer;
let toastTimer;
let popoverAnchor;
let popoverKind;
let dialogTrigger;
let drag;

function persist() {
  const { tasks, preferences, notificationsRead, suite } = state;
  try { localStorage.setItem(storageKey, JSON.stringify({ tasks, preferences, notificationsRead, suite })); }
  catch { /* The demo is still usable when storage is blocked. */ }
}

function currentRoute() {
  const requested = location.pathname.slice(base.length).replace(/\/$/, '');
  return Object.hasOwn(routeLabels, requested) ? requested : 'home';
}

function animateEnabled() {
  return state.preferences.motion && !systemMotion.matches;
}

function applyTheme() {
  const { theme, palette } = state.preferences;
  document.documentElement.dataset.theme = theme === 'system' ? (systemTheme.matches ? 'dark' : 'light') : theme;
  document.documentElement.dataset.palette = palette;
}

systemTheme.addEventListener('change', applyTheme);

function render({ scene = false, focus = false } = {}) {
  const active = document.activeElement;
  const oldMain = app.querySelector('#main');
  const restoreFocus = !focus && active && app.contains(active) ? active.outerHTML : '';
  const scroller = !scene && app.querySelector('.timeline-scroll');
  const calendarPosition = scroller && { left: scroller.scrollLeft, top: scroller.scrollTop };
  const queueTop = !scene && app.querySelector('.queue-list')?.scrollTop;
  const { preferences, route } = state;
  closePopover(false);
  applyTheme();
  document.documentElement.dataset.motion = preferences.motion ? 'on' : 'off';
  document.documentElement.dataset.artwork = preferences.artwork ? 'on' : 'off';
  document.documentElement.dataset.compact = preferences.compact ? 'on' : 'off';
  document.title = `${routeLabels[route]} · Daymark`;
  app.innerHTML = renderPage({ scene });
  const newMain = app.querySelector('#main');
  if (focus || active === oldMain) newMain.focus({ preventScroll: true });
  else if (restoreFocus) {
    const replacement = [...app.querySelectorAll('a, button, input, select')].find(node => node.outerHTML === restoreFocus);
    replacement?.focus({ preventScroll: true });
  }
  if (calendarPosition) app.querySelector('.timeline-scroll')?.scrollTo(calendarPosition);
  if (queueTop) app.querySelector('.queue-list')?.scrollTo({ top: queueTop });
}

function announce(message) {
  document.querySelector('#announcement').textContent = message;
}

function toast(message) {
  clearTimeout(toastTimer);
  toastElement.innerHTML = `<span class="toast-check">${icon('check', 16)}</span><span>${safe(message)}</span>`;
  toastElement.hidden = false;
  announce(message);
  toastTimer = setTimeout(() => { toastElement.hidden = true; }, 2900);
}

function enterRoute(route, { load = false, focus = true, duration = 420 } = {}) {
  clearTimeout(loadTimer);
  state.route = route;
  state.mobileNav = false;
  state.loading = route === 'dashboard' && load;
  if (route !== 'tasks') state.project = '';
  if (dialog.open) closeDialog(false);
  window.scrollTo(0, 0);
  render({ scene: true, focus });
  if (state.loading) {
    loadTimer = setTimeout(() => {
      state.loading = false;
      render({ scene: true, focus: false });
      announce('Overview loaded');
    }, duration);
  }
}

function selectRouteRecord(route, id) {
  if (!id) return;
  if (route === 'notes' && state.suite.notes.some(note => note.id === id)) state.noteId = id;
  if (route === 'chat' && channels.some(channel => channel.id === id)) state.channel = id;
  if (route === 'mail') {
    const item = state.suite.mail.find(mail => mail.id === id);
    if (!item) return;
    state.mailId = id;
    state.mailFolder = item.folder;
    if (!item.read) {
      item.read = true;
      persist();
    }
  }
}

function navigate(route, { record, ...options } = {}) {
  const url = pathFor(route) + (record ? `?id=${encodeURIComponent(record)}` : '');
  if (location.pathname + location.search !== url) history.pushState(null, '', url);
  selectRouteRecord(route, record);
  enterRoute(route, { load: state.preferences.skeletons, ...options });
}

window.addEventListener('popstate', () => {
  const route = currentRoute();
  if (route === 'home' && state.route === 'home') return;
  selectRouteRecord(route, new URLSearchParams(location.search).get('id'));
  enterRoute(route, { load: state.preferences.skeletons });
});

function openDialog(kind, body, trigger, { morph = false } = {}) {
  closePopover(false);
  dialogTrigger = trigger;
  dialog.className = kind;
  dialog.innerHTML = body;
  if (!dialog.open) dialog.showModal();
  (dialog.querySelector('[autofocus]') || dialog.querySelector('.dialog-header button'))?.focus({ preventScroll: true });
  const source = trigger?.getBoundingClientRect();
  if (morph && source?.width && animateEnabled()) {
    const target = dialog.getBoundingClientRect();
    dialog.animate([
      {
        transformOrigin: 'top left',
        transform: `translate(${source.x - target.x}px, ${source.y - target.y}px) scale(${source.width / target.width}, ${source.height / target.height})`,
        borderRadius: '35px',
        opacity: 0.45,
      },
      { transformOrigin: 'top left', transform: 'none', borderRadius: getComputedStyle(dialog).borderRadius, opacity: 1 },
    ], { duration: 330, easing: 'cubic-bezier(.2,.8,.2,1)' });
  } else if (animateEnabled()) {
    dialog.animate([{ opacity: 0, transform: 'translateY(16px) scale(.98)' }, { opacity: 1, transform: 'none' }], {
      duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)',
    });
  }
}

function closeDialog(returnFocus = true) {
  if (!dialog.open) return;
  const trigger = dialogTrigger;
  dialog.close();
  dialogTrigger = null;
  if (returnFocus) {
    const selector = trigger?.dataset.task ? `[data-task="${CSS.escape(trigger.dataset.task)}"]` : '';
    const target = trigger?.isConnected ? trigger : (selector ? app.querySelector(selector) : null);
    (target || app.querySelector('#main'))?.focus({ preventScroll: true });
  }
}

function dialogHeader(kicker, title) {
  return `<div class="dialog-header"><div><p class="eyebrow">${kicker}</p><h2 id="dialog-title">${title}</h2></div>${iconButton('Close dialog', 'close', 'data-action="close"')}</div>`;
}

function taskForm(task, trigger, defaultType = 'task') {
  const project = task?.project || state.project || projects[0].name;
  const date = task?.date || (state.route === 'timeline' ? addDays(demoDay, state.week * 7) : demoDay);
  openDialog('form-dialog', `${dialogHeader('WORKSPACE', task ? 'Edit issue' : defaultType === 'meeting' ? 'New meeting' : 'New issue')}
    <form id="task-form" data-id="${safe(task?.id)}">
      <label>Task name<input name="title" value="${safe(task?.title)}" placeholder="e.g. Review launch brief" required maxlength="64" autofocus></label>
      <div class="form-pair"><label>Project<select name="project">${projects.map(item => `<option ${item.name === project ? 'selected' : ''}>${item.name}</option>`).join('')}</select></label>
        <label>Type<select name="type">${Object.entries(types).map(([key, item]) => `<option value="${key}" ${key === (task?.type || defaultType) ? 'selected' : ''}>${item.label}</option>`).join('')}</select></label></div>
      <div class="form-pair"><label>Date<input type="date" name="date" required min="2000-01-01" max="2099-12-31" value="${date}"></label>
        <label>Start time<input type="time" name="time" required min="08:00" max="17:30" value="${task?.time || '09:00'}"></label></div>
      <div class="form-pair"><label>Duration<select name="duration">${[30,45,60,90,120].map(value => `<option value="${value}" ${value === (task?.duration || 60) ? 'selected' : ''}>${value} min</option>`).join('')}</select></label>
        <label>Priority<select name="priority"><option value="normal">Normal</option><option value="high" ${task?.priority === 'high' ? 'selected' : ''}>High</option></select></label></div>
      <label>Status<select name="stage" aria-label="Status">${[['todo','To do'],['progress','In progress'],['done','Done']].map(([key, label]) => `<option value="${key}" ${(task?.status === 'done' ? 'done' : task?.stage || 'todo') === key ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      <label>Notes<textarea name="description" rows="3" maxlength="480" placeholder="Add a little context">${safe(task?.description)}</textarea></label>
      <p class="form-error" role="alert" hidden></p>
      <div class="dialog-footer"><button class="button secondary" type="button" data-action="close">Cancel</button><button class="button primary" type="submit">${task ? 'Save changes' : defaultType === 'meeting' ? 'Create meeting' : 'Create issue'}</button></div>
    </form>`, trigger);
}

function taskDetails(task, trigger) {
  const kind = types[task.type];
  const id = safe(task.id);
  const status = task.archived ? 'ARCHIVED' : task.status === 'done' ? 'COMPLETED' : 'OPEN';
  const checklist = task.checklist || [];
  openDialog(`detail-dialog ${kind.tone}`, `${dialogHeader(`${kind.label.toUpperCase()} · ${status}`, safe(task.title))}
    <div class="detail-body"><dl><div><dt>Issue</dt><dd>${safe(taskKey(task))} · ${taskStage(task)}</dd></div><div><dt>Project</dt><dd>${safe(task.project)}</dd></div><div><dt>Scheduled</dt><dd>${friendlyDate(task.date)} at ${friendlyTime(task.time)}</dd></div><div><dt>Duration</dt><dd>${task.duration} minutes</dd></div><div><dt>Priority</dt><dd>${task.priority === 'high' ? 'High' : 'Normal'}</dd></div><div><dt>Source</dt><dd>${task.origin ? safe(routeLabels[task.origin] || 'Workspace') : 'Demo issue record'}</dd></div></dl>
    <h3>Notes</h3><p>${safe(task.description || 'No notes yet.')}</p>
    ${checklist.length ? `<fieldset class="detail-checklist"><legend>Checklist</legend>${checklist.map((item, index) => `<label><input type="checkbox" data-change="checklist" data-id="${id}" data-index="${index}" ${item.done ? 'checked' : ''} ${task.archived ? 'disabled' : ''}><span>${safe(item.label)}</span></label>`).join('')}</fieldset>` : ''}</div>
    <div class="dialog-footer">
      <button class="button secondary" type="button" data-action="archive-task" data-id="${id}">${icon('archive', 15)} ${task.archived ? 'Restore task' : 'Archive'}</button>
      ${task.archived ? '' : `<button class="button secondary" type="button" data-action="edit" data-id="${id}">Edit task</button><button class="button primary" type="button" data-action="status" data-id="${id}">${icon('check', 16)}${task.status === 'done' ? 'Reopen task' : 'Mark complete'}</button>`}
    </div>`, trigger, { morph: true });
}

function searchResults(query = '') {
  const term = query.trim().toLowerCase();
  const notes = term ? state.suite.notes.filter(note => note.title.toLowerCase().includes(term)).slice(0, 5) : [];
  const links = Object.entries(routeLabels).filter(([, label]) => label.toLowerCase().includes(term));
  const matching = term ? state.tasks.filter(task => !task.archived && `${task.title} ${task.project}`.toLowerCase().includes(term)).slice(0, 8) : [];
  return [
    ...matching.map(task => `<button class="search-result" type="button" data-task="${safe(task.id)}">${icon(types[task.type].icon, 17)}<span>${safe(task.title)}<small>${safe(task.project)}</small></span>${icon('upRight', 16)}</button>`),
    ...notes.map(note => `<a class="search-result" href="${pathFor('notes')}?id=${encodeURIComponent(note.id)}" data-route="notes" data-record="${safe(note.id)}">${icon('doc', 17)}<span>${safe(note.title || 'Untitled')}<small>Note</small></span></a>`),
    ...links.map(([route, label]) => `<a class="search-result" href="${pathFor(route)}" data-route="${route}">${icon('right', 17)}<span>${label}</span></a>`),
  ].join('') || '<p class="search-empty">No matches. Try a task, project, or page name.</p>';
}

function openSearch(trigger) {
  if (dialog.open) return;
  openDialog('search-dialog', `${dialogHeader('WORKSPACE', 'Search')}
    <div class="search-field">${icon('search', 19)}<input id="search-input" type="search" aria-label="Search tasks, projects, and pages" placeholder="Search tasks, projects, and pages…" autofocus></div>
    <div id="search-results" class="search-results">${searchResults()}</div>`, trigger);
}

function popoverBody(kind, anchor) {
  if (kind === 'event') {
    const task = state.tasks.find(item => item.id === anchor.dataset.id);
    if (!task) return '';
    const id = safe(task.id);
    return `<div class="event-menu"><strong>${safe(task.title)}</strong><button type="button" data-action="edit" data-id="${id}">${icon('calendar', 15)} Reschedule</button><button type="button" data-action="event-priority" data-id="${id}">${icon('flag', 15)} ${task.priority === 'high' ? 'Clear priority' : 'Mark as priority'}</button><button type="button" data-action="archive-task" data-id="${id}">${icon('archive', 15)} Archive</button></div>`;
  }
  if (kind === 'plan') return `<strong>${safe(anchor.dataset.day)}</strong><p>${safe(anchor.dataset.planned)} planned · ${safe(anchor.dataset.done)} complete</p><button class="button secondary" type="button" data-metric="schedule-day" data-value="${safe(anchor.dataset.date)}">View underlying issues</button>`;
  if (kind === 'timeline-settings') return `<div class="popover-header"><strong>Timeline settings</strong>${iconButton('Close timeline settings','close','data-action="close-popover"')}</div>
    <div class="timeline-preferences"><p>Calendar density</p>
    <div class="segments" role="group" aria-label="Calendar density">${[['regular','Comfortable'], ['compact','Compact']].map(([value, label]) => `<button type="button" data-action="timeline-density" data-value="${value}" aria-pressed="${state.timelineDensity === value}">${label}</button>`).join('')}</div>
    <button type="button" class="button secondary" data-action="timeline-reset">${icon('refresh', 14)} Reset filters and view</button></div>`;
  if (kind === 'chart') return `<strong>${safe(anchor.dataset.day)}</strong><p>${anchor.dataset.focus}h focus time · ${anchor.dataset.collab}h collaboration</p><button class="button secondary" type="button" data-metric="activity-day" data-value="${safe(anchor.dataset.index)}">View source</button>`;
  if (kind === 'profile') return `<strong>${safe(state.preferences.name)}</strong><p>Studio workspace</p><a class="button secondary" href="${pathFor('settings')}" data-route="settings">${icon('settings', 17)} Settings</a>`;
  return `<div class="popover-header"><strong>Notifications</strong>${iconButton('Close notifications','close','data-action="close-popover"')}</div>
    ${state.notificationsRead ? '<p>You’re all caught up.</p>' : '<p><strong>Demo workspace ready</strong><br>Your timeline has sample tasks to explore.</p><button class="button secondary" type="button" data-action="read">Mark as read</button>'}`;
}

function openPopover(anchor, kind) {
  if (popoverAnchor === anchor) { closePopover(true); return; }
  closePopover(false);
  popoverAnchor = anchor;
  popoverKind = kind;
  const labels = { event: 'Task actions', chart: 'Activity details', plan: 'Daily plan details', profile: 'Profile options', 'timeline-settings': 'Timeline settings', notifications: 'Notifications' };
  popover.setAttribute('role', 'region');
  popover.setAttribute('aria-label', labels[kind]);
  anchor.setAttribute('aria-expanded', 'true');
  anchor.setAttribute('aria-controls', 'popover');
  popover.className = `popover popover-${kind}`;
  popover.innerHTML = popoverBody(kind, anchor);
  popover.hidden = false;
  positionPopover();
  popover.querySelector('button, a')?.focus({ preventScroll: true });
}

function positionPopover() {
  if (popover.hidden || !popoverAnchor?.isConnected) return;
  const rect = popoverAnchor.getBoundingClientRect();
  const scroller = popoverAnchor.closest('.timeline-scroll, .queue-list');
  if (scroller) {
    const clip = scroller.getBoundingClientRect();
    if (rect.bottom <= clip.top || rect.top >= clip.bottom || rect.right <= clip.left || rect.left >= clip.right) {
      closePopover(false);
      return;
    }
  }
  const visible = window.visualViewport;
  const topEdge = visible?.offsetTop ?? 0;
  const leftEdge = visible?.offsetLeft ?? 0;
  const width = visible?.width ?? window.innerWidth;
  const height = visible?.height ?? window.innerHeight;
  if (rect.bottom < topEdge || rect.top > topEdge + height || rect.right < leftEdge || rect.left > leftEdge + width) {
    closePopover(false);
    return;
  }
  const pad = 10;
  const gap = 9;
  const fromTop = rect.top - topEdge - gap - pad;
  const fromBottom = topEdge + height - rect.bottom - gap - pad;
  popover.style.removeProperty('width');
  popover.style.removeProperty('max-height');
  const panel = popover.getBoundingClientRect();
  const above = fromBottom < panel.height && fromTop > fromBottom;
  const sheet = (width < 480 || Math.max(fromTop, fromBottom) < panel.height);
  const maxHeight = sheet ? height - pad * 2 : Math.max(50, above ? fromTop : fromBottom);
  popover.style.maxHeight = `${maxHeight}px`;
  if (sheet) popover.style.width = `${width - pad * 2}px`;
  const actual = popover.getBoundingClientRect();
  const proposedLeft = popoverKind === 'profile' ? rect.left : rect.right - actual.width;
  const left = sheet ? leftEdge + pad : Math.min(leftEdge + width - actual.width - pad, Math.max(leftEdge + pad, proposedLeft));
  const proposedTop = above ? rect.top - gap - actual.height : rect.bottom + gap;
  const top = sheet ? topEdge + height - actual.height - pad : Math.max(topEdge + pad, Math.min(topEdge + height - actual.height - pad, proposedTop));
  popover.style.left = `${left}px`;
  popover.style.top = `${top}px`;
}

function closePopover(returnFocus) {
  if (popover.hidden) return;
  const anchor = popoverAnchor;
  anchor?.setAttribute('aria-expanded', 'false');
  popover.hidden = true;
  popoverAnchor = null;
  popoverKind = null;
  if (returnFocus && anchor?.isConnected) anchor.focus({ preventScroll: true });
}

window.addEventListener('resize', positionPopover);
window.addEventListener('scroll', positionPopover, { capture: true, passive: true });
window.visualViewport?.addEventListener('resize', positionPopover);
window.visualViewport?.addEventListener('scroll', positionPopover);
window.matchMedia('(max-width: 860px)').addEventListener('change', () => {
  if (state.mobileNav) {
    state.mobileNav = false;
    render();
  }
});

function setStatus(id, trigger) {
  const task = state.tasks.find(item => item.id === id);
  if (!task) return;
  const inDialog = dialog.open;
  const source = dialogTrigger;
  task.status = task.status === 'open' ? 'done' : 'open';
  if (task.status === 'open' && task.stage === 'done') task.stage = 'todo';
  persist();
  render();
  if (inDialog) {
    taskDetails(task, source?.isConnected ? source : app.querySelector(`[data-task="${CSS.escape(id)}"]`));
  } else if (trigger) {
    (app.querySelector(`[data-action="status"][data-id="${CSS.escape(id)}"]`) || app.querySelector('#main'))?.focus({ preventScroll: true });
  }
  toast(task.status === 'done' ? 'Task marked complete' : 'Task reopened');
}

function archiveTask(id) {
  const task = state.tasks.find(item => item.id === id);
  if (!task) return;
  task.archived = !task.archived;
  if (dialog.open) closeDialog(false);
  persist();
  render();
  const next = task.archived ? app.querySelector('.archive-toggle') :
    app.querySelector(`[data-action="archive-task"][data-id="${CSS.escape(id)}"]`) || app.querySelector('.archive-toggle');
  (next || app.querySelector('#main'))?.focus({ preventScroll: true });
  toast(task.archived ? 'Task archived' : 'Task restored to the schedule');
}

async function copyTimelineLink(control) {
  const url = new URL(pathFor('timeline'), location.href).href;
  try {
    await navigator.clipboard.writeText(url);
    toast('Timeline link copied');
  } catch {
    openDialog('search-dialog', `${dialogHeader('TIMELINE', 'Share the timeline')}
      <div class="search-field"><input aria-label="Timeline link" value="${safe(url)}" readonly autofocus></div>`, control);
    dialog.querySelector('input')?.select();
  }
}

function setProject(value) {
  state.project = value;
  state.filter = 'all';
  if (state.route === 'tasks') render();
  else navigate('tasks');
}

function replay() {
  navigate('dashboard', { load: true, duration: 850 });
}

function localId() {
  return globalThis.crypto?.randomUUID?.() ?? `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function localTime() {
  return new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date());
}

function recordRows(tasks) {
  return tasks.length ? `<div class="record-rows">${tasks.map(task => `<button type="button" class="record-link" data-task="${safe(task.id)}">${icon(types[task.type].icon, 16)}<span><strong>${safe(task.title)}</strong><small>${safe(taskKey(task))} · ${friendlyDate(task.date)} · ${task.duration} min · ${taskStage(task)}</small></span>${icon('upRight', 14)}</button>`).join('')}</div>` : '<p class="source-caption">No issues match this view.</p>';
}

function openProject(name, trigger) {
  const profile = projectProfiles.find(item => item.name === name);
  if (!profile) return;
  const { tasks, completed, percent } = projectStats(state, name);
  const notes = state.suite.notes.filter(note => note.project === name);
  openDialog(`detail-dialog project-detail ${profile.tone}`, `
    <div class="project-detail-hero">${dialogHeader('PROJECT · ' + profile.key, safe(name))}
      ${projectVisual(profile, base)}<div class="project-detail-summary"><p>${profile.summary}</p><strong>${percent}%</strong><small>${completed} of ${tasks.length} issues complete</small></div>
    </div>
    <div class="detail-body"><dl><div><dt>Project owner</dt><dd>${profile.owner}</dd></div><div><dt>Source</dt><dd>Completed issues ÷ all active project issues</dd></div></dl>
      <h3>Issues behind this project</h3>${recordRows(tasks)}
      ${notes.length ? `<h3>Project notes</h3>${notes.map(note => `<a class="record-link" href="${pathFor('notes')}?id=${encodeURIComponent(note.id)}" data-route="notes" data-record="${safe(note.id)}">${icon('doc', 16)} ${safe(note.title || 'Untitled')}</a>`).join('')}` : ''}
    </div><div class="dialog-footer"><button class="button primary" type="button" data-action="project" data-value="${safe(name)}">Open issue list ${icon('right', 16)}</button></div>`, trigger, { morph: true });
}

const dayLabels = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

function activityRows(data, columns) {
  return `<table class="source-table"><thead><tr><th>Day</th>${columns.map(([title]) => `<th>${title}</th>`).join('')}</tr></thead>
    <tbody>${data.map(([day, values]) => `<tr><th>${day}</th>${columns.map(([, index]) => `<td>${index === 2 ? values[0] + values[1] : values[index]}h</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function openMetric(key, value, trigger) {
  let title;
  let body;
  let url = '';
  if (key === 'overview-open' || key === 'overview-done') {
    const status = key === 'overview-done' ? 'done' : 'open';
    const end = addDays(demoDay, state.period === 'today' ? 0 : 6);
    const tasks = state.tasks.filter(task => !task.archived && task.status === status && task.date >= demoDay && task.date <= end);
    title = status === 'done' ? 'Completed issues' : 'Open issues';
    body = `<p class="source-caption">${tasks.length} ${tasks.length === 1 ? 'issue' : 'issues'} scheduled ${state.period === 'today' ? 'on May 19' : 'May 19–25'} with status ${status === 'done' ? 'done' : 'open'}. Archived issues are excluded.</p>${recordRows(tasks)}`;
  } else if (key.startsWith('schedule-')) {
    const { tasks, dates } = timelineRecords(state);
    const done = tasks.filter(task => task.status === 'done').length;
    const total = tasks.reduce((minutes, task) => minutes + task.duration, 0);
    if (key === 'schedule-progress') {
      title = 'Task progress';
      body = `<p class="source-caption">${done} completed ÷ ${tasks.length} scheduled${tasks.length ? ` = ${Math.round(done / tasks.length * 100)}%` : ''}. Uses the dates and filters visible on the timeline.</p>${recordRows(tasks)}`;
    } else if (key === 'schedule-mix') {
      title = 'Work mix';
      body = `<p class="source-caption">Counts the tasks in each type for the dates and filters visible on the timeline.</p><dl class="source-list">${Object.entries(types).map(([type, config]) => `<div><dt>${config.label}</dt><dd>${tasks.filter(task => task.type === type).length}</dd></div>`).join('')}</dl>${recordRows(tasks)}`;
    } else if (key === 'schedule-day' && dates.includes(value)) {
      const dayTasks = tasks.filter(task => task.date === value);
      title = friendlyDate(value);
      body = `<p class="source-caption">Adds the durations of the scheduled issues on this day. The completed portion includes issues marked done.</p>${recordRows(dayTasks)}`;
    } else {
      title = 'Planned time';
      body = `<p class="source-caption">${total} minutes, from the duration of every issue matching the visible schedule and filters. Overlapping slots each count toward planned time.</p>${recordRows(tasks)}`;
    }
  } else {
    const range = key.startsWith('activity-') ? state.activityRange : 'current';
    const values = activityData[range];
    let rows = values.map((value, index) => [dayLabels[index], value]);
    let columns = [['Focused', 0], ['Collaboration', 1]];
    let explanation = 'These are the daily entries in the demo activity log. They are independent of the scheduled durations on the calendar.';
    const titles = { 'activity-focus': 'Focus time', 'activity-collab': 'Collaboration', 'activity-total': 'Total tracked', 'overview-focus': 'Weekly focus report' };
    title = titles[key] || 'Activity log';
    if (key === 'focus-goal') {
      title = 'Focus goal';
      const isWeek = state.period === 'week';
      if (!isWeek) rows = rows.slice(0, 1);
      const hours = rows.reduce((sum, [, entry]) => sum + entry[0], 0);
      const goal = isWeek ? 36 : 5;
      explanation = `${hours} logged focus hours ÷ ${goal} target hours × 100 = ${Math.round(hours / goal * 100)}%. The target and hours are demo values.`;
      columns = [['Focused', 0]];
    } else if (key === 'activity-day' && dayLabels[Number(value)]) {
      title = dayLabels[Number(value)] + ' activity';
      rows = [rows[Number(value)]];
    } else if (key === 'activity-total') columns.push(['Total', 2]);
    else if (key === 'activity-focus' || key === 'overview-focus') columns = [['Focused', 0]];
    else if (key === 'activity-collab') columns = [['Collaboration', 1]];
    const totals = rows.reduce(([focus, collab], [, entry]) => [focus + entry[0], collab + entry[1]], [0, 0]);
    body = `<p class="source-caption">${range === 'current' ? 'May 19–25' : 'May 12–18'}. ${explanation}</p>${activityRows([...rows, ['Total', totals]], columns)}`;
    if (state.route !== 'activity') url = `<a class="button primary" href="${pathFor('activity')}" data-route="activity">Open activity ${icon('right', 16)}</a>`;
  }
  openDialog('detail-dialog lilac source-dialog', `${dialogHeader('DATA SOURCE', title)}<div class="detail-body">${body}</div><div class="dialog-footer">${url}</div>`, trigger);
}

function openRecord(kind, id, trigger) {
  const { notes, messages, mail } = state.suite;
  const item = (kind === 'note' ? notes : kind === 'channel' ? channels : kind === 'mail' ? mail : messages).find(record => record.id === id);
  if (!item) return;
  const title = kind === 'channel' ? '#' + item.name : kind === 'note' ? item.title || 'Untitled' : kind === 'mail' ? item.subject : 'Message details';
  const rows = kind === 'note'
    ? [['Project', item.project], ['Blocks', item.blocks.length], ['Source', item.origin ? 'Created in this browser' : 'Demo notes collection']]
    : kind === 'channel'
      ? [['Topic', item.topic], ['Messages', messages.filter(message => message.channel === id).length], ['Source', 'Posts in this demo channel']]
      : [['Person', item.author || item.person], ['Time', item.time], ['Source', item.origin ? 'Created in this browser' : 'Demo conversation record']];
  const thread = kind === 'message' ? `<section class="thread-replies"><h3>Replies</h3>
    ${messages.filter(reply => reply.parent === item.id).map(reply => `<div class="thread-row">${portrait(reply.initials)}<div><strong>${safe(reply.author)}</strong> <small>${safe(reply.time)}</small><p>${safe(reply.text)}</p></div></div>`).join('') || '<p>Start the thread with a reply.</p>'}
    <form id="thread-form" class="suite-form" data-id="${safe(item.id)}"><label>Reply<textarea name="text" rows="2" required maxlength="1400"></textarea></label><button class="button primary" type="submit">Post reply</button></form></section>` : '';
  openDialog('detail-dialog lilac source-dialog', `${dialogHeader(kind === 'message' ? 'CHAT THREAD' : 'RECORD DETAILS', safe(title))}<div class="detail-body"><dl>${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${safe(value)}</dd></div>`).join('')}</dl>
    ${item.text || item.body ? `<p>${safe(item.text || item.body)}</p>` : ''}${relatedLinks(item, pathFor)}${thread}</div>`, trigger);
}

function saveNote(form) {
  const note = state.suite.notes.find(item => item.id === form.dataset.id);
  if (!note) return null;
  const fields = new FormData(form);
  note.title = fields.get('title');
  note.project = fields.get('project');
  note.blocks.forEach((block, index) => {
    block.text = fields.get(`block-${index}`);
    if (block.type === 'check') block.done = fields.has(`done-${index}`);
  });
  persist();
  return note;
}

function composeMail(trigger, id) {
  const item = state.suite.mail.find(mail => mail.id === id);
  openDialog('form-dialog', `${dialogHeader('DEMO OUTBOX', item ? 'Reply' : 'Compose mail')}
    <form id="mail-form" class="suite-form">
      <label>To<input name="person" value="${safe(item?.person)}" required maxlength="90" autofocus></label>
      <label>Subject<input name="subject" required maxlength="110" value="${item ? 'Re: ' + safe(item.subject) : ''}"></label>
      <label>Message<textarea name="body" required maxlength="2600" rows="6"></textarea></label>
      <div class="dialog-footer"><button class="button secondary" data-action="close" type="button">Cancel</button><button class="button primary" type="submit">Save to outbox</button></div>
    </form>`, trigger);
}

function handleAction(control) {
  const { action, value, id } = control.dataset;
  switch (action) {
    case 'menu':
      state.mobileNav = !state.mobileNav;
      render();
      (state.mobileNav ? app.querySelector('.sidebar a[aria-current]') || app.querySelector('.sidebar .brand') : app.querySelector('.mobile-toggle'))?.focus();
      break;
    case 'new': taskForm(null, control); break;
    case 'new-meeting': taskForm(null, control, 'meeting'); break;
    case 'issue-mode':
      state.issueMode = value;
      render();
      restoreControl(action, value);
      break;
    case 'new-note': {
      const note = { id: localId(), title: '', project: projects[0].name, origin: true, blocks: [{ type: 'text', text: '' }] };
      state.suite.notes.push(note);
      persist();
      navigate('notes', { record: note.id });
      app.querySelector('#note-title')?.focus();
      break;
    }
    case 'note-block': {
      const form = control.form;
      const note = form && saveNote(form);
      if (!note) break;
      note.blocks.push({ type: form.elements.blockType.value, text: '' });
      persist();
      render();
      app.querySelector('.note-block:last-child textarea')?.focus();
      break;
    }
    case 'mail-folder':
      state.mailFolder = value;
      state.mailId = '';
      if (location.search) history.replaceState(null, '', pathFor('mail'));
      render();
      restoreControl(action, value);
      break;
    case 'mail-read': {
      const item = state.suite.mail.find(mail => mail.id === id);
      if (!item) break;
      item.read = !item.read;
      persist();
      render();
      app.querySelector('[data-action="mail-read"]')?.focus();
      break;
    }
    case 'compose-mail': composeMail(control, id); break;
    case 'edit': taskForm(state.tasks.find(task => task.id === id), dialogTrigger || popoverAnchor || control); break;
    case 'search': openSearch(control); break;
    case 'close': closeDialog(); break;
    case 'close-popover': closePopover(true); break;
    case 'read': {
      state.notificationsRead = true;
      persist();
      render();
      app.querySelector('[data-popover="notifications"]')?.focus({ preventScroll: true });
      toast('Notifications marked as read');
      break;
    }
    case 'period': state.period = value; state.activityRange = 'current'; render(); restoreControl(action, value); break;
    case 'filter': state.filter = value; render(); restoreControl(action, value); break;
    case 'project': closeDialog(false); setProject(value); restoreControl(action, value); break;
    case 'clear-filters': setProject(''); app.querySelector('[data-action="filter"]')?.focus(); break;
    case 'week':
      state.timelineArchive = false;
      state.week = value === '0' ? 0 : Math.min(52, Math.max(-52, state.week + Number(value)));
      render();
      restoreControl(action, value);
      break;
    case 'schedule-view': state.scheduleView = value; render(); restoreControl(action, value); break;
    case 'timeline-mode':
      state.timelineMode = value;
      state.timelineArchive = false;
      render();
      restoreControl(action, value);
      break;
    case 'timeline-type': {
      state.timelineType = state.timelineType === value ? 'all' : value;
      const group = control.closest('.dock-colors') ? '.dock-colors' : '.queue-filters';
      render();
      app.querySelector(`${group} [data-value="${CSS.escape(value)}"]`)?.focus({ preventScroll: true });
      break;
    }
    case 'timeline-archive':
      state.timelineArchive = !state.timelineArchive;
      render();
      app.querySelector('.archive-toggle')?.focus({ preventScroll: true });
      break;
    case 'timeline-priority':
      state.priorityOnly = !state.priorityOnly;
      render();
      app.querySelector('[data-action="timeline-priority"]')?.focus({ preventScroll: true });
      break;
    case 'timeline-artwork':
      state.preferences.artwork = !state.preferences.artwork;
      persist();
      render();
      app.querySelector('.timeline-artwork')?.focus({ preventScroll: true });
      break;
    case 'timeline-density':
      state.timelineDensity = value;
      render();
      app.querySelector('[data-popover="timeline-settings"]')?.focus({ preventScroll: true });
      break;
    case 'timeline-reset':
      Object.assign(state, { timelineQuery: '', timelineType: 'all', priorityOnly: false, timelineMode: 'cards', timelineArchive: false, timelineDensity: 'regular', scheduleView: 'workweek' });
      render();
      app.querySelector('[data-popover="timeline-settings"]')?.focus({ preventScroll: true });
      break;
    case 'event-priority': {
      const task = state.tasks.find(item => item.id === id);
      if (!task) break;
      task.priority = task.priority === 'high' ? 'normal' : 'high';
      persist();
      render();
      app.querySelector(`[data-popover="event"][data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
      toast(task.priority === 'high' ? 'Task marked as priority' : 'Task priority cleared');
      break;
    }
    case 'join-meeting': {
      const task = state.tasks.find(item => item.id === id);
      if (!task) break;
      const members = { AM: state.preferences.name, JL: 'Jules Lee', SK: 'Sam Kim', NV: 'Nora Vega' };
      const team = projects.find(project => project.name === task.project)?.team || [];
      openDialog('meeting-dialog', `${dialogHeader('DEMO MEETING', safe(task.title))}
        <div class="meeting-stage"><h3>Studio room</h3><small>${safe(task.project)} · ${friendlyTime(task.time)} · ${task.duration} min</small>
          <div class="room-team">${team.map(person => `<div>${portrait(person)}<strong>${safe(members[person])}</strong></div>`).join('')}</div></div>
        <div class="dialog-footer room-controls">
          <button class="button secondary" type="button" data-action="room-toggle" data-value="Microphone" aria-pressed="false">Microphone off</button>
          <button class="button secondary" type="button" data-action="room-toggle" data-value="Camera" aria-pressed="false">Camera off</button>
          <button class="button primary" type="button" data-action="close">Leave room</button></div>`, control);
      break;
    }
    case 'room-toggle': {
      const on = control.getAttribute('aria-pressed') === 'false';
      control.setAttribute('aria-pressed', String(on));
      control.textContent = `${value} ${on ? 'on' : 'off'}`;
      break;
    }
    case 'copy-timeline': copyTimelineLink(control); break;
    case 'archive-task': archiveTask(id); break;
    case 'activity-range': state.activityRange = value; render(); restoreControl(action, value); break;
    case 'theme':
    case 'palette':
      state.preferences[action] = value;
      persist();
      render();
      restoreControl(action, value);
      break;
    case 'status': setStatus(id, control); break;
    case 'replay': replay(); break;
  }
}

function restoreControl(action, value) {
  app.querySelector(`[data-action="${action}"][data-value="${CSS.escape(value)}"]`)?.focus({ preventScroll: true });
}

document.addEventListener('click', event => {
  const control = event.target.closest('button, a');
  if (event.target === dialog) {
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialog();
    return;
  }
  if (popoverAnchor && !popover.contains(event.target) && !control?.dataset.popover) closePopover(false);
  if (!control) return;
  if (control.classList.contains('skip-link')) {
    event.preventDefault();
    app.querySelector('#main')?.focus();
  }
  if (control.dataset.route && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    const route = control.dataset.route;
    if (route === 'tasks') {
      state.project = '';
      state.filter = control.dataset.filterLink || 'all';
    }
    if (route === 'activity' && state.route !== 'activity') state.activityRange = 'current';
    navigate(route, { record: control.dataset.record });
  }
  const source = popover.contains(control) ? popoverAnchor : dialog.contains(control) ? dialogTrigger : control;
  if (control.dataset.metric) openMetric(control.dataset.metric, control.dataset.value, source);
  if (control.dataset.projectDetail) openProject(control.dataset.projectDetail, source);
  if (control.dataset.recordDetail) openRecord(control.dataset.recordDetail, control.dataset.id, source);
  if (control.dataset.action) handleAction(control);
  if (control.dataset.popover) openPopover(control, control.dataset.popover);
  if (control.dataset.task) {
    const task = state.tasks.find(item => item.id === control.dataset.task);
    if (task) taskDetails(task, dialog.contains(control) ? dialogTrigger : control);
  }
  if (control.dataset.drag && control.isConnected && !drag) {
    const task = state.tasks.find(item => item.id === control.dataset.drag);
    if (task) taskDetails(task, control);
  }
});

document.addEventListener('input', event => {
  if (event.target.id === 'search-input') {
    const results = document.querySelector('#search-results');
    results.innerHTML = searchResults(event.target.value);
    announce(`${results.querySelectorAll('.search-result').length} results`);
  }
  if (event.target.id === 'timeline-search') {
    const { value, selectionStart, selectionEnd } = event.target;
    state.timelineQuery = value;
    render();
    const field = app.querySelector('#timeline-search');
    field?.focus({ preventScroll: true });
    field?.setSelectionRange(selectionStart, selectionEnd);
  }
  if (event.target.form?.id === 'note-form') saveNote(event.target.form);
  if (event.target.form?.id === 'task-form') event.target.form.querySelector('.form-error').hidden = true;
});

document.addEventListener('change', event => {
  const control = event.target;
  if (control.form?.id === 'note-form') saveNote(control.form);
  if (control.dataset.change === 'project') {
    setProject(control.value);
    app.querySelector('[data-change="project"]')?.focus({ preventScroll: true });
  }
  if (control.dataset.change === 'checklist') {
    const task = state.tasks.find(item => item.id === control.dataset.id);
    const item = task?.checklist?.[Number(control.dataset.index)];
    if (!item || task.archived) return;
    item.done = control.checked;
    persist();
    render();
    announce(item.done ? 'Checklist step complete' : 'Checklist step reopened');
  }
  if (control.dataset.change === 'setting') {
    state.preferences[control.name] = control.checked;
    persist();
    render();
    app.querySelector(`[data-change="setting"][name="${CSS.escape(control.name)}"]`)?.focus();
    announce('Preference saved');
  }
});

document.addEventListener('submit', event => {
  const form = event.target;
  event.preventDefault();
  const values = Object.fromEntries(new FormData(form));
  if (form.id === 'note-form') {
    saveNote(form);
    render();
    toast('Page saved');
  }
  if (['chat-form', 'thread-form'].includes(form.id) && values.text.trim()) {
    const author = state.preferences.name;
    const isThread = form.id === 'thread-form';
    const parent = isThread ? state.suite.messages.find(message => message.id === form.dataset.id && !message.parent) : null;
    if (isThread && !parent) return;
    state.suite.messages.push({
      id: localId(), channel: parent?.channel || form.dataset.id, parent: parent?.id,
      author, initials: author.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(),
      text: values.text.trim(), time: localTime(), origin: true,
    });
    persist();
    render();
    if (isThread) {
      openRecord('message', parent.id, dialogTrigger);
      dialog.querySelector('#thread-form textarea')?.focus({ preventScroll: true });
    } else {
      const log = app.querySelector('.chat-log');
      if (log) log.scrollTop = log.scrollHeight;
      app.querySelector('#chat-message')?.focus({ preventScroll: true });
    }
    announce(isThread ? 'Reply posted' : 'Message posted in the demo channel');
  }
  if (form.id === 'mail-form' && [values.person, values.subject, values.body].every(value => value.trim())) {
    const item = { id: localId(), person: values.person.trim(), subject: values.subject.trim(), body: values.body.trim(), time: localTime(), initials: '↗', folder: 'outbox', read: true, origin: true };
    state.suite.mail.unshift(item);
    persist();
    closeDialog(false);
    navigate('mail', { record: item.id });
    toast('Message saved to the demo outbox');
  }
  if (form.id === 'profile-form') {
    const name = values.name.trim();
    if (!name) {
      const input = form.elements.name;
      input.value = '';
      input.reportValidity();
      return;
    }
    state.preferences.name = name;
    persist();
    render();
    toast('Display name saved');
  }
  if (form.id === 'task-form') {
    const task = state.tasks.find(item => item.id === form.dataset.id);
    const error = form.querySelector('.form-error');
    if (!values.title.trim() || minutes(values.time) + Number(values.duration) > timelineEnd) {
      error.hidden = false;
      error.textContent = !values.title.trim() ? 'Enter a task name.' : 'Choose a start and duration that end by 6:00 PM.';
      return;
    }
    values.title = values.title.trim();
    values.description = values.description.trim();
    values.duration = Number(values.duration);
    values.status = values.stage === 'done' ? 'done' : 'open';
    if (task) Object.assign(task, values);
    else {
      const issueNumber = Math.max(199, ...state.tasks.map(item => item.issueNumber || 0)) + 1;
      state.tasks.push({ ...values, id: localId(), issueNumber, origin: state.route });
    }
    persist();
    closeDialog();
    render();
    toast(task ? 'Task updated' : 'Task created');
  }
});

dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(); });

document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    const search = app.querySelector('.workspace-search, .mobile-search');
    openSearch(search?.checkVisibility({ checkVisibilityCSS: true }) ? search : app.querySelector('.mobile-search') || document.activeElement);
  }
  if (event.key === 'Escape') {
    if (dialog.open) {
      event.preventDefault();
      closeDialog();
      return;
    }
    if (drag) finishDrag(false);
    else if (!popover.hidden) closePopover(true);
    else if (state.mobileNav && !dialog.open) {
      state.mobileNav = false;
      render();
      app.querySelector('.mobile-toggle')?.focus();
    }
  }
  if (event.target.id === 'search-input' && event.key === 'ArrowDown') {
    event.preventDefault();
    document.querySelector('.search-result')?.focus();
  }
  if (event.target.classList.contains('search-result') && ['ArrowDown','ArrowUp'].includes(event.key)) {
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? event.target.nextElementSibling : event.target.previousElementSibling;
    (next || document.querySelector('#search-input'))?.focus();
  }
  const id = event.target.dataset.drag;
  if (id && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
    event.preventDefault();
    const task = state.tasks.find(item => item.id === id);
    const days = { ArrowLeft: -1, ArrowRight: 1 };
    const shifts = { ArrowUp: -30, ArrowDown: 30 };
    const date = addDays(task.date, days[event.key] || 0);
    const weekStart = addDays(demoDay, state.week * 7);
    if (date < weekStart || date > addDays(weekStart, state.scheduleView === 'workweek' ? 4 : 6)) { announce('Week boundary'); return; }
    const nextTime = clamp(minutes(task.time) + (shifts[event.key] || 0), timelineStart, timelineEnd - task.duration);
    moveTask(task, date, toTime(nextTime));
    app.querySelector(`[data-drag="${CSS.escape(id)}"]`)?.focus();
  }
});

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function resisted(value, low, high) {
  const edge = clamp(value, low, high);
  const difference = value - edge;
  return edge + (difference * 0.28) / (1 + Math.abs(difference) / 110);
}

function moveTask(task, date, time) {
  if (task.date === date && task.time === time) return;
  task.date = date;
  task.time = time;
  persist();
  render();
  toast(`Moved to ${friendlyDate(date)} at ${friendlyTime(time)}`);
}

document.addEventListener('pointerdown', event => {
  const handle = event.target.closest('[data-drag]');
  if (!handle || event.button !== 0 || drag) return;
  const source = handle.closest('.timeline-card');
  drag = {
    pointer: event.pointerId, x: event.clientX, y: event.clientY,
    startX: event.clientX, startY: event.clientY, handle, source,
    task: state.tasks.find(item => item.id === handle.dataset.drag),
    columns: [...app.querySelectorAll('.day-column')],
    scroller: app.querySelector('.timeline-scroll'), active: false, frame: 0,
  };
  handle.setPointerCapture(event.pointerId);
});

function beginDrag() {
  const { source, task } = drag;
  const rect = source.getBoundingClientRect();
  drag.active = true;
  drag.offsetX = drag.startX - rect.left;
  drag.offsetY = drag.startY - rect.top;
  drag.source.classList.add('drag-source');
  drag.preview = document.createElement('div');
  drag.preview.className = `drag-preview ${types[task.type].tone}`;
  drag.preview.style.width = `${Math.max(rect.width, 136)}px`;
  drag.preview.innerHTML = `<strong>${safe(task.title)}</strong><small></small>`;
  drag.preview.setAttribute('aria-hidden', 'true');
  document.body.append(drag.preview);
  drag.target = document.createElement('div');
  drag.target.className = 'drag-target';
  drag.target.setAttribute('aria-hidden', 'true');
  drag.target.style.height = `${rect.height}px`;
  document.body.classList.add('is-dragging');
}

function projectDrag() {
  if (!drag?.active) return;
  const { x, y, columns, task, preview, target, offsetX, offsetY, scroller } = drag;
  const first = columns[0].getBoundingClientRect();
  const last = columns.at(-1).getBoundingClientRect();
  const bounds = scroller.getBoundingClientRect();
  const left = clamp(resisted(x - offsetX, Math.max(first.left, bounds.left), Math.min(last.right, bounds.right) - 40), 2, window.innerWidth - 70);
  const slotPixels = first.height * 60 / (timelineEnd - timelineStart);
  const rawY = y - offsetY - first.top;
  const bottom = (timelineEnd - timelineStart - task.duration) * slotPixels / 60;
  const top = first.top + resisted(rawY, 0, bottom);
  const index = clamp(Math.floor((x - first.left) / first.width), 0, columns.length - 1);
  const latest = timelineEnd - task.duration;
  const slot = timelineStart + Math.round(rawY * 60 / slotPixels / 30) * 30;
  const time = clamp(slot, timelineStart, latest - latest % 30);
  const column = columns[index];
  drag.date = column.dataset.date;
  drag.time = toTime(time);
  if (target.parentElement !== column) column.append(target);
  target.style.top = `${(time - timelineStart) * slotPixels / 60}px`;
  preview.style.transform = `translate3d(${left}px, ${clamp(top, 2, window.innerHeight - 38)}px, 0) rotate(2deg)`;
  preview.querySelector('small').textContent = `${friendlyDate(drag.date, dateFormat)} · ${friendlyTime(drag.time)}`;
}

function dragFrame() {
  if (!drag?.active) return;
  const bounds = drag.scroller.getBoundingClientRect();
  if (drag.x > bounds.right - 36) drag.scroller.scrollLeft += 9;
  if (drag.x < bounds.left + 60) drag.scroller.scrollLeft -= 9;
  if (drag.y > bounds.bottom - 30) drag.scroller.scrollTop += 7;
  if (drag.y < bounds.top + 62) drag.scroller.scrollTop -= 7;
  if (drag.y > window.innerHeight - 38) window.scrollBy(0, 9);
  if (drag.y < 38) window.scrollBy(0, -9);
  projectDrag();
  drag.frame = requestAnimationFrame(dragFrame);
}

function finishDrag(commit) {
  if (!drag) return;
  const session = drag;
  drag = null;
  cancelAnimationFrame(session.frame);
  if (session.handle.hasPointerCapture(session.pointer)) session.handle.releasePointerCapture(session.pointer);
  if (!session.active) return;
  session.source.classList.remove('drag-source');
  session.preview.remove();
  session.target.remove();
  document.body.classList.remove('is-dragging');
  if (commit && session.date) {
    moveTask(session.task, session.date, session.time);
    const placed = app.querySelector(`[data-event="${CSS.escape(session.task.id)}"]`);
    if (placed && animateEnabled()) placed.animate([
      { transform: 'scale(.96)', opacity: .75 }, { transform: 'scale(1)', opacity: 1 },
    ], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
  } else {
    announce('Move canceled');
  }
  // A drag can end on the same handle that received pointerdown. Suppress that synthetic click.
  const ignoreClick = event => { event.preventDefault(); event.stopImmediatePropagation(); };
  document.addEventListener('click', ignoreClick, { capture: true, once: true });
  setTimeout(() => document.removeEventListener('click', ignoreClick, true), 0);
}

document.addEventListener('pointermove', event => {
  if (drag?.pointer !== event.pointerId) return;
  drag.x = event.clientX;
  drag.y = event.clientY;
  if (!drag.active && Math.hypot(drag.x - drag.startX, drag.y - drag.startY) >= 6) {
    beginDrag();
    dragFrame();
  }
});
document.addEventListener('pointerup', event => { if (drag?.pointer === event.pointerId) finishDrag(true); });
document.addEventListener('pointercancel', event => { if (drag?.pointer === event.pointerId) finishDrag(false); });
document.addEventListener('lostpointercapture', event => { if (drag?.pointer === event.pointerId) finishDrag(false); });

render();
