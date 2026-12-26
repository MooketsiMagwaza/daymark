import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createInitialState, sorted } from '../src/scripts/data.js';
import { projectCard, taskCard, taskRow } from '../src/scripts/records.js';
import { createViews } from '../src/scripts/workspace.js';
import { projects, types } from '../src/scripts/data.js';

const css = readFileSync('src/styles/tokens.css', 'utf8');
const block = selector => css.slice(css.indexOf(selector)).match(/\{([^}]*)\}/)[1];
const vars = text => Object.fromEntries([...text.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{3,6})\b/gi)].map(match => [match[1], match[2]]));
const luminance = hex => {
  const full = hex.length === 4 ? `#${[...hex.slice(1)].map(c => c + c).join('')}` : hex;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(full.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
};
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + .05) / (lo + .05); };
const dark = vars(block(':root {\n  color-scheme: dark'));
const light = vars(block(':root[data-theme="light"], .on-paper'));
const modes = { dark, light, paper: { ...light, ...vars(block('.on-paper {')) }, daylight: { ...light, ...vars(block('.on-daylight {')) } };

test('text meets 4.5:1 on every surface in every mode', () => {
  const failures = [];
  for (const [mode, roles] of Object.entries(modes)) for (const ink of ['--text', '--muted', '--quiet', '--link', '--danger']) for (const surface of ['--bg', '--panel', '--sidebar', '--raised', '--hover']) {
    const ratio = contrast(roles[ink], roles[surface]);
    if (ratio < 4.5) failures.push(`${mode} ${ink} on ${surface}: ${ratio.toFixed(2)}`);
  }
  assert.deepEqual(failures, []);
});
test('selected items, tones, and accents meet 4.5:1', () => {
  for (const [mode, roles] of Object.entries(modes)) assert.ok(contrast(roles['--current'], roles['--current-text']) >= 4.5, mode);
  for (const name of ['lilac', 'peach', 'mint', 'yellow', 'sky']) { const tone = vars(block(`.${name} `)); assert.ok(contrast(tone['--tone'], tone['--tone-ink']) >= 4.5, name); }
  for (const name of [':root, [data-palette="daymark"]', '[data-palette="orchid"] {', '[data-palette="lagoon"] {']) { const accent = vars(block(name)); assert.ok(contrast(accent['--accent'], accent['--accent-ink']) >= 4.5, name); }
});
test('field outlines meet 3:1', () => {
  for (const [mode, roles] of Object.entries(modes)) assert.ok(contrast(roles['--control-line'], roles['--panel']) >= 3, mode);
});
test('a task keeps its tone at every density', () => {
  const state = createInitialState();
  for (const task of state.tasks) for (const density of ['agenda', 'queue', 'board', 'event']) assert.match(taskCard(task, density, { height: 90 }), new RegExp(`class="card ${types[task.type].tone} `));
});
test('a project has one tone in the sidebar and on its card', () => {
  const state = createInitialState('projects');
  const page = createViews(state, '/').renderPage();
  for (const project of projects) {
    assert.ok(page.includes(`dot ${project.tone}"></span><span>${project.name}`), project.name);
    assert.match(projectCard(state, project, '/'), new RegExp(`class="card ${project.tone} `));
  }
});
test('text from people is escaped', () => {
  const state = createInitialState();
  const task = { ...state.tasks[0], title: '<img src=x onerror=alert(1)>', project: '"><script>', description: '<b>' };
  for (const html of [taskCard(task, 'queue'), taskCard(task, 'agenda'), taskCard(task, 'event', { height: 90 }), taskRow(task, { check: true })]) assert.doesNotMatch(html, /<img src=x|<script>|<b>/);
});
test('every screen renders with no records and with unscheduled issues', () => {
  for (const route of ['home', 'dashboard', 'projects', 'tasks', 'timeline', 'notes', 'chat', 'mail', 'meetings', 'activity', 'settings']) {
    assert.ok(createViews(createInitialState(route, { tasks: [], suite: { notes: [], messages: [], mail: [] } }), '/').renderPage().length > 500, route);
    const state = createInitialState(route);
    state.tasks.forEach(task => { task.date = ''; });
    assert.doesNotMatch(createViews(state, '/').renderPage(), /Invalid|undefined|NaN/, route);
  }
  assert.equal(sorted([{ date: '', time: '09:00' }, { date: '2025-05-19', time: '09:00' }])[1].date, '');
});
