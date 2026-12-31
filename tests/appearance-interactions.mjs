import assert from 'node:assert/strict';
import { check } from './interactions.mjs';

const setting = (key, value) => `.settings [data-action="${key}"][data-value="${value}"]`;
const look = page => page.evaluate(() => ({ ...document.documentElement.dataset }));
const cursor = (page, selector) => page.locator(selector).first().evaluate(el => getComputedStyle(el).cursor);
const sample = page => page.evaluate(() => !localStorage.getItem('daymark.workspace'));

await check('Personalizing a fresh sample retains Start my own through navigation and reload', '/settings/', async (page, context, { origin }) => {
  await page.click(setting('theme', 'light'));
  await page.click(setting('palette', 'orchid'));
  await page.click('[name=accentPointer]');
  assert.ok(await sample(page));
  const custom = await cursor(page, '.settings button[type=submit]');
  assert.match(custom, /data:image\/svg/);
  assert.equal(await cursor(page, '#profile-form input'), 'text');
  await page.click(setting('palette', 'lagoon'));
  assert.notEqual(await cursor(page, '.settings button[type=submit]'), custom);
  await page.reload();
  await page.waitForSelector('html[data-palette=lagoon][data-theme=light][data-accent-pointer] #main');
  await page.goto(origin + '/');
  await page.click('.landing-hero [data-route=dashboard]');
  await page.click('[data-action=start-own]');
  await page.waitForSelector('.guide');
  assert.equal((await look(page)).palette, 'lagoon');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace')).projects.length), 0);
  await page.click('.sidebar [data-route=settings]');
  await page.click('[name=accentPointer]');
  await page.reload();
  await page.waitForSelector('html:not([data-loading])');
  assert.equal(await cursor(page, '.settings button[type=submit]'), 'pointer');
});

await check('System mode follows a device change and keeps the visible toggle in sync', '/settings/', async page => {
  await page.click(setting('theme', 'system'));
  for (const mode of ['light', 'dark', 'light']) {
    await page.emulateMedia({ colorScheme: mode });
    await page.waitForSelector(`html[data-theme=${mode}] .look [data-value=${mode}][aria-pressed=true]`);
    assert.equal(await page.locator('.look button[aria-pressed=true]').count(), 1);
    assert.equal(await page.getAttribute(setting('theme', 'system'), 'aria-pressed'), 'true');
  }
});

for (const reduced of [true, false]) await check(`Appearance controls respect ${reduced ? 'device' : 'in-app'} reduced motion`, '/settings/', async page => {
  if (!reduced) await page.click('[name=motion]');
  await page.click(setting('theme', 'light'));
  const indicator = page.locator('.settings .segments').first();
  assert.equal(await indicator.evaluate(group => getComputedStyle(group, '::before').transitionDuration), '0s');
  await page.reload();
  await page.waitForSelector('html:not([data-loading])');
  assert.equal(await indicator.evaluate(group => getComputedStyle(group, '::before').transitionDuration), '0s');
}, { reducedMotion: reduced ? 'reduce' : 'no-preference' });

await check('Touch user can switch themes without a clipped selector, across rotation and a tiny screen', '/dashboard/', async page => {
  await page.tap('.mobile-toggle');
  await page.tap('.sidebar [data-route=settings]');
  for (const [width, height, mode] of [[320, 568, 'dark'], [844, 390, 'light'], [390, 844, 'auto']]) {
    await page.setViewportSize({ width, height });
    await page.tap(setting('theme', mode));
    assert.equal((await look(page)).theme, mode === 'auto' ? 'light' : mode);
    const bad = await page.locator('.setting .segments button').evaluateAll(items => items.filter(el => {
      const box = el.getBoundingClientRect();
      return box.left < 0 || box.right > innerWidth || box.height < 44 || el.scrollWidth > el.clientWidth + 1;
    }).map(el => el.textContent));
    assert.deepEqual(bad, []);
  }
}, { hasTouch: true, isMobile: true, viewport: { width: 320, height: 568 } });

await check('Pulling down a phone sheet follows a finger, cancels cleanly and keeps drafts', '/dashboard/', async page => {
  const session = await page.context().newCDPSession(page);
  const open = () => page.tap('.pocket-pair [data-action="new"]');
  const title = page.locator('#task-form [name=title]');
  const sheet = page.locator('dialog[open]');
  await open();
  await title.fill('Keep this draft');
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map(a => a.finished)));
  const box = await page.locator('.dialog-header').boundingBox();
  const point = dy => ({ x: box.x + box.width / 2, y: box.y + 9 + dy });
  const touch = (type, delta) => session.send('Input.dispatchTouchEvent', { type, touchPoints: delta == null ? [] : [point(delta)] });
  for (const [distance, end] of [[30, 'touchEnd'], [125, 'touchCancel'], [135, 'touchEnd']]) {
    await touch('touchStart', 0);
    await touch('touchMove', distance);
    await page.waitForSelector('dialog[data-pulling]');
    assert.ok((await sheet.boundingBox()).y > box.y + distance - 6);
    await touch(end);
    await page.waitForSelector('dialog[data-pulling]', { state: 'detached' });
    if (distance === 135) break;
    await page.evaluate(() => Promise.allSettled(document.getAnimations().map(a => a.finished)));
    assert.equal(await title.inputValue(), 'Keep this draft');
    assert.ok(Math.abs((await page.locator('.dialog-header').boundingBox()).y - box.y) < 2);
  }
  await sheet.waitFor({ state: 'hidden' });
  await open();
  assert.equal(await title.inputValue(), 'Keep this draft');
}, { only: ['chromium'], isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });

await check('A phone user moves between the dock, the menu, search and Back after rotating', '/dashboard/', async page => {
  for (const [width, height] of [[390, 844], [740, 360], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.tap('.pocket-nav [data-route=projects]');
    await page.tap('.mobile-toggle');
    await page.tap('.sidebar [data-route=tasks]');
    await page.tap('.pocket-nav [data-action=search]');
    await page.fill('#search-input', 'homepage');
    await page.tap('#search-results .row-main');
    await page.waitForSelector('dialog[data-kind=panel][open]');
    await page.tap('dialog [data-action=dismiss]');
    await page.goBack();
    await page.waitForSelector('[data-page=projects]');
    assert.equal(await page.locator('[inert]').count(), 0);
    await page.tap('.pocket-nav [data-route=dashboard]');
    await page.waitForSelector('.pocket-head');
  }
}, { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });

await check('First project task is reachable above the dock on a short phone and search has a close button', '/project/?id=portfolio', async page => {
  const first = page.locator('.print-job').first();
  assert.equal(await first.getAttribute('data-done'), null, 'Open work should come before completed tasks');
  const top = await first.locator('[data-task]').boundingBox();
  const dock = await page.locator('.pocket-nav').boundingBox();
  assert.ok(top.y + top.height < dock.y, `First task ends at ${top.y + top.height}, dock starts at ${dock.y}`);
  await page.tap('.pocket-nav [data-action=search]');
  await page.tap('[aria-label="Close search"]');
  await page.locator('#dialog').waitFor({ state: 'hidden' });
  await page.tap('.project-bar [data-value=files]');
  await page.tap('.project-header [data-popover=add-doc]');
  assert.ok(await page.locator('#popover').isVisible());
}, { hasTouch: true, isMobile: true, viewport: { width: 320, height: 568 } });

await check('The phone menu keeps Undo reachable after leaving the task screen', '/tasks/', async page => {
  await page.tap('#row-wire [data-action=status]');
  const status = () => page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace')).tasks.find(task => task.id === 'wire').status);
  assert.equal(await status(), 'done');
  await page.tap('.pocket-nav [data-route=projects]');
  await page.tap('.mobile-toggle');
  await page.tap('.sidebar [data-action=undo-last]');
  assert.equal(await status(), 'open');
  assert.equal(await page.locator('.workspace[inert]').count(), 0);
  await page.tap('.mobile-toggle');
  assert.equal(await page.locator('[data-action=undo-last]').count(), 0);
}, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
