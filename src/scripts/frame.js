// The app frame: state, sidebar, mobile bar, and the screen for the current route.
import { defaults, icon, isWeekend, mainNav, plural, routeLabels, safe, today } from './core.js';
import { activeProjects, activeTasks, find, meIn, needsSomeone, projectOf } from './data/workspace.js';
import { face, projectStats } from './records.js';
import { createScreens } from './screens.js';
import { renderLanding } from './landing.js';
import { renderHelp, renderTour } from './help.js';
import { createStudio, renderStudio } from './studio/studio.js';
import { avatar, button, faces, iconButton, kbd } from './ui.js';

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

  // At the lower edge of the screen, like the bar on a phone. It opens when you reach for it.
  function deck() {
    const items = [['new', 'Task', 'check', 'lilac'], ['new-note', 'Page', 'doc', 'yellow'], ['new-design', 'Canvas', 'canvas', 'peach'], ['new-link', 'Link', 'globe', 'mint'], ['search', 'Search', 'search', 'sky']];
    return `<section class="deck" aria-label="Make something"><button type="button" class="deck-handle" aria-label="Open the lower dock"><i></i></button><div class="deck-bar">${items.map(([action, label, glyph, tone]) => `<button type="button" class="deck-item ${tone}" data-action="${action}"><i>${icon(glyph, 20)}</i><span>${label}</span></button>`).join('')}</div></section>`;
  }

  // One dock. At rest: make, find, the places of every day, and you. Opened, it also has the projects and the places you need now and then. On a phone it is a drawer.
  const aside = new Set(['map', 'people']);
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
      const picture = item.art && db.settings.artwork ? `<img src="${base}assets/project-${item.art}.webp" alt="" width="24" height="24">` : safe(item.key.slice(0, 1));
      return `<a href="${projectHref(item.id)}" class="nav-link rail-project ${item.tone}" id="nav-${safe(item.id)}" data-route="project" data-record="${safe(item.id)}" data-context="project" data-id="${safe(item.id)}" title="${safe(item.name)}, ${percent}% done" ${current === item.id ? 'aria-current="page"' : ''}><i class="nav-face" aria-hidden="true">${picture}</i><span>${safe(item.name)}</span><span class="sr-only">, ${percent}% done</span></a>`;
    };
    const saved = state.team ? { saved: 'Saved for everyone', saving: 'Saving', offline: 'Offline. Changes are kept here' }[state.team.status] : state.desktop ? safe(state.desktop.label) : 'Demo in this browser';
    return `<aside class="sidebar" id="sidebar" aria-label="Navigation" ${state.mobileNav ? 'data-open' : ''}>
      <span class="nav-drop" aria-hidden="true"></span><span class="nav-dent" aria-hidden="true"><i></i></span>
      <div class="sidebar-brand">${brand()}${iconButton(db.settings.pinned ? 'Let the dock close by itself' : 'Keep the dock open', 'sidebar', { size: 'sm', className: 'sidebar-toggle', attrs: `data-action="sidebar" aria-pressed="${db.settings.pinned}" aria-keyshortcuts="Control+\\ Meta+\\"` })}</div>
      <div class="sidebar-actions">
        ${button('New task', { variant: 'inverse', glyph: 'plus', attrs: 'data-action="new" title="New task" aria-keyshortcuts="c"' })}
        <button class="button workspace-search" data-variant="secondary" data-size="md" type="button" data-action="search" title="Search" aria-keyshortcuts="Control+k Meta+k">${icon('search', 16)}<span>Search</span>${kbd(['Ctrl', 'K'])}</button></div>
      <div class="sidebar-scroll"><nav class="places" aria-label="Places">${mainNav.filter(([route]) => !aside.has(route)).map(link).join('')}</nav>
        <nav class="sidebar-projects" aria-label="Projects"><header><h2><a href="${pathFor('projects')}" data-route="projects" ${state.route === 'projects' ? 'aria-current="page"' : ''}>Projects</a></h2>${iconButton('New project', 'plus', { size: 'sm', attrs: 'data-action="new-project"' })}</header>${activeProjects(db).map(project).join('')}</nav></div>
      <div class="sidebar-end">${present()}<nav class="asides" aria-label="More places">${[...mainNav.filter(([route]) => aside.has(route)), ['log', 'Log', 'log'], ['help', 'Help', 'help']].map(link).join('')}</nav>
        <a class="nav-link profile" href="${pathFor('settings')}" data-route="settings" title="Settings" ${state.route === 'settings' ? 'aria-current="page"' : ''}>${avatar(initials(), { size: 'md', tone: meIn(db)?.tone })}<span><span class="sr-only">Settings for</span> <strong>${safe(db.settings.name)}</strong><small id="save-state" ${state.team ? `data-status="${state.team.status}"` : ''}>${saved}</small></span>${icon('settings', 16)}</a></div>
    </aside>`;
  }

  function renderPage() {
    const { route, mobileNav } = state;
    if (route === 'home') return renderLanding(state, { brand, daylightScene, ...links });
    if (['welcome', 'signin'].includes(route)) return `<div class="welcome on-daylight daylight">${daylightScene()}<main id="main" tabindex="-1">${screens[route]()}</main></div>`;
    const title = route === 'project' ? safe(projectOf(state.db, state.projectId)?.name || 'Project') : routeLabels[route];
    return `<div class="shell" data-page="${route}" ${route === 'canvas' && state.studio.id ? 'data-open' : ''} data-view="${route === 'project' ? state.view : ''}">${sidebar()}${mobileNav ? '<button class="nav-scrim" type="button" data-action="menu" aria-label="Close navigation"></button>' : ''}
      <div class="workspace" ${mobileNav ? 'inert' : ''}>
        <header class="mobile-bar">${iconButton('Open navigation', 'menu', { className: 'mobile-toggle', attrs: `data-action="menu" aria-controls="sidebar" aria-expanded="${mobileNav}"` })}<strong>${title}</strong>${iconButton('Search', 'search', { className: 'mobile-search', attrs: 'data-action="search"' })}${iconButton('New task', 'plus', { attrs: 'data-action=\"new\"' })}</header>
        <main id="main" tabindex="-1" class="content">${screens[route]()}</main>
      </div>${deck()}${renderTour(state)}</div>`;
  }
  return { ...links, renderPage };
}
