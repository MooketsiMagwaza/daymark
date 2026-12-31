// Record actions should work from a mouse, keyboard or touchscreen, including inside a modal.
import assert from 'node:assert/strict';
import { check } from './interactions.mjs';

const phone = { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } };
const focused = (page, selector) => page.evaluate(selector => document.activeElement.matches(selector), selector);
const menu = '#popover:not([hidden]) [role="menu"]';
const options = page => page.locator(menu + ' [role="menuitem"]').allTextContents();
const nativeMenu = locator => locator.evaluate(element =>
  element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 44, clientY: 70 })));

await check('task menu inside a modal accepts touch and restores focus without closing the panel', '/tasks/', async page => {
  await page.tap('#row-wire [data-task]');
  const more = '#dialog [data-popover="task"]';
  await page.tap(more);
  assert.ok(await focused(page, menu + ' [role="menuitem"]'), 'Menu should receive focus inside the modal');
  await page.keyboard.press('Escape');
  assert.ok(await focused(page, more));
  await page.tap(more);
  await page.tap(menu + ' [data-action="priority"]');
  assert.match(await page.innerText('#dialog'), /Normal/);
  await page.keyboard.press('Escape');
  await page.tap('#row-wire [data-popover="task"]');
  await page.waitForSelector(menu + ' [data-action="priority"]');
  assert.equal(await page.locator('#popover').count(), 1);
}, phone);

await check('keyboard shortcut, menu key, mouse and more button expose the same actions', '/tasks/', async page => {
  const main = '#row-wire .row-main';
  await page.click('#row-wire [data-popover="task"]');
  const actions = await options(page);
  assert.ok(actions.some(label => label.includes('Edit')));
  await page.keyboard.press('Escape');
  for (const key of ['Shift+F10', 'ContextMenu']) {
    await page.focus(main);
    await page.keyboard.press(key);
    assert.deepEqual(await options(page), actions, key);
    await page.keyboard.press('End');
    assert.ok(await focused(page, menu + ' [role="menuitem"]:last-child'));
    await page.keyboard.press('ArrowDown');
    assert.ok(await focused(page, menu + ' [role="menuitem"]:first-child'));
    await page.keyboard.press('Escape');
    assert.ok(await focused(page, main), key);
  }
  await page.click(main, { button: 'right' });
  assert.deepEqual(await options(page), actions);
  await page.click(menu + ' [data-action="edit"]');
  assert.equal(await page.inputValue('#task-form [name="title"]'), 'Settle the homepage layout');
});

await check('selected text, inputs, links and empty space retain browser menus', '/tasks/', async page => {
  const record = page.locator('#row-wire .row-main');
  await record.evaluate(element => getSelection().selectAllChildren(element));
  assert.equal(await nativeMenu(record), true);
  await page.evaluate(() => getSelection().removeAllRanges());
  for (const target of ['#main', '#project-filter', 'a[data-route="settings"]']) {
    assert.equal(await nativeMenu(page.locator(target).first()), true, target);
  }
  assert.equal(await page.locator(menu).count(), 0);
});

await check('right click on a project can create a task scoped to that project', '/projects/', async page => {
  await page.click('#project-zine .card-open', { button: 'right' });
  await page.click(menu + ' [data-action="new"]');
  assert.equal(await page.inputValue('#task-form [name="project"]'), 'zine');
});

await check('touch opens a folder menu and file actions in the Library grid and list', '/library/?id=portfolio', async page => {
  const folder = '#tile-d-design [data-popover="file"]';
  assert.ok(await page.isVisible(folder), 'A folder needs a visible touch menu');
  await page.tap(folder);
  await page.tap(menu + ' [data-action="shelf-open"]');
  await page.tap('#tile-f-wireframes [data-popover="file"]');
  const grid = await options(page);
  assert.ok(grid.some(label => label.includes('Edit details')));
  await page.keyboard.press('Escape');
  await page.tap('[data-action="shelf-view"][data-value="list"]');
  await page.tap('#line-f-wireframes [data-popover="file"]');
  assert.deepEqual(await options(page), grid);
  await page.tap(menu + ' [data-action="edit-file"]');
  assert.equal(await page.inputValue('#dialog [name="name"]'), 'wireframes.pdf');
}, phone);

await check('touch opens another page’s actions without selecting or editing it', '/notes/?id=n-brief', async page => {
  await page.tap('[data-action="page-list"]');
  const more = '#note-n-case [data-popover="note"]';
  assert.ok(await page.isVisible(more), 'Page actions should be visible from the list');
  await page.tap(more);
  await page.tap(menu + ' [data-action="edit-tags"]');
  assert.ok(await page.isVisible('#dialog[open]'));
  assert.ok(await page.isVisible('#editor-n-brief'));
  await page.keyboard.press('Escape');
  assert.ok(await focused(page, more));
  assert.ok(await nativeMenu(page.locator('.note-title')));
}, phone);

await check('Library mind map commands address the chosen map, even with no project open', '/library/?id=zine', async page => {
  await page.click('[data-shelf="mindmap:m-zine"]', { button: 'right' });
  await page.click(menu + ' [data-action="branch-board"]');
  const onBoard = await page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace')).boards.find(board => board.id === 'zine'));
  assert.ok(onBoard.nodes.some(node => node.text === 'Spring issue'));
  await page.click('[data-shelf="mindmap:m-zine"]', { button: 'right' });
  await page.click(menu + ' [data-action="rename-mindmap"]');
  await page.waitForSelector('#branch-root input');
  assert.equal(await page.inputValue('#branch-root input'), 'Spring issue');
  await page.keyboard.press('Escape');
  await page.focus('#branch-b0');
  const expanded = await page.getAttribute('#branch-b0', 'aria-expanded');
  await page.keyboard.press('Shift+F10');
  assert.ok(await page.isVisible(menu));
  await page.keyboard.press('Escape');
  assert.equal(await page.getAttribute('#branch-b0', 'aria-expanded'), expanded);
  assert.ok(await focused(page, '#branch-b0'));
});

await check('project checklist offers the same actions on a small phone', '/project/?id=portfolio', async page => {
  const more = '#row-wire [data-popover="task"]';
  assert.ok(await page.isVisible(more), 'Checklist actions should be visible');
  await page.tap(more);
  const bounds = await page.locator(menu).boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 320);
  await page.tap(menu + ' [data-action="edit"]');
  assert.equal(await page.inputValue('#task-form [name="title"]'), 'Settle the homepage layout');
}, { ...phone, viewport: { width: 320, height: 640 } });
