// The story's one timeline, in frames at 60 a second. The picture and the sound both read it.
// The same shots can play against four different recordings. The music stays local.
export const cut = typeof window === 'undefined'
  ? process.env.STORY_CUT || 'vogue'
  : new URLSearchParams(location.search).get('cut') || 'vogue';
const timing = {
  press: { origin: 0, step: 1, length: 3000 },
  vogue: { origin: .035, step: 120 / 129, length: 2206 },
  original: { origin: .088, step: .8573, length: 2263 },
  kt: { origin: .2, step: 120 / 127, length: 2346 },
}[cut];
if (!timing) throw new Error('Unknown story cut');
export const FPS = 60, LENGTH = timing.length, W = 1080, H = 1920;
export const beat = n => Math.round((timing.origin + n * timing.step) * FPS);
export const beatAt = frame => Math.floor((frame / FPS - timing.origin) / timing.step);
// Send, snap, first drop, board changes, map landing, print, pocket, checks and finish.
const cues = {
  press: {
    send: 1.7, snap: 3.43, drops: [5.37,5.55,5.74], lifts: [6.7,9.62,12.38], stops: [8,10.73,13.6],
    notes: [14.08,14.7,15.11,15.75,16.37], slam: 18.04, reveal: 19.09, cover: 20.06, pocket: 35.23,
    checks: [36.48,37.94,39.4], gather: 40.44, melt: 42.1, done: 43.77,
  },
  vogue: {
    send: 2, snap: 3.75, drops: [5.5,5.75,6], lifts: [7,10,13], stops: [8.25,11,14.5],
    notes: [15,15.5,16,16.5,17], slam: 18.25, reveal: 19.25, cover: 20.5, pocket: 22.5,
    checks: [23.75,25.25,26.75], gather: 28.5, melt: 30, done: 31.75,
  },
  original: {
    send: 2, snap: 4, drops: [6,6.25,6.5], lifts: [7.5,10.75,14], stops: [9,12,15.5],
    notes: [16,16.5,17,17.5,18], slam: 19.5, reveal: 20.5, cover: 22, pocket: 24,
    checks: [26,28,30], gather: 32.5, melt: 34, done: 35.5,
  },
  kt: {
    send: 2, snap: 3.5, drops: [6,6.25,6.5], lifts: [7.25,10.5,14], stops: [8.5,12,15.5],
    notes: [16,16.5,17,17.5,18], slam: 20, reveal: 21, cover: 22.5, pocket: 24.5,
    checks: [26,27.5,29], gather: 30.5, melt: 32, done: 34,
  },
}[cut];
const done = beat(cues.done);
export const T = {
  type: 6, each: 5.3, send: beat(cues.send), grab: 160, snap: beat(cues.snap),
  drops: Object.fromEntries(['scan','proof','print'].map((id, i) => [id, beat(cues.drops[i])])),
  slam: beat(cues.slam), lifts: cues.lifts.map(beat), stops: cues.stops.map(beat),
  reveal: beat(cues.reveal), cover: beat(cues.cover), pocket: beat(cues.pocket),
  gather: beat(cues.gather), melt: beat(cues.melt), done,
  home: done + 77, name: done + 180, pull: done + 232, let: done + 283,
};
export const votes = [0,1,2].map(i => beat(cues.stops[0] + .5 + i * .25));
const WHITE = '#fff', BLACK = '#16151a', say = (from, to, line, ink) => ({ from, to, lines: [line], ink }), until = n => T.lifts[n] + 4, since = n => T.lifts[n] + 26;
export const WORDS = [
  say(-30, 148, 'Got an idea?', WHITE), say(154, 250, 'Pull it apart.', WHITE), say(280, until(0), 'Give it a day.', WHITE),
  say(since(0), until(1), 'Set priorities.', BLACK), say(since(1), until(2), 'Plan the print.', BLACK),
  say(since(2), T.reveal, 'Build a cover.', WHITE), say(T.reveal + 14, cut === 'press' ? T.cover + 25 : T.pocket - 35, 'Form Nº 01.', WHITE),
  say(T.pocket - 12, T.gather - 6, 'Off to print.', BLACK),
  say(T.done + 2, T.done + 70, 'Done.', BLACK),
];
/** The other places the last card is carried to: where each stands beside the calendar, and where on it the card is put. */
export const STOPS = [
  { id: 'tasks', card: [1181, 467] },
  { id: 'page', at: [1800, 100], size: [600, 690], card: [2262, 330], calm: true },
  { id: 'canvas', at: [2700, 250], size: [660, 780], card: [3235, 820], calm: true },
];
// On the calendar: which day (0 is Monday), which hour, and how tall. The second list was there already, and stays where it is.
export const PLACE = { scan: [2, 9.3, 230], proof: [3, 11.4, 150], print: [4, 9.4, 130] };
export const FILLED = { knob: [0, 9.2, 140], grid: [0, 10.9, 210], wire: [1, 9.9, 290], images: [3, 9.1, 160], case: [2, 11.7, 158] };
/** Five people, and the note each brings to the canvas: where on the canvas it goes, how tall it is, and when it comes. They all let go together. */
export const CROWD = [
  { id: 'shape', name: 'Mia', tone: 'lilac', at: [125, 195], tall: 122, c: beat(cues.notes[0]), d: T.slam },
  { id: 'ink', name: 'Nico', tone: 'mint', at: [525, 195], tall: 122, c: beat(cues.notes[1]), d: T.slam + 1 },
  { id: 'fold', name: 'Ada', tone: 'sky', at: [125, 560], tall: 122, c: beat(cues.notes[2]), d: T.slam + 2 },
  { id: 'title', name: 'Leo', tone: 'yellow', at: [326, 629], tall: 122, c: beat(cues.notes[3]), d: T.slam + 3 },
  { id: 'vote', name: 'Kai', tone: 'peach', at: [540, 367], tall: 122, c: beat(cues.notes[4]), d: T.slam + 4 },
];
/** These only join in when everything melts. */
export const QUIET = ['feedback', 'second', 'solder', 'firmware', 'more'].map(id => ({ id, pop: T.gather }));
export const TRIO = [
  { id: 'scan', name: 'Jun', tone: 'mint' }, { id: 'proof', name: 'Sofia', tone: 'peach' }, { id: 'print', name: 'Alex', tone: 'yellow' },
];
/** While the card lies still, somebody uses the place. What they do was filmed in the app (see render.mjs); here is when, in frames after the card is down. */
const each = (from, many, apart) => Array.from({ length: many }, (_, i) => Math.round(from + i * apart));
export const FILMS = { page: [18, 34, ...each(50, 7, 6)], canvas: [] };
export const TICKS = cues.checks.map(beat);
