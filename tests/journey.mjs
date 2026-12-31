// One project from the landing page to finished, backed up, and restored.
// tests/browser.mjs runs it as a check. scripts/demo.mjs runs the same steps slowly and films them.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const day = offset => { const date = new Date(); date.setDate(date.getDate() + offset); return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-'); };

// `hands` does the clicking and typing: at once in the check, at a readable pace in the film.
export const quickHands = page => ({
  say: async () => {},
  click: selector => page.click(selector),
  look: async () => {},
  type: (selector, text) => page.fill(selector, text),
  // Keys and words, one after the other.
  async keys(...parts) { for (const part of parts) await (/^(Tab|Enter|Escape|F2|Arrow\w+)$/.test(part) ? page.keyboard.press(part) : page.keyboard.type(part)); },
  async drag(from, to) {
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(from[0] + 20, from[1] + 20, { steps: 3 });
    await page.mouse.move(...to, { steps: 8 });
    await page.mouse.up();
  },
});

export async function journey(page, origin, { say, look, click, type, keys, drag } = quickHands(page)) {
  const db = () => page.evaluate(() => JSON.parse(localStorage.getItem('daymark.workspace')));
  const calm = () => page.evaluate(() => Promise.allSettled(document.getAnimations().filter(item => item.effect.getComputedTiming().endTime < 5000).map(item => item.finished)).then(() => {}));
  const middle = async selector => { const box = await page.locator(selector).boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2]; };
  const text = selector => page.locator(selector).innerText();
  const open = view => click(`[data-action="project-view"][data-value="${view}"]`);
  const go = async route => { await click(`.sidebar [data-route="${route}"] >> nth=-1`); await page.mouse.move(900, 500); };
  const progress = async () => (await text('.guide li[aria-current] strong').catch(() => 'complete'));

  await say('Daymark', 'A home for personal projects');
  await page.goto(`${origin}/`);
  assert.equal(await page.locator('.story-chapter').count(), 5);
  assert.ok(await page.locator('#questions details').count() >= 6);
  await look();

  await say('Take the tour', 'Ten short stops, on real screens');
  await click('.landing-hero >> text=Take the tour');
  await page.waitForSelector('#tour');
  const stops = [];
  for (;;) {
    await calm();
    stops.push(await text('#tour-title'));
    assert.equal(await page.locator('[data-spotlight]').count(), 1, `${stops.at(-1)} points at nothing`);
    if (await page.locator('#tour >> text=Finish the tour').count()) break;
    await say();
    await click('#tour [data-value="1"]');
  }
  assert.equal(new Set(stops).size, 10);

  await say('Start your own', 'The sample clears, and the first steps appear');
  await click('#tour >> text=Start my own');
  assert.equal((await db()).projects.length, 0);
  assert.match(await text('h1'), /^Today/);
  assert.equal(await progress(), 'Start a project');

  await say('1. Start', 'Name one thing you want to make');
  await click('.guide >> text=New project');
  await type('#dialog [name="name"]', 'Garden shed');
  await type('#dialog [name="summary"]', 'A dry place for tools, built from reclaimed timber.');
  await page.fill('#dialog [name="target"]', day(30));
  await click('#dialog [type="submit"]');
  assert.equal(await text('h1'), 'Garden shed');
  assert.match(await text('#main .empty'), /No tasks yet/);
  const project = (await db()).projects[0].id;

  await say('Add a first task', 'Steps are optional');
  await click('.empty >> text=New task');
  await type('#dialog [name="title"]', 'Draw the floor plan');
  await click('#dialog summary');
  await type('#dialog [name="steps"]', 'Measure the corner\nMark the door');
  await click('#dialog [type="submit"]');

  await say('Think it through', 'Type ideas, and they arrange themselves');
  await open('mindmap');
  await click('.empty >> text=New mind map');
  await keys('Garden shed', 'Enter', 'Tab', 'Walls', 'Tab', 'Order the timber', 'Enter', 'Paint them green', 'Escape');
  await page.focus('#branch-root');
  await keys('Tab', 'Inside', 'Tab', 'A long bench', 'Enter', 'Hooks for tools', 'Escape');
  const idea = (await db()).mindmaps[0].items.find(item => item.text === 'Order the timber').id;
  await click(`#branch-${idea} .branch-text`);
  await click('.board-tools [data-popover="branch"]');
  await click('#popover >> text=Make a task');
  assert.deepEqual((await db()).tasks.map(task => task.date), [day(0), '']);

  await say('2. Gather', 'Link what you already have');
  await open('files');
  await click('.project-header [data-popover="add-doc"]');
  await click('#popover >> text=Web link');
  await type('#dialog [name="url"]', 'example.com/shed-plans');
  await type('#dialog [name="name"]', 'Shed plans');
  await click('#dialog [type="submit"]');
  assert.equal(await text('.file-head h2'), 'Shed plans');

  await say('Write a page', 'It saves as you type');
  await open('notes');
  await click('.empty >> text=New page');
  await type('.note-title', 'What it needs');
  await type('[data-block]', 'A north window, a bench, and a door wide enough for the barrow.');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('daymark.workspace')).notes[0]?.blocks[0].text.includes('barrow'));

  await say('3. Arrange', 'Put the parts on the board and connect them');
  await click(`#nav-${project}`);
  await open('board');
  assert.match(await text('.board-frame .empty'), /Start with one thing/);
  await calm();
  const ids = Object.fromEntries((await db()).tasks.map(task => [task.title, task.id]));
  const link = (await db()).files[0].id;
  const frame = await page.locator('#board').boundingBox();
  await drag(await middle(`#tray-${link}`), [frame.x + 160, frame.y + 120]);
  await calm();
  await drag(await middle(`#tray-${ids['Order the timber']}`), [frame.x + 560, frame.y + 220]);
  await calm();
  const nodeOf = async ref => `#node-${(await db()).boards[0].nodes.find(node => node.ref === ref).id}`;
  const [plans, timber] = [await nodeOf(link), await nodeOf(ids['Order the timber'])];
  await page.mouse.move(...await middle(plans));
  await drag(await middle(`${plans} .connect`), await middle(timber));
  assert.equal((await db()).boards[0].edges.length, 1);

  await say('4. Plan', 'Drop a card on a day and it has a time');
  await calm();
  const card = await page.locator(timber).boundingBox();
  await drag([card.x + 40, card.y + 70], await middle(`[data-day="${day(1)}"]`));
  assert.equal((await db()).tasks[1].date, day(1));
  await go('timeline');
  // On a Sunday, tomorrow is in the next week.
  if (!await page.locator(`#day-${day(1)}`).count()) await click('[data-action="week"][data-value="1"]');
  assert.equal(await page.locator(`#event-${ids['Order the timber']}`).count(), 1);
  await say();

  await say('5. Work', 'Start, tick the steps, finish');
  await go('dashboard');
  assert.equal(await progress(), 'Finish a task');
  await click(`#event-${(await db()).tasks[0].id} .card-open`);
  await click('#dialog [data-action="start"]');
  assert.equal((await db()).tasks[0].stage, 'progress');
  await click('#dialog .checklist label >> nth=0');
  await click('#dialog .checklist label >> nth=1');
  await click('#dialog .dialog-footer >> text=Mark done');
  await click('#dialog [data-action="dismiss"]');
  assert.equal((await db()).tasks[0].status, 'done');
  assert.equal(await progress(), 'Write what happened');

  await say('6. Record', 'One sentence now saves an hour later');
  await click('.guide >> text=Open the log');
  await type('#log-form textarea', 'The corner is 12 cm shorter than I thought. The door moves to the long side.');
  await click('#log-form [type="submit"]');
  assert.match(await text('.day-groups'), /12 cm shorter/);
  await go('dashboard');
  assert.equal(await page.locator('.guide').count(), 0, 'the first steps leave when they are done');

  await say('See how it connects', 'The map draws itself');
  await go('map');
  assert.ok(await page.locator('.map-node').count() >= 4);
  await say();

  await say('7. Finish', 'Close the project with a few words');
  await click(`#nav-${project}`);
  await click(`#record-${ids['Order the timber']} .check, #row-${ids['Order the timber']} .check`);
  assert.match(await text('.banner'), /Every task is done/);
  await click('.banner >> text=Finish project');
  assert.match(await text('#dialog .facts'), /2 of 2/);
  await type('#dialog [name="closing"]', 'It stands, it is dry, and the barrow fits.');
  await click('#dialog [type="submit"]');
  assert.match(await text('.banner'), /Finished/);
  assert.match(await text('.day-groups'), /barrow fits[\s\S]*Finished the project|Finished the project[\s\S]*barrow fits/);
  await go('projects');
  assert.match(await text('#main'), /Finished [A-Z]/);
  assert.equal(await page.locator('.sidebar .rail-project').count(), 0);
  await say();

  await say('Change your mind', 'Reopen it, or undo');
  await click(`#archived-${project} .row-main`);
  await click('.page-header >> text=Reopen');
  assert.equal((await db()).projects[0].finishedOn, '');
  await click('#toast >> text=Undo');
  assert.equal((await db()).projects[0].finishedOn, day(0));

  await say('Keep a copy', 'Export, clear, and bring everything back');
  await go('settings');
  const before = await db();
  const download = page.waitForEvent('download');
  await click('[data-action="export"]');
  const copy = await readFile(await (await download).path());
  await click('[data-action="clear-workspace"]');
  await click('#dialog[open] [data-action="confirm-delete"]');
  assert.equal((await db()).projects.length, 0);
  const chooser = page.waitForEvent('filechooser');
  await click('[data-action="import"]');
  await (await chooser).setFiles({ name: 'daymark.json', mimeType: 'application/json', buffer: copy });
  await click('#dialog[open] [data-action="confirm-delete"]');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('daymark.workspace')).projects.length === 1);
  const after = await db();
  for (const table of ['projects', 'tasks', 'notes', 'files', 'boards', 'mindmaps', 'log']) assert.deepEqual(after[table], before[table], table);

  await say('Whenever you are stuck', 'Help has every step, and search finds it');
  await go('help');
  await page.keyboard.press('Control+k');
  await type('#search-input', 'back up');
  await click('#search-results >> text=Back up, move, and restore');
  assert.ok(await page.locator('#help-backup[open]').count());
  await say();
  return { copy, stops };
}
