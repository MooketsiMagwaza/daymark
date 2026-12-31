import { COLOUR, face, icon, I } from './board.js';
import { T, TICKS, cut } from './time.js';

// The selected artwork is reused at three scales, from the page link to the proof.
const art = `<svg viewBox="0 0 624 816" fill="#101012" xmlns="http://www.w3.org/2000/svg">
  <rect width="624" height="816" fill="#d5ff43"/>
  <text x="16" y="190" font-weight="800" font-size="240" letter-spacing="-13" textLength="570" lengthAdjust="spacingAndGlyphs">Form</text>
  <path d="M34 214H590M34 720H590" stroke="#101012" stroke-width="3"/>
  <g transform="translate(312 469) scale(.78 .67) rotate(-34)">
  ${Array.from({length:37},(_,i)=>`<ellipse cx="${(i-18)*8}" rx="${47+32*Math.sin(i*.14)}" ry="${192-65*Math.sin(i*.14)}" fill="none" stroke="#101012" stroke-width="6" transform="rotate(${i*3-54} ${(i-18)*8} 0)"/>`).join('')}
  </g>
  <g font-size="21" font-weight="750" letter-spacing=".5">
    <text x="34" y="253">STUDIO NORTH</text><text x="588" y="253" text-anchor="end">01 / 26</text>
    <text x="34" y="773">SHAPE AND MOTION</text><text x="590" y="773" text-anchor="end">VOL. 01</text>
  </g></svg>`;
export const tile = () => `<div id="open-map">${art}<section><b>Cover ideas</b><small>Mind map · Form 01</small></section>${icon(I.arrow,28)}</div>`;
export const map = () => `
  <div class="map-top"><b>Cover ideas</b> / Form 01 <span class="k-faces">${face('AM','yellow')}${face('SK','peach')}${face('JL','sky')}</span><b>Share</b></div>
  <svg viewBox="0 0 644 764" id="map-links" fill="none" stroke-width="4" stroke-dasharray="420" stroke-linecap="round">
    <path stroke="${COLOUR.shape}" d="M265 344H210Q125 344 117 265V202"/>
    <path stroke="${COLOUR.ink}" d="M372 317V236Q372 182 460 187H520"/>
    <path stroke="${COLOUR.fold}" d="M278 395Q120 395 117 496V555"/>
    <path stroke="${COLOUR.title}" d="M317 443V607"/>
    <path stroke="${COLOUR.vote}" d="M370 359H531"/>
    <path stroke="${COLOUR.print}" d="M365 425Q422 562 512 562"/>
  </svg>
  <div id="map-art"><b>01 / Front</b>${art}<i></i></div>
  <div class="map-tools">${[I.arrow,I.pen,I.image,I.plus,I.link].map(d=>icon(d,22)).join('')}</div>`;
const tasks = [
  ['Scan the sketchbook', 'Wed', 'scan'],
  ['Check the paper', 'Thu', 'proof'],
  ['Send to print', 'Fri', 'print'],
];
const check = '<svg viewBox="0 0 48 48"><path d="M11 25l9 9 17-20" fill="none" stroke="white" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="44"/></svg>';
export const edition = () => `
  <div id="phone"><div class="status">9:41 <i></i><span>▴  ▰</span></div>
    <header>${icon('M15 5l-7 7 7 7', 36)}<b>Projects</b><span class="k-faces">${face('AM','yellow')}${face('JL','sky')}${face('SK','peach')}</span></header>
    <h2>Form 01</h2>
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
  // Start over the selected proof on the board, then open the stack around its binding.
  const [x0, y0] = view.put(3030, 625);
  const x = mix(mix(x0, 540, lift), 405, dock), y = mix(mix(y0, 1002, lift), 857, dock);
  const scale = mix(mix(.34, 1, lift), .224, dock);
  document.querySelectorAll('.copy').forEach((el, i) => {
    const side = [-1,1,0][i], spread = ease(f, T.cover - 6 + i * 12, T.cover + 25 + i * 12) * (1 - dock);
    const s = scale * (1 - Math.abs(side) * .065 * spread);
    el.style.opacity = cut === 'press' && side ? 0 : ease(f, T.reveal, T.reveal + 10) * (side ? 1 - ease(dock,.28,.75) : 1);
    el.style.transform = `translate(${x + side * 85 * spread}px,${y + Math.abs(side) * 49 * spread}px) perspective(2000px) rotateY(${-35 * Math.sin(lift*Math.PI)}deg) rotateZ(${mix(-8 + side * 18 * spread, 5, dock)}deg) scale(${s}) translate(-50%,-50%)`;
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
