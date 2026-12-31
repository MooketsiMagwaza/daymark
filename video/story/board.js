// The sets: a group chat, and the board. The board follows a reference the owner chose: a white week, black panels of numbers under it,
// a black column of tasks in full colour, and a yellow dock. It is drawn for this film; the app's own board is close to it but not the same.
import { FILLED, T, beat } from './time.js';

export const CARD = 172, LEFT = 84, STEP = 182, TOP = 262, HOUR = 118;
export const COLOUR = { rain: '#ffe173', ink: '#7be8ff', fold: '#84f7a4', title: '#ff86b6', vote: '#ffc36b', scan: '#ff86b6', proof: '#84f7a4', print: '#ffe173', knob: '#ffc36b', grid: '#7fc2ff', wire: '#b684ff', images: '#ff9682', case: '#7be8ff', feedback: '#ff86b6', second: '#0acf83', solder: '#b47aff', firmware: '#1abcfe' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const over = (f, a, b) => { const x = clamp((f - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
const boing = (x, swing = 9, calm = 5) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(swing * x);
const icon = (d, size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const I = { arrow: 'M7 17 17 7M8 7h9v9', down: 'm6 9 6 6 6-6', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5 12 4 4', share: 'M4 12v7h16v-7M12 3v12M8 7l4-4 4 4', video: 'M3 6h12v12H3zM15 10l6-3v10l-6-3', file: 'M6 3h8l4 4v14H6zM14 3v4h4', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2', sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M8 15v4', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', box: 'M4 5h16v4H4zM5 9v11h14V9M10 13h4', pie: 'M12 3v9h9A9 9 0 1 1 12 3', bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', folder: 'M3 6h6l2 2h10v11H3z', hex: 'M12 3l8 4.500v9L12 21l-8-4.500v-9z', plus: 'M12 5v14M5 12h14', pen: 'M4 20l4-1L20 7l-3-3L5 16z', link: 'M9 15l6-6M10 6l2-2a4 4 0 0 1 6 6l-2 2M14 18l-2 2a4 4 0 0 1-6-6l2-2', out: 'M10 4H5v16h5M14 8l5 4-5 4M19 12H9', send: 'M12 19V5M6 11l6-6 6 6' };
const face = (who, tone) => `<span class="avatar ${tone}" data-size="sm" data-person="${who}"></span>`;
const AM = face('AM', 'yellow'), JL = face('JL', 'sky'), SK = face('SK', 'peach'), NV = face('NV', 'mint');
const dots = '<i class="k-dots"></i>';
const box = (words, on) => `<li class="${on ? 'on' : ''}"><i></i>${words}</li>`;
const swirl = `<svg class="k-art" viewBox="0 0 172 120" preserveAspectRatio="xMidYMid slice"><rect width="172" height="120" fill="#a06bff"/><path d="M0 0h70L40 62 0 78z" fill="#5a35b8"/><path d="M96 8a46 46 0 1 0 0 92z" fill="#efe6ff"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${98 + i * 8} 6v96" stroke="#3b1f86" stroke-width="${5.4 - i * .5}"/>`).join('')}</svg>`;

/** What is on each card of the week, and on each note the five bring. */
export const FACES = {
  rain: `<svg class="n-art" viewBox="0 0 148 128"><path d="M22 74l10-26M46 86l12-32M74 72l9-24M98 88l13-34M124 74l8-22" stroke="#2f6bff" stroke-width="6" stroke-linecap="round"/></svg><h4>Rain on every page</h4>`,
  ink: `<div class="n-inks"><i style="background: #2f6bff"></i><i style="background: #ff5a4d"></i></div><h4>Two inks only</h4>`,
  fold: `<svg class="n-art" viewBox="0 0 148 124"><path d="M74 28v52M74 28 26 18v52l48 10 48-10V18z" fill="#fff" stroke="#16151a" stroke-width="4" stroke-linejoin="round"/></svg><h4>32 pages, folded</h4>`,
  title: `<b class="n-big">Aa</b><h4>Big, soft title</h4>`,
  vote: `<b class="n-big">❤️ 5</b><h4>The rain one wins</h4>`,
  scan: `<h4>Scan the sketchbook ${dots}</h4><small>9:30 – 11:15</small><p class="k-pair">Complete: <b>1/3</b></p><i class="k-bar"><u></u></i><ul>${box('Clean the glass', 1)}${box('14 spreads')}${box('Fix the greys')}</ul>`,
  proof: `<div class="k-photo"><i></i><i></i><i></i><span class="k-tag">${icon(I.file, 11)} Paper</span></div><h4>Check the paper</h4><small>11:30 – 12:45</small>`,
  print: `<div class="k-row"><span class="k-faces">${AM}${JL}</span><span class="k-round">${icon(I.video, 13)}</span></div><h4>Call the print shop</h4><small>9:30 – 10:30</small><p class="k-more"><span class="u-pill">● Next</span> 100 copies, uncoated</p>`,
  knob: `<div class="k-row"><span class="k-faces">${NV}</span><span class="k-round">${icon(I.clock, 13)}</span></div><h4>Clean the old dial</h4><small>9:10 – 10:20</small>`,
  grid: `<h4>Page grid ${dots}</h4><small>11:00 – 12:40</small><span class="k-chip">${icon(I.file, 12)} zine-proof.pdf</span><p class="k-pair">${SK}Sofia Karam</p><p class="k-note">Twelve columns, and wide margins for the notes.</p>`,
  wire: `${swirl}<div class="k-over"><h4>Homepage layout ${dots}</h4><small>10:15 – 12:45</small><p class="k-pair">Members <b>4</b></p><span class="k-faces">${AM}${SK}${JL}${NV}</span></div>`,
  images: `<h4>Resize the images</h4><small>9:05 – 10:20</small><p class="k-pair">Complete: <b>2/2</b></p><i class="k-bar"><u style="width: 100%"></u></i><span class="k-faces">${AM}</span>`,
  case: `<h4>Case study ${dots}</h4><small>12:00 – 13:30</small><span class="k-chip">${icon(I.file, 12)} visitors.csv</span><span class="k-faces">${AM}${SK}</span>`,
};

const urgent = [
  { id: 'u1', tone: '#ff9682', time: '9:30 – 11:30', name: 'Homepage layout', body: `<div class="u-line"><span>Members:</span><span class="k-faces">${AM}${SK}${NV}</span></div><div class="u-line"><span class="u-pill">● In progress</span><i class="k-bar u-bar"><u></u></i><b class="u-now">40%</b></div>`, tall: 168 },
  { id: 'u2', tone: '#b684ff', time: '14:30 – 16:00', name: 'Show Sam the draft', body: `<p>Ten minutes, both wireframes. We pick one before we leave.</p><span class="u-meet">${icon(I.video, 13)} Meeting room <b>zine-draft</b></span><div class="u-line"><span class="k-faces">${AM}${JL}${SK}</span><span class="u-join">Join meeting</span></div>`, tall: 212 },
  { id: 'u3', tone: '#7be8ff', time: '17:00 – 18:00', name: 'Choose the cover', body: `<div class="u-line"><span class="u-dials"><i></i><i></i><i></i></span><span>People <b>3</b> &nbsp; Votes <b class="u-votes">7</b></span></div>`, tall: 142 },
  { id: 'u4', tone: '#84f7a4', time: '18:20 – 19:00', name: 'Plan the launch', body: `<div class="u-line"><span>Members:</span><span class="k-faces">${SK}${JL}</span></div>`, tall: 126 },
];
const HOLE = 162;
let y = 212; for (const one of urgent) { one.top = y; y += one.tall + 12; }

const gauge = Array.from({ length: 36 }, (_, i) => { const a = Math.PI + i / 35 * Math.PI, [c, s] = [Math.cos(a), Math.sin(a)]; return `<path d="M${140 + c * 106} ${132 + s * 106}L${140 + c * 120} ${132 + s * 120}" stroke-width="7"/>`; }).join('');
export const board = () => `<div id="frame"></div>
<section id="week"><header><h2>October, <em>2026</em> ${icon(I.down, 20)}</h2><span class="w-seg"><b>Card</b><i>Block</i><i>Table</i></span><span class="w-out">1 week ${icon(I.down, 13)}</span><span class="w-share">${icon(I.link, 14)} Share</span></header>
<div class="w-find">${icon(I.search, 15)}<b>Search</b> tasks, pages, people…<span class="w-ago">${icon(I.pen, 14)} 2 minutes ago</span>${AM}<b>Alex</b></div>
<i class="w-today"></i>${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, i) => `<div class="w-day ${i === 2 ? 'on' : ''}" style="left: ${LEFT + i * STEP}px"><b>${12 + i}</b> / ${day}</div>`).join('')}
${Array.from({ length: 5 }, (_, i) => `<span class="w-hour ${i === 2 ? 'on' : ''}" style="top: ${TOP + i * HOUR}px">${9 + i}:00</span><hr style="top: ${TOP + i * HOUR}px">`).join('')}
<i class="w-now"></i>${Object.entries(FILLED).map(([id, [day, hour, tall]]) => `<div class="there" style="left: ${LEFT + (day + .5) * STEP - CARD / 2}px; top: ${TOP + (hour - 9) * HOUR}px; height: ${tall}px"><article class="event kard k-${id}" style="background: ${COLOUR[id]}">${FACES[id]}</article></div>`).join('')}<div id="gone" style="left: ${LEFT + 4 * STEP + 5}px"><span>Archived</span></div></section>
<div id="tools">${icon(I.sliders, 18)}<b>Timeline</b><span class="t-c">Color: ${['#ffe173', '#7fc2ff', '#b684ff', '#ff86b6', '#84f7a4'].map(c => `<i style="background: ${c}"></i>`).join('')}</span><span class="t-set"><i class="on">${icon(I.pen, 14)}</i><i>${icon(I.file, 14)}</i><i>${icon(I.link, 14)}</i></span><span>${icon(I.image, 16)} Add image</span><span class="t-end">${icon(I.box, 16)} Archived <b class="t-n">4</b></span></div>
<section class="stat" style="left: 0"><h3>Task statistics</h3><svg viewBox="0 0 280 150" fill="none" id="gauge">${gauge}</svg><span class="s-good">Great week</span><div class="s-two"><span><b id="s-done">45</b>%<small>Done</small></span><span><b id="s-left">55</b>%<small>To do</small></span></div></section>
<section class="stat" style="left: 338px"><h3>Task type</h3><div class="s-ball a"><b>72</b>%</div><div class="s-ball b"><b>18</b>%</div><div class="s-ball c"><b>10</b>%</div><div class="s-three"><span><b id="s-n1">29</b>Design</span><span><b>12</b>Focus</span><span><b>7</b>Calls</span></div></section>
<section class="stat" style="left: 676px"><h3>Your activity</h3><small class="s-sub">This month: <b>39 tasks</b></small><div class="s-bars">${[[42, 58], [30, 22], [74, 92], [48, 40]].map(([a, b], i) => `<span class="${i === 2 ? 'on' : ''}"><i data-h="${a}"></i><i data-h="${b}"></i><em>${i + 1}w</em></span>`).join('')}</div><span class="s-tip">Finished<b>+23%</b></span></section>
<section id="list"><div class="l-top"><span>Task type</span><b>● Today, 14 Oct</b></div><div class="l-chips"><i style="color: #ffb27a">Design</i><i style="color: #7be8ff">Printing</i><i style="color: #ff9ad0">Photos</i><i>+</i></div><h2>Urgent tasks (<b id="l-count">4</b>)</h2>${urgent.map(one => `<article class="urgent" id="${one.id}" style="top: ${one.top}px; height: ${one.tall}px; background: ${one.tone}"><small>${icon(I.clock, 12)} ${one.time}</small><h4>${one.name}</h4><span class="u-go">${icon(I.arrow, 18)}</span>${one.body}</article>`).join('')}</section>
<aside id="dock">${AM}<span class="d-plus">${icon(I.plus, 20)}</span><nav>${[I.pie, I.bell, I.calendar, I.folder, I.hex].map((d, i) => `<span class="${i === 2 ? 'on' : ''}">${icon(d, 20)}</span>`).join('')}</nav><span class="d-set">${icon(I.pen, 17)}${icon(I.image, 17)}${icon(I.link, 17)}</span>${icon(I.out, 20)}</aside>`;

export const TYPED = 'Let’s make a zine';
export const CHAT = { w: 372, h: 474, from: [-22, 197], send: [152, 197], at: [74, 26], bw: 190, bh: 50 };
export const chat = () => `<header><span class="k-faces">${JL}${SK}${AM}</span><div><b>Studio North</b><small>3 online</small></div>${icon(I.video, 20)}</header>
<div class="c-day">Today, 9:10</div>
<div class="c-said" style="top: 104px">${JL}<p>What are we making this spring?</p></div>
<div class="c-said" style="top: 158px">${SK}<p>Something we can print</p></div>
<div id="likes"><span>❤️</span><span>🔥</span><b>2</b></div>
<div class="c-type"><span id="typed">${[...TYPED].map(letter => `<b>${letter === ' ' ? '&nbsp;' : letter}</b>`).join('')}<i></i></span><span id="hint">Message</span><span class="c-send">${icon(I.send, 18)}</span></div>`;

const $ = id => document.getElementById(id);
const steps = f => [T.drops.scan, T.drops.proof, T.drops.print].map(at => boing((f - at) / 60 * 1.3, 8, 5)).reduce((a, b) => a + b, 0);
/** How the room for the carried card opens in the column, and closes again. */
const room = f => over(f, T.stops[0] - 24, T.stops[0] - 4) * (1 - over(f, T.lifts[1] + 2, T.lifts[1] + 24));
/** For its own scene the column stands alone: the week steps aside, and its cards with it. */
export const alone = f => f > T.stops[1] ? 1 : over(f, T.lifts[0] + 6, T.stops[0] - 22);
export function moveBoard(f) {
  const solo = alone(f), wide = over(f, T.lifts[0] - 8, T.lifts[0] + 24);
  const shut = over(solo, 0, .55) * 1012; $('frame').style.left = `${shut - 12}px`; $('frame').style.width = `${1024 + wide * 450 - shut}px`;
  for (const part of [$('week'), $('tools'), ...document.querySelectorAll('.stat')]) { part.style.transform = `translateX(${solo * -900}px)`; part.style.opacity = 1 - over(solo, .4, .95); }
  $('list').style.transform = `translateX(${(1 - wide) * 120}px)`; $('list').style.opacity = clamp(wide * 2.4 - 1.4);
  $('dock').style.transform = `translateX(${(1 - wide) * 160}px)`; $('dock').style.opacity = clamp(wide * 2.4 - 1.4);
  const n = steps(f), done = 45 + n * 10; // a step for each thing that lands
  [...$('gauge').children].forEach((tick, i) => { tick.style.stroke = i / 35 * 100 <= done ? '#84f7a4' : '#3a3a3e'; });
  $('s-done').textContent = Math.round(done); $('s-left').textContent = 100 - Math.round(done); $('s-n1').textContent = 29 + Math.round(clamp(n, 0, 3));
  document.querySelectorAll('.s-bars i').forEach(bar => { bar.style.height = `${bar.dataset.h * (.45 + n * .183)}px`; });
  document.querySelectorAll('.s-ball').forEach((ball, i) => { ball.style.transform = `scale(${.8 + n * .067 + Math.sin(f / 40 + i * 2) * .015})`; });
  $('gone').style.transform = `scale(${boing((f - T.drops.print - 8) / 60 * 1.6, 9, 6)})`;
  document.querySelectorAll('.t-n').forEach(el => { el.textContent = f > T.drops.print + 8 ? 5 : 4; });
  // The column: four cards fall in, one on each half beat, then make room for a fifth.
  const open = room(f), at = T.stops[0];
  urgent.forEach((one, i) => { const k = boing((f - T.lifts[0] - 8 - i * 9) / 60 * 1.5, 8, 5.5); $(one.id).style.transform = `translateY(${(1 - k) * 260 + (i ? open * HOLE : 0)}px) rotate(${(1 - k) * 5}deg)`; $(one.id).style.opacity = clamp(k * 3); });
  $('l-count').textContent = f >= at && f < T.lifts[1] + 60 ? 5 : 4;
  const part = 40 + 27 * over(f, at + 10, at + 50); $('u1').querySelector('u').style.width = `${part}%`; $('u1').querySelector('.u-now').textContent = `${Math.round(part)}%`;
  const press = Math.sin(clamp((f - beat(9.75)) / 18) * Math.PI); $('u2').querySelector('.u-join').style.cssText = `transform: scale(${1 - press * .12}); ${f > beat(9.75) + 8 ? 'background: #16151a; color: #fff' : ''}`; if (f > beat(9.75) + 8) $('u2').querySelector('.u-join').textContent = 'Joined'; else $('u2').querySelector('.u-join').textContent = 'Join meeting';
  $('u3').querySelectorAll('.u-dials i').forEach((dial, i) => dial.classList.toggle('on', f > beat(9.5 + i * .25))); $('u3').querySelector('.u-votes').textContent = 7 + Math.round(over(f, at + 20, at + 110) * 5);
}
/** The chat: it is typed, sent, and liked. */
export function moveChat(f) {
  const typed = [...$('typed').querySelectorAll('b')], many = Math.floor((f - T.type) / T.each) + 1, sent = f >= T.send;
  typed.forEach((letter, i) => { const k = (f - T.type - i * T.each) / 60; letter.style.display = i < many && !sent ? '' : 'none'; const h = 1 - boing(k * 2.2, 11, 6); letter.style.transform = `translateY(${-h * 5}px) scale(${1 + h * .4})`; });
  $('typed').lastChild.style.opacity = !sent && many < typed.length + 1 || Math.floor(f / 18) % 2 ? 1 : 0;
  $('hint').style.display = sent || f < T.type ? '' : 'none';
  document.querySelector('.c-send').style.transform = `scale(${1 - .18 * Math.sin(clamp((f - T.send + 5) / 12) * Math.PI)})`;
  [...$('likes').children].forEach((like, i) => { like.style.transform = `scale(${boing((f - T.send - 16 - i * 11) / 60 * 1.8, 11, 6)})`; });
  $('likes').style.transform = `scale(${over(f, T.send + 13, T.send + 19) * (1 - over(f, T.grab, T.grab + 8))})`;
}
