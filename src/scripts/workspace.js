// The app frame: sidebar, mobile bar, and the screen for the current route.
import { connectNav, mainNav, projects, routeLabels, safe } from './data.js';
import { createScreens } from './screens.js';
import { renderLanding } from './landing.js';
import { renderTimeline } from './timeline.js';
import { avatar, button, icon, iconButton, kbd } from './ui.js';

export function createViews(state, base) {
  const pathFor = route => route === 'home' ? base : `${base}${route}/`;
  const initials = () => state.preferences.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const brand = () => `<a class="brand" href="${pathFor('home')}" data-route="home" aria-label="Daymark home"><img src="${base}assets/mark.svg" width="32" height="32" alt=""><span>daymark</span></a>`;
  const daylightScene = () => `<div class="daylight-scene" id="daylight" aria-hidden="true">${'<span class="wind"></span>'.repeat(3)}</div>`;
  const screens = createScreens(state, { pathFor, base });

  function sidebar() {
    const unread = state.suite.mail.filter(item => item.folder === 'inbox' && !item.read).length;
    const link = ([route, label, glyph]) => `<a href="${pathFor(route)}" data-route="${route}" class="nav-link" ${state.route === route ? 'aria-current="page"' : ''}>${icon(glyph, 16)}<span>${label}</span>${route === 'mail' && unread ? `<span class="nav-count">${unread}<span class="sr-only"> unread</span></span>` : ''}</a>`;
    return `<aside class="sidebar" id="sidebar" ${state.mobileNav ? 'data-open' : ''}>
      <div class="sidebar-brand">${brand()}${iconButton('Notifications', 'bell', { className: state.notificationsRead ? '' : 'unread', attrs: 'data-popover="notifications" aria-expanded="false"' })}</div>
      <div class="sidebar-actions">
        <button class="button workspace-search" data-variant="secondary" data-size="md" type="button" data-action="search" aria-keyshortcuts="Control+k Meta+k">${icon('search', 16)}<span>Search</span>${kbd(['Ctrl', 'K'])}</button>
        ${button('New issue', { variant: 'primary', glyph: 'plus', attrs: 'data-action="new" aria-keyshortcuts="c"' })}</div>
      <nav aria-label="Workspace">${mainNav.map(link).join('')}<h2>Connect</h2>${connectNav.map(link).join('')}<h2>Projects</h2>
        ${projects.map(project => `<button type="button" class="nav-link" data-action="project" data-value="${safe(project.name)}" data-context="project" data-id="${safe(project.name)}" aria-pressed="${state.route === 'tasks' && state.project === project.name}"><span class="dot ${project.tone}"></span><span>${safe(project.name)}</span></button>`).join('')}</nav>
      <div class="sidebar-end">${link(['settings', 'Settings', 'settings'])}
        <button class="profile" type="button" data-popover="profile" aria-expanded="false">${avatar(initials())}<span><strong>${safe(state.preferences.name)}</strong><small>Demo workspace</small></span>${icon('more', 16)}</button></div>
    </aside>`;
  }

  function renderPage() {
    const { route, mobileNav } = state;
    if (route === 'home') return renderLanding(state, { brand, daylightScene, pathFor, base });
    const daylight = route === 'dashboard';
    return `<div class="shell" data-page="${route}">${sidebar()}${mobileNav ? '<button class="nav-scrim" type="button" data-action="menu" aria-label="Close navigation"></button>' : ''}
      <div class="workspace ${daylight ? 'on-daylight daylight' : ''}" ${mobileNav ? 'inert' : ''}>
        <header class="mobile-bar">${iconButton('Open navigation', 'menu', { className: 'mobile-toggle', attrs: `data-action="menu" aria-controls="sidebar" aria-expanded="${mobileNav}"` })}<strong>${routeLabels[route]}</strong>${iconButton('Search', 'search', { className: 'mobile-search', attrs: 'data-action="search"' })}</header>
        ${daylight ? daylightScene() : ''}
        <main id="main" tabindex="-1" class="content">${route === 'timeline' ? renderTimeline(state) : screens[route]()}</main>
      </div></div>`;
  }

  return { pathFor, renderPage };
}

export { createInitialState } from './data.js';
