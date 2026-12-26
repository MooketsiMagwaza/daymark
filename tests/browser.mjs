// Drives the built site in Chromium. Needs `npm run build` first. Set CHROMIUM to use another browser binary.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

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
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });

const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace')));
async function check(name, path, run, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(origin + path);
    await run(page, context);
    assert.deepEqual(errors, []);
    results.push([true, name]);
  } catch (error) { results.push([false, name, String(error.message).split('\n').slice(0, 6).join(' | ')]); }
  await context.close();
}

const checks = [
  ['every tab is ready in the click’s own frame', '/dashboard/', async page => {
    for (const route of ['projects', 'timeline', 'tasks', 'notes', 'map', 'log', 'settings', 'dashboard']) {
      const took = await page.evaluate(name => { const start = performance.now(); document.querySelector(`.sidebar [data-route="${name}"]:not(.brand)`).click(); const ready = document.querySelector(`.shell[data-page="${name}"] #main`)?.children.length; document.body.offsetHeight; return ready ? performance.now() - start : Infinity; }, route);
      assert.ok(took < 100, `${route} took ${took.toFixed(0)} ms`);
    }
    assert.equal(await page.locator('.skeleton').count(), 0);
  }],
  ['the sidebar element survives navigation', '/dashboard/', async page => {
    await page.evaluate(() => { document.querySelector('#sidebar').marker = 1; });
    await page.click('.sidebar [data-route="tasks"]');
    assert.equal(await page.evaluate(() => document.querySelector('#sidebar').marker), 1);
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
    assert.equal((await stored(page)).tasks.length, 14);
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
    await page.click('.page-header [data-action="new"]');
    assert.equal(await page.inputValue('[name="title"]'), 'Unfinished');
    await page.click('#dialog >> text=Cancel');
    await page.click('.page-header [data-action="new"]');
    assert.equal(await page.inputValue('[name="title"]'), '');
  }],
  ['a double-click opens one dialog and leaves it open', '/tasks/', async page => {
    await page.dblclick('.page-header [data-action="new"]');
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
    await blocks.last().locator('textarea').focus();
    await page.keyboard.press('Enter');
    assert.equal(await blocks.count(), count + 1);
    await page.keyboard.press('Backspace');
    assert.equal(await blocks.count(), count);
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
  ['damaged storage still opens the demo', '/tasks/', async page => {
    await page.evaluate(() => localStorage.setItem('daymark.workspace', '{"projects":7,"tasks":[null,{"id":"x"}],"notes":5}'));
    await page.reload();
    assert.ok(await page.locator('.page-header').count());
  }],
  ['reset restores the sample and can be undone', '/tasks/', async page => {
    await page.click('#row-wire [data-action="status"]');
    await page.click('.sidebar [data-route="settings"]');
    await page.click('[data-action="reset-demo"]');
    assert.equal((await stored(page)).tasks.find(task => task.id === 'wire').status, 'open');
    await page.click('#toast >> text=Undo');
    assert.equal((await stored(page)).tasks.find(task => task.id === 'wire').status, 'done');
  }],
  ['the saved theme is set before first paint', '/settings/', async page => {
    await page.click('[data-action="theme"][data-value="light"]');
    await page.goto(`${origin}/tasks/`, { waitUntil: 'commit' });
    await page.waitForFunction(() => document.body);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
  }],
  ['reduced motion removes animation', '/tasks/', async page => {
    await page.click('#row-wire .row-main');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#dialog')).animationName), 'none');
  }, { reducedMotion: 'reduce' }],
  ['nothing shifts after load', '/dashboard/', async page => {
    for (const path of ['/', '/dashboard/', '/timeline/', '/tasks/', '/project/?id=timer&view=board', '/map/', '/design/']) {
      await page.goto(origin + path);
      const shift = await page.evaluate(() => new Promise(done => { let total = 0; new PerformanceObserver(list => { for (const entry of list.getEntries()) total += entry.value; }).observe({ type: 'layout-shift', buffered: true }); setTimeout(() => done(total), 400); }));
      assert.ok(shift < 0.02, `${path} shifted ${shift.toFixed(3)}`);
    }
  }],
  ...[390, 768, 1024].map(width => [`no sideways scroll at ${width} px`, '/', async page => {
    for (const path of ['/', '/dashboard/', '/projects/', '/tasks/', '/timeline/', '/notes/', '/map/', '/log/', '/settings/', '/project/?id=portfolio', '/project/?id=portfolio&view=files', '/project/?id=portfolio&view=board', '/project/?id=portfolio&view=log', '/design/']) {
      await page.goto(origin + path);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(extra <= 0, `${path} overflows by ${extra}`);
    }
  }, { viewport: { width, height: 844 } }]),
  ['drag a file onto the board, connect it, and give it a day', '/project/?id=portfolio&view=board', async page => {
    const middle = async selector => { const box = await page.locator(selector).boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2]; };
    const drag = async (from, to) => { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(from[0] + 20, from[1] + 20, { steps: 3 }); await page.mouse.move(...to, { steps: 8 }); await page.mouse.up(); };
    const board = async () => (await stored(page)).boards.find(item => item.id === 'portfolio');
    const frame = await page.locator('#board').boundingBox();
    await drag(await middle('#tray-f-type'), [frame.x + 460, frame.y + 460]);
    const node = (await board()).nodes.find(item => item.ref === 'f-type');
    assert.ok(node, 'the file is on the board');
    await page.hover(`#node-${node.id}`);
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
    assert.match(page.url(), /projects/);
    assert.equal(await page.locator('.project-deck .card').count(), 3);
    await page.click('#toast >> text=Undo');
    assert.equal(await page.locator('.project-deck .card').count(), 4);
  }],
  ['files: folders open, links are checked, removal says the file is safe', '/project/?id=portfolio&view=files', async page => {
    await page.click('#tree-d-design .twist');
    await page.click('#tree-f-wireframes .row-main');
    assert.match(await page.textContent('.split-main'), /design\/wireframes\.pdf[\s\S]*Settle the homepage layout/);
    await page.click('.page-header [data-popover="add-files"]');
    await page.click('.menu >> text=Add a web link');
    await page.fill('[name="url"]', 'not a link');
    await page.click('#dialog [type="submit"]');
    assert.match(await page.textContent('#message-url'), /web address/);
    await page.fill('[name="url"]', 'example.org/ideas');
    await page.click('#dialog [type="submit"]');
    assert.match(await page.textContent('.split-main h2'), /example\.org/);
    await page.click('.file-head [data-popover="file"]');
    await page.click('.menu >> text=Remove from Daymark');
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
  ['pages from earlier versions lead somewhere useful', '/chat/', async page => {
    await page.waitForURL(/\/log\//);
    await page.goto(`${origin}/meetings/`);
    await page.waitForURL(/\/timeline\//);
  }],
  ['the phone drawer opens, navigates, and closes', '/dashboard/', async page => {
    await page.click('.mobile-toggle');
    await page.click('#sidebar [data-route="tasks"]');
    assert.equal(await page.locator('#sidebar[data-open]').count(), 0);
    assert.match(await page.textContent('h1'), /Tasks/);
  }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
];

try {
  const queue = [...checks];
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await check(...queue.shift()); }));
} finally { await browser.close(); server.close(); }
for (const [passed, name, detail] of results) console.log(`${passed ? '✔' : '✖'} ${name}${detail ? `\n    ${detail}` : ''}`);
const failed = results.filter(([passed]) => !passed).length;
console.log(`${results.length - failed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
