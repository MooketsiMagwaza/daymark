// Two people, two browsers, and one real server. Needs `npm run build` first. SHOTS=folder also saves pictures.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import playwright from 'playwright-core';
import { createApp, readSite } from '../server/app.js';
import { openFiles } from '../server/files.js';
import { openStore } from '../server/store.js';

const engine = process.env.ENGINE || 'chromium';
const axe = await readFile('node_modules/axe-core/axe.min.js', 'utf8');
const folder = await mkdtemp(join(tmpdir(), 'daymark-team-'));
const site = await readSite(new URL('../dist', import.meta.url).pathname.replace(/\/$/, ''));
const problems = [];
const store = openStore(join(folder, 'daymark.db'));
const files = await openFiles(join(folder, 'files'), { each: 1024 * 1024 });
let app;
const start = async port => { app = createApp({ store, site, files, setupCode: 'open-sesame', log: message => problems.push(message) }); await new Promise(done => app.server.listen(port, '127.0.0.1', done)); return app.server.address().port; };
const port = await start(0);
const origin = `http://127.0.0.1:${port}`;
const browser = await playwright[engine].launch(engine === 'chromium' ? { executablePath: process.env.CHROMIUM || '/usr/bin/chromium' } : {});
const open = async (path, options = {}) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(5000 * (Number(process.env.PACE) || 1));
  page.on('pageerror', error => problems.push(error.message));
  page.on('console', message => { if (/Content Security Policy/.test(message.text())) problems.push(message.text()); });
  await page.goto(origin + path);
  return page;
};
const fill = async (page, values) => { for (const [name, value] of Object.entries(values)) await page.fill(`[name="${name}"]`, value); };
const shot = (page, name) => process.env.SHOTS ? page.waitForTimeout(350).then(() => page.screenshot({ path: `${process.env.SHOTS}/${name}.png` })) : null;
const faults = async page => { await page.waitForTimeout(300); await page.evaluate(axe); return page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.flatMap(rule => rule.nodes.map(node => `${rule.id}: ${node.target} ${node.failureSummary}`))); };
const step = async (name, run) => { try { await run(); console.log(`✔ ${name}`); } catch (error) { process.exitCode = 1; console.log(`✖ ${name}\n    ${String(error.message).slice(0, 700)}`); throw error; } };
const saved = page => page.waitForFunction(() => document.querySelector('#save-state')?.textContent === 'Saved for everyone');
const password = 'a long enough one';
let ada; let mo;

try {
  await step('a new server is set up from the browser', async () => {
    ada = await open('/dashboard/');
    await ada.waitForSelector('#door-form [name="code"]');
    await shot(ada, 'setup');
    assert.deepEqual(await faults(ada), []);
    await fill(ada, { code: 'wrong', team: 'Studio North', name: 'Ada Osei', email: 'ada@example.com', password });
    await ada.click('#door-form [type="submit"]');
    await ada.waitForSelector('#door-problem:not([hidden])');
    await fill(ada, { code: 'open-sesame' });
    await ada.click('#door-form [type="submit"]');
    await ada.waitForSelector('.shell[data-page="dashboard"]');
  });
  await step('the sample can be added, and is saved on the server', async () => {
    await ada.goto(`${origin}/settings/`);
    await ada.click('[data-action="add-sample"]');
    await ada.waitForSelector('.rail-project');
    await saved(ada);
    assert.equal(store.workspace().projects.length, 3);
  });
  await step('a teammate joins with a link', async () => {
    await ada.click('[data-action="invite"]');
    await ada.click('#dialog [type="submit"]');
    const link = await ada.inputValue('#field-link');
    await shot(ada, 'invite');
    await ada.keyboard.press('Escape');
    mo = await open(link.slice(origin.length));
    await mo.waitForSelector('#door-form [name="name"]');
    assert.equal(new URL(mo.url()).hash, '', 'the link is not left in the address');
    await shot(mo, 'join');
    await fill(mo, { name: 'Mo Lind', email: 'mo@example.com', password });
    await mo.click('#door-form [type="submit"]');
    await mo.waitForSelector('.rail-project');
    await ada.waitForSelector('.here');
    assert.match(await ada.getAttribute('.here .people', 'aria-label'), /Mo Lind, in Today/);
  });
  await step('a change shows in the other window without a reload', async () => {
    await Promise.all([ada, mo].map(page => page.click('.places [data-route="timeline"]')));
    await mo.waitForSelector('.event .drag-handle');
    const event = mo.locator('.event:not([data-done]) .drag-handle').first();
    const id = await event.getAttribute('data-drag');
    const top = await ada.locator(`#event-${id}`).evaluate(card => card.style.getPropertyValue('--top'));
    await event.focus();
    await mo.keyboard.press('ArrowDown');
    await ada.waitForFunction(([id, top]) => document.querySelector(`#event-${id}`)?.style.getPropertyValue('--top') !== top, [id, top]);
    await shot(ada, 'timeline');
  });
  await step('a form left open does not undo what a teammate changed meanwhile', async () => {
    const { id, title } = store.workspace().tasks.find(task => task.status === 'open' && task.priority === 'normal');
    for (const page of [ada, mo]) { await page.goto(`${origin}/tasks/?id=${id}`); await page.click('#dialog [data-action="edit"]'); }
    await ada.fill('#dialog [name="title"]', `${title} again`);
    await mo.fill('#dialog [name="description"]', 'Measured twice.');
    await ada.click('#dialog [type="submit"]');
    await saved(ada);
    await mo.waitForFunction(text => document.querySelector('#app').textContent.includes(text), `${title} again`);
    await mo.click('#dialog [type="submit"]');
    await saved(mo);
    await mo.waitForTimeout(400);
    const task = store.workspace().tasks.find(item => item.id === id);
    assert.deepEqual([task.title, task.description], [`${title} again`, 'Measured twice.']);
  });
  await step('two people on one canvas see each other’s pointer and work', async () => {
    const { id } = store.workspace().designs[0];
    for (const page of [ada, mo]) { await page.goto(`${origin}/canvas/?id=${id}`); await page.waitForSelector('#studio-stage'); }
    await ada.waitForTimeout(500);
    await mo.mouse.move(700, 420);
    await mo.mouse.move(720, 440, { steps: 4 });
    await ada.waitForSelector('.studio-cursor');
    assert.equal(await ada.textContent('.studio-cursor b'), 'Mo');
    await mo.keyboard.press('s');
    await mo.mouse.click(720, 640);
    await mo.keyboard.type('From Mo');
    await mo.keyboard.press('Escape');
    await saved(mo);
    await ada.waitForFunction(() => document.querySelector('#studio-stage').textContent.includes('From Mo'));
    await shot(ada, 'canvas');
  });
  await step('writing goes on while the server is away, and is saved when it is back', async () => {
    await mo.goto(`${origin}/notes/`);
    await mo.waitForSelector('#note-form');
    await app.stop();
    app.server.closeAllConnections();
    await mo.fill('#note-form [data-block]', 'Written on a train.');
    await mo.waitForFunction(() => document.querySelector('#save-state').dataset.status === 'offline');
    await start(port);
    await saved(mo);
    assert.ok(store.workspace().notes.some(note => note.blocks[0].text === 'Written on a train.'));
  });
  await step('a viewer can look, but not change anything', async () => {
    await ada.goto(`${origin}/settings/`);
    const { id } = store.members().find(member => member.role === 'member');
    await ada.waitForSelector(`#role-${id}`);
    assert.deepEqual(await faults(ada), []);
    await shot(ada, 'people');
    await ada.selectOption(`#role-${id}`, 'viewer');
    await mo.waitForFunction(() => /viewer/.test(document.querySelector('#toast').textContent));
    await mo.goto(`${origin}/tasks/`);
    const before = store.rev();
    await mo.click('.list .row [data-action="status"] >> nth=0');
    await mo.waitForFunction(() => /not change it/.test(document.querySelector('#toast').textContent));
    await mo.waitForTimeout(400);
    assert.equal(store.rev(), before);
  });
  await step('signing out leaves nothing behind, and signing in brings it back', async () => {
    await ada.click('[data-action="sign-out"]');
    await ada.waitForSelector('#door-form');
    assert.ok(!await ada.evaluate(() => document.body.textContent.includes('Portfolio site') || Object.keys(localStorage).some(key => localStorage[key].includes('Portfolio'))));
    await ada.goBack().catch(() => {});
    await ada.waitForSelector('#door-form');
    assert.ok(!await ada.evaluate(() => document.body.textContent.includes('Portfolio site')), 'Back shows nothing of the team');
    await shot(ada, 'signin');
    await fill(ada, { email: 'ada@example.com', password });
    await ada.click('#door-form [type="submit"]');
    await ada.waitForSelector('.rail-project');
  });
  await step('a file one person adds opens for the other', async () => {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await ada.goto(`${origin}/library/`);
    await ada.dblclick('#shelf-timer [data-action="shelf-open"]');
    await ada.click('[data-popover="add-doc"]');
    const [chooser] = await Promise.all([ada.waitForEvent('filechooser'), ada.click('#popover [data-action="upload-files"]')]);
    await chooser.setFiles([{ name: 'dot.png', mimeType: 'image/png', buffer: png }, { name: 'big.bin', mimeType: 'application/octet-stream', buffer: Buffer.alloc(1024 * 1024 + 1) }]);
    await ada.waitForSelector('.shelf-detail .preview img');
    await saved(ada);
    const record = store.workspace().files.find(file => file.name === 'dot.png');
    assert.match(record.store, /^[0-9a-f]{64}$/);
    assert.ok(!store.workspace().files.some(file => file.name === 'big.bin'), 'a file over the limit is not added');
    await mo.goto(`${origin}/library/`);
    await mo.dblclick('#shelf-timer [data-action="shelf-open"]');
    await mo.click(`[data-shelf="${record.id}"]`);
    await mo.waitForFunction(() => document.querySelector('.shelf-detail .preview img')?.naturalWidth === 1);
    await shot(mo, 'shared-file');
  });
  await step('a team server opens on the team, not on the product page', async () => {
    const visitor = await open('/');
    await visitor.waitForSelector('#door-form');
    assert.equal(await visitor.locator('[data-action="try-demo"]').count(), 0);
  });
  await step('a phone fits the front door', async () => {
    const phone = await open('/signin/', { viewport: { width: 390, height: 844 } });
    await phone.waitForSelector('#door-form');
    assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await shot(phone, 'phone');
  });
  assert.deepEqual(problems.filter(text => !/EventSource|Failed to fetch|NetworkError/.test(text)), []);
} catch (error) { process.exitCode = 1; if (problems.length) console.log(problems.join('\n')); else console.log(error.message.split('\n')[0]); }
finally { await browser.close(); app.server.closeAllConnections(); await app.stop(); store.close(); await rm(folder, { recursive: true }); }
