// The app frame: state, the column on the left, the bar on a phone, and the screen for the current route.
import { dateFormat, defaults, friendlyDate, icon, isWeekend, mainNav, routeLabels, safe, today } from './core.js';
import { activeProjects, activeTasks, find, meIn, needsSomeone, projectOf } from './data/workspace.js';
import { face } from './records.js';
import { createScreens } from './screens.js';
import { renderHelp, renderTour } from './help.js';
import { createStudio, renderStudio } from './studio/studio.js';
import { avatar, button, faces, iconButton, kbd } from './ui.js';

// Auto is dark on a computer and light on a phone.
const isDark = ({ db, phone }) => { const { theme } = db.settings; return theme === 'auto' ? !phone : theme === 'system' ? Boolean(globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches) : theme === 'dark'; };

// `db` is saved. Everything else is how the person is looking at it right now.
export const createState = (db, route = 'dashboard') => ({
  db, route, desktop: null, team: null, door: null, served: false, opened: null, projectId: '', view: 'tasks', noteId: '', fileId: '', shelf: { project: '', folder: '', query: '', view: 'grid' }, embedInto: '', openFolders: {}, folders: {},
  period: 'today', filter: 'all', project: '', taskMode: 'list', logKind: 'all', zoom: 1, mapHidden: [], mindId: '', branch: '', folded: {}, mindEdit: null, mapTool: '',
  sidebarCompact: false, calendarExpanded: false, calendarInsights: true, queueOpen: true, queueView: 'planned', phoneQueue: false,
  week: 0, day: 0, scheduleView: isWeekend(today) ? 'full' : 'workweek', timelineMode: 'cards', timelineDensity: 'regular', timelineQuery: '', timelineType: 'all', timelineArchive: false, priorityOnly: false,
  phone: false, mobileNav: false, pageList: false, studio: createStudio(), drafts: {}, missing: new Set(), preview: null, topic: '', tour: -1,
});

export function createViews(state, base) {
  const pathFor = route => route === 'home' ? base : `${base}${route}/`;
  const projectHref = (id, view) => `${pathFor('project')}?id=${encodeURIComponent(id)}${view && view !== 'tasks' ? `&view=${view}` : ''}`;
  const initials = () => (state.db.settings.name || defaults.name).trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const ribbon = () => !state.phone && (state.route === 'timeline' ? !state.calendarExpanded : state.sidebarCompact);
  const daylightScene = () => `<div class="daylight-scene" id="daylight" aria-hidden="true">${'<span class="wind"></span>'.repeat(3)}</div>`;
  const links = { pathFor, projectHref, base };
  const screens = { ...createScreens(state, links), help: () => renderHelp(state, links), canvas: () => renderStudio(state.db, state, links) };

  const whereIs = place => { const [route, id] = String(place).split(':'); return route === 'project' ? projectOf(state.db, id)?.name || 'in a project' : route === 'canvas' && id ? `on ${find(state.db, 'designs', id)?.title || 'a canvas'}` : route === 'notes' && id ? `on ${find(state.db, 'notes', id)?.title || 'a page'}` : `in ${routeLabels[route] || 'Daymark'}`; };

  // The column on the left: you, search, the places, and every project as a tree. On a phone it is a sheet with everything in it.
  const views = [['tasks', 'Tasks'], ['board', 'Board'], ['files', 'Files']];
  const shapes = ['square', 'round', 'triangle'];
  function sidebar() {
    const { db } = state;
    const open = activeTasks(db).filter(task => task.status === 'open');
    const waiting = needsSomeone(db).length;
    // Who else has it open, and where they are.
    const others = (state.team?.here || []).filter(({ id }) => id !== state.team.user.id).map(({ id, place }) => ({ person: find(db, 'people', id), place })).filter(({ person }) => person);
    const present = others.length ? `<span class="here">${faces(others.map(({ person, place }) => ({ ...face(person), name: `${person.name}, ${whereIs(place)}` })), { max: 3 })}</span>` : faces(db.people.map(face), { max: 4 });
    const trail = {
      dashboard: waiting ? '<i class="nav-mark" aria-hidden="true"></i>' : '',
      timeline: `<small>${friendlyDate(today, dateFormat)}</small>`,
      tasks: open.length ? `<b class="count">${open.length}<span class="sr-only"> open</span></b>` : '',
      people: present,
    };
    const link = ([route, label, glyph]) => `<a href="${pathFor(route)}" data-route="${route}" class="nav-link" title="${label}" ${state.route === route ? 'aria-current="page"' : ''}>${icon(glyph, 20)}<span>${label}</span>${trail[route] || ''}</a>`;
    const small = ([route, label, glyph]) => `<a href="${pathFor(route)}" data-route="${route}" class="icon-button" data-variant="ghost" data-size="md" aria-label="${label}" title="${label}" ${state.route === route ? 'aria-current="page"' : ''}>${icon(glyph, 18)}</a>`;
    const places = Object.fromEntries(mainNav.map(place => [place[0], place]));
    const current = state.route === 'project' ? state.projectId : '';
    const project = (item, index) => {
      const left = open.filter(task => task.project === item.id).length;
      const here = current === item.id;
      return `<a href="${projectHref(item.id)}" class="nav-link rail-project ${item.tone}" id="nav-${safe(item.id)}" data-route="project" data-record="${safe(item.id)}" data-context="project" data-id="${safe(item.id)}" ${here ? 'aria-current="page"' : ''}><i class="nav-shape" data-shape="${shapes[index % 3]}" aria-hidden="true"></i><span>${safe(item.name)}</span>${left ? `<b class="count" data-tone>${left}<span class="sr-only"> open</span></b>` : ''}</a>${here ? `<span class="nav-branch">${views.map(([view, label]) => `<a href="${projectHref(item.id, view)}" class="nav-link" data-route="project" data-record="${safe(item.id)}" data-view="${view}" ${state.view === view ? 'data-on' : ''}><span>${label}</span></a>`).join('')}</span>` : ''}`;
    };
    const saved = state.team ? { saved: 'Saved for everyone', saving: 'Saving', offline: 'Offline. Changes are kept here' }[state.team.status] : state.desktop ? safe(state.desktop.label) : state.saveIssue ? 'Not saved' : 'Solo · This browser';
    const dark = isDark(state);
    return `<aside class="sidebar" id="sidebar" aria-label="Navigation" ${state.mobileNav ? 'data-open' : ''}>
      <div class="sidebar-top"><a class="profile" href="${pathFor('settings')}" data-route="settings" title="Settings" ${state.route === 'settings' ? 'aria-current="page"' : ''}>${avatar(initials(), { size: 'lg', tone: meIn(db)?.tone })}<span><span class="sr-only">Settings for</span> <strong>${safe(db.settings.name)} ${icon('settings', 14)}</strong><small id="save-state" ${state.team ? `data-status="${state.team.status}"` : state.saveIssue ? 'data-status="offline"' : ''}>${saved}</small></span></a>
        <div class="sidebar-actions">${iconButton('New task', 'plus', { size: 'sm', attrs: 'data-action="new" aria-keyshortcuts="c"' })}${state.mobileNav ? iconButton('Close the menu', 'close', { size: 'sm', attrs: 'data-action="menu"' }) : ''}</div></div>
      <div class="sidebar-tools">
        ${state.phone ? '' : iconButton(ribbon() ? 'Expand sidebar' : 'Minimise sidebar', 'sidebar', { attrs: `data-action="sidebar-toggle" aria-expanded="${!ribbon()}" aria-controls="sidebar"` })}
        <button class="button workspace-search" data-variant="secondary" data-size="md" type="button" data-action="search" title="Search" aria-keyshortcuts="Control+k Meta+k">${icon('search', 18)}<span>Search</span>${kbd(['Ctrl', 'K'])}</button>
        ${state.mobileNav && state.canUndo ? button('Undo', { glyph: 'undo', attrs: 'data-action="undo-last" aria-label="Undo last change"' }) : ''}
      </div>
      <div class="sidebar-scroll"><nav class="places" aria-label="Places"><h2>Overview</h2>
          ${link(places.dashboard)}
          <a href="${pathFor('projects')}" data-route="projects" class="nav-link" title="Projects" ${state.route === 'projects' ? 'aria-current="page"' : ''}>${icon('folder', 20)}<span>Projects</span></a>
          <div class="sidebar-projects" role="group" aria-label="Projects">${activeProjects(db).map(project).join('')}<button type="button" class="nav-link nav-make" data-action="new-project">${icon('plus', 14)}<span>New project</span></button></div>
          ${['timeline', 'tasks', 'notes', 'canvas', 'library', 'people'].map(route => link(places[route])).join('')}</nav></div>
      <div class="sidebar-end"><nav class="asides" aria-label="More places">${[places.map, ['log', 'Log', 'log'], ['help', 'Help', 'help']].map(small).join('')}</nav>
        <div class="look" role="group" aria-label="Color mode">${[['light', 'Light', 'sun'], ['dark', 'Dark', 'moon']].map(([value, label, glyph]) => `<button type="button" aria-label="${label}" title="${label}" data-action="theme" data-value="${value}" aria-pressed="${(value === 'dark') === dark}">${icon(glyph, 16)}</button>`).join('')}</div></div>
    </aside>`;
  }

  // Keep creation, search and projects within reach while moving between screens.
  const pocketNav = () => `<nav class="pocket-nav" aria-label="Main" ${state.mobileNav ? 'inert' : ''}>
    <a href="${pathFor('timeline')}" data-route="timeline" ${state.route === 'timeline' ? 'aria-current="page"' : ''}>${icon('calendar', 24)}<span class="sr-only">Calendar</span></a>
    <a href="${pathFor('projects')}" data-route="projects" ${['projects', 'project'].includes(state.route) ? 'aria-current="page"' : ''}>${icon('folder', 23)}<span class="sr-only">Projects</span></a>
    <span class="pocket-home"><a href="${pathFor('dashboard')}" data-route="dashboard" ${state.route === 'dashboard' ? 'aria-current="page"' : ''}>${icon('home', 24)}<span class="sr-only">Today</span></a></span>
    <button type="button" data-action="search" aria-label="Search">${icon('search', 23)}</button>
    <button type="button" class="mobile-toggle" data-action="menu" aria-label="Everything else" aria-controls="sidebar" aria-expanded="${state.mobileNav}">${icon('grid', 24)}</button></nav>`;

  function renderPage() {
    const { route, mobileNav, phone } = state;
    if (['welcome', 'signin'].includes(route)) return `<div class="welcome on-daylight daylight">${daylightScene()}<main id="main" tabindex="-1">${screens[route]()}</main></div>`;
    return `<div class="shell" ${ribbon() ? 'data-ribbon' : ''} data-page="${route}" ${route === 'canvas' && state.studio.id ? 'data-open' : ''} data-view="${route === 'project' ? state.view : ''}">${sidebar()}
      <div class="workspace" ${mobileNav ? 'inert' : ''}><main id="main" tabindex="-1" class="content">${screens[route]()}</main></div>
      ${phone ? pocketNav() : ''}${renderTour(state)}</div>`;
  }
  return { ...links, renderPage };
}
