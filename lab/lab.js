// The design lab: the same week of work in several complete looks. Nothing here is saved except your choices.
const $ = (query, root = document) => root.querySelector(query);
const $$ = (query, root = document) => [...root.querySelectorAll(query)];
const esc = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const I = (name, size = 20) => `<svg class="ic" style="width:${size}px;height:${size}px" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

/* ---------- One week, shared by every look ---------- */

const PEOPLE = { a: ['Alex', '0 0'], j: ['Jun', '100% 0'], s: ['Sofia', '0 100%'], n: ['Nico', '100% 100%'] };
const DAYS = [['Mon', 28], ['Tue', 29], ['Wed', 30], ['Thu', 31], ['Fri', 1]];
const TODAY = 1;
const NOW = 11.3;
const TYPES = { call: ['Call', 'video'], design: ['Design', 'design'], focus: ['Focus', 'focus'], task: ['Task', 'task'], review: ['Review', 'eye'] };
const fresh = () => ({
  tasks: [
    { id: 'kick', title: 'Weekly kickoff', type: 'call', day: 0, at: 9.5, long: 1, who: 'ajsn', done: true, note: 'What is stuck, and who can help.' },
    { id: 'home', title: 'Settle the homepage', type: 'design', day: 0, at: 11.5, long: 2, who: 'as', done: true, note: 'Pick one of three wireframes.' },
    { id: 'case', title: 'Write the case study', type: 'focus', day: 1, at: 10, long: 2, who: 'a', note: 'Start with the problem, then the decision that mattered.', steps: [['Collect the pictures', true], ['Write a rough draft', false], ['Cut it in half', false]] },
    { id: 'print', title: 'Call the print shop', type: 'call', day: 1, at: 13, long: 1, who: 'aj', note: 'Paper weight, smallest run, and a proof.' },
    { id: 'proof', title: 'Proof the cover', type: 'review', day: 1, at: 15, long: 1.5, who: 's', note: 'Hold it next to the scans, in daylight.', file: 'cover-v3.pdf' },
    { id: 'scan', title: 'Scan the sketchbook', type: 'task', day: 2, at: 9.5, long: 2, who: 'j', note: '600 dpi, one file per spread.', steps: [['Clean the glass', true], ['Scan 14 spreads', false]] },
    { id: 'ideas', title: 'Two cover ideas', type: 'design', day: 2, at: 13, long: 2.5, who: 's', note: 'One quiet, one loud.' },
    { id: 'sun', title: 'Test colours in sunlight', type: 'design', day: 3, at: 10, long: 1.5, who: 'sn', note: 'At noon and at four.' },
    { id: 'second', title: 'Outline the second study', type: 'focus', day: 3, at: 13.5, long: 2, who: 'a', note: 'Three headings are enough.' },
    { id: 'fold', title: 'Fold a paper dummy', type: 'task', day: 4, at: 9.5, long: 2, who: 'js', note: 'Twenty-four pages, two staples.', steps: [['Print 6 sheets', false], ['Fold', false]] },
    { id: 'show', title: 'Show the draft', type: 'review', day: 4, at: 14, long: 1, who: 'an', note: 'Ask what they remember a day later.', file: 'draft-2.pdf' },
  ],
  board: [
    { id: 'b1', kind: 'note', text: 'What the zine is for', x: 4, y: 8 }, { id: 'b2', kind: 'file', text: 'spring-scans/', x: 6, y: 62 },
    { id: 'b3', kind: 'task', ref: 'scan', x: 34, y: 38 }, { id: 'b4', kind: 'task', ref: 'ideas', x: 38, y: 72 },
    { id: 'b5', kind: 'task', ref: 'proof', x: 67, y: 12 }, { id: 'b6', kind: 'task', ref: 'print', x: 70, y: 56 },
  ],
  filter: '', page: 'why', mode: 'Cards', mine: false, day: TODAY,
});
const LINES = [['b1', 'b3'], ['b2', 'b3'], ['b3', 'b5'], ['b4', 'b5'], ['b5', 'b6'], ['b2', 'b4']];
const PAGES = [['why', 'What the zine is for', '2 min ago', 'a'], ['paper', 'Paper and printing', '1 hour ago', 'j'], ['study', 'Case study draft', 'Yesterday', 'a'], ['colour', 'Colours that survive', 'Sunday', 's']];
const NEWS = [['s', 'Sofia moved Proof the cover', '15:00 today', '4 min'], ['j', 'Jun linked spring-scans', 'to What the zine is for', '1 h'], ['n', 'Nico commented on the board', '“The loud one.”', '3 h']];
const GRAPH = {
  nodes: [['Zine', 200, 128, 15, 'hub'], ['What the zine is for', 118, 74, 8, 'note'], ['Paper and printing', 292, 74, 8, 'note'], ['Case study draft', 96, 186, 8, 'note'], ['Colours that survive', 306, 184, 8, 'note'], ['Scan the sketchbook', 200, 44, 6, 'task'], ['Call the print shop', 366, 116, 6, 'task'], ['Two cover ideas', 210, 216, 6, 'task'], ['Write the case study', 34, 144, 6, 'task'], ['cover-v3.pdf', 356, 226, 5, 'file'], ['spring-scans', 62, 32, 5, 'file'], ['#print', 344, 30, 4, 'tag'], ['#writing', 40, 224, 4, 'tag']],
  edges: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 7], [1, 5], [1, 10], [2, 6], [2, 11], [3, 8], [3, 12], [4, 9], [4, 7], [5, 10], [1, 3], [2, 4], [6, 11]],
};

let S = fresh();
let view = 'screen';
let look = '';
let screen = '';
let kind = 'next';
let undo = null;

/* ---------- Facts and helpers the looks draw with ---------- */

const task = id => S.tasks.find(item => item.id === id);
const clock = at => `${Math.floor(at)}:${String(Math.round(at % 1 * 60)).padStart(2, '0')}`;
const span = t => `${clock(t.at)} – ${clock(t.at + t.long)}`;
const inOrder = (a, b) => a.day - b.day || a.at - b.at;
function facts() {
  const open = S.tasks.filter(t => !t.done).sort(inOrder);
  const next = open.find(t => t.day >= TODAY) || open[0];
  const hours = S.tasks.reduce((sum, t) => sum + t.long, 0);
  const mix = Object.keys(TYPES).map(type => ({ type, label: TYPES[type][0], sum: S.tasks.filter(t => t.type === type).reduce((sum, t) => sum + t.long, 0) })).sort((a, b) => b.sum - a.sum);
  return { open, next, rest: open.filter(t => t !== next), today: S.tasks.filter(t => t.day === TODAY).sort(inOrder), done: S.tasks.length - open.length, all: S.tasks.length, percent: Math.round((S.tasks.length - open.length) * 100 / S.tasks.length), hours, mix, byDay: DAYS.map((_, day) => S.tasks.filter(t => t.day === day).reduce((sum, t) => sum + t.long, 0)) };
}
const act = (what, inner, { v = '', c = '', on, label } = {}) => `<button type="button" data-do="${what}" data-v="${esc(v)}" class="${c}" ${on === undefined ? '' : `aria-pressed="${Boolean(on)}"`} ${label ? `aria-label="${esc(label)}" title="${esc(label)}"` : ''}>${inner}</button>`;
const face = (key, size = 28) => `<span class="face" style="--s:${size}px;background-position:${PEOPLE[key][1]}" title="${PEOPLE[key][0]}"></span>`;
const faces = (who, size) => `<span class="faces">${[...who].map(key => face(key, size)).join('')}</span>`;
const tick = (t, inner, c = 'tick') => act('done', inner || I('check', 18), { v: t.id, c, label: `${t.done ? 'Reopen' : 'Finish'}: ${t.title}` });
const steps = t => t.steps ? `<ul class="steps">${t.steps.map(([text, done], index) => `<li>${act('step', `<i>${done ? I('check', 12) : ''}</i>${esc(text)}`, { v: `${t.id}|${index}`, on: done })}</li>`).join('')}</ul>` : '';
// The menu lists a look's own screens. Every look decides what belongs together on one screen.
const menu = (id, c, { icons = true, words = true } = {}) => `<nav class="${c}" aria-label="Menu">${Object.entries(LOOKS[id].screens).map(([key, [name, glyph]]) => act('go', `${icons ? I(glyph) : ''}${words ? `<span>${name}</span>` : ''}`, { v: key, on: key === screenOf(id), label: words ? undefined : name })).join('')}</nav>`;
const filters = c => `<div class="${c}" role="group" aria-label="Kinds of work">${Object.entries(TYPES).map(([type, [name]]) => act('filter', `<i class="t-${type}"></i>${name}`, { v: type, on: S.filter === type })).join('')}</div>`;

// A week with cards you can drag. `body(task)` draws what is inside a card.
function week(body, { from = 9, to = 17, head = ([name, date]) => `<b>${date}</b> ${name}` } = {}) {
  return `<div class="week" style="--from:${from};--hours:${to - from}" data-from="${from}" data-to="${to}"><div class="days" role="group" aria-label="Day">${DAYS.map(([name, date], index) => act('day', `<small>${name}</small><b>${date}</b>`, { v: index, on: S.day === index })).join('')}</div><div class="week-head"><span></span>${DAYS.map((day, index) => `<div ${index === TODAY ? 'data-today' : ''}>${head(day, index)}</div>`).join('')}</div>
    <div class="week-body"><div class="hours">${Array.from({ length: to - from }, (_, index) => `<span>${from + index}:00</span>`).join('')}</div>
    ${DAYS.map((_, day) => `<div class="col" data-day="${day}" ${day === S.day ? 'data-show' : ''} ${day === TODAY ? 'data-today' : ''}>${S.tasks.filter(t => t.day === day).map(t => `<article class="ev t-${t.type}" data-ev="${t.id}" ${t.done ? 'data-done' : ''} ${(S.filter && S.filter !== t.type) || (S.mine && !t.who.includes('a')) ? 'data-dim' : ''} style="--at:${t.at};--long:${t.long}">${body(t)}</article>`).join('')}${day === TODAY ? `<i class="now" style="--at:${NOW}"><span>${clock(NOW)}</span></i>` : ''}</div>`).join('')}</div></div>`;
}

// A canvas with things you can move; the lines follow.
const wire = (a, b, style) => style === 'elbow' ? `M${a.x} ${a.y}H${(a.x + b.x) / 2}V${b.y}H${b.x}` : style === 'straight' ? `M${a.x} ${a.y}L${b.x} ${b.y}` : `M${a.x} ${a.y}C${(a.x + b.x) / 2} ${a.y} ${(a.x + b.x) / 2} ${b.y} ${b.x} ${b.y}`;
const middle = node => ({ x: node.x + 12, y: node.y + 13 });
function board(body, { lines = 'curve', extra = '' } = {}) {
  const at = id => middle(S.board.find(node => node.id === id));
  return `<div class="board" data-lines="${lines}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${LINES.map(([a, b]) => `<path data-a="${a}" data-b="${b}" d="${wire(at(a), at(b), lines)}"/>`).join('')}</svg>
    ${S.board.map(node => { const t = node.ref && task(node.ref); return `<article class="node ${t ? `t-${t.type}` : `n-${node.kind}`}" data-node="${node.id}" ${t?.done ? 'data-done' : ''} style="left:${node.x}%;top:${node.y}%">${body(t ? { ...node, text: t.title, label: `${DAYS[t.day][0]} ${clock(t.at)}`, glyph: TYPES[t.type][1], who: t.who } : { ...node, label: node.kind === 'note' ? 'Page' : 'Files', glyph: node.kind === 'note' ? 'doc' : 'folder', who: '' })}</article>`; }).join('')}
    ${extra}<span class="cur" data-who="j" style="--c:var(--cur1)">${I('cursor', 22)}<b>Jun</b></span><span class="cur" data-who="s" style="--c:var(--cur2)">${I('cursor', 22)}<b>Sofia</b></span></div>`;
}
const graph = () => `<svg class="graph" viewBox="0 0 400 256" role="img" aria-label="How pages, tasks, and files link to each other">${GRAPH.edges.map(([a, b]) => `<line data-a="${a}" data-b="${b}" x1="${GRAPH.nodes[a][1]}" y1="${GRAPH.nodes[a][2]}" x2="${GRAPH.nodes[b][1]}" y2="${GRAPH.nodes[b][2]}"/>`).join('')}${GRAPH.nodes.map(([name, x, y, r, type], index) => `<g data-n="${index}" class="g-${type}"><circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y + r + 10}" text-anchor="middle">${name}</text></g>`).join('')}</svg>`;

// A page: writing with [[links]], a live task inside it, and what links back.
const link = name => `<a class="wiki" data-do="link" data-v="${esc(name)}" href="#">${esc(name)}</a>`;
const TEXT = {
  why: ['scan', 'Before Friday', `Twenty-four pages from this year’s sketchbooks, for people who <b>draw but never finish one</b>. The paper matters more than the count, see ${link('Paper and printing')}.`, `The quiet cover is winning. ${link('Colours that survive')} has the tests.`],
  paper: ['fold', 'Try it first', `Uncoated, 120 g inside and 200 g for the cover. It should feel like <b>the sketchbook it came from</b>. The reason is in ${link('What the zine is for')}.`, 'Fifty copies is the smallest run that makes sense.'],
  study: ['case', 'What is left', `Start with the problem, then the one decision that mattered. The pictures come from ${link('What the zine is for')}.`, 'If a paragraph only describes the picture next to it, cut it.'],
  colour: ['scan', 'To compare', `Pinks fade first. The two inks that held at noon are <b>the blue and the deep green</b>. Prices are in ${link('Paper and printing')}.`, 'Look at them again at four, when the light is warm.'],
};
const pageBody = () => { const [id, title, first, last] = TEXT[S.page]; const t = task(id); return `<p>${first}</p><h4>${title}</h4>${steps(t)}<div class="embed t-${t.type}">${I(TYPES[t.type][1], 18)}<span><b>${esc(t.title)}</b><small>${DAYS[t.day][0]} ${span(t)}</small></span>${faces(t.who, 24)}</div><p>${last}</p>`; };
const backlinks = () => `<div class="back"><small>Linked from</small>${['Case study draft', 'Scan the sketchbook', 'spring-scans'].map(link).join('')}</div>`;
const pageList = c => `<ul class="${c}">${PAGES.map(([id, name, when, who]) => `<li>${act('page', `${I('doc', 18)}<span><b>${esc(name)}</b><small>${when}</small></span>${face(who, 24)}`, { v: id, on: S.page === id })}</li>`).join('')}</ul>`;
const pageTitle = () => PAGES.find(([id]) => id === S.page)[1];

/* ---------- The lab ---------- */

const LOOKS = {};
const addLook = (id, spec) => { LOOKS[id] = spec; };
const KINDS = [['menu', 'Menu'], ['next', 'Next thing'], ['calendar', 'Calendar'], ['canvas', 'Canvas'], ['page', 'Page'], ['graph', 'Graph'], ['coming', 'Coming up'], ['people', 'People'], ['numbers', 'Numbers']];
const part = (id, name, F) => `<section class="part p-${name}" data-part="${name}" aria-label="${KINDS.find(([key]) => key === name)[1]}">${LOOKS[id].parts[name](F)}</section>`;
const screenOf = id => LOOKS[id].screens[screen] ? screen : Object.keys(LOOKS[id].screens)[0];
const mix = () => { try { return JSON.parse(localStorage.getItem('daymark.lab') || '{}'); } catch { return {}; } };
const keep = value => { try { localStorage.setItem('daymark.lab', JSON.stringify(value)); } catch { /* the choices last until a reload */ } };
const names = value => [value.look && `Whole look: ${LOOKS[value.look].name}`, ...KINDS.filter(([key]) => value[key]).map(([key, name]) => `${name}: ${LOOKS[value[key]].name}`)].filter(Boolean);

function draw() {
  const F = facts();
  const chosen = mix();
  const out = $('#out');
  document.body.dataset.view = view;
  $('#views').innerHTML = [['screen', 'Screens'], ['parts', 'Parts'], ['mix', `My mix${names(chosen).length ? ` (${names(chosen).length})` : ''}`]].map(([key, name]) => act('view', name, { v: key, on: view === key })).join('');
  $('#looks').innerHTML = Object.entries(LOOKS).map(([key, spec]) => act('look', spec.name, { v: key, on: look === key })).join('');
  $('#looks').hidden = $('#size').hidden = view !== 'screen';
  $('#size').setAttribute('aria-checked', out.dataset.size === 'phone');
  if (view === 'screen') {
    const spec = LOOKS[look];
    const now = screenOf(look);
    const P = name => part(look, name, F);
    out.innerHTML = `<div class="frame"><div class="d d-${look} on-${now}">${P('menu')}<div class="view v-${now}">${spec.screens[now][2](P, F)}</div>${spec.over?.[now]?.() || ''}</div></div><footer class="about"><p><b>${spec.name}.</b> ${spec.from} ${spec.note}</p>${act('choose', chosen.look === look ? 'Chosen' : 'Choose this look', { v: look, c: 'solid', on: chosen.look === look })}</footer>`;
  } else if (view === 'parts') {
    out.innerHTML = `<div id="kinds" role="group" aria-label="Part">${KINDS.map(([key, name]) => act('kind', name, { v: key, on: key === kind })).join('')}</div>
      <div class="grid k-${kind}">${Object.entries(LOOKS).map(([id, spec]) => `<article><header><h2>${spec.name}</h2>${act('pick', chosen[kind] === id ? 'In my mix' : 'Pick this one', { v: id, c: 'pickit', on: chosen[kind] === id })}</header><div class="d d-${id} alone">${part(id, kind, F)}</div></article>`).join('')}</div>`;
  } else {
    const list = names(chosen);
    const parts = KINDS.filter(([key]) => chosen[key]);
    out.innerHTML = list.length ? `<div class="mixhead"><p>${list.map(esc).join(' · ')}</p>${act('copy', 'Copy my choices', { c: 'solid' })}${act('clear', 'Start again')}</div><div class="mixed">${parts.map(([key]) => `<div class="m-${key} d d-${chosen[key]} alone">${part(chosen[key], key, F)}</div>`).join('')}</div>`
      : `<div class="nomix"><h1>Nothing picked yet</h1><p>Choose a whole look under Screens, or pick single pieces under Parts. They come together here.</p>${act('view', 'See the parts', { v: 'parts', c: 'solid' })}</div>`;
  }
}
function say(text, back) {
  const box = $('#say');
  undo = back || null;
  box.innerHTML = `<span>${esc(text)}</span>${back ? act('undo', 'Undo') : ''}`;
  box.classList.add('on');
  clearTimeout(say.timer);
  say.timer = setTimeout(() => box.classList.remove('on'), 5000);
}
function change(text, edit) { const was = structuredClone(S); edit(); draw(); say(text, () => { S = was; draw(); }); }
const address = () => history.replaceState(null, '', view === 'screen' ? `#${look}-${screenOf(look)}` : view === 'parts' ? `#parts-${kind}` : '#mix');

const DO = {
  view(v) { view = v; address(); draw(); scrollTo(0, 0); },
  look(v) { look = v; address(); draw(); },
  kind(v) { kind = v; address(); draw(); },
  size() { const out = $('#out'); out.dataset.size = out.dataset.size === 'phone' ? '' : 'phone'; draw(); },
  reset() { S = fresh(); draw(); say('The sample week is back'); },
  undo() { undo?.(); undo = null; $('#say').classList.remove('on'); },
  choose(v) { keep({ ...mix(), look: v }); draw(); say(`${LOOKS[v].name} is the foundation`); },
  pick(v) { const now = mix(); if (now[kind] === v) delete now[kind]; else now[kind] = v; keep(now); draw(); },
  clear() { const was = mix(); keep({}); draw(); say('Choices cleared', () => { keep(was); draw(); }); },
  async copy() { const text = `Daymark design choices\n${names(mix()).join('\n')}`; try { await navigator.clipboard.writeText(text); say('Copied. Paste it into the chat'); } catch { say(text); } },
  done(v) { change(task(v).done ? 'Open again' : `Finished: ${task(v).title}`, () => { task(v).done = !task(v).done; }); },
  step(v) { const [id, index] = v.split('|'); S = structuredClone(S); const step = task(id).steps[index]; step[1] = !step[1]; draw(); },
  filter(v) { S.filter = S.filter === v ? '' : v; draw(); },
  mode(v) { S.mode = v; draw(); },
  mine(v) { S.mine = Boolean(v); draw(); },
  share() { say('In the real app this sends an invitation. Nothing leaves this page'); },
  page(v) { S.page = v; if (view === 'screen' && LOOKS[look].screens.page) screen = 'page'; address(); draw(); },
  link(v) { const page = PAGES.find(([, name]) => name === v); if (page) DO.page(page[0]); else say(v); },
  go(v) { screen = v; address(); draw(); },
  day(v) { S.day = Number(v); draw(); },
  add() { change('Added to Thursday', () => S.tasks.push({ id: `x${Date.now()}`, title: 'Something new', type: 'task', day: 3, at: 16, long: 1, who: 'a', note: 'Drag it to another day.' })); },
};
let dragged = false;
document.addEventListener('click', event => {
  const control = event.target.closest('[data-do]');
  if (!control) return;
  event.preventDefault();
  if (dragged) { dragged = false; return; }
  const key = [control.dataset.do, control.dataset.v].join();
  DO[control.dataset.do]?.(control.dataset.v);
  if (!document.activeElement || document.activeElement === document.body) $$('[data-do]').find(item => [item.dataset.do, item.dataset.v].join() === key)?.focus({ preventScroll: true });
});

// Dragging: a card in the week goes to another day and time; a thing on the canvas goes anywhere.
document.addEventListener('pointerdown', event => {
  dragged = false;
  if (event.button || event.pointerType === 'touch' || event.target.closest('.ev button, .node button')) return;
  const item = event.target.closest('.ev, .node');
  if (!item) return;
  event.preventDefault();
  const area = item.closest('.week-body, .board');
  const grip = { x: event.clientX - item.getBoundingClientRect().left, y: event.clientY - item.getBoundingClientRect().top };
  const from = { x: event.clientX, y: event.clientY };
  let to = null;
  const move = ({ clientX, clientY }) => {
    if (!to && Math.hypot(clientX - from.x, clientY - from.y) < 5) return;
    item.classList.add('held');
    if (item.dataset.node) {
      const box = area.getBoundingClientRect();
      to = { x: Math.min(86, Math.max(0, (clientX - grip.x - box.left) * 100 / box.width)), y: Math.min(86, Math.max(0, (clientY - grip.y - box.top) * 100 / box.height)) };
      item.style.left = `${to.x}%`; item.style.top = `${to.y}%`;
      const at = id => middle(id === item.dataset.node ? to : S.board.find(node => node.id === id));
      $$('path[data-a]', area).forEach(path => path.setAttribute('d', wire(at(path.dataset.a), at(path.dataset.b), area.dataset.lines)));
      return;
    }
    const { from: start, to: end } = item.closest('.week').dataset;
    const columns = $$('.col', area);
    const column = columns.find(col => clientX < col.getBoundingClientRect().right) || columns.at(-1);
    const box = column.getBoundingClientRect();
    const t = task(item.dataset.ev);
    to = { day: Number(column.dataset.day), at: Math.min(end - t.long, Math.max(Number(start), Number(start) + Math.round((clientY - grip.y - box.top) * 2 * (end - start) / box.height) / 2)) };
    column.append(item);
    item.style.setProperty('--at', to.at);
  };
  const up = () => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    if (!to) return;
    dragged = true; setTimeout(() => { dragged = false; });
    if (item.dataset.node) { S = structuredClone(S); Object.assign(S.board.find(node => node.id === item.dataset.node), to); item.classList.remove('held'); }
    else change(`${task(item.dataset.ev).title}: ${DAYS[to.day][0]} at ${clock(to.at)}`, () => Object.assign(task(item.dataset.ev), to));
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
// In the graph, pointing at something shows what it is linked to.
document.addEventListener('pointerover', event => {
  const svg = event.target.closest?.('.graph');
  $$('.graph').forEach(item => { if (item !== svg) item.removeAttribute('data-on'); });
  if (!svg) return;
  const node = event.target.closest('[data-n]')?.dataset.n;
  svg.toggleAttribute('data-on', node !== undefined);
  $$('line', svg).forEach(line => line.classList.toggle('lit', [line.dataset.a, line.dataset.b].includes(node)));
  $$('[data-n]', svg).forEach(item => item.classList.toggle('lit', item.dataset.n === node || GRAPH.edges.some(([a, b]) => (String(a) === node && String(b) === item.dataset.n) || (String(b) === node && String(a) === item.dataset.n))));
});
function open() {
  const [name, sub] = location.hash.slice(1).split('-');
  if (LOOKS[name]) { view = 'screen'; look = name; screen = sub || screen; } else if (name === 'parts') { view = 'parts'; if (KINDS.some(([key]) => key === sub)) kind = sub; } else if (name === 'mix') view = 'mix';
  look ||= Object.keys(LOOKS)[0];
  draw();
}
addEventListener('hashchange', open);
addEventListener('DOMContentLoaded', open);
