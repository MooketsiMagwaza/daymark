import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { docsPages, leftOut } from '../src/docs-nav.js';
import { sorted, types } from '../src/scripts/core.js';
import { createSample } from '../src/scripts/data/seed.js';
import { emptyWorkspace, tables } from '../src/scripts/data/workspace.js';
import { nodeHeight, nodeWidth } from '../src/scripts/data/format.js';
import { anyRow, projectCard, taskCard, taskRow } from '../src/scripts/records.js';
import { createState, createViews } from '../src/scripts/frame.js';
import { freeSpot } from '../src/scripts/board.js';
import { allTopics, lifecycle, tour } from '../src/scripts/help-content.js';
import { tourSteps } from '../src/scripts/help.js';
import { arrange, graphOf, placeLabels } from '../src/scripts/map.js';

const css = readFileSync('src/styles/tokens.css', 'utf8');
const block = selector => css.slice(css.indexOf(selector)).match(/\{([^}]*)\}/)[1];
const vars = text => Object.fromEntries([...text.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{3,6})\b/gi)].map(match => [match[1], match[2]]));
const luminance = hex => {
  const full = hex.length === 4 ? `#${[...hex.slice(1)].map(c => c + c).join('')}` : hex;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(full.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
};
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + .05) / (lo + .05); };
const dark = vars(block(':root[data-theme="dark"]'));
const light = vars(block(':root, .on-daylight'));
const modes = { dark, light, frame: { ...dark, '--panel': '#2c2c2c', '--sidebar': '#2c2c2c', '--bg': '#1e1e1e', '--raised': '#383838', '--hover': '#383838', '--text': '#ffffff', '--muted': '#b3b3b3', '--quiet': '#b3b3b3', '--control-line': '#8a8993' } };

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
  for (const name of ['lilac', 'peach', 'mint', 'yellow', 'sky']) { const tone = vars(block(`.${name} `)); assert.ok(contrast(tone['--tone'], tone['--tone-ink']) >= 4.5, name); const deep = vars(block(`:root[data-theme="dark"] .${name}:not`)); assert.ok(contrast(deep['--tone'], tone['--tone-ink']) >= 4.5, `${name}, dark`); }
  for (const name of [':root, [data-palette="daymark"]', '[data-palette="orchid"] {', '[data-palette="lagoon"] {']) { const accent = vars(block(name)); assert.ok(contrast(accent['--accent'], accent['--accent-ink']) >= 4.5, name); }
});
test('field outlines meet 3:1', () => {
  for (const [mode, roles] of Object.entries(modes)) assert.ok(contrast(roles['--control-line'], roles['--panel']) >= 3, mode);
});
const views = ['tasks', 'files', 'board', 'mindmap', 'notes', 'log'];
// The public home is rendered at build time by Astro and covered by browser tests.
const screens = ['dashboard', 'projects', 'tasks', 'timeline', 'notes', 'canvas', 'library', 'people', 'map', 'log', 'settings', 'help', 'welcome'];
const render = (db, route, patch = {}) => createViews(Object.assign(createState(db, route), patch), '/').renderPage();

test('the public build number matches Settings and both desktop manifests', () => {
  const read = path => readFileSync(path, 'utf8');
  const { version } = JSON.parse(read('package.json'));
  assert.equal(JSON.parse(read('src-tauri/tauri.conf.json')).version, version);
  assert.equal(read('src-tauri/Cargo.toml').match(/^version = "([^"]+)"/m)?.[1], version);
  assert.ok(read('README.md').includes(`Build v${version}`));
  assert.ok(render(createSample(), 'settings').includes(`Daymark v${version}`));
});

test('a task keeps its tone at every density', () => {
  const db = createSample();
  for (const task of db.tasks) for (const density of ['queue', 'board', 'event']) assert.match(taskCard(db, task, density, { height: 90 }), new RegExp(`class="card ${types[task.type].tone} `));
});
test('a project has one tone in the sidebar and on its card', () => {
  const db = createSample();
  const page = render(db, 'projects');
  for (const project of db.projects) {
    assert.ok(page.includes(`rail-project ${project.tone}" id="nav-${project.id}"`), project.name);
    assert.match(projectCard(db, project, { base: '/', href: () => '#' }), new RegExp(`class="card ${project.tone} `));
  }
});
test('text from people is escaped on every screen', () => {
  const db = createSample();
  const bad = '"><img src=x onerror=alert(1)><script>';
  db.projects.forEach(project => { project.name = bad; project.summary = bad; });
  db.tasks.forEach(task => { task.title = bad; task.description = bad; task.tags = [bad]; });
  db.notes.forEach(note => { note.title = bad; note.tags = [bad]; note.blocks.forEach(block => { block.text = bad; }); });
  db.files.forEach(file => { file.name = bad; file.path = bad; file.url = bad; file.note = bad; file.tags = [bad]; });
  db.boards.forEach(board => board.nodes.forEach(node => { node.text = bad; }));
  db.log.forEach(entry => { entry.text = bad; });
  db.settings.name = bad;
  for (const route of screens) assert.doesNotMatch(render(db, route), /<img src=x|<script>/, route);
  for (const view of views) assert.doesNotMatch(render(db, 'project', { projectId: 'portfolio', view, fileId: 'f-wireframes', openFolders: { 'd-design': true } }), /<img src=x|<script>/, view);
  for (const table of ['tasks', 'notes', 'files']) assert.doesNotMatch(anyRow(db, { table, item: db[table][0] }, { pathFor: () => '/' }), /<img src=x|<script>/);
  assert.doesNotMatch(taskRow(db, db.tasks[0], { check: true }), /<img src=x|<script>/);
});
test('every screen renders full, without dates, and empty', () => {
  const undated = createSample();
  undated.tasks.forEach(task => { task.date = ''; });
  for (const db of [createSample(), undated, emptyWorkspace()]) {
    for (const route of screens) { const page = render(db, route); assert.ok(page.length > 500, route); assert.doesNotMatch(page, /Invalid|undefined|NaN|\[object/, route); }
    for (const view of views) assert.doesNotMatch(render(db, 'project', { projectId: 'timer', view }), /Invalid|undefined|NaN|\[object/, view);
  }
  const bare = createSample();
  for (const table of tables.slice(1)) bare[table] = [];
  for (const view of views) assert.doesNotMatch(render(bare, 'project', { projectId: 'timer', view }), /Invalid|undefined|NaN/, view);
  assert.equal(sorted([{ date: '', time: '09:00' }, { date: '2025-05-19', time: '09:00' }])[1].date, '');
});
test('board cards are the size the styles say, and new ones never overlap', () => {
  assert.ok(css.includes(`--node-width: ${nodeWidth}px`) && css.includes(`--node-height: ${nodeHeight}px`));
  const nodes = [];
  for (let index = 0; index < 40; index += 1) nodes.push(freeSpot(nodes));
  for (const a of nodes) for (const b of nodes) if (a !== b) assert.ok(Math.abs(a.x - b.x) >= nodeWidth || Math.abs(a.y - b.y) >= nodeHeight);
});
test('the map draws the same picture every time, inside its frame', () => {
  const graph = graphOf(createSample());
  const points = arrange(graph);
  assert.deepEqual(points, arrange(graph));
  for (const { x, y } of points) assert.ok(x >= 0 && x <= 1200 && y >= 0 && y <= 720);
  assert.ok(!graphOf(createSample(), ['tag', 'file']).nodes.some(node => ['tag', 'file'].includes(node.kind)));
});

test('names on the map never cover each other or a dot', () => {
  const { nodes, edges } = graphOf(createSample());
  const sides = placeLabels(nodes, arrange({ nodes, edges }));
  assert.ok(sides.filter(Boolean).length > nodes.length * .9);
  nodes.forEach((node, index) => { if (node.kind === 'project') assert.ok(sides[index], node.label); });
  const stacked = placeLabels([{ kind: 'note', label: 'First note', links: 2 }, { kind: 'note', label: 'Other note', links: 1 }], [{ x: 300, y: 300 }, { x: 300, y: 330 }]);
  assert.deepEqual(stacked, ['right', 'below']);
});

test('the Windows window differs only in where it opens', () => {
  const windowOf = name => JSON.parse(readFileSync(new URL(`../src-tauri/${name}`, import.meta.url))).app.windows[0];
  const { center, preventOverflow, ...rest } = windowOf('tauri.windows.conf.json');
  assert.deepEqual([center, preventOverflow], [true, true]);
  assert.deepEqual(rest, windowOf('tauri.conf.json'));
});

test('help is complete: every stage, empty place, and stop leads to something that exists', () => {
  const ids = allTopics.map(topic => topic.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const stage of lifecycle) assert.ok(ids.includes(stage.topic), stage.topic);
  for (const file of ['screens', 'records', 'board', 'map', 'timeline']) for (const [, id] of readFileSync(new URL(`../src/scripts/${file}.js`, import.meta.url), 'utf8').matchAll(/topic: '([a-z]+)'/g)) assert.ok(ids.includes(id), `${file}: ${id}`);
  for (const topic of allTopics) assert.ok(topic.steps.length >= 2 && topic.steps.length <= 4, topic.id);
  for (const stop of tour) assert.ok(screens.includes(stop.route) || stop.route === 'project', stop.route);
  assert.equal(tourSteps(emptyWorkspace()).length, 0);
});
test('every document is in the build docs, or left out by name', () => {
  for (const page of docsPages) assert.ok(existsSync(page.file), page.file);
  assert.equal(new Set(docsPages.map(page => page.slug)).size, docsPages.length);
  const files = readdirSync('docs', { recursive: true }).filter(name => name.endsWith('.md')).map(name => `docs/${name.replaceAll('\\', '/')}`);
  assert.deepEqual(files.filter(file => !docsPages.some(page => page.file === file) && !leftOut.some(path => file === path || (path.endsWith('/') && file.startsWith(path)))), []);
});
test('every step of the film has words, and no words are left over', async () => {
  const { narration } = await import('../scripts/narration.mjs');
  const steps = [...readFileSync('tests/journey.mjs', 'utf8').matchAll(/await say\('([^']+)'/g)].map(match => match[1]);
  assert.deepEqual(Object.keys(narration), steps);
});
test('every line on a sample board joins two cards that are there', () => {
  for (const board of createSample().boards) {
    const ids = new Set(board.nodes.map(node => node.id));
    assert.ok(board.edges.length, board.id);
    for (const edge of board.edges) assert.ok(ids.has(edge.from) && ids.has(edge.to), `${board.id}: ${edge.id}`);
  }
});
test('the list of packages names every package in use', () => {
  const list = readFileSync('docs/build/PACKAGES.md', 'utf8');
  const { dependencies, devDependencies } = JSON.parse(readFileSync('package.json', 'utf8'));
  const crates = [...readFileSync('src-tauri/Cargo.toml', 'utf8').split('[build-dependencies]')[1].matchAll(/^([\w-]+) = (?:"\d|\{)/gm)].map(([, name]) => name);
  for (const name of [...Object.keys(dependencies), ...Object.keys(devDependencies), ...crates]) assert.match(list, new RegExp(`\\b${name.replace('@', '')}\\b`), name);
});
