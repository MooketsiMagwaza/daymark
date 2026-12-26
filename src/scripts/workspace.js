import {
  activityData, addDays, colorModes, palettes, dateFormat, demoDay, friendlyDate, friendlyTime,
  icon, iconButton, mainNav, connectNav, projects, routeLabels, safe, sorted, types,
} from './data.js';
import { renderTimeline } from './timeline.js';
import { createSuiteViews } from './suite.js';
import { taskKey, taskStage } from './suite-data.js';

export function createViews(state, base) {
  function pathFor(route) {
    return route === 'home' ? base : base + route + '/';
  }

  function initials() {
    return safe(state.preferences.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase());
  }

  function avatar() {
    return `<span class="avatar" data-initials="${initials()}" aria-hidden="true">${initials()}</span>`;
  }

  function segments(options, active, action, label) {
    return `<div class="segments" role="group" aria-label="${label}">${options.map(([value, text]) => `<button type="button" data-action="${action}" data-value="${value}" aria-pressed="${value === active}">${text}</button>`).join('')}</div>`;
  }

  function brand() {
    return `<a class="brand" href="${pathFor('home')}" data-route="home" aria-label="Daymark landing page"><img src="${base}assets/mark.svg" width="36" height="36" alt=""><span>daymark<span class="brand-period">.</span></span></a>`;
  }

  function sidebar() {
    const navLink = ([route, label, glyph]) => `<a href="${pathFor(route)}" data-route="${route}" class="side-link" ${state.route === route ? 'aria-current="page"' : ''}>${icon(glyph, 17)}<span>${label}</span></a>`;
    return `<aside class="sidebar" id="sidebar" ${state.mobileNav ? 'data-open' : ''}>
      <div class="sidebar-brand">${brand()}${iconButton('Notifications', 'bell', 'data-popover="notifications" aria-expanded="false"', state.notificationsRead ? '' : 'unread')}</div>
      <div class="workspace-actions">
        <button class="side-link workspace-search" type="button" data-action="search" aria-keyshortcuts="Control+k Meta+k">${icon('search', 17)} Search</button>
        <button class="button primary" type="button" data-action="new">${icon('plus', 17)} New issue</button>
      </div>
      <nav aria-label="Workspace navigation">
        <p class="nav-label">Workspace</p>${mainNav.map(navLink).join('')}
        <p class="nav-label nav-group">Connect</p>${connectNav.map(navLink).join('')}
        <p class="nav-label nav-group">Pinned projects</p>
        ${projects.map(project => `<button type="button" class="side-link project-link" data-action="project" data-value="${project.name}" aria-pressed="${state.project === project.name}"><span class="project-dot ${project.color}"></span><span>${project.name}</span></button>`).join('')}
      </nav>
      <div class="side-bottom">
        <nav aria-label="Workspace options">${navLink(['settings','Settings','settings'])}</nav>
        <button class="profile" type="button" data-popover="profile" aria-expanded="false">${avatar()}<span><strong>${safe(state.preferences.name)}</strong><small>Studio workspace</small></span>${icon('more', 17)}</button>
      </div>
    </aside>`;
  }

  function mobileBar(route) {
    return `<header class="workspace-mobile-bar">
      ${iconButton('Toggle navigation', 'menu', `data-action="menu" aria-controls="sidebar" aria-expanded="${state.mobileNav}"`, 'mobile-toggle')}
      <span>${routeLabels[route]}</span>
      ${iconButton('Search workspace', 'search', 'data-action="search"', 'mobile-search')}
    </header>`;
  }

  function daylightScene() {
    return `<div class="daylight-scene" aria-hidden="true"><span class="wind-streak"></span><span class="wind-streak"></span><span class="wind-streak"></span><span class="wind-streak"></span></div>`;
  }

  function heading(kicker, title, subtitle, action = '') {
    return `<header class="page-heading"><div><p class="eyebrow">${kicker}</p><h1>${title}</h1><p class="subtitle">${subtitle}</p></div>${action}</header>`;
  }

  function empty(title, copy, label, attributes) {
    return `<div class="empty-state"><span class="empty-icon">${icon('task', 23)}</span><h3>${title}</h3><p>${copy}</p><button class="button secondary" type="button" ${attributes}>${label}</button></div>`;
  }

  function agendaCard(task, showDate = false) {
    const { label, tone, icon: glyph } = types[task.type];
    return `<button type="button" class="agenda-card ${tone}" data-task="${safe(task.id)}">
      <span class="agenda-top"><span class="agenda-icon">${icon(glyph, 18)}</span><span class="agenda-type">${label}</span></span>
      <strong>${safe(task.title)}</strong>
      <span class="agenda-info">
        <span><small>Scheduled</small><time datetime="${safe(task.date)}T${safe(task.time)}">${showDate ? friendlyDate(task.date, dateFormat) + ' · ' : ''}${friendlyTime(task.time)}</time></span>
        <span><small>Project</small><span>${safe(task.project)}</span></span>
        <span><small>Duration</small><span>${task.duration} min</span></span>
      </span>
      <span class="agenda-arrow">${icon('upRight', 17)}</span>
    </button>`;
  }

  function metric(label, value, hint, glyph, tone, detail) {
    return `<button class="metric" type="button" data-metric="${detail}">
      <span class="metric-head"><span class="metric-icon ${tone}">${icon(glyph, 19)}</span>${icon('upRight', 16)}</span>
      <span class="metric-content"><span class="metric-label">${label}</span><strong>${value}</strong><small>${hint}</small></span>
    </button>`;
  }

  function chart() {
    const values = activityData[state.activityRange];
    const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    return `<section class="chart panel" aria-labelledby="chart-title">
      <div class="chart-header"><div><h2 id="chart-title">Focus activity</h2><p>Hours spent on focused and collaborative work</p></div>
      </div>
      <div class="chart-legend"><span><i></i>Focus time</span><span><i></i>Collaboration</span></div>
      <div class="chart-body">
        <div class="chart-axis" aria-hidden="true"><span>8h</span><span>6h</span><span>4h</span><span>2h</span><span>0h</span></div>
        <div class="chart-plot"><div class="chart-grid" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
          ${values.map(([focus, collab], index) => `<button class="chart-day" type="button" data-popover="chart" data-day="${days[index]}" data-index="${index}" data-focus="${focus}" data-collab="${collab}" aria-expanded="false" aria-label="${days[index]}, ${focus} hours focus, ${collab} hours collaboration"><span class="bars"><i style="--hours:${focus}"></i><i style="--hours:${collab}"></i></span><small>${days[index]}</small></button>`).join('')}
        </div>
      </div>
    </section>`;
  }

  function dashboard() {
    const isWeek = state.period === 'week';
    const range = state.tasks.filter(task => !task.archived && (isWeek ? task.date >= demoDay && task.date <= addDays(demoDay, 6) : task.date === demoDay));
    const completed = range.filter(task => task.status === 'done').length;
    const open = sorted(range.filter(task => task.status === 'open'));
    const weekFocus = activityData.current.reduce((total, [hours]) => total + hours, 0);
    const focus = isWeek ? weekFocus : activityData.current[0][0];
    const goal = isWeek ? 36 : 5;
    const focusPercent = Math.round(focus * 100 / goal);
    const quickActions = [
      ['button type="button" data-action="new"', 'plus', 'Create a task', 'Add an item to your schedule'],
      ['button type="button" data-action="search"', 'search', 'Find work', 'Search tasks and pages'],
      [`a href="${pathFor('timeline')}" data-route="timeline"`, 'calendar', 'Open the timeline', 'See the full week'],
    ];
    return `<header class="overview-heading">
        <div class="greeting">${avatar()}<div><p class="eyebrow">MONDAY, MAY 19</p><h1>Hi, ${safe(state.preferences.name.split(/\s+/)[0])}.</h1></div></div>
        ${segments([['today','Today'],['week','This week']], state.period, 'period', 'Overview period')}
      </header>
      <div class="overview-grid">
        <section class="focus-column" aria-label="Focus and priorities">
          <button type="button" class="project-pick" data-project-detail="Studio Launch">
            <span class="project-emblem">${icon('spark', 21)}</span><span><small>Featured project</small><strong>Studio Launch</strong></span>${icon('chevron', 16)}
          </button>
          <button class="focus-score" type="button" data-metric="focus-goal">
            <strong>${focusPercent}<span>%</span></strong>
            <span class="focus-caption">${isWeek ? 'Weekly' : 'Daily'} focus goal ${icon('upRight', 15)}</span>
            <small>${focus} of ${goal} hours logged</small>
          </button>
          <section class="pulse-card" aria-labelledby="pulse-title">
            <div><h2 id="pulse-title">Workspace pulse</h2>${icon('activity', 19)}</div>
            <div class="pulse-metrics">
              <button type="button" data-metric="overview-open"><strong>${open.length}</strong><span>Open</span></button>
              <button type="button" data-metric="overview-done"><strong>${completed}</strong><span>Done</span></button>
              <button type="button" data-metric="focus-goal"><strong>${focus}h</strong><span>Focused</span></button>
            </div>
          </section>
        </section>
        <section aria-labelledby="agenda-title" class="agenda-column">
          <div class="section-header"><h2 id="agenda-title">${isWeek ? 'This week’s agenda' : 'Today’s agenda'}</h2><a class="text-link" href="${pathFor('timeline')}" data-route="timeline">Timeline ${icon('upRight', 14)}</a></div>
          <div class="agenda-list">${open.length ? open.slice(0, 3).map(task => agendaCard(task, isWeek)).join('') : empty('A clear agenda', 'Add a task to give this time a plan.', 'Add a task', 'data-action="new"')}</div>
          ${open.length > 3 ? `<a class="text-link agenda-more" href="${pathFor('timeline')}" data-route="timeline">See the full schedule ${icon('right', 16)}</a>` : ''}
        </section>
        <section class="quick-column" aria-labelledby="quick-title">
          <div class="section-header"><h2 id="quick-title">Quick actions</h2></div>
          <div class="quick-links">${quickActions.map(([tag, glyph, title, caption]) =>
            `<${tag} class="quick-link"><span class="quick-icon">${icon(glyph, 17)}</span><span><strong>${title}</strong><small>${caption}</small></span>${icon('chevron', 14)}</${tag.split(' ')[0]}>`).join('')}</div>
          <button class="focus-report" type="button" data-metric="overview-focus">
            <span class="focus-report-top"><span>Focus report</span>${icon('upRight', 15)}</span>
            <span class="report-body"><span><strong>${weekFocus}h</strong><small>This week</small></span>
              <span class="mini-chart" aria-hidden="true">${activityData.current.map(([hours, collab]) => `<i style="--bar:${hours};--sub:${collab}"></i>`).join('')}</span>
            </span>
          </button>
        </section>
      </div>`;
  }

  function tasksPage() {
    const project = state.project;
    const tasks = sorted(state.tasks.filter(task => !task.archived && (!project || task.project === project) && (state.filter === 'all' || task.status === state.filter)));
    return `${heading('WORKSPACE', project ? safe(project) : 'Issues', 'Track work by project, priority, and status.', '<button class="button primary" type="button" data-action="new">' + icon('plus', 17) + ' Create issue</button>')}
      <section class="panel task-panel" aria-label="Issues">
        <div class="task-toolbar">${segments([['all','All issues'],['open','Open'],['done','Done']], state.filter, 'filter', 'Issue status')}
          <div class="issue-toolbar-end">${segments([['list','List'],['cards','Cards']], state.issueMode, 'issue-mode', 'Issue layout')}
          <label class="select-label"><span class="sr-only">Project</span><select data-change="project"><option value="">All projects</option>${projects.map(item => `<option ${item.name === project ? 'selected' : ''}>${item.name}</option>`).join('')}</select></label></div></div>
        ${tasks.length ? `<div class="task-list" data-mode="${state.issueMode}">${tasks.map(task => {
          const kind = types[task.type];
          return `<div class="task-row ${kind.tone}"><button type="button" class="task-check" data-action="status" data-id="${safe(task.id)}" aria-pressed="${task.status === 'done'}" aria-label="Mark ${safe(task.title)} ${task.status === 'done' ? 'open' : 'complete'}">${icon('check', 15)}</button>
            <button type="button" class="task-row-main" data-task="${safe(task.id)}">
              <span class="row-title"><strong><span class="issue-key">${safe(taskKey(task))}</span> ${safe(task.title)}</strong><small>${safe(task.project)}${task.priority === 'high' ? ' · High priority' : ''}</small></span><span class="type-pill ${kind.tone}">${taskStage(task)}</span>
              <time>${friendlyDate(task.date, dateFormat)} · ${friendlyTime(task.time)}</time><span class="row-arrow">${icon('upRight', 16)}</span>
            </button></div>`;
        }).join('')}</div>` : empty('No issues here', 'Try another filter or create an issue.', 'Clear filters', 'data-action="clear-filters"')}
      </section>`;
  }

  function activityPage() {
    const values = activityData[state.activityRange];
    const focus = values.reduce((sum, [hours]) => sum + hours, 0);
    const collaboration = values.reduce((sum, [, hours]) => sum + hours, 0);
    return `${heading('WORKSPACE', 'Activity', 'See how your demo workspace spends its time.', segments([['current','May 19–25'],['previous','May 12–18']], state.activityRange, 'activity-range', 'Activity range'))}
      <div class="activity-metrics metrics">
        ${metric('Focus time', `${focus}h`, 'Across 7 days', 'focus', 'lilac', 'activity-focus')}
        ${metric('Collaboration', `${collaboration}h`, 'Across 7 days', 'video', 'mint', 'activity-collab')}
        ${metric('Total tracked', `${focus + collaboration}h`, 'Across 7 days', 'clock', 'peach', 'activity-total')}
      </div>
      ${chart()}`;
  }

  function toggle(key, name, description) {
    return `<label class="setting-row"><span><strong>${name}</strong><small>${description}</small></span><input class="switch" type="checkbox" role="switch" data-change="setting" name="${key}" ${state.preferences[key] ? 'checked' : ''}></label>`;
  }

  function settingsPage() {
    return `${heading('WORKSPACE', 'Settings', 'Make this demo workspace your own.')}
      <div class="settings-grid">
        <section class="panel settings-panel"><h2>Appearance</h2>
          <div class="setting-row"><span><strong>Color mode</strong><small>Choose dark, light, or follow your device.</small></span>${segments(colorModes, state.preferences.theme, 'theme', 'Color mode')}</div>
          <div class="setting-row"><span><strong>Accent palette</strong><small>Change action buttons, the overview pulse, charts, and the timeline rail.</small></span>
            <div class="palette-options" role="group" aria-label="Accent palette">${palettes.map(([value, label]) => `<button type="button" data-action="palette" data-value="${value}" data-palette="${value}" aria-pressed="${state.preferences.palette === value}"><i aria-hidden="true"></i>${label}</button>`).join('')}</div></div>
          ${toggle('motion', 'Interface motion', 'Animate scene changes and card details. Your system’s reduced-motion setting still applies.')}
          ${toggle('artwork', 'Focus artwork', 'Show the grassy landscape and its wind effect on the overview and product home.')}
          ${toggle('compact', 'Compact task list', 'Show more tasks in the same space.')}
        </section>
        <section class="panel settings-panel"><h2>Profile</h2>
          <form id="profile-form"><label for="display-name">Display name</label><div class="profile-form-row"><input id="display-name" name="name" required maxlength="42" value="${safe(state.preferences.name)}"><button class="button secondary" type="submit">Save name</button></div></form>
        </section>
        <section class="panel settings-panel"><h2>Loading states</h2>
          ${toggle('skeletons', 'Loading previews', 'Preview skeletons when opening the overview.')}
          <button class="button secondary replay-button" type="button" data-action="replay">${icon('refresh', 17)} Replay dashboard load</button>
        </section>
      </div>`;
  }

  function landing(scene) {
    const priorities = sorted(state.tasks.filter(task => !task.archived && task.date === demoDay && task.status === 'open')).slice(0, 2);
    return `<div class="landing daylight-palette">
      <header class="landing-header">${brand()}
        <nav class="product-nav" aria-label="Product navigation"><a href="#main">Product</a><a href="#workflows">Workflows</a></nav>
        <a class="button secondary" href="${pathFor('dashboard')}" data-route="dashboard">Open workspace ${icon('upRight', 16)}</a>
      </header>
      <main id="main" tabindex="-1" class="landing-main ${scene ? 'scene' : ''}">
        <section class="landing-hero">${daylightScene()}
          <div class="landing-copy"><h1>Give work a<br><em>place to land.</em></h1><p>Plan projects, write notes, and talk through decisions in a workspace built around your calendar.</p><a class="button primary" href="${pathFor('dashboard')}" data-route="dashboard">Explore the workspace ${icon('right', 18)}</a></div>
          <section class="landing-agenda" aria-labelledby="landing-agenda-title">
            <div class="landing-agenda-header"><span class="landing-agenda-icon">${icon('calendar', 20)}</span><div><h2 id="landing-agenda-title">A look at your day</h2><p>Studio workspace · May 19</p></div></div>
            <div class="agenda-list">${priorities.map(task => agendaCard(task)).join('')}${priorities.length ? '' : '<p class="landing-agenda-empty">No open tasks for this demo day.</p>'}</div>
            <a class="text-link" href="${pathFor('timeline')}" data-route="timeline">See the weekly calendar ${icon('right', 15)}</a>
          </section>
        </section>
        <section class="landing-features" id="workflows" aria-label="Explore the workspace">
          ${[['projects','folder','yellow','Projects'],['timeline','calendar','peach','Calendar'],['tasks','task','lilac','Issues'],['notes','doc','mint','Notes'],['chat','chat','lilac','Chat'],['mail','mail','peach','Mail'],['meetings','video','yellow','Meetings']].map(([route,glyph,tone,title]) => `<a href="${pathFor(route)}" data-route="${route}" class="panel landing-feature"><span class="metric-icon ${tone}">${icon(glyph, 21)}</span><h2>${title}</h2>${icon('upRight', 18)}</a>`).join('')}
        </section>
      </main>
    </div>`;
  }

  function dashboardSkeleton() {
    return `<div class="skeleton-screen" role="status" aria-label="Loading workspace overview">
      <div class="overview-heading"><div class="greeting"><div class="skeleton sk-avatar"></div><div><div class="skeleton sk-date"></div><div class="skeleton sk-title"></div></div></div><div class="skeleton sk-period"></div></div>
      <div class="overview-grid">
        <div class="focus-column"><div class="skeleton sk-project"></div><div class="skeleton sk-score"></div><div class="skeleton sk-pulse"></div></div>
        <div class="agenda-column"><div class="skeleton sk-heading"></div><div class="agenda-list"><div class="skeleton sk-agenda"></div><div class="skeleton sk-agenda"></div><div class="skeleton sk-agenda"></div></div></div>
        <div class="quick-column"><div class="skeleton sk-heading"></div><div class="skeleton sk-quick"></div><div class="skeleton sk-report"></div></div>
      </div>
    </div>`;
  }

  const { projectsPage, notesPage, chatPage, mailPage, meetingsPage } = createSuiteViews(state, { heading, pathFor, base });
  const renderers = {
    dashboard, projects: projectsPage, notes: notesPage, chat: chatPage, mail: mailPage,
    meetings: meetingsPage, tasks: tasksPage, timeline: () => renderTimeline(state, { segments }),
    activity: activityPage, settings: settingsPage,
  };

  function renderPage({ scene = false } = {}) {
    const { route, loading, mobileNav } = state;
    if (route === 'home') return landing(scene);
    return `<div class="shell" data-page="${route}">${sidebar()}${mobileNav ? '<button class="nav-scrim" type="button" data-action="menu" aria-label="Close navigation"></button>' : ''}
      <div class="workspace ${route === 'dashboard' ? 'daylight-palette daylight-workspace' : ''}" ${mobileNav ? 'inert' : ''}>${mobileBar(route)}${route === 'dashboard' ? daylightScene() : ''}
        ${loading ? '<div class="load-track" aria-hidden="true"><i></i></div>' : ''}
        <main id="main" tabindex="-1" class="content ${scene ? 'scene' : ''}" ${loading ? 'aria-busy="true"' : ''}>${loading ? dashboardSkeleton() : renderers[route]()}</main>
      </div></div>`;
  }

  return { pathFor, renderPage };
}

export { createInitialState } from './data.js';
