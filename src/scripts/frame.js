// The app frame: state, sidebar, mobile bar, and the screen for the current route.
import { defaults, icon, isWeekend, mainNav, plural, routeLabels, safe, sideNav, skyAt, today } from './core.js';
import { activeProjects, activeTasks, find, meIn, needsSomeone, projectOf } from './data/workspace.js';
import { face, projectStats } from './records.js';
import { createScreens } from './screens.js';
import { renderLanding } from './landing.js';
import { renderHelp, renderTour } from './help.js';
import { createStudio, renderStudio } from './studio/studio.js';
import { avatar, button, faces, iconButton, kbd, ring } from './ui.js';

// `db` is saved. Everything else is how the person is looking at it right now.
export const createState = (db, route = 'dashboard') => ({
  db, route, desktop: null, team: null, door: null, served: false, opened: null, projectId: '', view: 'tasks', noteId: '', fileId: '', shelf: { project: '', folder: '', query: '', view: 'grid' }, embedInto: '', openFolders: {}, folders: {},
  period: 'today', filter: 'all', project: '', taskMode: 'list', logKind: 'all', zoom: 1, mapHidden: [], mindId: '', branch: '', folded: {}, mindEdit: null,
  week: 0, day: 0, scheduleView: isWeekend(today) ? 'full' : 'workweek', timelineMode: 'cards', timelineDensity: 'regular', timelineQuery: '', timelineType: 'all', timelineArchive: false, priorityOnly: false,
  mobileNav: false, studio: createStudio(), drafts: {}, missing: new Set(), preview: null, topic: '', tour: -1,
});

export function createViews(state, base) {
  const pathFor = route => route === 'home' ? base : `${base}${route}/`;
  const projectHref = (id, view) => `${pathFor('project')}?id=${encodeURIComponent(id)}${view && view !== 'tasks' ? `&view=${view}` : ''}`;
  const initials = () => (state.db.settings.name || defaults.name).trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const home = () => state.desktop ? 'dashboard' : 'home';
  const brand = () => `<a class="brand" href="${pathFor(home())}" data-route="${home()}" aria-label="Daymark home"><img src="${base}assets/mark.svg" width="32" height="32" alt=""><span>daymark</span></a>`;
  const daylightScene = () => `<div class="daylight-scene" id="daylight" aria-hidden="true">${'<span class="wind"></span>'.repeat(3)}</div>`;
  const links = { pathFor, projectHref, base };
  const screens = { ...createScreens(state, links), help: () => renderHelp(state, links), canvas: () => renderStudio(state.db, state, links) };

  const whereIs = place => { const [route, id] = String(place).split(':'); return route === 'project' ? projectOf(state.db, id)?.name || 'in a project' : route === 'canvas' && id ? `on ${find(state.db, 'designs', id)?.title || 'a canvas'}` : route === 'notes' && id ? `on ${find(state.db, 'notes', id)?.title || 'a page'}` : `in ${routeLabels[route] || 'Daymark'}`; };

  // Places on top, projects down the side. On a phone both are in one drawer.
  function sidebar() {
    const { db } = state;
    const waiting = needsSomeone(db).length;
    const now = activeTasks(db).filter(task => task.status === 'open' && task.date === today).length;
    const counts = { dashboard: now, tasks: waiting };
    const says = { dashboard: `${plural(now, 'task')} today`, tasks: `${waiting} to sort out` };
    // Who else has it open, and where they are.
    const present = () => { const others = (state.team?.here || []).filter(({ id }) => id !== state.team.user.id).map(({ id, place }) => ({ person: find(db, 'people', id), place })).filter(({ person }) => person); return others.length ? `<span class="here">${faces(others.map(({ person, place }) => ({ ...face(person), name: `${person.name}, ${whereIs(place)}` })), { size: 'md', max: 3 })}<span class="here-mark" aria-hidden="true"></span></span>` : ''; };
    const link = ([route, label, glyph]) => `<a href="${pathFor(route)}" data-route="${route}" class="nav-link" title="${label}" ${state.route === route ? 'aria-current="page"' : ''}>${icon(glyph, 20)}<span>${label}</span>${counts[route] ? `<b class="count" ${route === 'tasks' ? 'data-warn' : ''}>${counts[route]}<span class="sr-only"> (${says[route]})</span></b>` : ''}</a>`;
    const current = state.route === 'project' ? state.projectId : '';
    const project = item => {
      const { percent } = projectStats(db, item.id);
      const picture = item.art && db.settings.artwork ? `<img src="${base}assets/project-${item.art}.webp" alt="" width="40" height="40">` : safe(item.key);
      return `<a href="${projectHref(item.id)}" class="rail-project ${item.tone}" id="nav-${safe(item.id)}" data-route="project" data-record="${safe(item.id)}" data-context="project" data-id="${safe(item.id)}" title="${safe(item.name)}, ${percent}% done" ${current === item.id ? 'aria-current="page"' : ''}>${ring(percent, picture)}<span>${safe(item.name)}</span><span class="sr-only">, ${percent}% done</span></a>`;
    };
    return `<aside class="sidebar" id="sidebar" aria-label="Navigation" ${state.mobileNav ? 'data-open' : ''}>
      <div class="topbar on-frame"><div class="sidebar-brand">${brand()}</div>
        <nav class="places" aria-label="Places">${mainNav.map(link).join('')}</nav>
        <div class="sidebar-actions">${present()}
          <button class="button workspace-search" data-variant="secondary" data-size="md" type="button" data-action="search" aria-keyshortcuts="Control+k Meta+k">${icon('search', 16)}<span>Search</span>${kbd(['Ctrl', 'K'])}</button>
          ${button('New task', { variant: 'inverse', glyph: 'plus', attrs: 'data-action="new" aria-keyshortcuts="c"' })}</div></div>
      <div class="rail on-frame"><a class="profile" href="${pathFor('settings')}" data-route="settings" title="${safe(db.settings.name)}">${avatar(initials(), { size: 'lg', tone: meIn(db)?.tone })}<span><span class="sr-only">Settings for</span> <strong>${safe(db.settings.name)}</strong><small id="save-state" ${state.team ? `data-status="${state.team.status}"` : ''}>${state.team ? { saved: 'Saved for everyone', saving: 'Saving', offline: 'Offline. Changes are kept here' }[state.team.status] : state.desktop ? safe(state.desktop.label) : 'Demo in this browser'}</small></span></a>
        <nav class="rail-projects" aria-label="Projects"><h2 class="sr-only">Projects</h2>${link(sideNav[0])}${activeProjects(db).map(project).join('')}${iconButton('New project', 'plus', { className: 'rail-add', attrs: 'data-action="new-project"' })}</nav>
        <div class="sidebar-end">${link(sideNav[1])}${link(['help', 'Help', 'help'])}${link(['settings', 'Settings', 'settings'])}</div></div>
    </aside>`;
  }

  function renderPage() {
    const { route, mobileNav } = state;
    if (route === 'home') return renderLanding(state, { brand, daylightScene, ...links });
    if (['welcome', 'signin'].includes(route)) return `<div class="welcome on-daylight daylight">${daylightScene()}<main id="main" tabindex="-1">${screens[route]()}</main></div>`;
    const sky = state.db.settings.sky === 'auto' ? skyAt() : state.db.settings.sky;
    const title = route === 'project' ? safe(projectOf(state.db, state.projectId)?.name || 'Project') : routeLabels[route];
    return `<div class="shell" data-sky="${sky}" data-page="${route}" ${route === 'canvas' && state.studio.id ? 'data-open' : ''} data-view="${route === 'project' ? state.view : ''}"><div class="frame" aria-hidden="true"></div>${sidebar()}${mobileNav ? '<button class="nav-scrim" type="button" data-action="menu" aria-label="Close navigation"></button>' : ''}
      <div class="workspace" ${mobileNav ? 'inert' : ''}>
        <header class="mobile-bar">${iconButton('Open navigation', 'menu', { className: 'mobile-toggle', attrs: `data-action="menu" aria-controls="sidebar" aria-expanded="${mobileNav}"` })}<strong>${title}</strong>${iconButton('Search', 'search', { className: 'mobile-search', attrs: 'data-action="search"' })}</header>
        <main id="main" tabindex="-1" class="content">${screens[route]()}</main>
      </div>${renderTour(state)}</div>`;
  }
  return { ...links, renderPage };
}
