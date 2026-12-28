// What is drawn over a canvas and is not part of it: the selection, its handles, guides, and the lasso.
import { boundsOf, boundsOfAll, isBox, rotated } from './geometry.js';

const n = value => Math.round(value * 10) / 10;
// The eight places to pull a box by, in canvas units.
export function handlesOf({ x, y, w, h }) {
  return [['nw', x, y], ['n', x + w / 2, y], ['ne', x + w, y], ['e', x + w, y + h / 2], ['se', x + w, y + h], ['s', x + w / 2, y + h], ['sw', x, y + h], ['w', x, y + h / 2]];
}
export function overlay(items, { x: ox, y: oy, zoom, picked, tool, editing }, { marks = [], box, loop, label, hold, rub, busy, viewer } = {}) {
  const X = value => n(value * zoom + ox);
  const Y = value => n(value * zoom + oy);
  const area = ({ x, y, w, h }, attrs) => `<rect x="${X(x)}" y="${Y(y)}" width="${n(w * zoom)}" height="${n(h * zoom)}" ${attrs}/>`;
  const set = new Set(picked);
  const list = items.filter(item => set.has(item.id) && !item.hidden);
  let out = marks.map(mark => `<line class="studio-guide" x1="${X(mark.x1)}" y1="${Y(mark.y1)}" x2="${X(mark.x2)}" y2="${Y(mark.y2)}"/>`).join('');
  if (hold) out += area(hold, 'class="studio-hold" rx="8"');
  if (box) out += area(box, 'class="studio-marquee"');
  if (loop) out += `<path class="studio-marquee" d="M${Array.from({ length: loop.length / 2 }, (_, i) => `${X(loop[2 * i])} ${Y(loop[2 * i + 1])}`).join('L')}Z"/>`;
  if (rub) out += `<circle class="studio-marquee" cx="${X(rub.x)}" cy="${Y(rub.y)}" r="${n(rub.r * zoom)}"/>`;
  if (!list.length) return out;
  const one = list.length === 1 ? list[0] : null;
  if (one?.kind === 'line') return out + (editing || viewer ? '' : [['from', one.x1, one.y1], ['to', one.x2, one.y2]].map(([key, x, y]) => `<circle class="studio-handle" data-handle="${key}" cx="${X(x)}" cy="${Y(y)}" r="7"/>`).join(''));
  const turn = one?.rotate || 0;
  const all = one && isBox(one) ? one : boundsOfAll(list);
  const [cx, cy] = [all.x + all.w / 2, all.y + all.h / 2];
  const at = (x, y) => { const point = turn ? rotated(x, y, cx, cy, turn) : { x, y }; return [X(point.x), Y(point.y)]; };
  if (!one) out += list.map(item => area(boundsOf(item), 'class="studio-each"')).join('');
  out += area(all, `class="studio-picked" ${turn ? `transform="rotate(${turn} ${X(cx)} ${Y(cy)})"` : ''}`);
  const [w, h] = [all.w * zoom, all.h * zoom];
  if (label) out += `<g class="studio-label" transform="translate(${X(cx)} ${n(Math.max(...[...handlesOf(all)].map(([, x, y]) => at(x, y)[1])) + 20)})"><rect x="-38" y="-11" width="76" height="22" rx="11"/><text text-anchor="middle" dy=".35em">${label}</text></g>`;
  if (busy || editing || viewer || tool !== 'select' || list.every(item => item.locked)) return out;
  out += handlesOf(all).filter(([key]) => key.length === 2 || (/[ns]/.test(key) ? w : h) > 60).map(([key, x, y]) => { const [px, py] = at(x, y); return `<rect class="studio-handle" data-handle="${key}" x="${n(px - 5)}" y="${n(py - 5)}" width="10" height="10" rx="3"/>`; }).join('');
  if (one && isBox(one) && !['frame', 'record'].includes(one.kind)) { const [px, py] = at(cx, all.y - 26 / zoom); out += `<circle class="studio-handle" data-handle="rotate" cx="${px}" cy="${py}" r="6"/>`; }
  // Pull or press one of these to go on from here.
  if (one && ['shape', 'sticky', 'record'].includes(one.kind) && Math.min(w, h) > 36) out += [['right', all.x + all.w + 24 / zoom, cy], ['left', all.x - 24 / zoom, cy], ['bottom', cx, all.y + all.h + 24 / zoom]].map(([side, x, y]) => { const [px, py] = at(x, y); return `<g class="studio-grow" data-handle="grow-${side}" transform="translate(${px} ${py})"><circle r="9"/><path d="M-4 0H4M0-4V4"/></g>`; }).join('');
  return out;
}
