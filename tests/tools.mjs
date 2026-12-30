// Drives the canvas, the pages, and the library in the built site. Needs `npm run build` first.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import playwright from 'playwright-core';

const engine = process.env.ENGINE || 'chromium';
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://local').pathname;
  const file = path.endsWith('/') ? `${path}index.html` : path;
  try { const body = await readFile(`dist${decodeURIComponent(file)}`); response.writeHead(200, { 'content-type': mime[file.split('.').at(-1)] || 'application/octet-stream' }).end(body); } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await playwright[engine].launch(engine === 'chromium' ? { executablePath: process.env.CHROMIUM || '/usr/bin/chromium' } : {});
const axe = await readFile('node_modules/axe-core/axe.min.js', 'utf8');
const results = [];
const jobs = [];
const check = (name, path, run, options = {}) => { if (options.only && !options.only.includes(engine)) return; if (!process.env.ONLY || name.includes(process.env.ONLY)) jobs.push(async () => {
  const { only, ...settings } = options;
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...settings });
  const page = await context.newPage();
  page.setDefaultTimeout(4000 * (Number(process.env.PACE) || 1));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try { await page.goto(origin + path); await page.waitForTimeout(250); await run(page, context); assert.deepEqual(errors, []); results.push([true, name]); }
  catch (error) { results.push([false, name, [...errors, ...String(error.message).split('\n').slice(0, 6)].join(' | ')]); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name.replace(/\W+/g, '-')}.png` }).catch(() => {}); }
  await context.close();
}); };
const db = page => page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace')));

/* ---------- The canvas ---------- */

const items = async page => (await db(page)).designs[0].items;
const blank = async page => { await page.click('.page-header [data-action="new-design"]'); await page.waitForSelector('#studio-stage'); await page.keyboard.press('Escape'); await page.evaluate(() => document.activeElement.blur()); };
const drag = async (page, from, to, steps = 6) => { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(...to, { steps }); await page.mouse.up(); };

check('canvas: a box is drawn, moved, resized, copied, and undone', '/canvas/', async page => {
  await blank(page);
  await page.keyboard.press('r');
  await drag(page, [600, 300], [760, 400]);
  let [box] = await items(page);
  assert.equal(box.kind, 'shape');
  assert.ok(Math.abs(box.w - 160) < 12 && Math.abs(box.h - 100) < 12, `${box.w} × ${box.h}`);
  await drag(page, [680, 350], [740, 390]);
  const [moved] = await items(page);
  assert.ok(Math.abs(moved.x - box.x - 60) < 10 && Math.abs(moved.y - box.y - 40) < 10);
  const handle = await page.locator('[data-handle="se"]').boundingBox();
  await drag(page, [handle.x + handle.width / 2, handle.y + handle.height / 2], [handle.x + 60, handle.y + 50]);
  [box] = await items(page);
  assert.ok(box.w > moved.w + 30 && box.h > moved.h + 20);
  await page.keyboard.press('Control+d');
  assert.equal((await items(page)).length, 2);
  await page.keyboard.press('Control+z');
  assert.equal((await items(page)).length, 1);
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  assert.equal((await items(page)).length, 0);
});
check('canvas: words go on a sticky note and stay', '/canvas/', async page => {
  await blank(page);
  await page.keyboard.press('s');
  await page.mouse.click(700, 400);
  await page.keyboard.type('Ask the printer');
  await page.keyboard.press('Escape');
  const [note] = await items(page);
  assert.deepEqual([note.kind, note.text], ['sticky', 'Ask the printer']);
  // A note can turn into a task where it is.
  await page.mouse.click(700, 400, { button: 'right' });
  await page.click('#popover [data-action="studio-task"]');
  const saved = await db(page);
  const task = saved.tasks.find(entry => entry.title === 'Ask the printer');
  assert.ok(task);
  assert.equal(saved.designs[0].items[0].ref, `task:${task.id}`);
});
check('canvas: an arrow joins two boxes and follows them', '/canvas/', async page => {
  await blank(page);
  await page.keyboard.press('r'); await drag(page, [560, 300], [660, 380]);
  await page.keyboard.press('r'); await drag(page, [880, 300], [980, 380]);
  await page.keyboard.press('a'); await drag(page, [658, 340], [884, 340]);
  const line = (await items(page)).find(item => item.kind === 'line');
  assert.ok(line.from?.id || line.from, JSON.stringify(line));
  const before = await page.locator(`#item-${line.id} path`).first().getAttribute('d');
  await page.keyboard.press('Escape');
  await drag(page, [930, 340], [930, 500]);
  assert.notEqual(await page.locator(`#item-${line.id} path`).first().getAttribute('d'), before);
});
check('canvas: ink is drawn, and the eraser takes it away', '/canvas/', async page => {
  await blank(page);
  await page.keyboard.press('p');
  await drag(page, [580, 300], [800, 420], 20);
  assert.equal((await items(page))[0].kind, 'stroke');
  await page.keyboard.press('e');
  await drag(page, [640, 300], [660, 460], 10);
  assert.equal((await items(page)).length, 0);
});
check('canvas: several are lined up, grouped, and framed', '/canvas/', async page => {
  await blank(page);
  for (const [x, y] of [[480, 260], [620, 300], [760, 280]]) { await page.keyboard.press('r'); await drag(page, [x, y], [x + 80, y + 60]); }
  await page.keyboard.press('Control+a');
  await page.click('[data-action="studio-align"][data-value="top"]');
  assert.equal(new Set((await items(page)).map(item => Math.round(item.y))).size, 1);
  await page.keyboard.press('Control+g');
  assert.equal(new Set((await items(page)).map(item => item.group)).size, 1);
});
check('canvas: zoom, pan, layers, and presenting', '/canvas/?id=c-home', async page => {
  await page.mouse.move(800, 450);
  const zoom = () => page.locator('#studio-stage').evaluate(() => document.querySelector('.studio-top').textContent.match(/(\d+)%/)[1]);
  const before = Number(await zoom());
  await page.keyboard.down('Control'); await page.mouse.wheel(0, -300); await page.keyboard.up('Control');
  await page.waitForTimeout(300);
  assert.ok(Number(await zoom()) > before);
  await page.click('[data-action="studio-pick"]');
  assert.equal(await page.locator('.studio-handle').count() > 0, true);
  await page.click('.studio-top button:has-text("Present")');
  await page.waitForSelector('.studio[data-showing]');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.studio[data-showing]').count(), 0);
});
for (const kind of ['png', 'svg', 'pdf']) check(`canvas: it leaves as ${kind}`, '/canvas/?id=c-flow', async page => {
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 9000 }), page.click(`[data-action="studio-export"][data-value="${kind}"]`)]);
  const body = await readFile(await file.path());
  assert.ok(body.length > 2000 && body.subarray(0, 5).toString('latin1').includes({ png: 'PNG', svg: '<svg', pdf: '%PDF' }[kind]), file.suggestedFilename());
}, { acceptDownloads: true });

/* ---------- Pages ---------- */

const newPage = async page => { await page.click('.pages-list > header [data-action="new-note"]'); await page.keyboard.type('Trip'); await page.keyboard.press('Enter'); };
const blocks = async page => (await db(page)).notes[0].blocks.map(({ type, text, indent }) => [type, text, indent || 0]);
check('page: writing splits, joins, and turns into other blocks', '/notes/', async page => {
  await newPage(page);
  await page.keyboard.type('# Plan');
  await page.keyboard.press('Enter');
  await page.keyboard.type('- one');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.type('two');
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  await page.keyboard.type('last');
  assert.deepEqual(await blocks(page), [['heading', 'Plan', 0], ['bullet', 'one', 0], ['bullet', 'two', 1], ['text', 'last', 0]]);
  await page.keyboard.press('Home');
  await page.keyboard.press('Backspace');
  assert.deepEqual((await blocks(page)).at(-1), ['bullet', 'twolast', 1]);
  await page.keyboard.press('Control+z');
  assert.equal((await blocks(page)).length, 4);
});
check('page: the / menu and the [[ menu', '/notes/', async page => {
  await newPage(page);
  await page.keyboard.type('/quo');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Said well, see [[case');
  await page.keyboard.press('Enter');
  assert.deepEqual(await blocks(page), [['quote', 'Said well, see [[Case study draft]]', 0]]);
  await page.locator('.note-title').click();
  await page.click('.note-view .wiki');
  assert.equal(await page.locator('.note-title').inputValue(), 'Case study draft');
  // The other page knows it is linked from here.
  assert.ok((await page.locator('.note-links').textContent()).includes('Trip'));
});
check('page: a canvas goes in from the / menu', '/notes/', async page => {
  await newPage(page);
  await page.keyboard.type('/daymark');
  await page.keyboard.press('Enter');
  await page.fill('#record-search', 'cover');
  await page.click('#record-results .row-main');
  assert.equal(await page.locator('.block-embed svg').count() > 0, true);
});
check('page: a block is dragged to another place', '/notes/?id=n-print', async page => {
  const first = page.locator('.note-block').first();
  await first.hover();
  const grip = await first.locator('.block-grip').boundingBox();
  const third = await page.locator('.note-block').nth(2).boundingBox();
  await drag(page, [grip.x + 10, grip.y + 10], [third.x + 60, third.y + third.height - 3], 10);
  const note = (await db(page)).notes.find(entry => entry.id === 'n-print');
  assert.equal(note.blocks[2].text, 'Can we see a proof first?');
});
check('page: several lines pasted become several blocks', '/notes/', async (page, context) => {
  await newPage(page);
  await page.evaluate(() => { const data = new DataTransfer(); data.setData('text/plain', '## Day one\n- [ ] Pack\n- Walk\n\nThen rest.'); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })); });
  assert.deepEqual((await blocks(page)).map(([type]) => type), ['heading', 'check', 'bullet', 'text']);
}, { only: 'chromium webkit' }); // Firefox hides the text of a made-up paste.
check('page: a template, a symbol, and a cover', '/notes/', async page => {
  await page.click('.pages-list > header [data-action="new-note"]');
  await page.click('[data-action="page-template"][data-value="meeting"]');
  assert.equal(await page.locator('.note-title').inputValue(), 'Meeting notes');
  await page.click('[data-popover="page-icon"]');
  await page.click('#popover [data-value="💡"]');
  await page.click('[data-action="page-cover"]');
  const [note] = (await db(page)).notes;
  assert.deepEqual([note.icon, note.cover], ['💡', 'lilac']);
});

/* ---------- The library ---------- */

check('library: folders open, and Back goes up', '/library/', async page => {
  await page.click('#shelf-timer .card-open');
  await page.locator('[data-shelf="d-hardware"]').dblclick();
  assert.ok((await page.locator('.crumbs').textContent()).includes('Hardware'));
  assert.ok((await page.locator('.shelf-scroll').textContent()).includes('Build notes'));
  await page.goBack();
  assert.ok(!(await page.locator('.crumbs').textContent()).includes('Hardware'));
});
check('library: something is dragged into a folder, and undone', '/library/?id=portfolio', async page => {
  const from = await page.locator('#tile-note\\:n-case').boundingBox();
  const to = await page.locator('#tile-d-design').boundingBox();
  await drag(page, [from.x + 40, from.y + 90], [to.x + 60, to.y + 90], 12);
  assert.equal((await db(page)).notes.find(note => note.id === 'n-case').folder, 'd-design');
  await page.keyboard.press('Control+z');
  assert.equal((await db(page)).notes.find(note => note.id === 'n-case').folder, '');
});
check('library: move from a menu, to another project', '/library/?id=portfolio', async page => {
  await page.locator('#tile-d-design').click({ button: 'right' });
  await page.click('#popover [data-action="move-doc"]');
  await page.click('#dialog [data-action="move-to"][data-project="timer"][data-id="d-hardware"]');
  const { files } = await db(page);
  assert.deepEqual(['d-design', 'f-wireframes'].map(id => files.find(file => file.id === id).project), ['timer', 'timer']);
  assert.equal(files.find(file => file.id === 'd-design').parent, 'd-hardware');
});
check('library: new things land in the open folder', '/library/?id=d-hardware', async page => {
  await page.click('.page-header [data-popover="add-doc"]');
  await page.click('#popover [data-action="new-folder"]');
  await page.fill('#file-form [name="name"]', 'Photos');
  await page.keyboard.press('Enter');
  assert.equal((await db(page)).files.at(-1).parent, 'd-hardware');
  await page.click('.page-header [data-popover="add-doc"]');
  await page.click('#popover [data-action="new-note"]');
  const [note] = (await db(page)).notes;
  assert.deepEqual([note.project, note.folder], ['timer', 'd-hardware']);
});
check('library: find by name, as a list, and select', '/library/', async page => {
  await page.fill('#shelf-find', 'map');
  assert.ok((await page.locator('.shelf-scroll').textContent()).includes('museum-map.jpg'));
  await page.click('[data-action="shelf-view"][data-value="list"]');
  await page.click('.shelf-scroll [data-shelf="f-map"]');
  assert.ok((await page.locator('.shelf-detail').textContent()).includes('museum-map.jpg'));
});

/* ---------- One screen that fits the window ---------- */

const screens = ['/dashboard/', '/timeline/', '/tasks/', '/notes/', '/canvas/', '/canvas/?id=c-home', '/library/', '/library/?id=portfolio', '/map/', '/people/', '/projects/', '/log/', '/settings/', '/help/', ...['tasks', 'files', 'board', 'mindmap', 'notes', 'log'].map(view => `/project/?id=portfolio&view=${view}`)];
for (const [width, height] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 768]]) check(`every screen fits ${width} × ${height}`, '/dashboard/', async page => {
  const bad = [];
  for (const path of screens) {
    await page.goto(origin + path);
    const over = await page.evaluate(() => [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]);
    if (over.some(size => size > 1)) bad.push(`${path} ${over}`);
  }
  assert.deepEqual(bad, []);
}, { viewport: { width, height } });
check('no screen is wider than a phone', '/dashboard/', async page => {
  const bad = [];
  for (const path of screens) { await page.goto(origin + path); const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 1) bad.push(`${path} ${over}`); }
  assert.deepEqual(bad, []);
}, { viewport: { width: 390, height: 844 }, hasTouch: true });
for (const theme of ['light', 'dark']) for (const path of ['/notes/', '/library/?id=portfolio', '/canvas/', '/canvas/?id=c-home', '/people/', '/dashboard/']) check(`axe: ${path} ${theme}`, path, async page => {
  await page.evaluate(() => Promise.allSettled(document.getAnimations().filter(item => item.effect.getComputedTiming().endTime < 5000).map(item => item.finished)).then(() => {}));
  await page.evaluate(axe);
  const found = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] }).then(({ violations }) => violations.map(({ id, nodes }) => `${id}: ${nodes.slice(0, 3).map(node => `${node.target} ${node.any[0]?.data?.contrastRatio || ''}`).join(', ')}`)));
  assert.deepEqual(found, []);
}, { colorScheme: theme });

await Promise.all(Array.from({ length: Number(process.env.WORKERS) || 5 }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await job(); }));
await browser.close();
server.close();
for (const [ok, name, why] of results) if (!ok) console.log(`✘ ${name}\n    ${why}`);
console.log(`${results.filter(([ok]) => ok).length} of ${results.length} passed`);
process.exitCode = results.some(([ok]) => !ok) ? 1 : 0;
