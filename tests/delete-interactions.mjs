import assert from 'node:assert/strict';
import { createSample } from '../src/scripts/data/seed.js';
import { check } from './interactions.mjs';

const dialog = '#dialog[open][data-kind="confirm"]';
const accept = dialog + ' [data-action="confirm-delete"]';
const cancel = dialog + ' .dialog-footer [data-action="dismiss"]';
const more = '#row-wire [data-popover="task"]';
const db = page => page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace')));
const focused = (page, selector) => page.evaluate(selector => document.activeElement.matches(selector), selector);
const request = async (page, trigger, action) => {
  await page.locator(trigger).first().click();
  await page.click(`#popover [data-action="${action}"]`);
  await page.waitForSelector(dialog);
  assert.ok(await focused(page, cancel), 'Cancel receives initial focus');
};
const undo = page => page.click('#toast [data-action="undo"]');

check('Task confirmation protects against shortcut leaks and returns focus on cancellation', '/tasks/', async page => {
  await page.click('#row-solder [data-action="status"]');
  const before = await db(page);
  await request(page, more, 'delete-task');
  assert.match(await page.textContent('#confirmation-impact'), /Settle the homepage layout/);
  assert.equal(await page.isVisible('#toast'), false);
  for (const key of ['Control+z', 'Control+k', 'Delete', 'Backspace', 'Enter']) await page.keyboard.press(key);
  assert.equal(await page.isVisible(dialog), false);
  assert.ok(await focused(page, more));
  assert.deepEqual(await db(page), before);
  await request(page, more, 'delete-task');
  await page.keyboard.press('Tab');
  assert.ok(await focused(page, accept));
  await page.keyboard.press('Enter');
  assert.equal((await db(page)).tasks.some(task => task.id === 'wire'), false);
  await page.keyboard.press('Control+z');
  assert.deepEqual(await db(page), before);
});

check('Escape from task deletion returns to details and then the row', '/tasks/', async page => {
  const row = '#row-wire .row-main';
  await page.click(row);
  const nested = '#dialog .dialog-footer [data-popover="task"]';
  await request(page, nested, 'delete-task');
  await page.keyboard.press('Escape');
  assert.ok(await focused(page, nested));
  await page.keyboard.press('Escape');
  assert.ok(await focused(page, row));
  assert.equal(await db(page), null);
});

check('A change in a second tab revokes a pending confirmation', '/tasks/', async (page, context) => {
  const other = await context.newPage();
  await other.goto(page.url());
  await request(page, more, 'delete-task');
  await other.click('#row-wire [data-action="status"]');
  await page.click(accept);
  assert.equal((await db(page)).tasks.find(task => task.id === 'wire').status, 'done');
  await page.reload();
  assert.equal((await db(page)).tasks.find(task => task.id === 'wire').status, 'done');
});

check('Touch project deletion names the contents and Undo restores every table', '/project/?id=portfolio', async page => {
  const trigger = '.project-header [data-popover="project"]';
  const sample = JSON.parse(JSON.stringify(createSample()));
  sample.projects[0].name = '<b>Studio</b>' + 'x'.repeat(70);
  await page.evaluate(db => localStorage.setItem('daymark.workspace', JSON.stringify(db)), sample);
  await page.reload();
  const open = async () => {
    await page.tap(trigger);
    await page.tap('#popover [data-action="delete-project"]');
    await page.waitForSelector(dialog);
  };
  await open();
  const copy = await page.textContent('#confirmation-impact');
  assert.match(copy, /<b>Studio<\/b>/);
  assert.equal(await page.locator('#confirmation-impact b').count(), 0);
  for (const word of ['tasks', 'pages', 'files', 'board']) assert.ok(copy.includes(word), copy);
  assert.ok(await page.locator(dialog).evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await page.tap(cancel);
  assert.deepEqual(await db(page), sample);
  await open();
  await page.tap(accept);
  assert.equal((await db(page)).projects.some(item => item.id === 'portfolio'), false);
  await page.tap('#toast [data-action="undo"]');
  assert.deepEqual(await db(page), sample);
}, { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

check('Nested folder deletion exposes the full scope, then Undo restores files and links', '/project/?id=portfolio&view=files', async page => {
  const sample = JSON.parse(JSON.stringify(createSample()));
  sample.files.find(item => item.id === 'd-images').parent = 'd-design';
  await page.evaluate(db => localStorage.setItem('daymark.workspace', JSON.stringify(db)), sample);
  await page.reload();
  await page.click('#tree-d-design .row-main');
  await request(page, '.file-head [data-popover="file"]', 'delete-file');
  const count = sample.files.filter(file => ['d-design', 'd-images'].includes(file.parent)).length;
  assert.match(await page.textContent('#confirmation-impact'), new RegExp(count + ' items'));
  await page.click(accept);
  assert.equal((await db(page)).files.some(item => item.parent === 'd-images'), false);
  await undo(page);
  assert.deepEqual(await db(page), sample);
});

check('Deleting a mind map subtree takes consent and restores linked items', '/project/?id=zine&view=mindmap', async page => {
  await page.focus('#branch-b0');
  await page.keyboard.press('Delete');
  await page.waitForSelector(dialog);
  assert.match(await page.textContent('#confirmation-impact'), /5 branches/);
  await page.keyboard.press('Escape');
  assert.ok(await focused(page, '#branch-b0'));
  await page.keyboard.press('Backspace');
  await page.click(accept);
  assert.ok((await db(page)).tasks.some(task => task.id === 'cover'));
  await undo(page);
  assert.equal((await db(page)).mindmaps[0].items.find(item => item.id === 'b1').ref, 'task:cover');
});

check('Clear, reset and valid import can be dismissed without replacing saved work', '/settings/', async page => {
  const sample = JSON.parse(JSON.stringify(createSample()));
  sample.projects[0].name = 'Keep my work';
  await page.evaluate(db => localStorage.setItem('daymark.workspace', JSON.stringify(db)), sample);
  await page.reload();
  await page.click('[data-action="clear-workspace"]');
  await page.waitForSelector(dialog);
  await page.waitForTimeout(350); // The backdrop intentionally ignores the opening double-click.
  await page.mouse.click(3, 3);
  assert.equal(await page.isVisible(dialog), false);
  await page.click('[data-action="reset-demo"]');
  await page.click(dialog + ' .dialog-header [data-action="dismiss"]');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-action="import"]')]);
  await chooser.setFiles({ name: 'restore.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(createSample())) });
  await page.waitForSelector(dialog);
  assert.match(await page.textContent('#confirmation-impact'), /restore.json/);
  await page.click(cancel);
  assert.deepEqual(await db(page), sample);
  await page.click('[data-action="clear-workspace"]');
  await page.click(accept);
  assert.equal((await db(page)).projects.length, 0);
  await undo(page);
  assert.deepEqual(await db(page), sample);
});

for (const [label, path, trigger, action, table, id] of [
  ['Page', '/notes/?id=n-build', '.page-bar [data-popover="note"]', 'delete-note', 'notes', 'n-build'],
  ['Canvas', '/canvas/?id=c-home', '.studio-head [data-popover="design"]', 'delete-design', 'designs', 'c-home'],
]) check(label + ' deletion dismisses safely and restores all content', path, async page => {
  const sample = JSON.parse(JSON.stringify(createSample()));
  await page.evaluate(db => localStorage.setItem('daymark.workspace', JSON.stringify(db)), sample);
  await page.reload();
  await request(page, trigger, action);
  await page.click(cancel);
  assert.deepEqual(await db(page), sample);
  await request(page, trigger, action);
  await page.click(accept);
  assert.ok(!(await db(page))[table].some(item => item.id === id));
  await undo(page);
  assert.deepEqual(await db(page), sample);
});

check('Select all and Delete in a canvas cannot silently clear it', '/canvas/?id=c-home', async page => {
  await page.focus('#studio-stage');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  await page.waitForSelector(dialog);
  assert.match(await page.textContent('#confirmation-impact'), /items from the canvas/);
  await page.keyboard.press('Escape');
  assert.ok(await focused(page, '#studio-stage'));
  assert.equal(await db(page), null);
  await page.keyboard.press('Delete');
  await page.click(accept);
  const canvas = async () => (await db(page)).designs.find(item => item.id === 'c-home');
  assert.ok((await canvas()).items.every(item => item.locked || item.hidden));
  await undo(page);
  assert.equal((await canvas()).items.length, createSample().designs.find(item => item.id === 'c-home').items.length);
});
