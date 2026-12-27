// The app frame: state, sidebar, mobile bar, and the screen for the current route.
import { defaults, icon, isWeekend, mainNav, routeLabels, safe, today } from './core.js';
import { activeProjects, projectOf } from './data/workspace.js';
import { createScreens } from './screens.js';
import { renderLanding } from './landing.js';
import { renderHelp, renderTour } from './help.js';
import { avatar, button, iconButton, kbd } from './ui.js';

// `db` is saved. Everything else is how the person is looking at it right now.
export const createState = (db, route = 'dashboard') => ({
  db, route, desktop: null, projectId: '', view: 'tasks', noteId: '', fileId: '', openFolders: {}, folders: {},
  period: 'today', filter: 'all', project: '', taskMode: 'list', logKind: 'all', zoom: 1, mapHidden: [], mindId: '', branch: '', folded: {}, mindEdit: null,
  week: 0, day: 0, scheduleView: isWeekend(today) ? 'full' : 'workweek', timelineMode: 'cards', timelineDensity: 'regular', timelineQuery: '', timelineType: 'all', timelineArchive: false, priorityOnly: false,
  mobileNav: false, drafts: {}, missing: new Set(), preview: null, topic: '', tour: -1,
});

export function createViews(state, base) {
  const pathFor = route => route === 'home' ? base : `${base}${route}/`;
  const projectHref = (id, view) => `${pathFor('project')}?id=${encodeURIComponent(id)}${view && view !== 'tasks' ? `&view=${view}` : ''}`;
  const initials = () => (state.db.settings.name || defaults.name).trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const home = () => state.desktop ? 'dashboard' : 'home';
  const brand = () => `<a class="brand" href="${pathFor(home())}" data-route="${home()}" aria-label="Daymark home"><img src="${base}assets/mark.svg" width="32" height="32" alt=""><span>daymark</span></a>`;
  const daylightScene = () => `<div class="daylight-scene" id="daylight" aria-hidden="true">${'<span class="wind"></span>'.repeat(3)}</div>`;
  const links = { pathFor, projectHref, base };
  const screens = { ...createScreens(state, links), help: () => renderHelp(state, links) };

  function sidebar() {
    const { db } = state;
    const link = ([route, label, glyph]) => `<a href="${pathFor(route)}" data-route="${route}" class="nav-link" ${state.route === route ? 'aria-current="page"' : ''}>${icon(glyph, 16)}<span>${label}</span></a>`;
    const current = state.route === 'project' ? state.projectId : '';
    return `<aside class="sidebar" id="sidebar" ${state.mobileNav ? 'data-open' : ''}>
      <div class="sidebar-brand">${brand()}</div>
      <div class="sidebar-actions">
        <button class="button workspace-search" data-variant="secondary" data-size="md" type="button" data-action="search" aria-keyshortcuts="Control+k Meta+k">${icon('search', 16)}<span>Search</span>${kbd(['Ctrl', 'K'])}</button>
        ${button('New task', { glyph: 'plus', attrs: 'data-action="new" aria-keyshortcuts="c"' })}</div>
      <nav aria-label="Workspace">${mainNav.map(link).join('')}
        <div class="nav-heading"><h2>Projects</h2>${iconButton('New project', 'plus', { size: 'sm', attrs: 'data-action="new-project"' })}</div>
        ${activeProjects(db).map(project => `<a href="${projectHref(project.id)}" class="nav-link" id="nav-${safe(project.id)}" data-route="project" data-record="${safe(project.id)}" data-context="project" data-id="${safe(project.id)}" ${current === project.id ? 'aria-current="page"' : ''}><span class="dot ${project.tone}"></span><span>${safe(project.name)}</span></a>`).join('')}</nav>
      <div class="sidebar-end">${link(['help', 'Help', 'help'])}${link(['settings', 'Settings', 'settings'])}
        <a class="profile" href="${pathFor('settings')}" data-route="settings">${avatar(initials())}<span><span class="sr-only">Settings for</span> <strong>${safe(db.settings.name)}</strong><small id="save-state">${state.desktop ? safe(state.desktop.label) : 'Demo in this browser'}</small></span></a></div>
    </aside>`;
  }

  function renderPage() {
    const { route, mobileNav } = state;
    if (route === 'home') return renderLanding(state, { brand, daylightScene, ...links });
    if (route === 'welcome') return `<div class="welcome on-daylight daylight">${daylightScene()}<main id="main" tabindex="-1">${screens.welcome()}</main></div>`;
    const daylight = route === 'dashboard';
    const title = route === 'project' ? safe(projectOf(state.db, state.projectId)?.name || 'Project') : routeLabels[route];
    return `<div class="shell" data-page="${route}" data-view="${route === 'project' ? state.view : ''}">${sidebar()}${mobileNav ? '<button class="nav-scrim" type="button" data-action="menu" aria-label="Close navigation"></button>' : ''}
      <div class="workspace ${daylight ? 'on-daylight daylight' : ''}" ${mobileNav ? 'inert' : ''}>
        <header class="mobile-bar">${iconButton('Open navigation', 'menu', { className: 'mobile-toggle', attrs: `data-action="menu" aria-controls="sidebar" aria-expanded="${mobileNav}"` })}<strong>${title}</strong>${iconButton('Search', 'search', { className: 'mobile-search', attrs: 'data-action="search"' })}</header>
        ${daylight ? daylightScene() : ''}
        <main id="main" tabindex="-1" class="content">${screens[route]()}</main>
      </div>${renderTour(state)}</div>`;
  }
  return { ...links, renderPage };
}
