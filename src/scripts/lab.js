// The component lab on /design/. It draws real components from settings, and shows the call that made them.
import { safe, today, tones, types } from './core.js';
import { createSample } from './data/seed.js';
import { eventCard, face, nextUp, planCard, projectCard, slip, taskCard, taskRow } from './records.js';
import { bubbles, button, card, empty, faces, field, figure, gauge, input, panel, progress, ring, select, toggle, track } from './ui.js';

const fit = height => ({ height, style: `--height:${height}px;--offset:0px;--layer:1` });
const states = [['todo', 'To do'], ['progress', 'In progress'], ['done', 'Done']];
const kinds = Object.entries(types).map(([key, kind]) => [key, kind.label]);
const longTitle = 'Settle the homepage layout, the navigation, and everything that has to work on a very small phone';

// Each entry: what it is called, how wide it starts, which settings apply, how to draw it, and the code to copy.
const parts = {
  queue: ['Task card, in a queue', 320, ['type', 'state', 'steps', 'link', 'high'], s => taskCard(s.db, s.task, 'queue'), () => "taskCard(db, task, 'queue')"],
  plan: ['Task card, on Today', 460, ['type', 'state', 'steps'], s => planCard(s.db, s.task), () => 'planCard(db, task)'],
  slip: ['Coming up', 292, ['type'], s => slip(s.db, { task: s.task }, { first: true }), () => 'slip(db, { task }, { first: true })'],
  figure: ['Figure', 110, ['percent', 'tone'], s => figure(s.percent, 'Planned', { tone: s.tone }), s => `figure(${s.percent}, 'Planned', { tone: '${s.tone}' })`],
  board: ['Task card, on a board', 300, ['type', 'state', 'steps'], s => taskCard(s.db, s.task, 'board'), () => "taskCard(db, task, 'board')"],
  event: ['Task card, on the calendar', 168, ['type', 'state', 'steps', 'height'], s => taskCard(s.db, s.task, 'event', fit(s.height)), s => `taskCard(db, task, 'event', { height: ${s.height}, style })`],
  project: ['Project card', 380, ['tone'], (s, base) => projectCard(s.db, { ...s.db.projects[0], name: s.title, tone: s.tone }, { base, href: () => '#lab' }), () => 'projectCard(db, project, { base, href })'],
  outside: ['Calendar event', 168, ['height'], s => eventCard({ id: 'lab', title: s.title, date: today, time: '11:00', duration: 60, place: 'High Street 4', calendar: 'Family' }, fit(s.height)), s => `eventCard(event, { height: ${s.height}, style })`],
  row: ['Task row', 620, ['type', 'state', 'high'], s => `<div class="list">${taskRow(s.db, s.task, { check: true, scope: 'lab' })}</div>`, () => 'taskRow(db, task, { check: true })'],
  charts: ['Charts', 460, ['percent'], s => panel('Progress', `<div class="card-grid">${gauge(s.percent)}${bubbles(tones.slice(0, 4).map(([tone], index) => ({ tone, count: [s.percent, 40, 24, 12][index] })))}</div>${progress(s.percent)}`), s => `gauge(${s.percent})\nbubbles([{ tone, count }, …])\nprogress(${s.percent})`],
  button: ['Button', 220, ['variant'], s => button(s.title, { variant: s.variant, trailing: 'right' }), s => `button('${s.title}', { variant: '${s.variant}', trailing: 'right' })`],
  ring: ['Ring, track, faces', 320, ['percent', 'tone'], s => panel('How far, and who', `<div class="card-steps">${ring(s.percent, `${s.percent}%`, { size: 'lg', tone: '' })}${ring(s.percent, 'DM', { tone: s.tone })}${faces(s.db.people.map(face))}</div>${track(Math.round(s.percent / 10), 10)}`), s => `ring(${s.percent}, '${s.percent}%', { size: 'lg' })\nfaces(people)\ntrack(${Math.round(s.percent / 10)}, 10)`],
  next: ['The next thing', 460, ['type', 'state', 'steps', 'high'], s => nextUp(s.db, s.task, { note: 'Starts in 20 minutes' }), () => "nextUp(db, task, { note })"],
  empty: ['Empty state', 460, [], s => empty(s.title, 'Say what belongs here, and offer the first step.', button('New task', { variant: 'primary', glyph: 'plus' }), 'task', { steps: ['Begin with this.', 'Then do this.'], topic: 'tasks' }), s => `empty('${s.title}', copy, action, 'task', { steps, topic })`],
};
const titles = { project: 'Portfolio site', outside: 'Dentist', button: 'New task', empty: 'Nothing here yet' };
const start = { part: 'queue', title: '', type: 'design', tone: 'yellow', state: 'progress', steps: 2, link: false, high: true, height: 200, percent: 67, variant: 'primary', width: 320 };

function sample(values) {
  const db = createSample();
  const task = db.tasks[0];
  const checklist = Array.from({ length: 4 }, (_, index) => ({ label: ['Look at it on a phone', 'Ask one friend', 'Choose', 'Write down why'][index], done: index < values.steps }));
  Object.assign(task, { title: values.title || 'Settle the homepage layout', type: values.type, stage: values.state, status: values.state === 'done' ? 'done' : 'open', doneOn: values.state === 'done' ? today : '', checklist, url: values.link ? 'https://example.com/design' : '', priority: values.high ? 'high' : 'normal' });
  return { ...values, title: values.title || titles[values.part] || '', db, task };
}

export function setupLab(base) {
  const stage = document.querySelector('#lab-stage');
  const controls = document.querySelector('#lab-controls');
  const code = document.querySelector('#lab-code');
  const values = { ...start };
  const slider = (name, label, min, max, step = 1) => field(`${label}: ${values[name]}`, `<input type="range" id="field-${name}" name="${name}" min="${min}" max="${max}" step="${step}" value="${values[name]}">`, { name });
  const choice = { type: () => field('Kind', select('type', kinds, values.type), { name: 'type' }), tone: () => field('Color', select('tone', tones, values.tone), { name: 'tone' }), state: () => field('State', select('state', states, values.state), { name: 'state' }), variant: () => field('Style', select('variant', ['primary', 'secondary', 'ghost', 'inverse', 'danger'].map(name => [name, name]), values.variant), { name: 'variant' }),
    steps: () => slider('steps', 'Steps done', 0, 4), height: () => slider('height', 'Height', 36, 240, 4), percent: () => slider('percent', 'Percent', 0, 100), link: () => toggle('link', 'Has a link', '', values.link), high: () => toggle('high', 'High priority', '', values.high) };
  const draw = () => {
    const [, , , render, source] = parts[values.part];
    const settings = sample(values);
    stage.innerHTML = `<div style="--lab-width:${values.width}px">${render(settings, base)}</div>`;
    code.textContent = source(settings);
  };
  const build = () => {
    controls.innerHTML = `${field('Component', select('part', Object.entries(parts).map(([key, [label]]) => [key, label]), values.part), { name: 'part' })}${field('Text', input('title', { value: values.title, attrs: `maxlength="120" placeholder="${safe(sample(values).title || 'Settle the homepage layout')}"` }), { name: 'title' })}${parts[values.part][2].map(name => choice[name]()).join('')}${slider('width', 'Width', 120, 720, 4)}${button('Try long text', { size: 'sm', attrs: 'data-long' })}`;
  };
  build();
  draw();
  controls.addEventListener('input', ({ target }) => {
    values[target.name] = target.type === 'checkbox' ? target.checked : target.type === 'range' ? Number(target.value) : target.value;
    if (target.name === 'part') { values.width = parts[values.part][1]; values.title = ''; build(); controls.querySelector('[name="part"]').focus(); }
    if (target.type === 'range') { const label = target.closest('.field').querySelector('label'); label.textContent = label.textContent.replace(/\d+$/, target.value); }
    draw();
  });
  controls.addEventListener('click', event => { if (event.target.closest('[data-long]')) { values.title = longTitle; build(); draw(); } });
  // Links and buttons in the lab are for looking at.
  for (const area of [stage, document.querySelector('#lab-wall')]) area.addEventListener('click', event => event.preventDefault());
}

// Every card next to the others, so a change to one shows up against the rest.
export function labWall(db, base) {
  const task = id => db.tasks.find(item => item.id === id);
  const event = (id, height) => taskCard(db, task(id), 'event', fit(height));
  return [
    [projectCard(db, db.projects[0], { base, href: () => '#lab' }), taskCard(db, task('case'), 'queue'), event('proof', 160)],
    [planCard(db, task('wire')), taskCard(db, task('feedback'), 'queue'), taskCard(db, task('solder'), 'board')],
    [projectCard(db, db.projects[2], { base, href: () => '#lab' }), taskCard(db, task('contrast'), 'queue'), event('second', 120), card({ title: 'Focus time', surface: 'panel', size: 'sm', glyph: 'focus', caption: 'A plain panel card' })],
  ].map(column => `<div>${column.join('')}</div>`).join('');
}
