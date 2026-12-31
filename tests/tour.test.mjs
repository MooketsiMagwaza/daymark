import test from 'node:test';
import assert from 'node:assert/strict';
import { createSample, printSample, tourSample } from '../src/scripts/data/seed.js';
import { activeProjects, closeProject, emptyWorkspace, mergeWorkspace } from '../src/scripts/data/workspace.js';
import { renderTour, tourSteps } from '../src/scripts/help.js';

const db = createSample();
const last = tourSteps(db).length - 1;

test('tour samples preserve archived edits even when every sample ID is taken', () => {
  const work = emptyWorkspace();
  assert.equal(mergeWorkspace(work, tourSample(work)), 3);
  mergeWorkspace(work, printSample());
  for (const project of work.projects) closeProject(work, project.id, '2026-12-20');
  work.tasks.at(-1).title = 'My own revision';
  const saved = structuredClone(work);
  assert.equal(mergeWorkspace(work, tourSample(work)), 1);
  const [copy] = activeProjects(work);
  assert.ok(copy);
  assert.deepEqual(work.projects.slice(0, -1), saved.projects);
  assert.deepEqual(work.tasks.slice(0, saved.tasks.length), saved.tasks);
  const tasks = work.tasks.filter(task => task.project === copy.id);
  assert.equal(tasks.length, 3);
  const page = work.notes.find(note => note.project === copy.id);
  assert.ok(tasks[1].links.includes(page.id));
  const board = work.boards.find(item => item.id === copy.id);
  assert.equal(board.edges.length, 1);
  assert.ok(board.nodes.some(node => node.id === board.edges[0].to && node.ref === tasks[1].id));
  assert.ok(work.mindmaps.find(map => map.project === copy.id).items.some(item => item.ref === 'task:' + tasks[1].id));
});

test('the phone tour keeps the prompt above the task list and uses touch instructions', () => {
  const phone = renderTour({ db, tour: 0, phone: true });
  assert.match(phone, /data-corner="top"/);
  assert.match(phone, /Tap a task/);
  for (let tour = 0; tour <= last; tour++) {
    assert.doesNotMatch(renderTour({ db, tour, phone: true }), /Double-click|drag a task|at the side/i);
  }
  assert.match(renderTour({ db, tour: 0, phone: false }), /data-corner="bottom"/);
});

test('only the untouched browser sample offers a fresh start at the end of the tour', () => {
  const end = options => renderTour({ db, tour: last, ...options });
  assert.match(end({ fresh: true }), /Start my own/);
  for (const fresh of [false, undefined]) {
    assert.match(end({ fresh }), /New project/);
    assert.doesNotMatch(end({ fresh }), /Start my own/);
  }
  for (const mode of ['desktop', 'team']) assert.doesNotMatch(end({ [mode]: {}, fresh: true }), /data-action="start-own"/);
});
