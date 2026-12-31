// The story's one timeline, in frames at 60 a second. The picture and the sound both read it.
// It is cut to a song of 70 beats a minute, from its first second. The song stops three times, and each time the picture holds its breath:
// while the note is stretched, while the week hangs in the air, and while everything is squeezed into one ball. What was held lets go when the song comes back.
export const FPS = 60, LENGTH = 2263, W = 1080, H = 1920;
/** The frame a beat falls on. The first is almost at the start. */
export const beat = n => Math.round((.088 + n * .8573) * FPS);
export const T = {
  type: 6, each: 5.3, send: beat(2), grab: beat(3), snap: beat(4),
  drops: { scan: beat(7), proof: beat(9), print: beat(11) },
  // The last card is carried for a beat and a half, and lies still for two and a half.
  out: beat(11.5), slam: beat(19.5), lifts: [beat(20.5), beat(24.5), beat(28.5)], stops: [beat(22), beat(26), beat(30)],
  gather: 1673, melt: beat(34), done: beat(35.5), home: beat(37), name: beat(39), pull: beat(40), let: beat(41),
};
export const WORDS = [
  { from: -30, to: 148, lines: ['Got an idea?'], ink: '#fff' },
  { from: 154, to: 282, lines: ['Pull it apart.'], ink: '#fff' },
  { from: 324, to: 584, lines: ['Give it a day.'], ink: '#fff' },
  { from: 612, to: 1048, lines: ['Do it together.'], ink: '#16151a' },
  { from: 1076, to: 1256, lines: ['See what’s next.'], ink: '#16151a' },
  { from: 1282, to: 1462, lines: ['Write it down.'], ink: '#16151a' },
  { from: 1488, to: 1675, lines: ['Draw it out.'], ink: '#16151a' },
  { from: 1833, to: 1901, lines: ['Done.'], ink: '#16151a' },
];
/** The other places the last card is carried to: where each stands beside the calendar, and where on it the card is put. */
export const STOPS = [
  { id: 'tasks', card: [1181, 467] },
  { id: 'page', at: [1800, 100], size: [600, 690], card: [2262, 330] },
  { id: 'canvas', at: [2600, 400], size: [760, 640], card: [3130, 890] },
];
// On the calendar: which day (0 is Monday), which hour, and how tall.
export const PLACE = {
  scan: [2, 9.3, 230], proof: [3, 11.4, 150], print: [4, 9.4, 130],
  knob: [0, 9.2, 140], grid: [0, 10.9, 210], wire: [1, 9.9, 290], images: [3, 9.1, 160], case: [2, 11.7, 158],
  feedback: [0, 9, 90], second: [0, 9, 90], solder: [0, 9, 90], firmware: [0, 9, 90], more: [0, 9, 90],
};
/** The crowd: what is in the wrong place, and who puts it right. They all let go together. */
export const CROWD = [
  { id: 'wire', name: 'Mia', tone: 'lilac', first: [0, 9.5], c: 880, d: T.slam },
  { id: 'knob', name: 'Nico', tone: 'mint', first: [1, 12.1], c: 886, d: T.slam + 2 },
  { id: 'grid', name: 'Ada', tone: 'sky', first: [1, 9.3], c: 892, d: T.slam + 1 },
  { id: 'case', name: 'Leo', tone: 'yellow', first: [4, 11.1], c: 898, d: T.slam + 3 },
  { id: 'images', name: 'Kai', tone: 'peach', first: [0, 12.2], c: 904, d: T.slam + 4 },
];
/** These only join in when everything melts. */
export const QUIET = ['feedback', 'second', 'solder', 'firmware', 'more'].map(id => ({ id, pop: T.gather }));
export const TRIO = [
  { id: 'scan', name: 'Jun', tone: 'mint' }, { id: 'proof', name: 'Sofia', tone: 'peach' }, { id: 'print', name: 'Alex', tone: 'yellow' },
];
