// Films the real app, one picture for every sixtieth of a second: node tools/capture.mjs [every]
// Two people on a real team server. Each page gets a clock that moves only when a picture has been taken, so nothing is ever dropped.
// Beside the pictures it writes down where the card and the pointer were, so that the film can keep both in view.
// The pointer itself is not photographed: the film draws it, with the app's own shape.
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import playwright from 'playwright-core';
import { createApp, readSite } from '../../server/app.js';
import { openFiles } from '../../server/files.js';
import { openStore } from '../../server/store.js';

const root = new URL('../..', import.meta.url).pathname;
const out = join(root, 'video/public/film');
const every = Number(process.argv[2] || 1); // 10 keeps every tenth picture, for a quick look
const size = { width: 1280, height: 800 };
export const TITLE = 'Print the cover';

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await mkdir(join(root, 'video/public/fonts'), { recursive: true });
await mkdir(join(root, 'video/out'), { recursive: true });
await copyFile(join(root, 'public/fonts/figtree.woff2'), join(root, 'video/public/fonts/figtree.woff2'));
const folder = await mkdtemp(join(root, 'video/out/server-'));
const store = openStore(join(folder, 'daymark.db'));
const app = createApp({ store, site: await readSite(join(root, 'dist')), files: await openFiles(join(folder, 'files'), { each: 1024 * 1024 }), setupCode: 'film', log: console.error });
await new Promise(done => app.server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${app.server.address().port}`;
const browser = await playwright.chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--hide-scrollbars'] });

// Until __hold() it is an ordinary clock, set to noon on a Wednesday. After it, time stands still between two calls of __step().
function clock() {
  const RealDate = Date;
  const shift = new RealDate(2026, 9, 14, 12, 10).getTime() - RealDate.now();
  const real = { now: performance.now.bind(performance), frame: requestAnimationFrame.bind(window), stop: cancelAnimationFrame.bind(window), later: setTimeout.bind(window), every: setInterval.bind(window), clear: clearTimeout.bind(window) };
  let held = false; let now = 0; let next = 1e6; let frames = new Map(); let base = 0; let wall = 0;
  const timers = new Map(); const seen = new Map();
  performance.now = () => held ? now : real.now();
  const date = () => held ? wall + now - base : RealDate.now() + shift;
  window.Date = class extends RealDate { constructor(...parts) { super(...(parts.length ? parts : [date()])); } static now() { return date(); } };
  const later = (run, ms, args, again) => { timers.set(++next, { run, args, at: now + (ms || 0), every: again && Math.max(1, ms || 0) }); return next; };
  window.requestAnimationFrame = run => { if (!held) return real.frame(run); frames.set(++next, run); return next; };
  window.cancelAnimationFrame = id => { frames.delete(id); real.stop(id); };
  window.setTimeout = (run, ms, ...args) => held ? later(run, ms, args, false) : real.later(run, ms, ...args);
  window.setInterval = (run, ms, ...args) => held ? later(run, ms, args, true) : real.every(run, ms, ...args);
  window.clearTimeout = window.clearInterval = id => { timers.delete(id); real.clear(id); };
  let spot = null;
  addEventListener('pointermove', event => { spot = [event.clientX, event.clientY]; }, true);
  window.__hold = () => {
    base = now = real.now(); wall = RealDate.now() + shift; held = true;
    // The pointer is drawn by the film, so that it stays bright while the rest is dimmed.
    document.head.append(Object.assign(document.createElement('style'), { textContent: '.pointer-ring { visibility: hidden !important }' }));
  };
  window.__step = ms => {
    now += ms;
    for (const [id, timer] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
      if (timer.at > now || !timers.has(id)) continue;
      if (timer.every) timer.at += timer.every; else timers.delete(id);
      timer.run(...timer.args);
    }
    const due = frames; frames = new Map();
    for (const run of due.values()) run(now);
    // Style animations have a clock of their own, so each is held and moved by hand.
    for (const item of document.getAnimations()) {
      if (!seen.has(item)) { seen.set(item, now - 8); item.pause(); }
      const at = now - seen.get(item); const { endTime } = item.effect.getComputedTiming();
      if (at >= endTime) item.finish(); else item.currentTime = at;
    }
  };
  // Where the pointer is, and whether it is over something to press.
  window.__at = () => spot && window.__pointer !== false ? [...spot, getComputedStyle(document.elementFromPoint(...spot) || document.body).cursor.includes('6a4fc4') ? 1 : 0] : null;
  // Where the card is now: the smallest thing on the page that is the card.
  window.__card = title => {
    const found = [...document.querySelectorAll('.drag-preview, .event, .block-embed, [data-item]')].filter(item => item.textContent.includes(title));
    const card = document.querySelector('.drag-preview') || found.at(-1);
    if (!card) return null;
    const { left, top, width, height } = card.getBoundingClientRect();
    return [left, top, width, height].map(value => Math.round(value * 10) / 10);
  };
}

async function open(path, scale) {
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: scale });
  await context.addInitScript(clock);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => console.error('page:', error.message));
  await page.goto(origin + path);
  return page;
}
const wait = ms => new Promise(done => setTimeout(done, ms));
const fill = async (page, values) => { for (const [name, value] of Object.entries(values)) await page.fill(`[name="${name}"]`, value); };
const smooth = x => x * x * x * (x * (x * 6 - 15) + 10);

/** One stretch of film. `regions` are the parts of the window it keeps, each in a folder of its own. */
async function take(name, page, regions) {
  const shoot = await page.context().newCDPSession(page);
  const notes = { regions, frames: 0, marks: {}, card: [], pointer: [] };
  for (const part of Object.keys(regions)) await mkdir(join(out, `${name}-${part}`), { recursive: true });
  let spot = null;
  await page.evaluate(() => window.__hold());
  const self = {
    notes,
    mark: label => { notes.marks[label] = notes.frames; },
    async frame() {
      await page.evaluate(() => window.__step(1000 / 60));
      notes.card.push(await page.evaluate(title => window.__card(title), TITLE));
      notes.pointer.push(await page.evaluate(() => window.__at()));
      if (notes.frames % every === 0) for (const [part, [x, y, width, height]] of Object.entries(regions)) {
        const { data } = await shoot.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, clip: { x, y, width, height, scale: 1 } });
        await writeFile(join(out, `${name}-${part}`, `${String(notes.frames).padStart(4, '0')}.jpg`), Buffer.from(data, 'base64'));
      }
      notes.frames += 1;
    },
    async roll(count, each) { for (let i = 0; i < count; i += 1) { await each?.((i + 1) / count, i); await self.frame(); } },
    async point(x, y) { spot = [x, y]; await page.mouse.move(x, y); },
    /** The hand moves on a slight curve, as a hand does. */
    async glide(to, count, { bend = 0, also } = {}) {
      const from = spot;
      await self.roll(count, async part => { const k = smooth(part); const lift = Math.sin(k * Math.PI) * bend; await self.point(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - lift); await also?.(part); });
    },
    async press(options) { await page.mouse.down(options); },
    async release(options) { await page.mouse.up(options); },
    done: () => writeFile(join(out, `${name}.json`), JSON.stringify(notes)),
  };
  return self;
}

try {
  // The team, its sample, and one more person.
  const alex = await open('/dashboard/', 3);
  await fill(alex, { code: 'film', team: 'Studio North', name: 'Alex Morgan', email: 'alex@example.com', password: 'a long enough one' });
  await alex.click('#door-form [type="submit"]');
  await alex.waitForSelector('.shell[data-page="dashboard"]');
  await alex.goto(`${origin}/settings/`);
  await alex.click('[data-action="add-sample"]');
  await alex.waitForSelector('.rail-project');
  await alex.waitForFunction(() => document.querySelector('#save-state')?.textContent === 'Saved for everyone');
  await alex.click('[data-action="invite"]');
  await alex.click('#dialog [type="submit"]');
  const link = await alex.inputValue('#field-link');
  await alex.keyboard.press('Escape');
  const jun = await open(link.slice(origin.length), 3);
  await fill(jun, { name: 'Jun Lee', email: 'jun@example.com', password: 'a long enough one' });
  await jun.click('#door-form [type="submit"]');
  await jun.waitForSelector('.rail-project');

  /* ---------- 1. An idea on a canvas becomes a task ---------- */
  await alex.goto(`${origin}/canvas/`);
  await alex.click('.page-header [data-action="new-design"]');
  await alex.waitForSelector('#studio-stage');
  await alex.keyboard.press('Escape');
  await alex.evaluate(() => document.activeElement.blur());
  await alex.keyboard.press('s');
  await alex.mouse.click(620, 330);
  await wait(700);
  await alex.evaluate(() => { window.__pointer = false; });
  const idea = await take('idea', alex, { window: [0, 0, 1280, 800] });
  await idea.roll(30);
  idea.mark('type');
  for (const letter of TITLE) { await alex.keyboard.type(letter); await idea.roll(5); }
  idea.mark('typed');
  await idea.roll(50);
  await alex.keyboard.press('Escape');
  await alex.keyboard.press('Escape');
  await idea.roll(30);
  idea.mark('reach');
  const [left, top, width, height] = idea.notes.card.at(-1);
  await idea.point(left + width + 150, top + height + 170);
  await alex.evaluate(() => { window.__pointer = true; });
  await idea.glide([left + width - 2, top + 34], 34, { bend: -24 });
  idea.mark('menu');
  await idea.press({ button: 'right' }); await idea.release({ button: 'right' });
  await idea.roll(22);
  const row = await alex.locator('#popover [data-action="studio-task"]').boundingBox();
  idea.notes.row = [row.x, row.y, row.width, row.height];
  await idea.glide([row.x + 74, row.y + row.height / 2 + 2], 30);
  await idea.roll(12);
  idea.mark('become');
  await idea.press(); await idea.release();
  await idea.roll(3);
  await alex.keyboard.press('Escape');
  await alex.evaluate(() => { window.__pointer = false; });
  await idea.roll(80);
  await idea.done();

  /* ---------- 2. The same task gets a day, and a teammate finishes it ---------- */
  await wait(400);
  const task = store.workspace().tasks.find(item => item.title === TITLE);
  if (!task) throw new Error('The task did not reach the server');
  await alex.goto(`${origin}/tasks/?id=${task.id}`);
  await alex.click('#dialog [data-action="edit"]');
  await fill(alex, { 'date': '2026-10-14', 'time': '12:00' }).catch(async () => { console.error(await alex.locator('#dialog').innerHTML()); throw new Error('form'); });
  await alex.click('#dialog [type="submit"]');
  await wait(500);
  await jun.goto(`${origin}/notes/`);
  await jun.click('.pages-list [data-action="new-note"]');
  await jun.waitForSelector('.note-title');
  await wait(300);
  await jun.fill('.note-title', 'The spring cover');
  await jun.keyboard.press('Enter');
  await wait(200);
  await jun.keyboard.type('Two colors, on the uncoated paper.');
  await jun.keyboard.press('Enter');
  await jun.keyboard.type('/daymark');
  await wait(200);
  await jun.keyboard.press('Enter');
  await wait(300);
  if (!await jun.locator('#dialog[open]').count()) await jun.locator('.block-missing').last().click();
  await jun.waitForSelector('#dialog[open] input');
  await jun.fill('#dialog input', TITLE);
  await wait(300);
  await jun.locator('#dialog .row-main', { hasText: TITLE }).first().click();
  await jun.waitForSelector('.block-embed');
  await jun.evaluate(() => { document.activeElement.blur(); window.__pointer = false; });
  await alex.goto(`${origin}/timeline/`);
  await alex.waitForSelector('.event');
  await alex.mouse.move(640, 700);
  await jun.mouse.move(1200, 700);
  await wait(900);

  const day = await take('day', alex, { window: [0, 0, 1280, 800] });
  const page = await take('page', jun, { window: [0, 0, 1280, 800] });
  await alex.evaluate(() => { window.__pointer = true; });
  const both = async (count, one, two) => { for (let i = 0; i < count; i += 1) { await one?.((i + 1) / count, i); await two?.((i + 1) / count, i); await Promise.all([day.frame(), page.frame()]); } };
  const along = (self, from, to, bend = 0) => async part => { const k = smooth(part); await self.point(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - Math.sin(k * Math.PI) * bend); };
  const grip = async () => { const box = await alex.locator('.event', { hasText: TITLE }).locator('.drag-handle').boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2]; };
  await both(20);
  const start = [1000, 730];
  await day.point(...start);
  await both(34, along(day, start, await grip(), 20));
  await both(8);
  const held = await grip();
  day.mark('lift'); page.mark('lift');
  await day.press();
  const friday = await alex.locator('.day-column').nth(4).boundingBox();
  const drop = [friday.x + held[0] - day.notes.card.at(-1)[0], held[1] - 180];
  await both(80, along(day, held, drop, 26));
  day.mark('over'); page.mark('over');
  await both(70);
  day.mark('drop'); page.mark('drop');
  await day.release();
  // The server tells the other window. Nothing here pretends to be it.
  await wait(500);
  await both(6);
  await both(30, along(day, drop, [drop[0] + 150, drop[1] + 330], 10));
  await alex.evaluate(() => { window.__pointer = false; });
  await both(34);
  const tick = await jun.locator('.block-embed input, .block-embed [data-action="status"]').first().boundingBox();
  const from = [tick.x + 300, tick.y + 190];
  await page.point(...from);
  await jun.evaluate(() => { window.__pointer = true; });
  page.mark('reach'); day.mark('reach');
  await both(40, null, along(page, from, [tick.x + tick.width / 2 + 1, tick.y + tick.height / 2 + 2], 20));
  await both(10);
  page.mark('tick'); day.mark('tick');
  page.notes.tick = [tick.x + tick.width / 2, tick.y + tick.height / 2];
  await page.press(); await page.release();
  await wait(500);
  await both(12);
  const at = [tick.x + tick.width / 2 + 1, tick.y + tick.height / 2 + 2];
  await both(32, null, along(page, at, [at[0] + 40, at[1] + 210], -20));
  await jun.evaluate(() => { window.__pointer = false; });
  await both(60);
  await Promise.all([day.done(), page.done()]);
} catch (error) { console.error(error.message.slice(0, 900)); process.exitCode = 1; }
await browser.close();
app.server.closeAllConnections?.();
app.server.close();
store.close?.();
await rm(folder, { recursive: true, force: true });
process.exit();
