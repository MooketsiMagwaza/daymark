// Drives the built site. Needs `npm run build` first. CHROMIUM names another Chromium binary.
// ENGINE=firefox or ENGINE=webkit uses Playwright's own copy: `npx playwright-core install firefox webkit`.
import { createSample } from '../src/scripts/data/seed.js';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import playwright from 'playwright-core';
import { journey } from './journey.mjs';

const engine = process.env.ENGINE || 'chromium';
// A shared machine is slower than a desk. PACE=3 allows three times as long, and hides nothing on a desk.
const pace = Number(process.env.PACE) || 1;
const axe = await readFile('node_modules/axe-core/axe.min.js', 'utf8');

const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://local').pathname;
  const file = path.endsWith('/') ? `${path}index.html` : path;
  try { const body = await readFile(`dist${decodeURIComponent(file)}`); response.writeHead(200, { 'content-type': mime[file.split('.').at(-1)] || 'application/octet-stream' }).end(body); }
  catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;
const results = [];
const day = offset => { const date = new Date(); date.setDate(date.getDate() + offset); return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-'); };
const browser = await playwright[engine].launch(engine === 'chromium' ? { executablePath: process.env.CHROMIUM || '/usr/bin/chromium' } : {});

// A card is a few pixels away from its place while it enters, so wait before measuring one.
const settled = page => page.evaluate(() => Promise.allSettled(document.getAnimations().filter(item => item.effect.getComputedTiming().endTime < 5000).map(item => item.finished)).then(() => {}));
const sampleSize = createSample().tasks.length;
const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace')));
async function check(name, path, run, { before, only, ...options } = {}) {
  if (only && !only.includes(engine)) return;
  // Firefox has no phone mode in Playwright; the size and touch are what matter here.
  if (engine === 'firefox') delete options.isMobile;
  const began = performance.now();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(4000 * pace);
  const errors = [];
  await before?.(page);
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(origin + path);
    await run(page, context);
    assert.deepEqual(errors, []);
    results.push([true, name, '', performance.now() - began]);
  } catch (error) { results.push([false, name, String(error.message).split("\n").slice(0, process.env.FULL ? 80 : 6).join(' | ')]); }
  await context.close();
}

// Stands in for the desktop shell, so its screens can be driven here. `files` is the disk; `calls` is what was asked.
const shell = files => page => page.addInitScript(start => {
  const disk = new Map(Object.entries(JSON.parse(sessionStorage.getItem('disk') || 'null') || start));
  const heard = {};
  const calls = [];
  const entry = path => disk.has(path) ? { name: path.split('/').at(-1), path, kind: 'file', size: disk.get(path).length, modified: '2026-01-02T03:04:05Z' } : [...disk.keys()].some(key => key.startsWith(`${path}/`)) ? { name: path.split('/').at(-1), path, kind: 'folder', size: null, modified: '' } : null;
  const keep = () => sessionStorage.setItem('disk', JSON.stringify(Object.fromEntries(disk)));
  const commands = {
    startup: () => '/home/me/Daymark',
    read_workspace: () => [...disk].filter(([path]) => !path.startsWith('/')).map(([path, text]) => ({ path, text })),
    apply: ({ operations }) => { for (const step of operations) { if (step.kind === 'write') disk.set(step.path, step.text); else { if (step.kind === 'move') disk.set(step.path, disk.get(step.from)); disk.delete(step.from || step.path); } } keep(); },
    describe: ({ paths }) => paths.map(entry),
    list_folder: ({ path }) => [...new Set([...disk.keys()].filter(key => key.startsWith(`${path}/`)).map(key => `${path}/${key.slice(path.length + 1).split('/')[0]}`))].map(entry),
    preview: ({ path }) => /\.svg$/.test(path) ? { kind: 'image', mime: 'image/svg+xml', text: '', cut: false } : { kind: 'text', mime: '', text: disk.get(path), cut: false },
    read_image: ({ path }) => new TextEncoder().encode(disk.get(path)).buffer,
    find_moved: ({ path }) => ({ exact: [...disk.keys()].filter(key => key !== path && key.startsWith('/') && key.endsWith(path.slice(path.lastIndexOf('/')))).map(entry), close: [] }),
    fetch_calendar: ({ url }) => { if (!disk.has(url)) throw 'The calendar could not be read: 404'; return disk.get(url); },
  };
  window.shell = { disk, calls, say: (name, payload) => (heard[name] || []).forEach(callback => callback({ payload })) };
  window.__TAURI__ = {
    core: { invoke: async (name, args) => { calls.push(name); return commands[name]?.(args) ?? null; } },
    event: { listen: async (name, callback) => { (heard[name] ||= []).push(callback); return () => {}; } },
  };
}, files);
const shed = (more = {}) => ({ 'Shed/project.json': JSON.stringify({ daymark: 2, id: 'shed', name: 'Shed', key: 'SH', tone: 'mint', tasks: [], files: [], ...more }) });
const ics = body => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nX-WR-CALNAME:Family\r\n${body}\r\nEND:VCALENDAR\r\n`;
const stamp = offset => day(offset).replaceAll('-', '');

// Opens the item menu of whatever holds `selector` and picks from it.
// Scrolling closes a menu, so anything out of view is brought in first.
const choose = async (page, selector, label) => { await page.locator(selector).first().scrollIntoViewIfNeeded(); await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))); await page.click(selector, { button: 'right' }); await page.click(`.menu >> text=${label}`); };
const undo = async page => page.click('#toast >> text=Undo');
const kept = async (page, table, id) => { await page.reload(); return (await stored(page))[table].find(item => item.id === id); };

const checks = [
  ['one project, from the landing page to finished, backed up, and restored', '/', page => journey(page, origin)],
  ['every tab is ready in the click’s own frame', '/dashboard/', async page => {
    // Other work on the computer can slow one load. A real slowdown is there in all three.
    const best = {};
    for (let load = 0; load < 3 && (!load || Object.values(best).some(took => took >= 100 * pace)); load += 1) {
      if (load) await page.goto(new URL('/dashboard/', page.url()).href);
      for (const route of ['projects', 'timeline', 'tasks', 'notes', 'map', 'log', 'settings', 'dashboard']) {
        const took = await page.evaluate(name => { const start = performance.now(); document.querySelector(`.sidebar [data-route="${name}"]:not(.brand)`).click(); const ready = document.querySelector(`.shell[data-page="${name}"] #main`)?.children.length; document.body.offsetHeight; return ready ? performance.now() - start : Infinity; }, route);
        best[route] = Math.min(best[route] ?? Infinity, took);
      }
    }
    for (const [route, took] of Object.entries(best)) assert.ok(took < 100 * pace, `${route} took ${took.toFixed(0)} ms`);
    assert.equal(await page.locator('.skeleton').count(), 0);
  }],
  ['a card that is picked up is in the hand from the first moment', '/timeline/', async page => {
    const grip = page.locator('.event .drag-handle').first();
    await grip.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await grip.boundingBox();
    const [left, top] = [x + width / 2, y + height / 2];
    await page.mouse.move(left, top);
    await page.mouse.down();
    await page.mouse.move(left + 12, top + 6);
    await page.waitForSelector('.drag-preview');
    const far = await page.evaluate(([x, y]) => { const box = document.querySelector('.drag-preview').getBoundingClientRect(); return Math.max(box.left - x, x - box.right, box.top - y, y - box.bottom); }, [left + 12, top + 6]);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.ok(far < 24, `it is ${Math.round(far)} px from the pointer`);
  }],
  ['the sidebar element survives navigation', '/dashboard/', async page => {
    await page.evaluate(() => { document.querySelector('#sidebar').marker = 1; });
    await page.click('.sidebar [data-route="tasks"]');
    assert.equal(await page.evaluate(() => document.querySelector('#sidebar').marker), 1);
  }],
  ['nothing on Today moves under the pointer', '/dashboard/', async page => {
    await page.waitForTimeout(400);
    const places = () => page.evaluate(() => [...document.querySelectorAll('.board-week .card, .board-week .card *, .board-foot *')].map(item => { const box = item.getBoundingClientRect(); return [box.x, box.y, box.width].map(value => value.toFixed(1)).join(); }).join('|'));
    await page.mouse.move(500, 130);
    const before = await places();
    for (const spot of [[700, 300], [900, 360], [1000, 420], [1200, 400]]) { await page.mouse.move(...spot); await page.waitForTimeout(120); assert.equal(await places(), before); }
  }],
  ['the open project shows its places under it, and leads to them', '/dashboard/', async page => {
    await page.click('#nav-zine');
    assert.deepEqual(await page.locator('.nav-branch a').allInnerTexts(), ['Tasks', 'Board', 'Files']);
    await page.click('.nav-branch >> text=Board');
    await page.waitForSelector('.shell[data-view="board"]');
    assert.equal(await page.locator('.sidebar [aria-current="page"]').count(), 1);
  }],
  ['the free place on the board opens a task at that hour', '/dashboard/', async page => {
    const place = page.locator('.event-add');
    if (!await place.count()) return;
    const [date, time] = await place.evaluate(item => [item.dataset.date, item.dataset.time]);
    await place.click();
    await page.fill('#dialog [name="title"]', 'Water the plants');
    await page.click('#dialog [type="submit"]');
    const made = (await stored(page)).tasks.find(task => task.title === 'Water the plants');
    assert.deepEqual([made.date, made.time], [date, time]);
  }],
  ['light and dark are one press away, and auto follows the kind of screen', '/dashboard/', async page => {
    const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
    assert.equal(await theme(), 'dark');
    await page.click('.look [data-value="light"]');
    assert.equal(await theme(), 'light');
    await page.reload();
    assert.equal(await theme(), 'light');
    await page.goto(`${origin}/settings/`);
    await page.click('.settings [data-action="theme"][data-value="auto"]');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  }],
  ['a log draft survives leaving, and an entry is kept', '/log/', async page => {
    await page.fill('.composer textarea', 'half a thought');
    await page.click('.sidebar [data-route="notes"]');
    await page.click('.sidebar [data-route="log"]');
    assert.equal(await page.inputValue('.composer textarea'), 'half a thought');
    await page.focus('.composer textarea');
    await page.keyboard.press('Control+Enter');
    assert.equal(await page.inputValue('.composer textarea'), '');
    assert.match(await page.locator('.log-entry').first().textContent(), /half a thought/);
  }],
  ['right-click opens the item menu and Undo reverses it', '/tasks/', async page => {
    await page.click('#row-wire', { button: 'right' });
    assert.equal(await page.locator('.menu [role="menuitem"]').count(), 7);
    await page.click('.menu >> text=Delete');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    assert.equal(await page.locator('#row-wire').count(), 0);
    await page.click('#toast >> text=Undo');
    assert.equal(await page.locator('#row-wire').count(), 1);
  }],
  ['the menu works from the keyboard and returns focus', '/tasks/', async page => {
    const more = page.locator('#row-wire [data-popover="task"]');
    await more.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    assert.match(await page.evaluate(() => document.activeElement.textContent), /Edit/);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.popover), 'task');
  }],
  ['right-click on text inputs keeps the browser menu', '/notes/', async page => {
    await page.click('.note-title', { button: 'right' });
    assert.equal(await page.locator('.menu').count(), 0);
  }],
  ['forms accept loose input and tidy it', '/tasks/', async page => {
    const before = (await stored(page))?.tasks.length ?? sampleSize;
    await page.keyboard.press('c');
    await page.fill('[name="title"]', '  Write the invite ');
    await page.fill('[name="time"]', '2pm');
    await page.click('summary');
    await page.fill('[name="duration"]', '1.5h');
    await page.press('[name="duration"]', 'Tab');
    assert.equal(await page.inputValue('[name="time"]'), '2:00 PM');
    assert.equal(await page.inputValue('[name="duration"]'), '1h 30m');
    await page.keyboard.press('Control+Enter');
    const task = (await stored(page)).tasks.at(-1);
    assert.deepEqual([task.title, task.time, task.duration], ['Write the invite', '14:00', 90]);
    await page.keyboard.press('Control+z');
    assert.equal((await stored(page)).tasks.length, before);
  }],
  ['errors appear in place without moving the form', '/tasks/', async page => {
    await page.keyboard.press('c');
    const height = () => page.evaluate(() => document.querySelector('#dialog').offsetHeight);
    const before = await height();
    await page.click('#dialog [type="submit"]');
    assert.equal(await page.textContent('#message-title'), 'Enter a title.');
    assert.equal(await page.evaluate(() => document.activeElement.name), 'title');
    assert.equal(await height(), before);
    await page.keyboard.type('A');
    assert.equal(await page.getAttribute('[name="title"]', 'aria-invalid'), 'false');
  }],
  ['a task can exist without a date', '/tasks/', async page => {
    await page.keyboard.press('c');
    await page.fill('[name="title"]', 'Someday');
    await page.fill('[name="date"]', '');
    await page.click('#dialog [type="submit"]');
    assert.match(await page.locator('.list .row', { hasText: 'Someday' }).textContent(), /Someday[\s\S]*No date/);
    await page.click('.sidebar [data-route="timeline"]');
    assert.equal(await page.locator('.event >> text=Someday').count(), 0);
  }],
  ['Escape keeps a draft; Cancel discards it', '/tasks/', async page => {
    await page.keyboard.press('c');
    await page.fill('[name="title"]', 'Unfinished');
    await page.keyboard.press('Escape');
    await page.click('.sidebar-actions [data-action="new"]');
    assert.equal(await page.inputValue('[name="title"]'), 'Unfinished');
    await page.click('#dialog >> text=Cancel');
    await page.click('.sidebar-actions [data-action="new"]');
    assert.equal(await page.inputValue('[name="title"]'), '');
  }],
  ['a double-click opens one dialog and leaves it open', '/tasks/', async page => {
    await page.dblclick('.sidebar-actions [data-action="new"]');
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(() => document.querySelector('#dialog').open), true);
  }],
  ['drag reschedules, and Undo puts it back', '/timeline/', async page => {
    await page.hover('#event-wire');
    const grip = await page.locator('#event-wire [data-drag]').boundingBox();
    const other = await page.evaluate(now => [...document.querySelectorAll('.day-column')].map(column => column.dataset.date).find(date => date !== now), day(0));
    const target = await page.locator(`#day-${other}`).boundingBox();
    await page.mouse.move(grip.x + 8, grip.y + 8);
    await page.mouse.down();
    await page.mouse.move(target.x + 60, grip.y + 120, { steps: 6 });
    assert.equal(await page.locator('.drag-target').count(), 1);
    await page.mouse.up();
    const moved = (await stored(page)).tasks.find(task => task.id === 'wire');
    assert.equal(moved.date, other);
    assert.notEqual(moved.time, '09:30');
    assert.equal(await page.evaluate(() => document.querySelector('#dialog').open), false);
    await page.keyboard.press('Control+z');
    assert.equal((await stored(page)).tasks.find(task => task.id === 'wire').date, day(0));
  }],
  ['a whole week fits, and no calendar title is cut across', '/timeline/', async page => {
    const found = await page.evaluate(() => {
      const calendar = document.querySelector('#calendar');
      const cut = [...document.querySelectorAll('.event')].filter(card => card.querySelector('.card-title').getBoundingClientRect().bottom > card.getBoundingClientRect().bottom + 1);
      return [calendar.scrollWidth - calendar.clientWidth, cut.map(card => card.id)];
    });
    assert.deepEqual(found, [0, []]);
  }],
  ['Start on a task marks it as in progress, and Undo takes it back', '/dashboard/', async page => {
    const wire = async () => (await stored(page)).tasks.find(task => task.id === 'wire');
    await page.click('#event-wire .card-open');
    assert.deepEqual(await page.evaluate(() => { const box = document.querySelector('#dialog').getBoundingClientRect(); return [...document.querySelectorAll('#dialog .facts dd, #dialog .row-main')].filter(item => item.getBoundingClientRect().right > box.right).map(item => item.textContent); }), [], 'nothing in the panel is cut off');
    await page.click('#dialog [data-action="start"]');
    assert.equal((await wire()).stage, 'progress');
    await page.click('#dialog .dialog-footer >> text=Mark done');
    assert.equal((await wire()).status, 'done');
    await page.keyboard.press('Escape');
    for (let step = 0; step < 2; step += 1) await page.keyboard.press('Control+z');
    assert.equal((await wire()).stage, 'todo');
  }],
  ['the lab draws every component, and long text stays inside', '/design/', async page => {
    const names = await page.locator('#field-part option').evaluateAll(options => options.map(option => option.value));
    assert.ok(names.length >= 10);
    for (const name of names) {
      await page.selectOption('#field-part', name);
      await page.click('[data-long]');
      const spill = await page.evaluate(() => { const box = document.querySelector('#lab-stage > div'); return [box.children.length, box.scrollWidth - box.clientWidth]; });
      assert.ok(spill[0] >= 1 && spill[1] <= 1, `${name}: ${spill}`);
      assert.ok((await page.textContent('#lab-code')).length > 5);
    }
    await page.selectOption('#field-part', 'queue');
    await page.selectOption('#field-state', 'done');
    assert.equal(await page.locator('#lab-stage [data-done]').count(), 1);
  }],
  ['dialogs, screens, and card buttons say what they are to a screen reader', '/tasks/', async page => {
    const named = () => page.getAttribute('#dialog', 'aria-label');
    await page.click('.sidebar-actions [data-action="new"]');
    assert.equal(await named(), 'New task');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+k');
    assert.equal(await named(), 'Search');
    await page.keyboard.press('Escape');
    await page.click('.sidebar [data-route="dashboard"]');
    assert.equal(await page.textContent('#announcement'), 'Today');
    assert.equal(await page.locator('#announcement').count(), 1);
  }],
  ['single-letter shortcuts can be turned off', '/settings/', async page => {
    await page.click('[name="letters"]');
    await page.focus('#main');
    await page.keyboard.press('c');
    assert.equal(await page.evaluate(() => document.querySelector('#dialog').open), false);
    await page.keyboard.press('Control+k');
    assert.equal(await page.evaluate(() => document.querySelector('#dialog').open), true);
  }],
  ['a quick flick lands where the pointer was let go', '/timeline/', async page => {
    const found = await page.evaluate(() => {
      const handle = document.querySelector('#event-wire [data-drag]');
      const from = handle.getBoundingClientRect();
      const columns = [...document.querySelectorAll('.day-column')];
      const goal = columns.find(column => !column.contains(handle)).getBoundingClientRect();
      const send = (type, x, y) => handle.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x, clientY: y }));
      handle.setPointerCapture = () => {};
      // All in one frame, as a fast hand does.
      send('pointerdown', from.x + 4, from.y + 4);
      send('pointermove', from.x + 14, from.y + 4);
      send('pointerup', goal.x + goal.width / 2, from.y + 4);
      return columns.find(column => column.getBoundingClientRect().x === goal.x).dataset.date;
    });
    assert.equal((await stored(page)).tasks.find(task => task.id === 'wire').date, found);
  }],
  ['Escape cancels a drag with no side effect', '/timeline/', async page => {
    await page.hover('#event-wire');
    const grip = await page.locator('#event-wire [data-drag]').boundingBox();
    await page.mouse.move(grip.x + 8, grip.y + 8);
    await page.mouse.down();
    await page.mouse.move(grip.x + 120, grip.y + 60, { steps: 4 });
    await page.keyboard.press('Escape');
    await page.mouse.move(grip.x + 8, grip.y + 8);
    await page.mouse.up();
    await page.waitForTimeout(50);
    assert.equal(await page.evaluate(() => document.querySelector('#dialog').open), false);
    assert.equal(await page.locator('.drag-preview').count(), 0);
  }],
  ['arrow keys on the grip reschedule', '/timeline/', async page => {
    await page.focus('#event-wire [data-drag]');
    const sunday = new Date().getDay() === 0;
    await page.keyboard.press(sunday ? 'ArrowLeft' : 'ArrowRight');
    await page.keyboard.press('ArrowDown');
    const task = (await stored(page)).tasks.find(entry => entry.id === 'wire');
    assert.deepEqual([task.date, task.time], [day(sunday ? -1 : 1), '10:00']);
  }],
  ['notes: Enter adds a block, Backspace removes an empty one', '/notes/', async page => {
    const blocks = page.locator('.note-block');
    const count = await blocks.count();
    await blocks.nth(1).locator('textarea').focus();
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    assert.equal(await blocks.count(), count + 1);
    await page.keyboard.press('Backspace');
    assert.equal(await blocks.count(), count);
  }],
  ['Escape closes search and gives focus back', '/tasks/', async page => {
    await page.focus('.sidebar-actions [data-action="new"]');
    await page.keyboard.press('Control+k');
    await page.keyboard.type('wire');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.querySelector('#dialog').open), false);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'new');
  }],
  ['search finds a task key and text inside a note', '/dashboard/', async page => {
    await page.keyboard.press('Control+k');
    await page.fill('#search-input', 'ps-1');
    assert.match(await page.textContent('#search-results .row-main'), /Settle the homepage layout/);
    await page.fill('#search-input', 'dim until i swapped');
    assert.match(await page.textContent('#search-results'), /Build notes/);
    await page.keyboard.press('Enter');
    assert.match(page.url(), /notes\/\?id=n-build/);
  }],
  ['a task link opens that issue; Back works', '/tasks/?id=wire', async page => {
    assert.match(await page.textContent('#dialog-title'), /Settle the homepage layout/);
    await page.keyboard.press('Escape');
    await page.keyboard.press('g');
    await page.keyboard.press('t');
    assert.match(page.url(), /timeline/);
    await page.goBack();
    assert.match(page.url(), /tasks/);
  }],
  ['Solo starts even when the localStorage getter throws and warns on every save', '/tasks/', async page => {
    await page.click('#row-wire [data-action="status"]');
    assert.match(await page.innerText('#toast'), /storage is blocked/i);
    assert.equal(await page.textContent('#save-state'), 'Not saved');
    await page.click('#toast [data-action="undo"]');
    assert.match(await page.innerText('#toast'), /storage is blocked/i);
  }, { before: page => page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } })) }],
  ['Solo quota errors outrank success and recover on the next save', '/tasks/', async page => {
    await page.evaluate(() => {
      window.originalSave = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'daymark.workspace') throw new DOMException('Full', 'QuotaExceededError');
        window.originalSave.call(this, key, value);
      };
    });
    await page.click('#row-wire [data-action="status"]');
    assert.match(await page.innerText('#toast'), /not being saved/);
    assert.equal(await page.textContent('#save-state'), 'Not saved');
    assert.equal(await stored(page), null);
    await page.evaluate(() => { Storage.prototype.setItem = window.originalSave; });
    await page.click('#toast [data-action="undo"]');
    assert.equal((await stored(page)).tasks.find(item => item.id === 'wire').status, 'open');
    assert.equal(await page.textContent('#save-state'), 'Solo · This browser');
  }],
  ['Solo ZIP restores an attached file and profile into a separate browser', '/library/?id=zine', async page => {
    await page.click('.page-header [data-popover="add-doc"]');
    const [upload] = await Promise.all([page.waitForEvent('filechooser'), page.click('#popover [data-action="upload-files"]')]);
    await upload.setFiles({ name: 'backup.csv', mimeType: 'text/csv', buffer: Buffer.from('Item,Price\nPaper,38\n') });
    await page.waitForSelector('.preview-table');
    await page.goto(origin + '/settings/');
    await page.fill('#profile-form [name="name"]', 'Ari');
    await page.click('#profile-form [type="submit"]');
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="backup-zip"]')]);
    assert.match(download.suggestedFilename(), /\.zip$/);
    const other = await browser.newPage();
    other.setDefaultTimeout(5000 * pace);
    try {
      await other.goto(origin + '/settings/');
      assert.equal(await stored(other), null);
      const [open] = await Promise.all([other.waitForEvent('filechooser'), other.click('[data-action="import"]')]);
      await open.setFiles({ name: 'daymark.zip', mimeType: 'application/zip', buffer: await readFile(await download.path()) });
      await other.click('#dialog[open] [data-action="confirm-delete"]');
      await other.waitForSelector('#toast >> text=Copy opened');
      await other.reload();
      assert.equal(await other.inputValue('#profile-form [name="name"]'), 'Ari');
      await other.goto(origin + '/project/?id=zine&view=files');
      await other.click('.card:has-text("backup.csv") [data-shelf]');
      await other.waitForSelector('.preview-table');
      assert.deepEqual(await other.locator('.preview-table td').allTextContents(), ['Paper', '38']);
    } finally { await other.close(); }
  }],
  ['damaged storage still opens the demo', '/tasks/', async page => {
    await page.evaluate(() => localStorage.setItem('daymark.workspace', '{"projects":7,"tasks":[null,{"id":"x"}],"notes":5}'));
    await page.reload();
    assert.ok(await page.locator('.page-header').count());
  }],
  ['reset restores the sample and can be undone', '/tasks/', async page => {
    await page.click('#row-wire [data-action="status"]');
    await page.click('.sidebar [data-route="settings"]');
    await page.click('[data-action="reset-demo"]');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    assert.equal((await stored(page)).tasks.find(task => task.id === 'wire').status, 'open');
    await page.click('#toast >> text=Undo');
    assert.equal((await stored(page)).tasks.find(task => task.id === 'wire').status, 'done');
  }],
  ['the saved theme is set before first paint', '/settings/', async page => {
    await page.click('#main [data-action="theme"][data-value="light"]');
    await page.goto(`${origin}/tasks/`, { waitUntil: 'commit' });
    await page.waitForFunction(() => document.body);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
  }],
  ['the landing page tells one task’s story as it scrolls', '/', async page => {
    const go = index => page.evaluate(at => { const box = document.querySelectorAll('.story-chapter')[at].getBoundingClientRect(); scrollTo({ top: scrollY + box.top - innerHeight * .1, behavior: 'instant' }); }, index);
    for (const step of [0, 1, 2, 3, 4, 1]) {
      await go(step);
      await page.waitForFunction(at => document.querySelector('.story').dataset.step === String(at), step);
    }
    const early = await page.textContent('.landing-clock');
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await page.waitForFunction(() => /10:00 PM/.test(document.querySelector('.landing-clock').textContent));
    assert.notEqual(early, '10:00 PM');
  }],
  ['the film waits to be played, and has its captions and picture', '/', async page => {
    const film = page.locator('#film video');
    assert.equal(await film.evaluate(video => video.controls && video.paused && !video.autoplay && !video.muted && video.preload === 'none'), true);
    const files = await film.evaluate(video => [video.poster, ...Array.from(video.querySelectorAll('source'), source => source.src), video.querySelector('track').src]);
    for (const file of files) assert.equal((await page.request.get(file)).status(), 200, file);
    const times = [...(await (await page.request.get(files.at(-1))).text()).matchAll(/(\d+):(\d+):([\d.]+) --> (\d+):(\d+):([\d.]+)/g)].map(cue => [cue[1] * 3600 + cue[2] * 60 + +cue[3], cue[4] * 3600 + cue[5] * 60 + +cue[6]]);
    assert.ok(times.length >= 8 && times.at(-1)[1] <= await film.evaluate(video => new Promise(done => { if (video.duration) done(video.duration); video.onloadedmetadata = () => done(video.duration); video.preload = 'metadata'; })), 'captions run past the film');
    times.forEach(([from, to], index) => assert.ok(from < to && (!index || from >= times[index - 1][1]), `caption ${index + 1} overlaps`));
  }],
  ['on a phone, each step’s words sit under its picture', '/', async page => {
    for (const step of [0, 1, 2, 3, 4]) {
      await page.evaluate(at => { const box = document.querySelectorAll('.story-chapter')[at].getBoundingClientRect(); scrollTo({ top: scrollY + box.top - innerHeight * .1, behavior: 'instant' }); }, step);
      await page.waitForFunction(at => document.querySelector('.story').dataset.step === String(at), step);
      const [picture, words] = await page.evaluate(at => [document.querySelector('.story-stage').getBoundingClientRect().bottom, document.querySelectorAll('.story-chapter h2')[at].getBoundingClientRect().top], step);
      assert.ok(words >= picture - 1 && words < picture + 80, `step ${step}: picture ends at ${picture}, words start at ${words}`);
    }
  }, { viewport: { width: 390, height: 844 } }],
  ['every link in the build docs leads somewhere', '/docs/', async page => {
    const pages = await page.evaluate(() => [...new Set([...document.querySelectorAll('.docs-nav a')].map(link => link.getAttribute('href')))]);
    assert.ok(pages.length > 20);
    const broken = await page.evaluate(async list => {
      const seen = new Map(), read = async path => { if (!seen.has(path)) seen.set(path, fetch(path).then(async answer => answer.ok ? new DOMParser().parseFromString(await answer.text(), 'text/html') : null)); return seen.get(path); };
      const bad = [];
      for (const path of list) {
        const doc = await read(path);
        if (!doc) { bad.push(path); continue; }
        if (doc.querySelectorAll('h1').length !== 1) bad.push(`${path} has ${doc.querySelectorAll('h1').length} titles`);
        for (const image of doc.querySelectorAll('main img')) if (!(await fetch(image.getAttribute('src'))).ok) bad.push(`${path} picture ${image.getAttribute('src')}`);
        for (const link of doc.querySelectorAll('a[href]')) {
          const url = new URL(link.getAttribute('href'), location.origin + path);
          if (url.origin !== location.origin) continue;
          const target = await read(url.pathname);
          if (!target || (url.hash && /^\/docs\//.test(url.pathname) && !target.getElementById(decodeURIComponent(url.hash.slice(1))))) bad.push(`${path} → ${url.pathname}${url.hash}`);
        }
      }
      return bad;
    }, pages);
    assert.deepEqual(broken, []);
  }],
  ['build docs: search by keyboard, and the page list on a phone', '/docs/', async page => {
    await page.keyboard.press('Control+k');
    await page.waitForSelector('#docs-search[open]');
    await page.keyboard.type('add a screen');
    await page.waitForSelector('#docs-results a');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForURL(/\/docs\/recipes\/#add-a-screen/);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('[data-docs-menu]');
    await page.waitForSelector('#docs-sidebar[data-open]');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.matches('[data-docs-menu]'));
    await page.click('[data-docs-menu]');
    await page.click('#docs-sidebar >> text=Testing');
    await page.waitForURL(/\/docs\/testing\//);
  }],
  ['reduced motion removes animation', '/tasks/', async page => {
    await page.click('#row-wire .row-main');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#dialog')).animationName), 'none');
  }, { reducedMotion: 'reduce' }],
  ['nothing shifts after load', '/dashboard/', async page => {
    for (const path of ['/', '/dashboard/', '/timeline/', '/tasks/', '/project/?id=timer&view=board', '/map/', '/design/', '/docs/', '/docs/walkthrough/']) {
      await page.goto(origin + path);
      const shift = await page.evaluate(() => new Promise(done => { let total = 0; new PerformanceObserver(list => { for (const entry of list.getEntries()) total += entry.value; }).observe({ type: 'layout-shift', buffered: true }); setTimeout(() => done(total), 400); }));
      assert.ok(shift < 0.02, `${path} shifted ${shift.toFixed(3)}`);
    }
  }],
  ['every screen starts at the same place, with one main action', '/tasks/', async page => {
    const seen = {};
    for (const path of ['/projects/', '/tasks/', '/canvas/', '/library/', '/people/', '/map/', '/log/', '/settings/', '/help/', ...['tasks', 'files', 'board', 'mindmap', 'notes', 'log'].map(view => `/project/?id=portfolio&view=${view}`)]) {
      await page.goto(origin + path);
      await settled(page);
      seen[path] = await page.evaluate(() => {
        const header = document.querySelector('#main .page-header');
        const top = element => Math.round(element.getBoundingClientRect().top);
        return [top(header), top(header.nextElementSibling), Math.round(header.querySelector('h1').getBoundingClientRect().height)].join();
      });
      assert.ok(await page.locator('.page-header .button[data-variant="primary"], .sidebar .button[data-variant="primary"]').count() <= 1, `${path} has two main actions`);
    }
    // A project has its own banner, the same on each of its views. Every other screen shares one header.
    const [own, shared] = [true, false].map(mine => Object.entries(seen).filter(([path]) => path.startsWith('/project/') === mine).map(([, place]) => place));
    assert.deepEqual([new Set(own).size, new Set(shared).size], [1, 1], JSON.stringify(seen));
  }],
  ['empty screens offer one main action and no odd numbers', '/settings/', async page => {
    await page.click('[data-action="clear-workspace"]');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    for (const path of ['/dashboard/', '/projects/', '/timeline/', '/tasks/', '/notes/', '/map/', '/log/']) {
      await page.goto(origin + path);
      assert.ok(await page.locator('#main .button[data-variant="primary"]').count() <= 1, `${path} has two main actions`);
      assert.doesNotMatch(await page.locator('#main').innerText(), /0 of 0|NaN|undefined/, path);
    }
    await page.goto(`${origin}/projects/`);
    await page.click('.page-header [data-action="new-project"]');
    await page.fill('#dialog [name="name"]', 'Shed');
    await page.click('#dialog [type="submit"]');
    await page.goto(`${origin}/projects/`);
    await page.click('.project-deck .card-title a, .project-deck a.card-title, .project-deck .card a');
    for (const view of ['tasks', 'files', 'board', 'mindmap', 'notes', 'log']) {
      await page.click(`[data-action="project-view"][data-value="${view}"]`);
      assert.ok(await page.locator('#main .button[data-variant="primary"]').count() <= 1, `${view} has two main actions`);
      assert.doesNotMatch(await page.locator('#main').innerText(), /0 of 0|Everything in this project/, view);
    }
  }],
  ['the board on Today holds every task of the week, once', '/dashboard/', async page => {
    const dates = await page.locator('.day-column').evaluateAll(columns => columns.map(column => column.dataset.date));
    assert.ok(dates.includes(day(0)));
    const due = createSample().tasks.filter(task => dates.includes(task.date) && !task.archived).map(task => `event-${task.id}`).sort();
    assert.deepEqual((await page.locator('.event').evaluateAll(cards => cards.map(card => card.id))).sort(), due);
    await page.fill('#timeline-search', 'homepage');
    assert.equal(await page.locator('.event').count(), 1);
  }],
  ['Today on a phone: what is left, the week, and the next two', '/dashboard/', async page => {
    assert.match(await page.textContent('.pocket-sum'), /of \d+ done/);
    assert.ok(await page.locator('.pocket-task').count() <= 2);
    assert.equal(await page.locator('.board-week, .dock').count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight) <= 1, 'it is one screen');
    await page.click('.pocket-pair [data-action="new"]');
    await page.waitForSelector('#dialog[open]');
  }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ['every empty screen says what to do and leads there', '/settings/', async page => {
    await page.click('[data-action="clear-workspace"]');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    for (const path of ['/projects/', '/timeline/', '/tasks/', '/notes/', '/map/', '/log/']) {
      await page.goto(origin + path);
      assert.ok(await page.locator('#main .empty .steps-list li').count() >= 2, `${path} has no steps`);
      assert.ok(await page.locator('#main .empty [data-action="help"]').count(), `${path} has no way to read more`);
      await page.click('#main .empty [data-action="new-project"]');
      assert.equal(await page.textContent('#dialog-title'), 'New project', path);
      await page.keyboard.press('Escape');
    }
    await page.goto(`${origin}/notes/`);
    await page.click('#main .empty [data-action="help"]');
    assert.ok(await page.locator('#help-project[open]').isVisible());
    await page.goto(`${origin}/dashboard/`);
    await page.click('[data-action="sample-tour"]');
    assert.match(await page.textContent('#tour .tour-count'), /1 of 10/);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#tour, [data-spotlight]').count(), 0);
  }],
  ['the first steps can be hidden and brought back', '/settings/', async page => {
    await page.click('[data-action="clear-workspace"]');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    await page.goto(`${origin}/projects/`);
    await page.click('.page-header [data-action="new-project"]');
    await page.fill('#dialog [name="name"]', 'Shed');
    await page.click('#dialog [type="submit"]');
    await page.goto(`${origin}/dashboard/`);
    await page.click('[data-action="hide-guide"]');
    assert.equal(await page.locator('.guide').count(), 0);
    assert.equal(await page.locator('.event-add').count(), 1);
    await page.goto(`${origin}/settings/`);
    await page.click('[name="guide"]');
    await page.goto(`${origin}/dashboard/`);
    assert.equal(await page.locator('.guide li').count(), 6);
  }],
  ['desktop: an empty folder starts with the first steps, and a demo copy can be brought in', '/', async page => {
    await page.waitForSelector('.guide');
    await page.goto(`${origin}/settings/`);
    const give = async projects => {
      const chooser = page.waitForEvent('filechooser');
      await page.click('[data-action="merge"]');
      await (await chooser).setFiles({ name: 'copy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(projects)) });
    };
    await give(createSample());
    await page.waitForFunction(() => window.shell.disk.has('Portfolio site/project.json') && window.shell.disk.has('Darkroom timer/project.json'));
    assert.equal(await page.locator('.sidebar .rail-project').count(), 3);
    await give(createSample());
    await page.waitForSelector('#toast >> text=already here');
    assert.equal(await page.locator('.sidebar .rail-project').count(), 3);
  }, { before: shell({}) }],
  ['a task: made, changed, archived, restored, deleted, and brought back', '/tasks/', async page => {
    await page.keyboard.press('c');
    await page.fill('#dialog [name="title"]', 'Varnish the door');
    await page.click('#dialog [type="submit"]');
    const { id } = (await stored(page)).tasks.at(-1);
    const line = `#row-${id} .row-main`;
    await choose(page, line, 'Edit or reschedule');
    await page.fill('#dialog [name="title"]', 'Oil the door');
    await page.click('#dialog [type="submit"]');
    assert.equal((await kept(page, 'tasks', id)).title, 'Oil the door');
    await choose(page, line, 'Mark done');
    assert.equal((await kept(page, 'tasks', id)).status, 'done');
    await choose(page, line, 'Reopen');
    assert.equal((await stored(page)).tasks.find(task => task.id === id).status, 'open');
    await choose(page, line, 'Archive');
    assert.equal(await page.locator(line).count(), 0);
    await page.goto(`${origin}/timeline/`);
    await page.click('[data-popover="timeline-settings"]');
    await page.click('#popover >> text=Show archive');
    await page.click(`.table [data-action="archive-task"][data-id="${id}"]`);
    assert.equal((await kept(page, 'tasks', id)).archived, false);
    await page.goto(`${origin}/tasks/`);
    await choose(page, line, 'Delete');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    assert.equal((await stored(page)).tasks.some(task => task.id === id), false);
    await undo(page);
    assert.equal((await kept(page, 'tasks', id)).title, 'Oil the door');
  }],
  ['a note and a log entry: made, changed, deleted, and brought back', '/log/', async page => {
    await page.fill('#log-form textarea', 'It leeks');
    await page.click('#log-form [type="submit"]');
    const entry = (await stored(page)).log.at(-1).id;
    await choose(page, `#entry-${entry}`, 'Edit');
    await page.fill('#dialog [name="text"]', 'It leaks');
    await page.click('#dialog [type="submit"]');
    assert.equal((await kept(page, 'log', entry)).text, 'It leaks');
    await choose(page, `#entry-${entry}`, 'Delete');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    assert.equal(await page.locator(`#entry-${entry}`).count(), 0);
    await undo(page);
    assert.equal((await kept(page, 'log', entry)).text, 'It leaks');
    await page.goto(`${origin}/notes/`);
    await page.click('.pages-list > header [data-action="new-note"]');
    await page.fill('.note-title', 'Hinges');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('daymark.workspace')).notes.some(note => note.title === 'Hinges'));
    const note = (await stored(page)).notes.find(item => item.title === 'Hinges').id;
    await page.goto(`${origin}/notes/?id=${note}`);
    await page.click('.page-bar [data-popover="note"]');
    await page.click('.menu >> text=Delete page');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    assert.equal((await stored(page)).notes.some(item => item.id === note), false);
    await undo(page);
    assert.equal((await kept(page, 'notes', note)).title, 'Hinges');
  }],
  ['a link and a board card: made, changed, removed, and brought back', '/project/?id=timer&view=files', async page => {
    await page.click('.project-header [data-popover="add-doc"]');
    await page.click('.menu >> text=Web link');
    await page.fill('#dialog [name="url"]', 'example.com/a');
    await page.fill('#dialog [name="name"]', 'Datasheet');
    await page.click('#dialog [type="submit"]');
    const file = (await stored(page)).files.at(-1).id;
    const pick = async label => { await page.click('.file-head [data-popover="file"]'); await page.click(`.menu >> text=${label}`); };
    await pick('Edit details');
    await page.fill('#dialog [name="name"]', 'Display datasheet');
    await page.click('#dialog [type="submit"]');
    assert.equal((await stored(page)).files.at(-1).name, 'Display datasheet');
    await pick('Remove from Daymark');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    assert.equal((await stored(page)).files.some(item => item.id === file), false);
    await undo(page);
    assert.equal((await kept(page, 'files', file)).name, 'Display datasheet');
    await page.goto(`${origin}/project/?id=timer&view=board`);
    const nodes = async () => (await stored(page)).boards.find(board => board.id === 'timer').nodes;
    await page.click('[data-action="add-card"]');
    await page.fill('#dialog [name="text"]', 'Ask about the relay');
    await page.click('#dialog [type="submit"]');
    const { id } = (await nodes()).at(-1);
    await settled(page);
    await choose(page, `#node-${id}`, 'Edit card');
    await page.fill('#dialog [name="text"]', 'Bought the relay');
    await page.click('#dialog [type="submit"]');
    assert.equal((await nodes()).at(-1).text, 'Bought the relay');
    await choose(page, `#node-${id}`, 'Delete card');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    assert.equal((await nodes()).some(node => node.id === id), false);
    await undo(page);
    await page.reload();
    assert.equal((await nodes()).find(node => node.id === id).text, 'Bought the relay');
  }],
  ['a calendar: added, hidden, shown, removed, and brought back', '/settings/', async page => {
    const chooser = page.waitForEvent('filechooser');
    await page.click('[data-action="calendar-file"]');
    await (await chooser).setFiles({ name: 'family.ics', mimeType: 'text/calendar', buffer: Buffer.from(ics(`BEGIN:VEVENT\r\nUID:1\r\nSUMMARY:Dentist\r\nDTSTART:${stamp(0)}T110000\r\nDTEND:${stamp(0)}T120000\r\nEND:VEVENT`)) });
    await page.waitForSelector('.settings >> text=Family');
    const pick = async label => { await page.click('.settings [data-popover="calendar"]'); await page.click(`.menu >> text=${label}`); };
    const calendars = async () => (await stored(page)).calendars;
    await pick('Hide events');
    assert.equal((await calendars())[0].hidden, true);
    await pick('Show events');
    assert.equal((await calendars())[0].hidden, false);
    await pick('Remove from Daymark');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    assert.equal((await calendars()).length, 0);
    await undo(page);
    await page.reload();
    assert.equal((await calendars())[0].name, 'Family');
  }],
  ['desktop: from the first start to a finished project on disk', '/welcome/', async page => {
    await page.click('text=Choose a folder');
    await page.waitForSelector('.guide');
    await page.click('.guide >> text=New project');
    await page.fill('#dialog [name="name"]', 'Garden shed');
    await page.click('#dialog [type="submit"]');
    const file = () => page.evaluate(() => JSON.parse(window.shell.disk.get('Garden shed/project.json') || 'null'));
    await page.waitForFunction(() => window.shell.disk.has('Garden shed/project.json'));
    await page.click('.empty >> text=New task');
    await page.fill('#dialog [name="title"]', 'Draw the plan');
    await page.click('#dialog [type="submit"]');
    await page.click('#main .check');
    await page.click('.banner >> text=Finish project');
    await page.fill('#dialog [name="closing"]', 'It stands.');
    await page.click('#dialog [type="submit"]');
    await page.waitForFunction(() => /finishedOn": "\d/.test(window.shell.disk.get('Garden shed/project.json')));
    assert.deepEqual([(await file()).finishedOn, (await file()).tasks[0].status], [day(0), 'done']);
    assert.match(await page.evaluate(() => window.shell.disk.get('Garden shed/log.json')), /It stands\./);
    await page.goto(`${origin}/projects/`);
    await page.waitForSelector('text=Finished >> nth=0');
    await page.click('[id^="archived-"] .row-main');
    await page.click('.page-header >> text=Reopen');
    await page.waitForFunction(() => !/finishedOn": "\d/.test(window.shell.disk.get('Garden shed/project.json')));
  }, { before: async page => { await shell({})(page); await page.addInitScript(() => { const { invoke } = window.__TAURI__.core; window.__TAURI__.core.invoke = async (name, args) => { if (name === 'startup' && !sessionStorage.getItem('chosen')) return null; if (/choose|pick/.test(name)) { sessionStorage.setItem('chosen', '1'); return '/home/me/Daymark'; } return invoke(name, args); }; }); } }],
  ...[390, 768, 1024].map(width => [`no sideways scroll at ${width} px`, '/', async page => {
    for (const path of ['/', '/dashboard/', '/projects/', '/tasks/', '/timeline/', '/notes/', '/map/', '/log/', '/settings/', '/help/?id=board', '/dashboard/?tour=1', '/project/?id=portfolio', '/project/?id=portfolio&view=files', '/project/?id=portfolio&view=board', '/project/?id=zine&view=mindmap', '/project/?id=portfolio&view=log', '/design/', '/docs/', '/docs/recipes/', '/docs/tokens/', '/docs/landing-page/', '/docs/walkthrough/']) {
      await page.goto(origin + path);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(extra <= 0, `${path} overflows by ${extra}`);
    }
  }, { viewport: { width, height: 844 } }]),
  ['a mind map typed without the mouse, then made real', '/project/?id=portfolio&view=mindmap', async page => {
    const map = async () => (await stored(page)).mindmaps.find(item => item.project === 'portfolio');
    const type = async (...keys) => { for (const key of keys) key.length > 1 && /^(Tab|Enter|Escape|Arrow|Space|Delete|F2|Alt|Control)/.test(key) ? await page.keyboard.press(key) : await page.keyboard.type(key); };
    await page.click('.empty >> text=New mind map');
    await type('Launch', 'Enter', 'Tab');
    // Enter in a new branch starts the next one; Tab goes under it.
    for (let index = 1; index <= 18; index += 1) await type(`idea ${index}`, index % 6 === 1 ? 'Tab' : 'Enter');
    await type('last', 'Escape');
    assert.equal((await map()).title, 'Launch');
    assert.equal((await map()).items.length, 19);
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'last');
    await type('F2', 'changed', 'Enter');
    assert.ok((await map()).items.some(item => item.text === 'changed'));
    await type('F2', 'not this', 'Escape');
    assert.ok(!(await map()).items.some(item => item.text === 'not this'));
    await type('Delete');
    assert.equal((await map()).items.length, 18);
    await type('Control+z');
    assert.equal((await map()).items.length, 19);
    const top = (await map()).items[0];
    await page.focus(`#branch-${top.id}`);
    const shown = await page.locator('.branch').count();
    await type('Space');
    assert.equal(await page.getAttribute(`#branch-${top.id}`, 'aria-expanded'), 'false');
    assert.ok(await page.locator('.branch').count() < shown);
    await type('Space');
    await choose(page, `#branch-${top.id} .branch-text`, 'Make a task');
    const task = (await stored(page)).tasks.at(-1);
    assert.equal(task.title, 'idea 1');
    assert.ok(task.checklist.length > 3);
    assert.equal((await map()).items[0].ref, `task:${task.id}`);
    await choose(page, `#branch-${top.id} .branch-text`, 'Put on board');
    assert.ok((await stored(page)).boards.find(item => item.id === 'portfolio').nodes.some(node => node.ref === task.id));
    await page.reload();
    assert.equal(await page.locator('.branch').count(), shown);
    await page.keyboard.press('Control+k');
    await page.fill('#search-input', 'changed');
    await page.click('#search-results [data-mindmap]');
    await page.waitForSelector('#mind');
  }],
  ['words on a mind map are never cut, whatever their letters', '/project/?id=zine&view=mindmap', async page => {
    const words = ['Two bookshops', 'Warm gummy mammoth', 'WWW MMM', 'illicit little list', 'How we make swimwear at home', 'Größe prüfen, Maß nehmen', '春の号の表紙', 'Ask @Wilma & Emma: 100% wool?', 'MMMMMMMMMMMMMMMMMMMMMMMM', 'What to show the woman who owns the framing workshop'];
    const db = createSample();
    db.mindmaps[0].title = 'Warm mammoth swimwear';
    db.mindmaps[0].items = words.flatMap((text, index) => [{ id: `w${index}`, depth: 1, text, ref: '' }, { id: `v${index}`, depth: 2, text, ref: index % 2 ? 'task:cover' : '' }]);
    await page.evaluate(text => localStorage.setItem('daymark.workspace', text), JSON.stringify(db));
    await page.reload();
    await page.waitForFunction(count => document.querySelectorAll('.branch').length === count, words.length * 2 + 1);
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.branch-text')].filter(item => item.scrollHeight > item.clientHeight + 1 || item.scrollWidth > item.clientWidth + 1).map(item => item.textContent)), []);
  }],
  ['a branch is dragged onto another, and Shift+Tab leaves the map', '/project/?id=zine&view=mindmap', async page => {
    const items = async () => (await stored(page)).mindmaps[0].items.map(item => `${item.depth}${item.text}`);
    const middle = async id => { const box = await page.locator(`#branch-${id}`).boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2]; };
    await settled(page);
    const box = await page.locator('#branch-root').boundingBox();
    const frame = await page.locator('#mind').boundingBox();
    assert.ok(Math.abs(box.x + box.width / 2 - frame.x - frame.width / 2) < 120, 'the idea in the middle is in the middle');
    await page.mouse.move(...await middle('b7'));
    await page.mouse.down();
    await page.mouse.move(...await middle('b3'), { steps: 6 });
    await page.mouse.move(...await middle('b0'), { steps: 6 });
    await page.mouse.up();
    assert.deepEqual((await items()).slice(0, 7), ['1Pages', '2Cover, in one color', '2Rain on the allotment', '2Hands holding tools', '3Ask the neighbors to pose', '2Uncoated paper', '1Printing']);
    await page.keyboard.press('Alt+ArrowUp');
    assert.equal((await items())[3], '2Uncoated paper');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => Boolean(document.activeElement.closest('.mind-surface'))), false);
  }],
  ['desktop: a mind map is a Markdown list, and an edit in another app shows', '/project/?id=shed&view=mindmap', async page => {
    await page.click('#main >> text=Ideas');
    assert.equal(await page.locator('.branch').count(), 3);
    await page.focus('#branch-b0');
    await page.keyboard.press('Tab');
    await page.keyboard.type('Hinges');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => /- Door\n {2}- Hinges\n- Roof/.test(window.shell.disk.get('Shed/mindmaps/Ideas.md')));
    await page.evaluate(() => { const { disk, say } = window.shell; disk.set('Shed/mindmaps/Ideas.md', disk.get('Shed/mindmaps/Ideas.md').replace('- Roof', '- Roof\n  - Gutter')); say('folder-changed'); });
    await page.waitForSelector('.branch >> text=Gutter');
  }, { before: shell({ ...shed(), 'Shed/mindmaps/Ideas.md': '# Ideas\n\n- Door\n- Roof\n' }) }],
  ['drag a file onto the board, connect it, and give it a day', '/project/?id=portfolio&view=board', async page => {
    const middle = async selector => { const box = await page.locator(selector).boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2]; };
    const drag = async (from, to) => { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(from[0] + 20, from[1] + 20, { steps: 3 }); await page.mouse.move(...to, { steps: 8 }); await page.mouse.up(); };
    const board = async () => (await stored(page)).boards.find(item => item.id === 'portfolio');
    await settled(page);
    const frame = await page.locator('#board').boundingBox();
    await drag(await middle('#tray-f-type'), [frame.x + 460, frame.y + 420]);
    const node = (await board()).nodes.find(item => item.ref === 'f-type');
    assert.ok(node, 'the file is on the board');
    // Not page.hover(): it scrolls the board while the new card is still fading in.
    await settled(page);
    await page.mouse.move(...await middle(`#node-${node.id}`));
    await drag(await middle(`#node-${node.id} .connect`), await middle('#node-b8'));
    assert.ok((await board()).edges.some(edge => edge.from === node.id && edge.to === 'b8'), 'the cards are connected');
    const tasks = (await stored(page)).tasks.length;
    const start = await page.locator(`#node-${node.id}`).boundingBox();
    await drag([start.x + 40, start.y + 70], await middle(`[data-day="${day(2)}"]`));
    const made = (await stored(page)).tasks;
    assert.equal(made.length, tasks + 1);
    assert.deepEqual([made.at(-1).date, made.at(-1).links], [day(2), ['f-type']]);
    assert.equal(await page.evaluate(() => document.querySelector('#dialog').open), false);
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    assert.ok(!(await board()).nodes.some(item => item.ref === 'f-type'));
  }],
  ['a board task dropped on a day is rescheduled in place', '/project/?id=portfolio&view=board', async page => {
    const card = await page.locator('#node-b4').boundingBox();
    const drop = await page.locator(`[data-day="${day(4)}"]`).boundingBox();
    await page.mouse.move(card.x + 30, card.y + 70);
    await page.mouse.down();
    await page.mouse.move(drop.x + 20, drop.y + 20, { steps: 8 });
    await page.mouse.up();
    const db = await stored(page);
    assert.equal(db.tasks.find(task => task.id === 'wire').date, day(4));
    assert.deepEqual([db.boards[0].nodes[3].x, db.boards[0].nodes[3].y], [624, 48]);
  }],
  ['the board works from the keyboard', '/project/?id=timer&view=board', async page => {
    await page.focus('#node-t1 .card-open');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    let board = (await stored(page)).boards.find(item => item.id === 'timer');
    assert.deepEqual([board.nodes[0].x, board.nodes[0].y], [64, 80]);
    await page.focus('#node-t1 .connect');
    await page.keyboard.press('Enter');
    await page.selectOption('[name="to"]', 't3');
    await page.keyboard.press('Control+Enter');
    board = (await stored(page)).boards.find(item => item.id === 'timer');
    assert.ok(board.edges.some(edge => edge.from === 't1' && edge.to === 't3'));
  }],
  ['a project can be created, deleted, and brought back', '/projects/', async page => {
    await page.click('.page-header [data-action="new-project"]');
    await page.fill('[name="name"]', 'Garden shed');
    await page.click('#dialog [type="submit"]');
    assert.match(page.url(), /project\/\?id=/);
    assert.equal(await page.textContent('h1'), 'Garden shed');
    await page.click('.page-header [data-popover="project"]');
    await page.click('.menu >> text=Delete');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    assert.match(page.url(), /projects/);
    assert.equal(await page.locator('.project-deck .card').count(), 3);
    await page.click('#toast >> text=Undo');
    assert.equal(await page.locator('.project-deck .card').count(), 4);
  }],
  ['files: folders open, links are checked, removal says the file is safe', '/project/?id=portfolio&view=files', async page => {
    await page.click('#tree-d-design .twist');
    const left = id => page.locator(`#tree-${id} .row-lead`).evaluate(element => element.getBoundingClientRect().left);
    assert.ok(await left('f-wireframes') > await left('d-design'), 'what is inside a folder is indented');
    await page.click('#tree-f-wireframes .row-main');
    assert.match(await page.textContent('.shelf-detail'), /wireframes\.pdf[\s\S]*Settle the homepage layout/);
    await page.click('.page-header [data-popover="add-doc"]');
    await page.click('.menu >> text=Web link');
    await page.fill('[name="url"]', 'not a link');
    await page.click('#dialog [type="submit"]');
    assert.match(await page.textContent('#message-url'), /web address/);
    await page.fill('[name="url"]', 'example.org/ideas');
    await page.click('#dialog [type="submit"]');
    assert.match(await page.textContent('.shelf-detail h2'), /example\.org/);
    await page.click('.file-head [data-popover="file"]');
    await page.click('.menu >> text=Remove from Daymark');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    assert.match(await page.textContent('#toast'), /untouched/);
  }],
  ['the map opens what it shows', '/map/', async page => {
    assert.ok(await page.locator('.map-node').count() > 20);
    await page.click('#map-wire circle');
    assert.match(await page.textContent('#dialog-title'), /Settle the homepage layout/);
    await page.keyboard.press('Escape');
    await page.focus('#map-timer');
    await page.keyboard.press('Enter');
    assert.match(page.url(), /project\/\?id=timer/);
  }],
  ['finishing a repeating task adds the next one, and one Undo removes it', '/tasks/', async page => {
    await page.click('#row-backup [data-action="status"]');
    let { tasks } = await stored(page);
    assert.deepEqual([tasks.length, tasks.at(-1).date, tasks.at(-1).status, tasks.at(-1).repeat, tasks.find(task => task.id === 'backup').repeat], [sampleSize + 1, day(12), 'open', 'weekly', '']);
    assert.match(await page.textContent('#toast'), /Next one:/);
    await page.click('#toast >> text=Undo');
    ({ tasks } = await stored(page));
    assert.deepEqual([tasks.length, tasks.find(task => task.id === 'backup').status], [sampleSize, 'open']);
  }],
  ['a repeat needs a date', '/tasks/', async page => {
    await page.keyboard.press('c');
    await page.fill('[name="title"]', 'Water the plants');
    await page.fill('[name="date"]', '');
    await page.click('summary');
    await page.selectOption('[name="repeat"]', 'daily');
    await page.click('#dialog [type="submit"]');
    assert.match(await page.textContent('#message-repeat'), /date/);
  }],
  ['notes show formatting, keep the typed text, and never move', '/notes/?id=n-build', async page => {
    const text = page.locator('.note-block textarea').last();
    await text.fill('**Order** spares from [the shop](example.com/parts) and *test* them');
    const during = await page.locator('.note-blocks').boundingBox();
    await page.click('.note-title');
    const view = page.locator('.note-view').last();
    assert.equal(await view.locator('strong').textContent(), 'Order');
    assert.equal(await view.locator('a').getAttribute('href'), 'https://example.com/parts');
    assert.equal(await view.isVisible(), true);
    assert.deepEqual(await page.locator('.note-blocks').boundingBox(), during);
    assert.match((await stored(page)).notes.find(note => note.id === 'n-build').blocks.at(-1).text, /^\*\*Order\*\*/);
    await text.focus();
    assert.equal(await view.evaluate(element => getComputedStyle(element).visibility), 'hidden');
    await text.evaluate(element => element.setSelectionRange(2, 7));
    await page.keyboard.press('Control+b');
    assert.match(await text.inputValue(), /^Order spares/);
    await page.keyboard.press('Control+b');
    assert.match(await text.inputValue(), /^\*\*Order\*\* spares/);
  }],
  ['Enter continues a list, and an empty item ends it', '/notes/?id=n-build', async page => {
    await page.click('[data-action="block-last"]');
    await page.keyboard.type('- ');
    await page.keyboard.type('one');
    await page.keyboard.press('Enter');
    await page.keyboard.type('two');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.type('after');
    const { blocks } = (await stored(page)).notes.find(note => note.id === 'n-build');
    assert.deepEqual(blocks.slice(-3).map(({ type, text }) => [type, text]), [['bullet', 'one'], ['bullet', 'two'], ['text', 'after']]);
  }],
  ['a group carries its cards, and one Undo puts them all back', '/project/?id=zine&view=board', async page => {
    const board = async () => Object.fromEntries((await stored(page)).boards.find(item => item.id === 'zine').nodes.map(node => [node.id, [node.x, node.y, node.w, node.h]]));
    await page.click('.tool-dock [aria-label="Card"]');
    await page.fill('[name="text"]', 'x');
    await page.click('#dialog [type="submit"]');
    const before = await board();
    const box = await page.locator('#node-zg').boundingBox();
    await page.mouse.move(box.x + 8, box.y + box.height - 12);
    await page.mouse.down();
    await page.mouse.move(box.x + 72, box.y + box.height + 36, { steps: 6 });
    await page.mouse.up();
    const after = await board();
    const moved = id => [after[id][0] - before[id][0], after[id][1] - before[id][1]];
    assert.deepEqual(moved('zg'), [64, 48]);
    assert.deepEqual([moved('z3'), moved('z4'), moved('z1')], [[64, 48], [64, 48], [0, 0]]);
    assert.equal(await page.evaluate(() => document.querySelector('#dialog').open), false);
    await page.keyboard.press('Control+z');
    assert.deepEqual(await board(), before);
  }],
  ['board cards resize by corner and by key, and return to the usual size', '/project/?id=timer&view=board', async page => {
    const size = async () => { const node = (await stored(page)).boards.find(item => item.id === 'timer').nodes[0]; return [node.w, node.h, node.x]; };
    await settled(page);
    await page.hover('#node-t1');
    const box = await page.locator('#node-t1').boundingBox();
    await page.mouse.move(box.x + box.width - 5, box.y + box.height - 5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width + 59, box.y + box.height + 43, { steps: 5 });
    await page.mouse.up();
    assert.deepEqual(await size(), [272, 144, 48]);
    await page.focus('#node-t1 .card-open');
    await page.keyboard.press('Shift+ArrowRight');
    assert.deepEqual(await size(), [288, 144, 48]);
    const now = await page.locator('#node-t1').boundingBox();
    await page.mouse.click(now.x + 40, now.y + 70, { button: 'right' });
    await page.click('.menu >> text=Usual size');
    assert.equal((await size())[0], undefined);
    assert.equal(Math.round((await page.locator('#node-t1').boundingBox()).width), 208);
  }],
  ['a calendar file shows its events, which can become tasks', '/settings/', async page => {
    const chooser = page.waitForEvent('filechooser');
    await page.click('[data-action="calendar-file"]');
    await (await chooser).setFiles({ name: 'family.ics', mimeType: 'text/calendar', buffer: Buffer.from(ics(`BEGIN:VEVENT\r\nUID:1\r\nSUMMARY:Dentist <b>\r\nDTSTART:${stamp(0)}T110000\r\nDTEND:${stamp(0)}T120000\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:2\r\nSUMMARY:Holiday\r\nDTSTART;VALUE=DATE:${stamp(0)}\r\nEND:VEVENT`)) });
    await page.waitForSelector('.settings >> text=Family');
    await page.click('.sidebar [data-route="timeline"]');
    assert.equal(await page.locator('.event-outside').count(), 1);
    assert.match(await page.textContent('.all-day .button'), /Holiday/);
    await page.click('.event-outside .card-open');
    assert.equal(await page.textContent('#dialog-title'), 'Dentist <b>');
    await page.click('#dialog >> text=Add as a task');
    await page.click('#dialog [type="submit"]');
    const task = (await stored(page)).tasks.at(-1);
    assert.deepEqual([task.title, task.time, task.duration], ['Dentist <b>', '11:00', 60]);
    await page.click('.sidebar [data-route="dashboard"]');
    assert.equal(await page.locator('#main .all-day >> text=Holiday').count(), 1);
  }],
  ['a file that is not a calendar changes nothing', '/settings/', async page => {
    const chooser = page.waitForEvent('filechooser');
    await page.click('[data-action="calendar-file"]');
    await (await chooser).setFiles({ name: 'x.ics', mimeType: 'text/calendar', buffer: Buffer.from('hello') });
    await page.waitForSelector('#toast >> text=not a calendar');
  }],
  ['day view moves by day and keeps its place when the span changes', '/timeline/', async page => {
    await page.click('[data-popover="timeline-settings"]');
    await page.click('#popover >> text="Day"');
    const shown = () => page.locator('.day-column').evaluateAll(columns => columns.map(column => column.dataset.date));
    assert.deepEqual(await shown(), [day(0)]);
    for (let step = 0; step < 8; step += 1) await page.click('[aria-label="Next day"]');
    assert.deepEqual(await shown(), [day(8)]);
    await page.click('.day-picker button >> nth=0');
    const monday = (await shown())[0];
    assert.equal(new Date(`${monday}T12:00:00`).getDay(), 1);
    await page.click('[data-popover="timeline-settings"]');
    await page.click('#popover >> text="Week"');
    assert.equal((await shown())[0], monday);
    assert.equal((await shown()).length, 7);
  }],
  ['a phone opens the timeline on one day', '/timeline/', async page => {
    assert.equal(await page.locator('.day-column').count(), 1);
    assert.ok((await page.locator('#event-wire').boundingBox()).width > 200);
  }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ['sample documents show their first page, their table, or their words, and open', '/library/', async page => {
    await page.dblclick('#shelf-timer [data-action="shelf-open"]');
    await page.waitForFunction(() => document.querySelector('[data-shelf="f-sheet"]')?.closest('.card').querySelector('img')?.naturalWidth > 0);
    await page.click('[data-shelf="f-sheet"]');
    await page.waitForFunction(() => document.querySelector('.preview img')?.naturalWidth > 0);
    const address = await page.getAttribute('.shelf-detail .actions a', 'href');
    const answer = await page.request.get(new URL(address, page.url()).href);
    assert.equal((await answer.body()).subarray(0, 5).toString(), '%PDF-');
    await page.click('[data-shelf="f-drift"]');
    await page.waitForSelector('.preview-table');
    assert.deepEqual(await page.locator('.preview-table th').allTextContents(), ['Hour', 'Phone', 'Timer', 'Behind (s)', 'Room (C)']);
    await page.dblclick('[data-shelf="f-firmware"]');
    await page.click('[data-shelf="f-ino"]');
    await page.waitForFunction(() => document.querySelector('.preview pre')?.textContent.includes('void loop()'));
  }],
  ['a file added to the demo is still there after a reload', '/library/', async page => {
    await page.dblclick('#shelf-zine [data-action="shelf-open"]');
    assert.equal(await page.locator('.crumbs button').count(), 2, 'the second click does not fall through to a folder inside');
    await page.click('.page-header [data-popover="add-doc"]');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#popover [data-action="upload-files"]')]);
    await chooser.setFiles({ name: 'costs.csv', mimeType: 'text/csv', buffer: Buffer.from('What,Euro\n"Paper, 120 g",38\n') });
    await page.waitForSelector('.preview-table');
    await stored(page);
    await page.goto(`${origin}/project/?id=zine&view=files`);
    await page.click('.card:has-text("costs.csv") [data-shelf]');
    await page.waitForSelector('.preview-table');
    assert.deepEqual(await page.locator('.preview-table td').allTextContents(), ['Paper, 120 g', '38']);
  }],
  ['files dropped on a project are added; anywhere else says where to drop them', '/dashboard/', async page => {
    const drop = (selector, name) => page.evaluate(([to, label]) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File(['hello'], label));
      const box = document.querySelector(to).getBoundingClientRect();
      const [clientX, clientY] = [box.left + box.width / 2, box.top + Math.min(200, box.height / 2)];
      for (const type of ['dragover', 'drop']) document.elementFromPoint(clientX, clientY).dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer, clientX, clientY }));
    }, [selector, name]);
    await drop('#main', 'lost.txt');
    assert.match(await page.textContent('#toast'), /on a project/);
    await drop('#nav-timer', 'photo.jpg');
    await page.waitForFunction(() => /Added photo/.test(document.querySelector('#toast')?.textContent));
    let { files } = await stored(page);
    assert.deepEqual([files.at(-1).name, files.at(-1).project, files.at(-1).size], ['photo.jpg', 'timer', 5]);
    await page.goto(`${origin}/project/?id=timer&view=board`);
    await drop('#board', 'on-board.txt');
    await page.waitForFunction(() => /Added on-board/.test(document.querySelector('#toast')?.textContent));
    const db = await stored(page);
    ({ files } = db);
    assert.ok(db.boards.find(board => board.id === 'timer').nodes.some(node => node.ref === files.at(-1).id));
    assert.equal(await page.locator('.is-drop-target').count(), 0);
  }],
  ['desktop: files preview, dropped files link, and a moved one is found', '/project/?id=shed&view=files', async page => {
    await page.click('#tree-pic .row-main');
    await page.waitForFunction(() => document.querySelector('.preview img')?.naturalWidth > 0);
    await page.click('#tree-notes .row-main');
    assert.equal(await page.textContent('.preview pre'), 'a <b> c');
    await page.evaluate(() => window.shell.say('tauri://drag-drop', { paths: ['/home/me/plan.txt'], position: { x: 700, y: 500 } }));
    await page.waitForSelector('.shelf-detail h2 >> text="plan.txt"');
    await page.evaluate(() => { const { disk, say } = window.shell; disk.set('/home/me/archive/plan.txt', disk.get('/home/me/plan.txt')); disk.delete('/home/me/plan.txt'); say('folder-changed'); });
    await page.waitForSelector('text=Find it');
    assert.equal(await page.locator('[data-action="open-file"]').count(), 0);
    await page.click('text=Find it');
    await page.waitForSelector('.path >> text="/home/me/archive/plan.txt"');
    assert.equal(await page.locator('.banner').count(), 0);
    await page.waitForSelector('.preview pre');
    assert.equal(await page.locator('[data-action="open-file"]').count(), 1);
  }, { before: shell({ ...shed({ files: [{ id: 'pic', name: 'drawing.svg', kind: 'file', path: '/home/me/drawing.svg' }, { id: 'notes', name: 'a.txt', kind: 'file', path: '/home/me/a.txt' }] }), '/home/me/drawing.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30"/></svg>', '/home/me/a.txt': 'a <b> c', '/home/me/plan.txt': 'the plan' }) }],
  ['desktop: an outside edit appears at once, but waits for someone who is writing', '/notes/?id=n1', async page => {
    const change = text => page.evaluate(value => { window.shell.disk.set('Shed/notes/Plan.md', `---\nid: n1\n---\n\n# Plan\n\n${value}\n`); window.shell.say('folder-changed'); }, text);
    await change('from outside');
    await page.waitForFunction(() => document.querySelector('.note-block textarea')?.value === 'from outside');
    await page.focus('.note-title');
    await change('later');
    await page.waitForTimeout(150);
    assert.equal(await page.inputValue('.note-block textarea'), 'from outside');
    await page.evaluate(() => document.activeElement.blur());
    await page.waitForFunction(() => document.querySelector('.note-block textarea')?.value === 'later');
  }, { before: shell({ ...shed(), 'Shed/notes/Plan.md': '---\nid: n1\n---\n\n# Plan\n\nfirst\n' }) }],
  ['desktop: a calendar address is followed and saved in the folder', '/settings/', async page => {
    await page.click('[data-action="calendar-address"]');
    await page.fill('[name="url"]', 'webcal://example.com/missing.ics');
    await page.click('#dialog [type="submit"]');
    await page.waitForSelector('#toast >> text=could not be read');
    await page.click('[data-action="calendar-address"]');
    await page.fill('[name="url"]', 'webcal://example.com/a.ics');
    await page.click('#dialog [type="submit"]');
    await page.waitForSelector('.settings >> text=Family');
    await page.waitForFunction(() => window.shell.disk.has('.daymark/calendars.json'));
    await page.reload();
    await page.waitForSelector('.settings >> text=Family');
  }, { before: shell({ ...shed(), 'https://example.com/a.ics': ics(`BEGIN:VEVENT\r\nUID:1\r\nSUMMARY:Swim\r\nDTSTART:${stamp(1)}T180000Z\r\nEND:VEVENT`) }) }],
  ...[['dark', 1440], ['light', 1440], ['dark', 390], ['light', 390]].map(([theme, width]) => [`no accessibility faults: ${theme}, ${width} px`, '/settings/', async page => {
    await page.click(`#main [data-action="theme"][data-value="${theme}"]`);
    const faults = [];
    const audit = async where => {
      await page.evaluate(axe);
      // Wait for entrances to finish, so a half-faded screen is not measured.
      const found = await page.evaluate(async () => { await Promise.all(document.getAnimations().filter(item => item.effect.getTiming().iterations !== Infinity).map(item => item.finished.catch(() => {}))); return (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map(({ id, nodes }) => `${id}: ${nodes.slice(0, 2).map(node => `${node.target} ${(node.any[0] || node.all[0] || node.none[0])?.message || ''}`).join(' ; ')}`); });
      faults.push(...found.map(text => `${where} ${text}`));
    };
    for (const path of ['/', '/dashboard/', '/projects/', '/tasks/', '/timeline/', '/notes/?id=n-build', '/map/', '/log/', '/settings/', '/help/?id=board', '/dashboard/?tour=1', '/project/?id=portfolio&view=files', '/project/?id=zine&view=board', '/project/?id=zine&view=mindmap', '/docs/', '/docs/recipes/', '/docs/landing-page/']) { await page.goto(origin + path); await audit(path); }
    await page.goto(`${origin}/tasks/`);
    await page.click('#row-wire .row-main');
    await audit('task panel');
    await page.click('#dialog >> text=Edit');
    await audit('task form');
    await page.goto(`${origin}/project/?id=timer`);
    await page.click('.project-header [data-popover="project"]');
    await page.click('#popover >> text=Finish project');
    await audit('finish form');
    await page.click('#dialog [type="submit"]');
    await audit('finished project');
    await page.goto(`${origin}/settings/`);
    await page.click('[data-action="clear-workspace"]');
    await page.click('#dialog[open] [data-action="confirm-delete"]');
    for (const path of ['/dashboard/', '/tasks/', '/timeline/', '/map/']) { await page.goto(origin + path); await audit(`empty ${path}`); }
    assert.deepEqual(faults, []);
  }, { viewport: { width, height: 900 }, reducedMotion: 'reduce', only: ['chromium'] }]),
  ['pages from earlier versions lead somewhere useful', '/chat/', async page => {
    await page.waitForURL(/\/log\//);
    await page.goto(`${origin}/meetings/`);
    await page.waitForURL(/\/timeline\//);
  }],
  ...[[390, 844], [820, 1100], [1280, 720], [1440, 900]].map(([width, height]) => [`a project card keeps its shape, and its picture stays clear of the words: ${width} px`, '/projects/', async page => {
    const found = await page.evaluate(() => [...document.querySelectorAll('.project-deck .card')].filter(card => {
      const picture = card.querySelector('.card-media').getBoundingClientRect(); const box = card.getBoundingClientRect(); const bar = card.querySelector('.progress').getBoundingClientRect();
      return box.height > box.width * 1.3 || picture.top < bar.bottom || picture.right > box.right || picture.bottom > box.bottom;
    }).map(card => card.innerText.slice(0, 40)));
    assert.deepEqual(found, []);
  }, { viewport: { width, height } }]),
  ['the phone sheet opens, navigates, and closes', '/dashboard/', async page => {
    await page.click('.mobile-toggle');
    await page.click('#sidebar [data-route="tasks"]');
    assert.equal(await page.locator('#sidebar[data-open]').count(), 0);
    assert.match(await page.textContent('h1'), /Tasks/);
  }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
];

try {
  // SHARD=1/2 runs every other check, so two processes can share the work.
  const [shard, shards] = (process.env.SHARD || '1/1').split('/').map(Number);
  const queue = checks.filter((check, index) => index % shards === shard - 1);
  await Promise.all(Array.from({ length: Number(process.env.WORKERS) || 4 }, async () => { while (queue.length) await check(...queue.shift()); }));
} finally { await browser.close(); server.close(); }
for (const [passed, name, detail] of results) console.log(`${passed ? '✔' : '✖'} ${name}${detail ? `\n    ${detail}` : ''}`);
const failed = results.filter(([passed]) => !passed).length;
if (process.env.TIMES) for (const [, name, , took] of [...results].sort((left, right) => (right[3] || 0) - (left[3] || 0)).slice(0, 8)) console.log(`${(took / 1000).toFixed(1)} s  ${name}`);
console.log(`${results.length - failed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
