// The story film: 1080 × 1920. draw(frame) paints any moment, whole or in between, and always the same way.
// The cards are the app's own markup under the app's own styles. Hands lead, and cards follow them on springs.
import { CROWD, FILMS, LENGTH, REACH, TICKS, PLACE, QUIET, STOPS, T, TRIO, W, H, WORDS, beat } from './time.js';
import { goo } from './goo.js';
import { CARD, CHAT, COLOUR, FACES, HOUR, LEFT, STEP, TOP, TYPED, alone, board, chat, moveBoard, moveChat } from './board.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => ((x = clamp(x)), x * x * x * (x * (x * 6 - 15) + 10));
const out = x => 1 - (1 - clamp(x)) ** 4;
const over = (f, a, b) => ease((f - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
/** Past the mark and back, once or twice. */
const boing = (x, swing = 9, calm = 5) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(swing * x);
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const TONE = { lilac: '#b47aff', peach: '#ff7f70', mint: '#0acf83', yellow: '#ffcd29', sky: '#1abcfe' };
const SAID = rgb('#17161b'), INK = '#16151a';
const $ = id => document.getElementById(id);

/* ---------- The camera: what it looks at on the sheet, how high on the picture, how near, and from where ---------- */
const IDEA_AT = [500, -1500], FAR = 1900, THICK = 7;
// An eased move that first draws back a little, and goes a little past.
const wind = x => { x = clamp(x); return ease(x) - Math.sin(x * Math.PI * 2) * .055 * (1 - x * .5); };
const by = (x, y) => () => [x, y];
// from, to, place, screen y, scale, turned to the side, laid back, level
const SHOTS = [
  [0, 1, by(...IDEA_AT), 1110, 2.42, -.12, .07, 0],
  [2, 150, by(...IDEA_AT), 1110, 2.55, .1, .03, 0],
  [156, 204, by(IDEA_AT[0], IDEA_AT[1] + 10), 1120, 2.08, .42, .26, -.04],
  [208, 240, by(IDEA_AT[0], IDEA_AT[1] + 10), 1125, 2.1, -.16, .1, .02],
  // The whole week, with room on both sides.
  [246, 300, by(500, 618), 1130, .97, -.14, .2, .014],
  [300, T.lifts[0], by(500, 618), 1130, 1, .07, .1, -.006],
  // Each place is come upon from the side, and then looked at.
  [T.lifts[0] + 2, T.stops[0] - 14, by(1231, 306), 1110, 1.94, .34, .26, -.04],
  [T.stops[0] - 8, T.lifts[1] - 4, by(1231, 312), 1116, 1.98, .04, .06, 0],
  [T.lifts[1] + 2, T.stops[1] - 12, by(2100, 446), 1130, 1.56, .4, .3, -.04],
  [T.stops[1] - 8, T.lifts[2] - 4, by(2100, 446), 1140, 1.64, .05, .08, 0],
  [T.lifts[2] + 2, T.stops[2] - 14, by(3030, 640), 1110, 1.42, -.4, .32, .05],
  [T.stops[2] - 8, T.slam - 80, by(3030, 640), 1110, 1.5, -.12, .2, .01],
  [T.slam - 78, T.slam - 4, by(3030, 640), 1110, 1.38, .16, .3, -.03],
  [T.slam - 3, T.slam + 22, by(3030, 640), 1110, 1.52, 0, .05, 0],
  [T.lifts[3] + 2, T.stops[3] - 10, by(3965, 345), 1105, 1.76, .6, .2, -.07],
  [T.stops[3] - 6, T.stops[3] + 110, by(3965, 345), 1105, 1.84, -.1, .07, .012],
  [T.stops[3] + 112, T.lifts[4] - 4, by(3965, 345), 1105, 1.9, .06, .03, 0],
  [T.lifts[4] + 2, T.stops[4] - 14, by(5020, 430), 1110, 1.44, .4, .3, -.05],
  [T.stops[4] - 8, T.gather - 4, by(5020, 430), 1110, 1.55, -.04, .07, 0],
  [T.gather, T.gather + 62, by(5020, 430), 1120, 1.6, 0, 0, 0],
];
/** The picture nods with the beat, where there is one. */
const pulse = f => { let n = Math.floor((f / 60 - .088) / .8573); if (n < 4 || n > 33 || (n > 17 && n < 20)) return 1; const t = f - beat(n); return 1 + .016 * Math.exp(-Math.max(0, t) / 8) * Math.min(1, Math.max(0, t) / 2); };
const kept = new Map();
function camera(f) {
  if (kept.has(f)) return kept.get(f);
  const read = shot => [...shot[2](f), ...shot.slice(3)];
  let now = read(SHOTS[0]);
  for (const shot of SHOTS.slice(1)) { if (f <= shot[0]) break; const slow = shot[1] - shot[0] > 90 || shot[0] === 208; now = blend(now, read(shot), (slow && shot[0] !== 246 ? ease : wind)((f - shot[0]) / (shot[1] - shot[0]))); }
  const [x, y, sy, near, yaw, pitch, roll] = now, s = near * pulse(f), deg = 180 / Math.PI;
  const lens = new DOMMatrix(); lens.m34 = -1 / FAR;
  const m = new DOMMatrix().translate(540, sy).multiply(lens).rotateAxisAngle(1, 0, 0, pitch * deg).rotateAxisAngle(0, 1, 0, yaw * deg).rotateAxisAngle(0, 0, 1, roll * deg).scale(s, s, s).translate(-x, -y);
  const put = (px, py, pz = 0) => { const w = m.m14 * px + m.m24 * py + m.m34 * pz + m.m44; return [(m.m11 * px + m.m21 * py + m.m31 * pz + m.m41) / w, (m.m12 * px + m.m22 * py + m.m32 * pz + m.m42) / w]; };
  // The way back, for the sheet itself.
  const [a, b, c, d, e, g, h, i, j] = [m.m11, m.m21, m.m41, m.m12, m.m22, m.m42, m.m14, m.m24, m.m44];
  const inv = [e * j - g * i, c * i - b * j, b * g - c * e, g * h - d * j, a * j - c * h, c * d - a * g, d * i - e * h, b * h - a * i, a * e - b * d];
  const take = (qx, qy) => { const w = inv[6] * qx + inv[7] * qy + inv[8]; return [(inv[0] * qx + inv[1] * qy + inv[2]) / w, (inv[3] * qx + inv[4] * qy + inv[5]) / w]; };
  const deep = Math.abs(inv[8]) || 1, foot = take(...put(x, y, -THICK));
  const view = { s, put, take, css: m.toString(), back: [0, 3, 6, 1, 4, 7, 2, 5, 8].map(n => inv[n] / deep), lean: [x - foot[0], y - foot[1]] };
  kept.set(f, view); return view;
}
/** Where a card belongs, and how big it is: on a day of the week, or on the canvas. */
const slot = id => { const note = CROWD.find(one => one.id === id); if (note) return [STOPS[2].at[0] + note.at[0], STOPS[2].at[1] + note.at[1]]; const [day, hour, tall] = PLACE[id] || [0, 9, 90]; return [LEFT + (day + .5) * STEP, TOP + (hour - 9) * HOUR + tall / 2]; };
const NOTE = 148, wideOf = id => CROWD.some(one => one.id === id) ? NOTE : CARD, tallOf = id => CROWD.find(one => one.id === id)?.tall || PLACE[id]?.[2] || 90;

/* ---------- The hands ---------- */
// A walk is a list of [from, to, place, bend]. A place is on the picture, or a function of the frame when it hangs on something that moves.
const spot = (place, f) => typeof place === 'function' ? place(f) : place;
function along(walk, f) {
  let at = spot(walk[0][2], f);
  for (const [a, b, place, bend = 0] of walk.slice(1)) {
    if (f <= a) break;
    const k = over(f, a, b), to = spot(place, f), dx = to[0] - at[0], dy = to[1] - at[1], lift = Math.sin(k * Math.PI) * bend;
    at = [at[0] + dx * k + dy * lift, at[1] + dy * k - dx * lift];
  }
  return at;
}
const world = (x, y) => f => camera(f).put(x, y);
const homeGrip = id => { const [x, y] = slot(id), { grip } = PULLED[id]; return world(x + grip[0], y + grip[1]); };
const MIDDLE = [540, 1020];
const off = (i, n) => { const a = i / n * Math.PI * 2 + .4; return [540 + Math.cos(a) * 1300, 1020 + Math.sin(a) * 1500]; };
const near_ = (i, n) => { const a = i / n * Math.PI * 2 - .6; return [540 + Math.cos(a) * 1040, 1020 + Math.sin(a) * 1480]; };
const ring = (i, n) => { const a = i / n * Math.PI * 2 + .4; return f => { const r = 212 * (1 - over(f, T.melt + 30, T.done - 3) * .52) + Math.sin(f * .9 + i) * 5 * over(f, T.melt + 20, T.done - 4), spin = a + over(f, T.gather, T.done + 10) * 3.4; return [540 + Math.cos(spin) * r, 1020 + Math.sin(spin) * r]; }; };

/** What is left today, lifted off the phone. They are the sample's own three tasks. */
const ROW = { x: -10, y: 436, step: 72, tall: 66 };
const ROWS = [['Settle the homepage layout', 'Portfolio site', '9:30 AM', '#ff86b6'], ['Write the first case study', 'Portfolio site', '2:00 PM', '#84f7a4'], ['Solder the display board', 'Darkroom timer', '7:00 PM', '#c9a2ff']];
const DAY = [125, 290]; // today's bar
const hands = [];
const inChat = ([x, y]) => world(IDEA_AT[0] + x, IDEA_AT[1] + y);
/** Where the three are pulled to: the middle of each card, and where on it the hand holds. */
const PULLED = { scan: { at: [-50, -154], grip: [66, 70] }, proof: { at: [46, 60], grip: [66, 40] }, print: { at: [-38, 224], grip: [66, 30] } };
const pulled = id => { const { at, grip } = PULLED[id]; return world(IDEA_AT[0] + at[0] + grip[0], IDEA_AT[1] + at[1] + grip[1]); };
const START = { scan: [-150, 700], proof: [1230, 900] };
const HOLD = { scan: [560, 900], proof: [930, 1180], print: [960, 1560] };
const total = TRIO.length + CROWD.length + QUIET.length;
TRIO.forEach((who, i) => {
  const { id } = who, drop = T.drops[id];
  const { grip } = PULLED[id];
  const at = [[-50, 8], [4, 10], [66, 12]][i], touch = inChat([CHAT.at[0] + at[0], CHAT.at[1] + at[1]]);
  const walk = id === 'print'
    ? [[0, 0, [1010, 1800]], [66, T.send - 5, inChat(CHAT.send), .2], [T.send + 8, T.send + 34, inChat([140, 110]), .2], [134, 157, touch, -.2]]
    : [[0, 0, START[id]], [130 + i * 4, 157, touch, i ? -.25 : .25]];
  // A first tug that gives nothing, then the real one.
  walk.push([T.grab + 2, 182, f => blend(spot(touch, f), pulled(id)(f), .3)], [180, T.snap + 1, pulled(id)]);
  walk.push([246, 284, HOLD[id], .1 * (i - 1)], [drop - 26, drop - 3, homeGrip(id), i === 1 ? -.16 : .16]);
  if (i < 2) walk.push([drop + 10, drop + 42, [[200, 1500], [900, 1500]][i], .2]);
  // Alex carries one on, to every place it can be.
  if (id === 'print') { STOPS.forEach(({ card }, n) => { const to = world(card[0] + grip[0], card[1] + grip[1]), a = T.lifts[n]; walk.push([a + 4, T.stops[n] - 5, to, n % 2 ? -.16 : .16]);
    if (n === 3) { // on the phone the same hand does the tapping
      const { at } = STOPS[n], spots = ROWS.map((_, i) => [ROW.x + 30, ROW.y + i * ROW.step + 6]); let last = 8;
      TICKS.forEach((when, i) => { walk.push([T.stops[n] + Math.max(last, when - 22), T.stops[n] + when - 1, world(at[0] + spots[i][0], at[1] + spots[i][1]), i ? 0 : .16]); last = when + 6; });
      walk.push([T.stops[n] + last + 24, T.lifts[n + 1] - 4, to, .1]);
    } }); }
  hands.push({ ...who, walk, held: [[T.grab, drop], ...(id === 'print' ? T.stops.map((stop, n) => [T.lifts[n], stop]) : []), [T.gather, T.done]], show: i === 2 ? 60 : 128, clicks: i === 2 ? [[T.send - 3, T.send + 6], ...TICKS.map(at => [T.stops[3] + at, T.stops[3] + at + 5])] : [] });
});
// Five come in from all sides, each with a note, and hold them up close together. When the song is back, every note goes down on its place.
CROWD.forEach((who, i) => {
  const [x, y] = slot(who.id), up = f => camera(f).put(mix(STOPS[2].at[0] + 300, x, .72) + Math.sin(f / 19 + i * 2) * 7 + 44, mix(STOPS[2].at[1] + 560, y, .72) - 46 + Math.cos(f / 23 + i) * 8 + 34);
  hands.push({ ...who, held: [[who.c, who.d], [T.gather, T.done]], show: who.c - 1, clicks: [], walk: [[0, 0, [[-260, 700], [1340, 560], [-260, 1500], [420, 2180], [1340, 1700]][i]], [who.c, who.c + 40, up, i % 2 ? .2 : -.2], [who.d - 7, who.d - 1, world(x + 44, y + 34)]] });
});
for (const { id } of QUIET) hands.push({ id, name: '', tone: 'sky', quiet: true, held: [[T.gather, T.done]], show: T.gather, clicks: [], walk: [[0, 0, world(...slot(id))]] });
// Round the ring, those with an arrow stand evenly among those without.
const ROUND = [0, 2, 3, 5, 6, 8, 10, 11, 1, 4, 7, 9, 12];
hands.forEach((hand, n) => { const i = ROUND[n]; hand.walk.push(...(hand.id === 'print' ? [] : [[T.gather - 10, T.gather - 9, near_(i, total)]]), [T.gather + 1 + i * 1.4, T.gather + 44 + i * 2.4, ring(i, total), .24], [T.done - 5, T.done + 22, off(i, total), .12]); });
/** One hand, and what it touches: [frame, x, y] on the panel. */
const use = (name, tone, n, taps) => {
  const stop = STOPS[n], on = (x, y) => world(stop.at[0] + x, stop.at[1] + y), walk = [[0, 0, [n % 2 ? -90 : 1170, 1500]]]; let last = -14;
  for (const [at, x, y] of taps) { walk.push([T.stops[n] + Math.max(last + 5, at - 24), T.stops[n] + at - 1, on(x, y), .16]); last = at; }
  hands.push({ name, tone, held: [], show: T.stops[n] - 14, clicks: taps.map(([at]) => [T.stops[n] + at, T.stops[n] + at + 5]), walk });
};
use('Jun', 'mint', 1, [[18, 52, 396], [34, 52, 425], [92, 250, 520]]);
/** The last hand asks you in. */
const TILE = [540, 700];
hands.push({ name: 'You', tone: 'yellow', held: [], show: T.name + 14, clicks: [[T.pull, T.let]], walk: [[0, 0, [1240, 1460]], [T.name + 16, T.pull - 4, [592, 752], .16], [T.pull + 3, T.let - 6, [704, 612], -.1], [T.let + 14, T.let + 56, [842, 1322], .2]] });

/* ---------- The cards, on springs. Worked out once, eight times for every frame ---------- */
const STEPS = 8, dt = 1 / (60 * STEPS);
const names = [...Object.keys(PLACE), ...CROWD.map(one => one.id), ...QUIET.map(one => one.id)];
const cards = names.map(id => { const who = CROWD.find(one => one.id === id) || QUIET.find(one => one.id === id); return { id, who, tall: tallOf(id), wide: wideOf(id), hand: hands.find(hand => hand.id === id), track: new Float32Array((LENGTH + 2) * STEPS * 4) }; });
const simulate = () => { for (const card of cards) {
  const { id, who, tall, hand, track } = card;
  let x, y, vx = 0, vy = 0, turn = 0, spin = 0, size = 1, vs = 0, last, grip = [0, 0], was = false;
  const quiet = who?.pop, born = quiet || (who ? who.c : T.grab);
  for (let n = 0; n < track.length / 4; n += 1) {
    const f = n / STEPS;
    if (f >= born - 1) {
      const view = camera(f), palm = view.take(...along(hand.walk, f)), held = hand.held.some(([a, b]) => f >= a && f < b);
      let to;
      if (id !== 'print' && f >= T.gather && f - 1 / STEPS < T.gather) { [x, y] = palm; grip = [0, 0]; vx = vy = 0; was = true; } // the others come in from outside
      if (x === undefined) {
        grip = who ? [44, 34] : PULLED[id].grip;
        [x, y] = quiet ? slot(id) : who ? [palm[0] - 44, palm[1] - 34] : [IDEA_AT[0] + CHAT.at[0], IDEA_AT[1] + CHAT.at[1]]; if (quiet) size = 0; last = view;
      }
      if (held) { // what is in the hand moves with the picture, not with the calendar
        const now = view.take(...last.put(x, y)); [x, y] = now;
        if (!was && f > born + 1) grip = [palm[0] - x, palm[1] - y];
        // Gathered up, a card shrinks around the hand that has it.
        const k = f >= T.gather ? over(f, T.gather, T.melt - 10) : 0;
        to = [palm[0] - grip[0] * (1 - k), palm[1] - grip[1] * (1 - k)];
      } else to = f >= T.done ? view.take(...MIDDLE) : id === 'print' && f >= T.stops[0] ? STOPS[T.stops.findLastIndex(stop => f >= stop)].card : slot(id);
      if (!who && f < T.snap) { // still one piece: it gives slowly, then all at once
        const k = over(f, T.grab + 8, T.snap - 2) ** 1.2 - .05 * Math.sin(over(f, T.grab, T.grab + 26) * Math.PI), { at } = PULLED[id];
        to = [IDEA_AT[0] + mix(CHAT.at[0], at[0], k), IDEA_AT[1] + mix(CHAT.at[1], at[1], k)];
      }
      const stiff = held ? 620 : 520, drag = held ? 30 : 27;
      vx += ((to[0] - x) * stiff - vx * drag) * dt; vy += ((to[1] - y) * stiff - vy * drag) * dt;
      x += vx * dt; y += vy * dt;
      // It swings from the hand, and swells a little while it is up.
      const lean = held && f > T.snap ? clamp(vx * .00042 * view.s, -.2, .2) + .035 : 0;
      spin += ((lean - turn) * 260 - spin * 17) * dt; turn += spin * dt;
      vs += (((held && f > T.snap ? (who ? 1.18 : f > 260 && f < T.lifts[0] ? 1.3 : 1.06) : 1) - size) * 420 - vs * 19) * dt; size += vs * dt;
      last = view; was = held;
    }
    track.set([x || 0, y || 0, turn, size], n * 4);
  }
} };
const read = (card, f) => { const n = clamp(Math.round(f * STEPS), 0, card.track.length / 4 - 1) * 4; return card.track.subarray(n, n + 4); };

/* ---------- The name, written by a flock ---------- */
const NAME = { size: 242, y: 1000 };
let flock = [];
function gatherFlock() {
  const it = document.createElement('canvas'); it.width = W; it.height = 420;
  const pen = it.getContext('2d', { willReadFrequently: true });
  pen.font = `600 ${NAME.size}px Story`; pen.letterSpacing = `${-.05 * NAME.size}px`; pen.textAlign = 'left';
  const wide = pen.measureText('Daymark').width, left = 540 - wide / 2;
  pen.fillText('Daymark', left, 260);
  const data = pen.getImageData(0, 0, W, 420).data, step = 14;
  let seed = 11; const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const kinds = Object.values(TONE);
  for (let row = 0; row * step * .87 < 420; row += 1) for (let x = (row % 2) * step / 2; x < W; x += step) {
    const y = row * step * .87;
    if (data[(Math.round(y) * W + Math.round(x)) * 4 + 3] < 128) continue;
    const a = chance() * Math.PI * 2, far = 1250 + chance() * 500;
    flock.push({ x, y: NAME.y - 260 + y, from: [540 + Math.cos(a) * far, 960 + Math.sin(a) * far], start: T.home + 4 + (x / W) * 26 + chance() * 14, last: 46 + chance() * 12, bend: .35 + chance() * .5, paint: kinds[Math.floor(chance() * 5)] });
  }
  gatherFlock.left = left;
}

/* ---------- Painting ---------- */
const ARROW = new Path2D('M1 1 15 8 8.5 10 5.5 17Z');
const [ground, melt, hold] = ['ground', 'goo', 'hands'].map(id => { const it = $(id); it.width = W; it.height = H; return it; });
const floor = ground.getContext('2d'), top = hold.getContext('2d'), pour = goo(melt);
const FLOODS = [[T.snap - 2, '#ff7262', [540, 1110]], ...[['#ffcd29', [1080, 1100]], ['#1abcfe', [1080, 1100]], ['#a259ff', [1080, 1300]], ['#1abcfe', [1080, 700]], ['#ffcd29', [1080, 1100]]].map(([paint, from], n) => [T.lifts[n] + 8, paint, from]), [T.done - 2, '#0acf83', MIDDLE], [T.home, '#a259ff', MIDDLE]];
function paintGround(f) {
  floor.fillStyle = '#a259ff'; floor.fillRect(0, 0, W, H);
  for (const [at, paint, [x, y]] of FLOODS) if (f > at) { floor.fillStyle = paint; floor.beginPath(); floor.arc(x, y, 2300 * (1 - (1 - clamp((f - at) / 40)) ** 2.4), 0, 7); floor.fill(); if (f > at + 40) floor.fillRect(0, 0, W, H); }
}
function arrow(x, y, size, paint, turn = 0, edge = 1.6) {
  top.save(); top.translate(x, y); top.rotate(turn); top.scale(size, size); top.translate(-1, -1);
  if (edge) { top.lineWidth = edge * 2; top.lineJoin = 'round'; top.strokeStyle = '#fff'; top.stroke(ARROW); }
  top.fillStyle = paint; top.fill(ARROW); top.restore();
}
const isDown = (hand, f) => Math.max(0, ...[...hand.held, ...hand.clicks].map(([a, b]) => Math.min(clamp((f - a + 3) / 4), clamp((b + 4 - f) / 5))));
/** A hand is there while it has something to do, and gone soon after. */
const seen = (hand, f) => hand.quiet || f < hand.show ? 0 : hand.name === 'You' ? 1 : Math.max(0, ...[...hand.held, ...hand.clicks].map(([a, b]) => Math.min(clamp((f - a + (a === T.gather && hand.id !== 'print' ? 0 : 34)) / 9), clamp((b + (b === T.done ? 36 : 24) - f) / 11))));
function paintHand(hand, f) {
  const here = seen(hand, f); if (!here) return;
  const [x, y] = along(hand.walk, f), [px] = along(hand.walk, f - 3), down = isDown(hand, f);
  const crowd = CROWD.includes(CROWD.find(one => one.name === hand.name)), size = (crowd ? 3.9 : mix(4.9, 3.9, over(f, 246, 300))) * (1 - down * .14);
  for (const [a] of [...hand.held.filter(([a]) => a < T.gather), ...hand.clicks]) { // a press leaves a ring
    const k = (f - a) / 24; if (k <= 0 || k >= 1) continue;
    top.beginPath(); top.arc(x, y, 20 + out(k) * (crowd ? 50 : 84), 0, 7); top.lineWidth = 9 * (1 - k); top.strokeStyle = `rgba(255,255,255,${1 - k})`; top.stroke();
  }
  top.globalAlpha = here;
  top.save(); top.shadowColor = '#0005'; top.shadowBlur = 16; top.shadowOffsetY = 7;
  const lean = clamp((x - px) * .006, -.3, .3), paint = hand.tone === 'yellow' ? '#ffcd29' : TONE[hand.tone];
  arrow(x, y, size, INK, lean); top.restore();
  arrow(x, y, size, INK, lean);
  const named = hand.name === 'You' ? 1 : 1 - over(f, T.melt - 14, T.melt + 6); if (!named) { top.globalAlpha = 1; return; } top.save(); top.globalAlpha = named * here;
  // The name, on a pill in the person's own colour, as on a canvas in the app. It trails a little.
  const [tx, ty] = along(hand.walk, f - 1), big = size / 5.4;
  top.font = `600 ${38 * big}px Story`; top.letterSpacing = '0px'; top.textBaseline = 'middle'; top.textAlign = 'left';
  const wide = top.measureText(hand.name).width + 44 * big, left = tx + 58 * big, high = ty + 82 * big;
  top.fillStyle = paint; top.beginPath(); top.roundRect(left, high, wide, 62 * big, 31 * big); top.lineWidth = 7 * big; top.strokeStyle = '#fff'; top.stroke(); top.fill();
  top.fillStyle = INK; top.fillText(hand.name, left + 22 * big, high + 33 * big); top.restore(); top.globalAlpha = 1;
}
function paintFlock(f) {
  if (f < T.home) return;
  const full = over(f, T.name - 2, T.name + 12);
  if (full < 1) for (const one of flock) {
    const k = (f - one.start) / one.last; if (k <= 0) continue;
    const e = ease(k * .5 + .5) * 2 - 1, bend = Math.sin(e * Math.PI) * one.bend, at = part => { const p = ease(clamp(part) * .5 + .5) * 2 - 1, b = Math.sin(p * Math.PI) * one.bend * .5, dx = one.x - one.from[0], dy = one.y - one.from[1]; return [one.from[0] + dx * p + dy * b, one.from[1] + dy * p - dx * b]; };
    const [x, y] = at(k), [qx, qy] = at(k - .04), fast = Math.hypot(x - qx, y - qy);
    const turn = Math.atan2(y - qy, x - qx) + Math.PI * .75, level = clamp(fast / 26), size = mix(1.3, 3.4, clamp(fast / 60));
    let lean = ((turn + Math.PI) % (Math.PI * 2)) - Math.PI; lean *= level;
    top.globalAlpha = 1 - full; void bend;
    arrow(x - 5 * level, y - 5 * level, size, k > .9 ? mixHex(one.paint, over(k, .9, 1.25)) : one.paint, lean, 0);
  }
  top.globalAlpha = full;
  if (full) {
    const push = 1 + .05 * (1 - boing((f - T.name) / 60 * 1.6, 11, 6)) * (f > T.name ? 1 : 0);
    top.save(); top.translate(540, NAME.y - 80); top.scale(push, push); top.translate(-540, -(NAME.y - 80));
    top.font = `600 ${NAME.size}px Story`; top.letterSpacing = `${-.05 * NAME.size}px`; top.textAlign = 'left'; top.textBaseline = 'alphabetic'; top.fillStyle = '#fff';
    top.fillText('Daymark', gatherFlock.left, NAME.y); top.restore();
  }
  top.globalAlpha = 1;
}
const mixHex = (hex, k) => `rgb(${blend(rgb(hex), [255, 255, 255], k).map(Math.round)})`;

/** The ball the cards become, and then the app's own mark. */
function ball(f) {
  const wait = 300 * boing((f - T.melt + 16) / 60 * 1.3, 8, 5) * (1 - .42 * over(f, T.melt + 26, T.done - 2)), k = over(f, T.home - 4, T.home + 34);
  const grown = f < T.done ? wait : mix(174, 430, boing((f - T.done) / 60 * 2, 10, 5)), size = mix(grown, 232, k);
  let x = mix(MIDDLE[0], TILE[0], k), y = mix(MIDDLE[1], TILE[1], k), sx = 1, sy = 1, turn = k * Math.PI;
  // Pulled by its corner, and let go.
  const at = hands.at(-1), [hx, hy] = along(at.walk, f), [ox, oy] = along(at.walk, T.pull);
  if (f > T.pull) {
    const back = f < T.let ? 1 : 1 - boing((f - T.let) / 60 * 1.5, 16, 5), held = f < T.let ? [hx - ox, hy - oy] : (([a, b]) => [a - ox, b - oy])(along(at.walk, T.let));
    x += held[0] * .52 * back; y += held[1] * .52 * back; sx += Math.abs(held[0]) * .0018 * back; sy += Math.abs(held[1]) * .0018 * back;
    turn += .12 * back * (held[0] / 124);
  }
  return { x, y, w: size * sx, h: size * sy, r: mix(size / 2, 232 * .3, k), turn, k, size };
}
function paintMark(f, it) {
  if (f < T.done - 4) return;
  top.save(); top.translate(it.x, it.y); top.rotate(it.turn);
  const tick = over(f, T.done, T.done + 14) , gone = 1 - over(f, T.home - 6, T.home + 6);
  if (gone > 0 && tick > 0) { top.rotate(-it.turn); top.scale(gone, gone); top.lineWidth = 42; top.lineCap = 'round'; top.lineJoin = 'round'; top.strokeStyle = '#0acf83'; const path = 257; top.setLineDash([path, path]); top.lineDashOffset = path * (1 - tick); top.beginPath(); top.moveTo(-86, 6); top.lineTo(-26, 66); top.lineTo(92, -58); top.stroke(); top.setLineDash([]); }
  const star = boing((f - T.home - 8) / 60 * 1.6, 9, 5);
  if (star > 0) {
    const spin = f > T.let ? (1 - Math.exp(-(f - T.let) / 60 * 3.4)) * Math.PI * 2 : 0, u = it.size / 40;
    top.rotate(spin); top.scale(it.w / it.size * u * star, it.h / it.size * u * star); top.translate(-20, -20);
    top.fillStyle = '#211e11'; top.fill(new Path2D('M20 5c0 9 6 15 15 15-9 0-15 6-15 15 0-9-6-15-15-15 9 0 15-6 15-15Z')); top.fillStyle = '#ffec81'; top.beginPath(); top.arc(20, 20, 2.4, 0, 7); top.fill();
  }
  top.restore();
}

/** Everything that melts at this moment, as it lies on the sheet. */
function bodies(f, view) {
  const list = [];
  if (f >= T.send && f < T.grab) { // the message leaves the box it was typed in
    const k = boing((f - T.send) / 60 * 1.5, 8, 6), swell = 1 + .05 * Math.sin(clamp((f - T.grab + 14) / 14) * Math.PI);
    list.push({ x: IDEA_AT[0] + mix(CHAT.from[0], CHAT.at[0], k), y: IDEA_AT[1] + mix(CHAT.from[1], CHAT.at[1], k), w: mix(290, CHAT.bw, clamp(k)) * swell, h: CHAT.bh * swell, r: 22, paint: SAID });
    return [list, 0];
  }
  if (f >= T.grab && f < T.snap + 40) {
    const k = over(f, T.grab + 6, T.snap), part = 1 - over(f, T.snap - 5, T.snap + 1), set = [];
    TRIO.forEach(({ id }) => {
      const card = cards.find(one => one.id === id), [x, y, turn, size] = read(card, f), tone = rgb(COLOUR[id]);
      set.push({ x, y, w: mix(CHAT.bw, CARD * size, k), h: mix(CHAT.bh, card.tall * size, k), r: 22, turn, paint: blend(SAID, tone, over(f, T.grab + 14, T.snap - 14)) });
    });
    list.push(...set);
    // What still holds them together gets thinner, until it does not.
    if (part > 0 && f > T.grab + 16) for (const [a, b] of [[0, 1], [1, 2]]) { const [p, q] = [set[a], set[b]], dx = q.x - p.x, dy = q.y - p.y; list.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, w: Math.hypot(dx, dy), h: mix(70, 11, over(f, T.grab + 16, T.snap - 6)) * part, r: 40, turn: Math.atan2(dy, dx), paint: blend(p.paint, q.paint, .5) }); }
    return [list, f < T.snap + 6 ? 42 * Math.sin(clamp((f - T.grab - 6) / (T.snap + 6 - T.grab - 6)) * Math.PI) ** .7 : 0];
  }
  if (f >= T.gather) {
    const k = over(f, T.gather, T.melt - 8), white = over(f, T.done - 3, T.done + 3), it = ball(f), yellow = over(f, T.home - 4, T.home + 20), { s } = view;
    if (f < T.done + 14) for (const card of cards) {
      const [x, y, turn, size] = read(card, f);
      list.push({ x, y, w: mix(card.wide * size, 92, k), h: mix(card.tall * size, 92, k), r: mix(22, 46, k), turn, paint: blend(rgb(COLOUR[card.id] || '#1abcfe'), [255, 255, 255], white) });
    }
    if (f > T.done - 9) { const [x, y] = view.take(it.x, it.y); list.push({ ...it, x, y, w: it.w / s, h: it.h / s, r: it.r / s, paint: blend([255, 255, 255], rgb('#ffec81'), yellow) }); }
    return [list, 62 * over(f, T.gather + 12, T.melt - 12) * (1 - over(f, T.done + 8, T.done + 26))];
  }
  return [list, 0];
}

/* ---------- Ticks: they come down hard, and something flies ---------- */
const STAMPS = [
  ...TRIO.map(({ id }) => ({ at: T.drops[id] + 2, big: .86, until: T.lifts[0] + 2, place: () => { const [x, y] = slot(id), tall = tallOf(id); return [x + 74, y - tall / 2 + 8]; } })),
  ...STOPS.map(({ card, calm }, n) => ({ calm, at: T.stops[n] + 2, big: n ? 1.3 : 1.05, place: () => [card[0] + (n ? 78 : 140), card[1] - 56] })).filter(one => !one.calm),
];
function burst(x, y, f, at, big, seed) {
  const t = (f - at) / 60; if (t <= 0 || t > .9) return;
  const kinds = Object.values(TONE), many = Math.round(9 + big * 9);
  for (let i = 0; i < many; i += 1) {
    const chance = n => { const v = Math.sin((i + 1) * 12.9898 + seed * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); };
    const a = i / many * Math.PI * 2 + chance(1), go = (190 + chance(2) * 330) * big ** .7 * (1 - Math.exp(-t * 6)), size = (13 + chance(3) * 15) * big ** .5 * (1 - (t / .9) ** 3);
    top.save(); top.translate(x + Math.cos(a) * go, y + Math.sin(a) * go + 620 * t * t * big ** .5); top.rotate(a + t * (chance(4) - .5) * 16); top.scale(1, Math.cos(t * 14 + i));
    top.fillStyle = i % 4 ? kinds[i % 5] : '#fff'; top.beginPath(); top.roundRect(-size / 2, -size / 2, size, size * (i % 3 ? 1 : .5), size * .25); top.fill(); top.restore();
  }
}
function paintStamps(f, view) {
  const [px, py] = STOPS[3].at; TICKS.forEach((at, i) => burst(...view.put(px + DAY[0], py + DAY[1] - i * 24), f, T.stops[3] + at + REACH, i === 2 ? 1.5 : .7, 60 + i));
  CROWD.forEach(({ id, d }, i) => burst(...view.put(...slot(id)), f, d + 1, .9, 20 + i));
  STAMPS.forEach(({ at, big, place, until }, seed) => {
    if (f < at - 5 || f > T.gather + 12) return;
    const [x, y] = view.put(...place()); if (x < -200 || x > 1280) return;
    const t = (f - at) / 60, down = clamp((f - at + 5) / 5), away = 1 - over(f, (until || T.gather) - 2, (until || T.gather) + 10); if (!away) return;
    const size = (t < 0 ? mix(2.1, .82, down * down) : 1 - .24 * Math.exp(-t * 9) * Math.cos(t * 34)) * big * away * (view.s / 1.5), ring = clamp(t * 2.4);
    if (t > 0 && ring < 1) { top.beginPath(); top.arc(x, y, 52 * big + out(ring) * 130 * big, 0, 7); top.lineWidth = 16 * big * (1 - ring); top.strokeStyle = `rgba(10,207,131,${1 - ring})`; top.stroke(); }
    burst(x, y, f, at, big, seed);
    top.save(); top.translate(x, y); top.scale(size, size); top.rotate(-.1); top.globalAlpha = down;
    top.shadowColor = '#0006'; top.shadowBlur = 18; top.shadowOffsetY = 8; top.fillStyle = '#0acf83'; top.beginPath(); top.arc(0, 0, 50, 0, 7); top.fill(); top.shadowColor = 'transparent';
    top.lineWidth = 7; top.strokeStyle = '#fff'; top.stroke();
    top.lineWidth = 13; top.lineCap = top.lineJoin = 'round'; top.setLineDash([80, 80]); top.lineDashOffset = 80 * (1 - over(f, at - 3, at + 7)); top.beginPath(); top.moveTo(-21, 2); top.lineTo(-6, 17); top.lineTo(23, -15); top.stroke(); top.restore();
  });
}
/** The line the last card leaves behind, from one place to the next. */
function paintLine(f, view) {
  if (f < T.lifts[0] || f > T.gather + 10) return;
  // Only while it travels: a line across a page nobody can read past is in the way.
  const leg = T.lifts.filter(at => at <= f).length - 1, from = T.lifts[leg], seenFor = 1 - over(f, T.stops[leg] + 2, T.stops[leg] + 22); if (!seenFor) return;
  const card = cards.find(one => one.id === 'print'), dots = [];
  for (let g = from; g <= Math.min(f, T.stops[leg]); g += .5) { const [x, y] = read(card, g); dots.push([x, y]); }
  let run = 0; const last = []; top.save(); top.globalAlpha = seenFor;
  const [cx, cy] = read(card, f);
  dots.forEach(([x, y], i) => {
    if (i) run += Math.hypot(x - dots[i - 1][0], y - dots[i - 1][1]);
    if (last.length && run - last.at(-1) < 17) return; last.push(run); if (Math.abs(x - cx) < (f < T.lifts[1] + 20 ? 176 : 106) && Math.abs(y - cy) < 64) return;
    const [px, py] = view.put(x, y); if (px < -40 || px > 1120) return;
    const pop = boing((f - from - i / 2) / 60 * 2, 11, 6); top.fillStyle = '#0acf83'; top.beginPath(); top.arc(px, py, 8 * Math.max(0, pop), 0, 7); top.fill();
  });
  top.restore();
}

let parts;
/** In the column of tasks the carried card is as wide as the others. */
/** On the phone it is a row under the others. */
const rowOf = (name, project, time, paint, day = 'Today') => `<div class="p-row" style="background: ${paint}"><i><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 12.5 4 4 8-9" stroke-dasharray="24" stroke-dashoffset="24"/></svg></i><span><b>${name}</b><small>${project}</small></span><span><b>${time}</b><small>${day}</small></span></div>`;
const inRow = f => over(f, T.stops[3] - 22, T.stops[3] + 2) * (1 - over(f, T.lifts[4] + 4, T.lifts[4] + 26));
function moveRows(f) {
  parts.rows.forEach((row, i) => {
    const up = boing((f - T.stops[3] + 26 - i * 8) / 60 * 1.5, 8, 6), t = f - T.stops[3] - TICKS[i], go = clamp((t - 16) / (REACH - 16)) ** 2.2, y = ROW.y + i * ROW.step;
    row.style.display = up > 0 && go < 1 ? '' : 'none';
    // Ticked, it draws back a little, and then it is gone into the day's bar.
    const press = Math.sin(clamp((t + 3) / 12) * Math.PI) * .04, back = Math.sin(clamp((t - 6) / 14) * Math.PI) * 9;
    row.style.transform = `translate(${ROW.x + (DAY[0] - ROW.x - 175) * go + back}px, ${y - ROW.tall / 2 + (DAY[1] - y) * go + (1 - up) * 26}px) scale(${mix((.8 + .2 * up) * (1 - press), .07, go)}) rotate(${go * -14}deg)`;
    row.style.opacity = clamp(up * 3);
    row.firstChild.style.background = t >= 0 ? '#0acf83' : '#fff'; row.firstChild.style.transform = `scale(${1 + .35 * Math.sin(clamp(t / 14) * Math.PI)})`;
    row.querySelector('path').style.strokeDashoffset = 24 * (1 - over(f, T.stops[3] + TICKS[i], T.stops[3] + TICKS[i] + 9));
  });
}
const inList = f => over(f, T.stops[0] - 20, T.stops[0] + 2) * (1 - over(f, T.lifts[1] + 4, T.lifts[1] + 28));
export function draw(f) {
  const view = camera(f), [blobs, soft] = bodies(f, view), isGoo = blobs.length > 0;
  paintGround(f);
  parts.world.style.transform = parts.far.style.transform = view.css;
  $('chat').style.display = f < T.snap + 10 ? '' : 'none'; $('board').style.display = f > 240 && f < T.melt ? '' : 'none';
  if (f < T.snap + 10) { moveChat(f); const drop = over(f, T.grab + 2, T.snap - 4); $('chat').style.transform = `translateY(${drop * 760}px) rotate(${drop * -7}deg)`; }
  if (f > 240 && f < T.melt) moveBoard(f);
  parts.far.style.display = f > T.lifts[0] && f < T.done ? '' : 'none';
  STOPS.slice(1).forEach(({ id }, n) => { const now = FILMS[id].filter(step => f >= T.stops[n + 1] + step).length; const near = f > T.lifts[n + 1] - 10 && f < (T.lifts[n + 2] || T.done) + 70; $(id).style.display = near ? '' : 'none'; [...$(id).querySelectorAll('img')].forEach((picture, i) => { picture.style.display = near && i === now ? '' : 'none'; }); }); // one picture at a time: together they fill the memory
  if (f > T.lifts[3] && f < T.lifts[4] + 80) moveRows(f);
  const fall = over(f, T.gather + 2, T.melt - 18); for (const panel of [...parts.far.children, $('board')]) panel.style.transform = `translateY(${fall * 1700}px)`;
  pour(blobs, soft, { back: view.back, lean: view.lean.map(v => v * (1 - over(f, T.gather, T.gather + 14))), unit: clamp(3.2 / view.s, .6, 2) });
  parts.cards.style.transform = view.css;
  for (const card of cards) {
    const el = parts.each[card.id], born = card.who ? card.who.c || 0 : T.snap - 6; // the words come as the pieces part
    if (f < born || card.who?.pop || f > T.melt) { el.style.display = 'none'; continue; }
    const [x, y, turn, size] = read(card, f), held = card.hand.held.some(([a, b]) => f >= a && f < b);
    el.style.display = ''; el.classList.toggle('goo', isGoo);
    if (card.id === 'print') { const k = inList(f), row = inRow(f); el.style.width = `${mix(mix(CARD, 314, k), 350, row)}px`; el.style.height = `${mix(mix(card.tall, 150, k), ROW.tall, row)}px`; el.querySelector('.k-slim').style.opacity = over(row, .35, .8); el.querySelector('.k-more').style.opacity = over(k, .7, 1); }
    el.style.zIndex = held ? 5 : 1;
    el.style.opacity = card.who ? 1 - over(f, T.gather + 2, T.gather + 20) : Math.min(over(f, T.snap - 4, T.snap + 12), 1 - over(f, T.gather + 2, T.gather + 20));
    const aside = !card.who && card.id !== 'print' && f < T.gather ? alone(f) : 0; if (aside) el.style.opacity = 1 - over(aside, .4, .95);
    el.style.transform = `translate(${x - aside * 900}px, ${y}px) rotate(${turn}rad) scale(${size}) translate(-50%, -50%)`;
    // A card has an edge, seen from the side the camera is on, and a shadow that falls further when it is up.
    const [lx, ly] = view.lean, edge = `color-mix(in srgb, ${COLOUR[card.id]} 74%, #000)`;
    el.firstElementChild.style.boxShadow = isGoo ? 'none' : `${[.25, .5, .75, 1].map(k => `${-lx * k}px ${-ly * k}px 0 ${edge}`).join(', ')}, ${held ? '0 22px 30px #0005' : '0 5px 12px #0002'}`;
  }
  const note = parts.note, said = blobs[0];
  note.style.display = f >= T.send && f < T.grab + 26 ? '' : 'none';
  if (f >= T.send && f < T.grab + 26) { const here = f < T.grab ? [said.x, said.y] : blend([0, 1].map(i => IDEA_AT[i] + CHAT.at[i]), IDEA_AT, 0); note.style.opacity = 1 - over(f, T.grab + 4, T.grab + 22); note.style.transform = `translate(${here[0]}px, ${here[1]}px) translate(-50%, -50%)`; }
  WORDS.forEach((word, i) => {
    const el = parts.words[i], on = f >= word.from && f < word.to + 14; el.style.display = on ? '' : 'none'; if (!on) return;
    [...el.children].forEach((line, n) => { line.firstChild.style.transform = `translateY(${(1 - out((f - word.from - n * 4) / 24)) * 118 - ease((f - word.to) / 13) * 118}%)`; });
  });
  top.clearRect(0, 0, W, H);
  const it = ball(f);
  paintMark(f, it);
  paintFlock(f);
  paintLine(f, view); paintStamps(f, view);
  burst(MIDDLE[0], MIDDLE[1], f, T.done, 3.4, 40);
  burst(TILE[0], TILE[1], f, T.let + 4, 1.6, 41);
  for (const hand of [...hands.slice(3), ...hands.slice(0, 3)]) paintHand(hand, f);
  for (const [id, at, y] of [['line', T.name + 14, 1108], ['print', T.name + 40, 1476]]) { const k = out((f - at) / 30); $(id).style.opacity = k * (id === 'print' ? .8 : 1); $(id).style.transform = `translateY(${y + (1 - k) * 40}px)`; }
}

window.ready = (async () => {
  const wanted = await (await fetch('/story/parts.json')).json();
  $('world').innerHTML = `<div id="chat" style="left: ${IDEA_AT[0] - CHAT.w / 2}px; top: ${IDEA_AT[1] - CHAT.h / 2}px; width: ${CHAT.w}px; height: ${CHAT.h}px">${chat()}</div><div id="board">${board()}</div>`;
  $('cards').innerHTML = `<div id="note">${TYPED}</div>${names.map(id => `<div class="hold" data-card="${id}" style="width: ${wideOf(id)}px; height: ${tallOf(id)}px"><article class="event kard k-${id}" style="background: ${COLOUR[id] || '#1abcfe'}">${FACES[id] || ''}</article></div>`).join('')}`;
  for (const word of WORDS) { const el = document.createElement('div'); el.className = 'words'; el.style.color = word.ink; el.innerHTML = word.lines.map(line => `<div><span>${line}</span></div>`).join(''); $('film').insertBefore(el, hold); }
  $('far').innerHTML = STOPS.slice(1).map(({ id, at, size }) => `<div class="panel" id="${id}" style="left: ${at[0]}px; top: ${at[1]}px; width: ${size[0]}px; height: ${size[1]}px">${wanted.films[id].map((_, n) => `<img decoding="sync" src="/story/view/${id}-${n}">`).join('')}${id === 'phone' ? ROWS.map(([name, project, time, paint]) => rowOf(name, project, time, paint)).join('') : ''}</div>`).join('');
  $('cards').querySelector('.k-print').insertAdjacentHTML('beforeend', `<div class="k-slim">${rowOf('Call the print shop', 'Sketchbook zine', '9:30 AM', COLOUR.print, 'Fri')}</div>`);
  parts = { rows: [...document.querySelectorAll('#phone > .p-row')], far: $('far'), world: $('world'), cards: $('cards'), note: $('note'), words: [...document.querySelectorAll('.words')], each: Object.fromEntries(names.map(id => [id, document.querySelector(`[data-card="${id}"]`)])) };
  await Promise.all(['300', '400', '500', '600', '700'].map(weight => document.fonts.load(`${weight} 40px Story`)));
  // The screens are only fetched here. All unpacked at once they are more than a small computer holds.
  await Promise.all([...document.images].map(image => image.closest('#far') ? image.complete || new Promise(done => { image.onload = image.onerror = done; }) : image.decode()));
  await Promise.all([...document.querySelectorAll('#film *')].map(el => getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)?.[1]).filter(Boolean).map(src => { const image = new Image(); image.src = src; return image.decode().catch(() => {}); }));
  simulate(); gatherFlock(); draw(0);
})();
window.draw = draw;
// Opened by hand with ?play, it plays.
if (location.search.includes('play')) window.ready.then(() => { const start = performance.now(); const next = () => { draw((performance.now() - start) / 1000 * 60 % LENGTH); requestAnimationFrame(next); }; next(); });
