// The crew chose rain, two inks and a big soft title. The same print becomes the project thumbnail.
import { COLOUR, face, icon, I } from './board.js';
import { T, TICKS } from './time.js';

const blue = '#173ed7', red = '#ff493a', paper = '#fff5cd';
const flower = (x, y, size, angle) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
  ${Array.from({ length: 9 }, (_, i) => `<ellipse cy="-66" rx="33" ry="59" transform="rotate(${40 * i})"/>`).join('')}
  <circle r="50" fill="${paper}"/><g fill="${blue}"><ellipse cx="-13" cy="-10" rx="5" ry="12"/><ellipse cx="13" cy="-10" rx="5" ry="12"/></g>
  <path d="M-23 10Q0 40 23 10" stroke="${blue}" stroke-width="6" fill="none" stroke-linecap="round"/></g>`;
const rain = Array.from({ length: 7 }, (_, row) => Array.from({ length: 10 }, (_, col) =>
  `M${32 + col * 63 + row % 2 * 26} ${270 + row * 62}l-12 28`).join('')).join('');
const art = `<svg viewBox="0 0 624 816" xmlns="http://www.w3.org/2000/svg" fill="${blue}">
  <rect width="624" height="816" fill="${paper}"/>
  <g font-size="20" font-weight="800" letter-spacing="1">
    <text x="39" y="41">STUDIO NORTH</text><text x="585" y="41" text-anchor="end">ISSUE 01</text>
  </g>
  <path d="M38 57H586" stroke="${blue}" stroke-width="3"/>
  <text x="22" y="239" font-weight="900" font-size="226" letter-spacing="-21" textLength="554" lengthAdjust="spacingAndGlyphs">Rain</text>
  <path d="${rain}" stroke="${blue}" stroke-width="9" stroke-linecap="round"/>
  <path d="M0 606Q111 518 289 657Q510 511 624 546V816H0Z"/>
  <path d="M147 701Q172 604 111 505M349 687Q284 552 363 414M472 704Q479 647 543 571" fill="none" stroke="${blue}" stroke-width="19"/>
  <path d="M161 619Q73 617 39 540Q142 539 161 619M324 590Q366 490 462 512Q425 605 324 590M323 564Q215 556 201 461Q308 459 323 564M146 644Q150 549 245 528Q239 630 146 644"/>
  <g fill="${red}">${flower(106, 446, .82, -14)}${flower(370, 396, 1.12, 12)}${flower(541, 577, .78, 19)}</g>
  <g fill="${paper}"><path d="M38 733H586" stroke="${paper}" stroke-width="3"/>
    <text x="37" y="784" font-size="35" font-weight="600" letter-spacing="-1">Notes from the allotment</text>
    ${Array.from({length: 25}, (_, i) => `<rect x="${481 + 4*i}" y="751" width="${i%3+1}" height="36"/>`).join('')}
  </g></svg>`;
const tasks = [
  ['Scan the sketchbook', 'Wed', 'scan'],
  ['Check the paper', 'Thu', 'proof'],
  ['Send to print', 'Fri', 'print'],
];
const check = '<svg viewBox="0 0 48 48"><path d="M11 25l9 9 17-20" fill="none" stroke="white" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="44"/></svg>';
export const edition = () => `
  <div id="phone">
    <header>${icon('M15 5l-7 7 7 7', 36)}<b>Projects</b><span class="k-faces">${face('AM','yellow')}${face('JL','sky')}${face('SK','peach')}</span></header>
    <h2>Sketchbook zine</h2>
    <div class="summary"><div id="count"></div><strong id="percent"></strong><div class="meter"><div></div></div></div>
    <div class="due">Print checklist <span>14 – 16 Oct</span></div>
    ${tasks.map(([name, day, id]) => `<div class="job" style="background:${COLOUR[id]}"><div><small>${day} · ${id === 'proof' ? '11:30' : '9:30'}</small><b>${name}</b></div><i>${check}</i></div>`).join('')}
    <nav>${icon(I.calendar,38)}${icon(I.folder,38)}<b>${icon('M3 10l9-7 9 7v10H3zM10 20v-6h4v6',40)}</b>${icon(I.search,38)}${icon(I.bell,38)}</nav>
  </div>
  ${[0,1,2].map(() => `<div class="copy">${art}</div>`).join('')}`;

const $ = id => document.getElementById(id);
const ease = (f, a, b) => {
  const k = Math.max(0, Math.min(1, (f - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const mix = (a,b,k) => a + (b-a)*k;
export function showEdition(f, view) {
  const on = f >= T.reveal && f < T.gather + 45;
  $('edition').style.display = on ? '' : 'none';
  if (!on) return;
  const lift = ease(f, T.reveal, T.cover - 8), dock = ease(f, T.pocket - 48, T.pocket);
  const leave = ease(f, T.gather, T.gather + 44);
  const tilt = 8 * Math.sin(dock * Math.PI) - 5 * Math.sin(ease(f, T.pocket, TICKS[2]) * Math.PI * 2);
  $('edition').style.transform = `translateY(${leave * 1620}px) perspective(2400px) rotateY(${tilt}deg) rotate(${leave * 14}deg)`;
  $('phone').style.transform = `translateY(${(1 - dock) * 1610}px)`;
  // Start over the rain sketch on the board, then open the stack around its binding.
  const [x0, y0] = view.put(2807, 536);
  const x = mix(mix(x0, 540, lift), 400, dock), y = mix(mix(y0, 1002, lift), 834, dock);
  const scale = mix(mix(.34, 1, lift), .255, dock);
  document.querySelectorAll('.copy').forEach((el, i) => {
    const side = [-1,1,0][i], spread = ease(f, T.cover - 6 + i * 12, T.cover + 25 + i * 12) * (1 - dock);
    const s = scale * (1 - Math.abs(side) * .065 * spread);
    el.style.opacity = ease(f, T.reveal, T.reveal + 10) * (side ? 1 - ease(dock,.28,.75) : 1);
    el.style.transform = `translate(${x + side * 104 * spread}px,${y + Math.abs(side) * 49 * spread}px) perspective(2000px) rotateY(${-35 * Math.sin(lift*Math.PI)}deg) rotateZ(${mix(-8 + side * 18 * spread, 5, dock)}deg) scale(${s}) translate(-50%,-50%)`;
  });
  const progress = TICKS.reduce((v, at) => v + ease(f, at, at + 27), 0);
  $('percent').textContent = Math.round(progress * 100 / tasks.length) + '%';
  $('count').textContent = TICKS.filter(at => at <= f).length + ' of 3 done';
  $('phone').querySelector('.meter div').style.width = (progress * 100 / tasks.length) + '%';
  document.querySelectorAll('.job').forEach((row, i) => {
    const t = f - TICKS[i], press = Math.sin(ease(t, -8, 10) * Math.PI);
    row.style.transform = `scale(${1 - press * .035})`;
    row.classList.toggle('checked', t >= 0);
    row.querySelector('i').style.transform = `scale(${1 + .23 * Math.sin(ease(t, 0, 20) * Math.PI)})`;
    row.querySelector('path').style.strokeDashoffset = 44 * (1 - ease(t, 0, 10));
    row.style.setProperty('--wave', ease(t, -18, 28));
  });
}
