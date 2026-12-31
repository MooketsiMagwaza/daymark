import assert from 'node:assert/strict';
import { check } from './interactions.mjs';

const card = '#event-wire';
const grip = card + ' [data-drag]';
const preview = '.drag-preview[data-calendar]';
const savedTask = page => page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace'))?.tasks.find(item => item.id === 'wire'));
const scroll = page => page.locator('#calendar').evaluate(element => element.scrollTop);
const center = async target => {
  const { x, y, width, height } = await target.boundingBox();
  return { x: x + width / 2, y: y + height / 2 };
};
async function lift(page) {
  const { x, y } = await center(page.locator(grip));
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 48);
  await page.waitForSelector(preview);
  return { x, y };
}
async function clean(page) {
  assert.equal(await page.locator('.drag-preview, .drag-target, [data-drop], #calendar[data-moving], .is-dragging, #dialog[open]').count(), 0);
}

check('calendar shows the half hour, follows the edge and rejects drops outside the grid', '/timeline/', async page => {
  const before = await savedTask(page);
  const { x } = await lift(page);
  assert.match(await page.innerText(preview), /10:00 AM – 12:00 PM.*30 min steps/s);
  assert.equal(await page.locator('.day-head[data-drop], .drag-target').count(), 2);
  const calendar = await page.locator('#calendar').boundingBox();
  const start = await scroll(page);
  await page.mouse.move(x, calendar.y + calendar.height - 4);
  await page.waitForFunction(y => document.querySelector('#calendar').scrollTop > y + 48, start);
  const header = await page.locator('.calendar-corner').boundingBox();
  await page.mouse.move(x, header.y + header.height + 4);
  await page.waitForFunction(y => document.querySelector('#calendar').scrollTop < y, start);
  await page.mouse.move(4, 4);
  await page.waitForSelector('.drag-target', { state: 'detached' });
  assert.match(await page.innerText(preview), /Release to cancel/);
  await page.mouse.up();
  assert.deepEqual(await savedTask(page), before);
  await clean(page);
});

check('calendar keyboard can set an exact time and undo it', '/timeline/', async page => {
  await page.focus(grip);
  await page.keyboard.press('ArrowDown');
  assert.equal((await savedTask(page)).time, '10:00');
  assert.equal(await page.locator(grip).evaluate(el => el === document.activeElement), true);
  await page.keyboard.press('Enter');
  await page.fill('#task-form [name="time"]', '10:15');
  await page.click('[form="task-form"][type="submit"]');
  assert.equal((await savedTask(page)).time, '10:15');
  await page.click('#toast [data-action="undo"]');
  assert.equal((await savedTask(page)).time, '10:00');
  await clean(page);
});

// Playwright's tap API cannot keep a finger on the screen across animation frames.
const phone = { only: ['chromium'], viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true };
async function finger(page, context) {
  const client = await context.newCDPSession(page);
  const send = (type, point) => client.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [{ ...point, id: 1 }] : [] });
  const point = await center(page.locator(card + ' .card-open'));
  await send('touchStart', point);
  return {
    point, move: to => send('touchMove', to), release: () => send('touchEnd'), cancel: () => send('touchCancel'),
    hold: () => page.waitForSelector(preview),
  };
}

check('calendar swipe scrolls normally and tap opens the edit alternative', '/timeline/', async (page, context) => {
  const before = await savedTask(page);
  const start = await scroll(page);
  const { point, move, release } = await finger(page, context);
  for (const offset of [12, 32, 64, 96]) await move({ x: point.x, y: point.y - offset });
  await release();
  await page.waitForFunction(y => document.querySelector('#calendar').scrollTop > y, start);
  await clean(page);
  assert.deepEqual(await savedTask(page), before);
  await page.reload();
  await page.tap(card + ' .card-open');
  await page.tap('#dialog [data-action="edit"]');
  assert.match(await page.inputValue('#task-form [name="time"]'), /9:30/);
}, phone);

check('calendar touch hold previews the new time, saves and undoes on a narrow phone', '/timeline/', async (page, context) => {
  const { point, hold, move, release } = await finger(page, context);
  await hold();
  await move({ x: point.x, y: point.y + 48 });
  await page.waitForSelector(preview + ':has-text("10:00 AM")');
  const box = await page.locator(preview).boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 320 && box.y >= 0 && box.y + box.height < point.y + 48);
  await release();
  await clean(page);
  assert.equal((await savedTask(page)).time, '10:00');
  await page.tap('#toast [data-action="undo"]');
  assert.equal((await savedTask(page)).time, '09:30');
}, phone);

check('calendar touch can move to another day without changing the time', '/timeline/', async (page, context) => {
  const day = page.locator('.day-picker button[aria-pressed="false"]').first();
  const date = await day.getAttribute('data-value');
  const { hold, move, release } = await finger(page, context);
  await hold();
  await move(await center(day));
  await page.waitForSelector('.day-picker button[data-drop]');
  assert.match(await page.innerText(preview), /Release to change day/);
  await release();
  await clean(page);
  const task = await savedTask(page);
  assert.deepEqual([task.date, task.time], [date, '09:30']);
  assert.equal(await page.locator('#day-' + date + ' ' + card).count(), 1);
}, phone);

check('calendar stops scrolling on touchcancel and excludes the landscape dock', '/timeline/', async (page, context) => {
  const before = await savedTask(page);
  const dock = await page.locator('.pocket-nav').boundingBox();
  const start = await scroll(page);
  const { point, hold, move, cancel } = await finger(page, context);
  await hold();
  await move({ x: dock.width * .75, y: dock.y - 5 });
  await page.waitForFunction(y => document.querySelector('#calendar').scrollTop > y, start);
  const home = await page.locator('.pocket-home').boundingBox();
  await move({ x: home.x + home.width / 2, y: home.y + 8 });
  await page.waitForSelector(preview + ':has-text("Release to cancel")');
  await move({ x: point.x, y: dock.y + 20 });
  await page.waitForSelector(preview + ':has-text("Release to cancel")');
  await cancel();
  await clean(page);
  assert.deepEqual(await savedTask(page), before);
}, { ...phone, viewport: { width: 844, height: 390 } });

check('calendar fits next, previous, Today and the view picker on a 320px screen', '/timeline/', async page => {
  const current = () => page.getAttribute('.day-column', 'data-date');
  const today = await current();
  const fits = async () => {
    const overlap = await page.locator('.timeline-header button').evaluateAll(buttons => {
      const boxes = buttons.map(button => button.getBoundingClientRect());
      return boxes.some((a, i) => a.left < 0 || a.right > innerWidth || boxes.slice(i + 1).some(b =>
        a.right > b.left && b.right > a.left && a.top < b.bottom && b.top < a.bottom));
    });
    assert.equal(overlap, false);
  };
  await fits();
  await page.tap('[aria-label="Next day"]');
  assert.ok(await current() > today);
  await fits();
  await page.tap('[aria-label="Previous day"]');
  assert.equal(await current(), today);
  await page.tap('[aria-label="Previous day"]');
  assert.ok(await current() < today);
  await fits();
  await page.tap('.month-nav [data-value="0"]');
  assert.equal(await current(), today);
}, { viewport: phone.viewport, hasTouch: true, isMobile: true });

// Start within the same local date in all four zones. Keep timers running for the hold.
for (const [timezoneId, date, tomorrow, width, height, theme] of [
  ['Africa/Gaborone', '2026-12-31', '2027-01-01', 390, 844, 'light'],
  ['America/New_York', '2027-03-13', '2027-03-14', 360, 740, 'dark'],
  ['Europe/Berlin', '2027-10-30', '2027-10-31', 414, 896, 'light'],
  ['Pacific/Auckland', '2028-02-28', '2028-02-29', 320, 568, 'dark'],
]) check(`calendar keeps local time through reload, a move to ${tomorrow} and Undo in ${timezoneId}`, '/settings/', async (page, context, { origin }) => {
  await page.clock.setFixedTime(new Date(date + 'T10:00:00Z'));
  await page.tap('.settings [data-action="theme"][data-value="' + theme + '"]');
  await page.goto(origin + '/timeline/');
  await page.waitForSelector('html:not([data-loading]) ' + card);
  assert.equal(await page.getAttribute('.day-column', 'data-date'), date);
  assert.equal(await page.getAttribute('html', 'data-theme'), theme);
  const first = await finger(page, context);
  await first.hold();
  await first.move({ x: first.point.x, y: first.point.y + 48 });
  await page.waitForSelector(preview + ':has-text("10:00 AM")');
  await first.release();
  await clean(page);
  await page.reload();
  await page.waitForSelector('html:not([data-loading]) ' + card);
  const when = async () => {
    const task = await savedTask(page);
    return [task.date, task.time];
  };
  assert.deepEqual(await when(), [date, '10:00']);
  const next = await finger(page, context);
  await next.hold();
  await next.move(await center(page.locator('.day-picker [data-value="' + tomorrow + '"]')));
  await page.waitForSelector('.day-picker [data-drop]');
  await next.release();
  await clean(page);
  assert.deepEqual(await when(), [tomorrow, '10:00']);
  await page.tap('#toast [data-action="undo"]');
  assert.deepEqual(await when(), [date, '10:00']);
}, { ...phone, timezoneId, viewport: { width, height }, reducedMotion: 'reduce' });
