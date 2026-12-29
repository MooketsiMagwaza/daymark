// Second round of looks. Every task keeps one name on every screen, so the browser can carry it from one place to the next.
const $ = query => document.querySelector(query);
const I = (name, size = 20) => `<svg class="ic" style="width:${size}px;height:${size}px" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
const PEOPLE = { a: ['Alex', '0 0'], j: ['Jun', '100% 0'], s: ['Sofia', '0 100%'], n: ['Nico', '100% 100%'] };
const DAYS = [['Monday', 28], ['Tuesday', 29], ['Wednesday', 30], ['Thursday', 31], ['Friday', 1]];
const TODAY = 1, NOW = 11.3, FROM = 9, TO = 17;
const GLYPH = { call: 'video', design: 'design', focus: 'focus', task: 'task', review: 'eye' };
const KIND = { call: 'Call', design: 'Design', focus: 'Focus', task: 'Task', review: 'Review' };
const TASKS = [
  { id: 'case', title: 'Write the case study', type: 'focus', day: 1, at: 10, long: 2, who: 'a', art: 'launch', note: 'Start with the problem, then the decision that mattered.', steps: [['Collect the pictures', 1], ['Write a rough draft', 0], ['Cut it in half', 0]] },
  { id: 'print', title: 'Call the print shop', type: 'call', day: 1, at: 13, long: 1, who: 'aj', art: 'design', note: 'Paper weight, smallest run, and a proof.', steps: [['Ask about paper', 0], ['Ask for a proof', 0]] },
  { id: 'proof', title: 'Proof the cover', type: 'review', day: 1, at: 15, long: 1.5, who: 's', art: 'design', note: 'Hold it next to the scans, in daylight.', steps: [['Check the colours', 0], ['Check the spine', 0]] },
  { id: 'kick', title: 'Weekly kickoff', type: 'call', day: 0, at: 9.5, long: 1, who: 'ajsn', done: 1, art: 'launch', note: 'What is stuck, and who can help.' },
  { id: 'home', title: 'Settle the homepage', type: 'design', day: 0, at: 11.5, long: 2, who: 'as', done: 1, art: 'launch', note: 'Pick one of three wireframes.' },
  { id: 'scan', title: 'Scan the sketchbook', type: 'task', day: 2, at: 9.5, long: 2, who: 'j', art: 'design', note: '600 dpi, one file per spread.', steps: [['Clean the glass', 1], ['Scan 14 spreads', 0]] },
  { id: 'ideas', title: 'Two cover ideas', type: 'design', day: 2, at: 13, long: 2.5, who: 's', art: 'design', note: 'One quiet, one loud.' },
  { id: 'sun', title: 'Test colours in sunlight', type: 'review', day: 3, at: 10, long: 1.5, who: 'sn', art: 'ops', note: 'At noon and at four.' },
  { id: 'second', title: 'Outline the second study', type: 'focus', day: 3, at: 13.5, long: 2, who: 'a', art: 'launch', note: 'Three headings are enough.' },
  { id: 'fold', title: 'Fold a paper dummy', type: 'task', day: 4, at: 9.5, long: 2, who: 'js', art: 'ops', note: 'Twenty-four pages, two staples.', steps: [['Print 6 sheets', 0], ['Fold', 0]] },
  { id: 'show', title: 'Show the draft', type: 'review', day: 4, at: 14, long: 1, who: 'an', art: 'launch', note: 'Ask what they remember a day later.' },
];
const S = { look: 'sky', view: 'today', id: '', from: 'today', light: 'day' };
const task = id => TASKS.find(t => t.id === id);
const on = day => TASKS.filter(t => t.day === day).sort((a, b) => a.at - b.at);
const now = on(TODAY), later = TASKS.filter(t => t.day > TODAY).sort((a, b) => a.day - b.day || a.at - b.at), past = on(0);
const clock = at => `${Math.floor(at)}:${String(Math.round(at % 1 * 60)).padStart(2, '0')}`;
const span = t => `${clock(t.at)} – ${clock(t.at + t.long)}`;
const faces = (who, size = 26) => `<span class="faces">${[...who].map(k => `<i class="face" style="--s:${size}px;background-position:${PEOPLE[k][1]}" title="${PEOPLE[k][0]}"></i>`).join('')}</span>`;
const art = t => `<img class="art" src="../public/assets/project-${t.art}.webp" alt="">`;
// A task, wherever it stands. The name is what lets it travel.
const T = (t, inner, { c = '', style = '' } = {}) => `<button type="button" class="t k-${t.type} ${c}" data-open="${t.id}" ${t.done ? 'data-done' : ''} style="view-transition-name:t-${t.id};${style}">${inner}</button>`;
const nav = (words = { today: 'Today', week: 'Calendar' }) => `<nav class="nav" style="view-transition-name:bar">${Object.entries(words).map(([k, w]) => `<button type="button" data-view="${k}" ${(S.view === 'task' ? S.from : S.view) === k ? 'aria-current="page"' : ''}><span>${w}</span></button>`).join('')}</nav>`;
const brand = `<span class="brand"><img src="../public/assets/mark.svg" width="30" height="30" alt="">daymark</span>`;
const header = (words, end = '') => `<header class="top">${brand}${nav(words)}<span class="end">${end || faces('ajs', 34)}</span></header>`;
const steps = t => t.steps ? `<ul class="steps">${t.steps.map(([w, d], i) => `<li><button type="button" data-step="${t.id}|${i}" aria-pressed="${Boolean(d)}"><i>${I('check', 14)}</i>${w}</button></li>`).join('')}</ul>` : '';
const page = t => `<section class="page"><article class="t open k-${t.type}" style="view-transition-name:t-${t.id}"><div class="words"><small>${KIND[t.type]} · ${DAYS[t.day][0]}, ${span(t)}</small><h1>${t.title}</h1><p>${t.note}</p>${steps(t)}<footer>${faces(t.who, 40)}<button type="button" class="back" data-view="${S.from}">${I('left', 18)}${S.from === 'week' ? 'Back to the week' : 'Back to today'}</button></footer></div>${art(t)}</article></section>`;
const hours = () => Array.from({ length: TO - FROM }, (_, i) => `<span>${FROM + i}:00</span>`).join('');

const LOOKS = {
  sky: { name: 'Sky', says: 'Your day floats in the open. Open the calendar and every card flies to its place.',
    today: () => `${header(undefined, `<button type="button" class="light" data-light aria-label="Change the light" title="Change the light">${I(S.light === 'night' ? 'spark' : 'focus', 18)}</button>${faces('ajs', 34)}`)}
      <div class="hello"><h1>Good morning, Alex</h1><p>Three things today. The first one is under way.</p></div>
      <div class="air">${now.map((t, i) => T(t, `<small>${I(GLYPH[t.type], 16)}${clock(t.at)}</small><b>${t.title}</b>${i ? '' : `<p>${t.note}</p>`}<footer>${faces(t.who, 30)}${i ? '' : `<span class="go">${I('check', 16)}${t.steps[1][0]}</span>`}</footer>${i ? '' : art(t)}`, { c: i ? 'side' : 'main' })).join('')}</div>
      <div class="meadow"><h2>Later this week</h2><div>${later.map(t => T(t, `<b>${t.title}</b><small>${DAYS[t.day][0].slice(0, 3)} ${clock(t.at)}</small>`, { c: 'tag' })).join('')}</div></div>`,
    week: () => `${header(undefined, `<button type="button" class="light" data-light aria-label="Change the light" title="Change the light">${I(S.light === 'night' ? 'spark' : 'focus', 18)}</button>${faces('ajs', 34)}`)}
      <section class="sheet"><div class="heads"><span></span>${DAYS.map(([n, d], i) => `<h2 ${i === TODAY ? 'data-today' : ''}><b>${d}</b>${n}</h2>`).join('')}</div><div class="grid"><div class="hrs">${hours()}</div>${DAYS.map((_, d) => `<div class="col" ${d === TODAY ? 'data-today' : ''}>${on(d).map(t => T(t, `<b>${t.title}</b><small>${span(t)}</small>${t.long >= 1.5 ? faces(t.who, 24) : ''}`, { c: 'ev', style: `--at:${t.at - FROM};--long:${t.long}` })).join('')}${d === TODAY ? `<i class="now" style="--at:${NOW - FROM}"></i>` : ''}</div>`).join('')}</div></section>` },
  night: { name: 'Night', says: 'A dark room with one light on. Tasks are a stack of cards, as in a wallet.',
    today: () => `${header()}<div class="room"><div class="date"><strong>29</strong><p>Tuesday<br>December</p></div><div class="stack">${now.map(t => T(t, `<b>${t.title}</b><small>${span(t)}</small><p>${t.note}</p>${faces(t.who, 34)}`)).join('')}</div>
      <aside><h2>Next</h2>${later.slice(0, 5).map(t => T(t, `<i></i><b>${t.title}</b><small>${DAYS[t.day][0].slice(0, 3)} ${clock(t.at)}</small>`, { c: 'line' })).join('')}</aside></div>`,
    week: () => `${header()}<div class="piles">${DAYS.map(([n, d], i) => `<section ${i === TODAY ? 'data-today' : ''}><h2><strong>${d}</strong>${n}</h2><div class="stack">${on(i).map(t => T(t, `<b>${t.title}</b><small>${span(t)}</small>${faces(t.who, 28)}`, { style: `--long:${t.long}` })).join('')}</div></section>`).join('')}</div>` },
  poster: { name: 'Poster', says: 'One loud colour, one enormous number. It looks like something pinned to a wall.',
    today: () => `${header({ today: 'Day', week: 'Week' })}<div class="big"><strong style="view-transition-name:n-1">29</strong>${art(now[0])}</div><div class="bill"><p>Tuesday.<br>Three things.</p><div>${now.map(t => T(t, `<small>${clock(t.at)}</small><b>${t.title}</b>${I('upRight', 26)}`, { c: 'line' })).join('')}</div></div>`,
    week: () => `${header({ today: 'Day', week: 'Week' })}<div class="cols">${DAYS.map(([n, d], i) => `<section class="c${i}" ${i === TODAY ? 'data-today' : ''}><strong style="view-transition-name:n-${i}">${d}</strong><h2>${n}</h2><div>${on(i).map(t => T(t, `<small>${clock(t.at)}</small><b>${t.title}</b>`, { c: 'line' })).join('')}</div></section>`).join('')}</div>` },
  ribbon: { name: 'Ribbon', says: 'Time runs from left to right. A long task is a wide block, so you see how full a day is.',
    today: () => `${header()}<div class="lead"><h1>Tuesday 29</h1><p><b>4.5 hours</b> planned, and lunch is free.</p></div><div class="track"><div class="ticks">${hours()}</div>${now.map(t => T(t, `<small>${span(t)}</small><b>${t.title}</b><p>${t.note}</p>${art(t)}${faces(t.who, 34)}`, { style: `--at:${t.at - FROM};--long:${t.long}` })).join('')}<i class="now" style="--at:${NOW - FROM}"><b>${clock(NOW)}</b></i></div>
      <div class="soon"><h2>Tomorrow</h2>${on(2).map(t => T(t, `<i>${I(GLYPH[t.type], 20)}</i><b>${t.title}</b><small>${span(t)}</small>${faces(t.who, 30)}`, { c: 'pill' })).join('')}</div>`,
    week: () => `${header()}<div class="rows"><div class="ticks"><span></span>${hours()}</div>${DAYS.map(([n, d], i) => `<section ${i === TODAY ? 'data-today' : ''}><h2><b>${d}</b>${n}</h2><div class="lane">${on(i).map(t => T(t, `<b>${t.title}</b><small>${span(t)}</small>`, { style: `--at:${t.at - FROM};--long:${t.long}` })).join('')}</div></section>`).join('')}</div>` },
};

const calm = matchMedia('(prefers-reduced-motion: reduce)');
function draw() {
  const look = LOOKS[S.look];
  document.body.className = `${S.look} v-${S.view} l-${S.light}`;
  $('#app').innerHTML = S.view === 'task' ? `${header(S.look === 'poster' ? { today: 'Day', week: 'Week' } : undefined)}${page(task(S.id))}` : look[S.view]();
  $('#lab').innerHTML = `<span class="picks">${Object.entries(LOOKS).map(([k, l], i) => `<button type="button" data-look="${k}" aria-pressed="${k === S.look}"><kbd>${i + 1}</kbd>${l.name}</button>`).join('')}</span><p>${look.says}</p><a href="index.html#sky-today">First six looks</a>`;
  history.replaceState(null, '', `#${S.look}-${S.view}${S.id && S.view === 'task' ? `-${S.id}` : ''}`);
}
// Cards leave one after another, in the order of the week.
$('#order').textContent = [...TASKS].sort((a, b) => a.day - b.day || a.at - b.at).map((t, i) => `::view-transition-group(t-${t.id}){animation-delay:${i * 22}ms;z-index:${20 + i};border-radius:22px;overflow:clip}`).join('');
function go(change, { fade = false } = {}) {
  if (!document.startViewTransition || calm.matches) { change(); draw(); return; }
  document.documentElement.dataset.fade = fade ? 'on' : '';
  const turn = document.startViewTransition(() => { change(); draw(); });
  turn.ready.catch(() => {});
}
document.addEventListener('click', event => {
  const it = event.target.closest('button');
  if (!it) return;
  const { view, open, look, step, light } = it.dataset;
  if (look) go(() => { S.look = look; if (S.view === 'task') S.view = S.from; }, { fade: true });
  else if (view) go(() => { S.view = view; S.from = view; });
  else if (open) go(() => { if (S.view !== 'task') S.from = S.view; S.view = 'task'; S.id = open; });
  else if (light !== undefined) go(() => { S.light = { day: 'dusk', dusk: 'night', night: 'day' }[S.light]; }, { fade: true });
  else if (step) { const [id, i] = step.split('|'); const s = task(id).steps[i]; s[1] = s[1] ? 0 : 1; it.setAttribute('aria-pressed', Boolean(s[1])); }
});
addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const look = Object.keys(LOOKS)[Number(event.key) - 1];
  if (look) go(() => { S.look = look; if (S.view === 'task') S.view = S.from; }, { fade: true });
  if (event.key === 'Escape' && S.view === 'task') go(() => { S.view = S.from; });
  if (event.key === 'ArrowRight' && S.view === 'today') go(() => { S.view = S.from = 'week'; });
  if (event.key === 'ArrowLeft' && S.view === 'week') go(() => { S.view = S.from = 'today'; });
  if (event.key === 'h') document.body.toggleAttribute('data-clean');
});
function read() { const [look, view, id] = location.hash.slice(1).split('-'); if (LOOKS[look]) S.look = look; if (['today', 'week'].includes(view)) S.view = view; if (view === 'task' && task(id)) Object.assign(S, { view, id }); draw(); }
addEventListener('hashchange', read);
read();
