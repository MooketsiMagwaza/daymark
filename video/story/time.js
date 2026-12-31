// The story's one timeline, in frames at 60 a second. The picture and the sound both read it.
// It is cut to a song of 70 beats a minute, from its first second. The song stops three times, and each time the picture holds its breath:
// while the message is stretched, while five notes hang in the air, and while everything is squeezed into one ball. What was held lets go when the song comes back.
export const FPS = 60, LENGTH = 2263, W = 1080, H = 1920;
/** The frame a beat falls on. The first is almost at the start. */
export const beat = n => Math.round((.088 + n * .8573) * FPS);
export const T = {
  type: 6, each: 5.3, send: beat(2), grab: beat(3), snap: beat(4),
  // The three land in one rattle, inside a beat. The week is seen for two seconds and a bit, and then the card moves on.
  drops: { scan: beat(6), proof: beat(6.25), print: beat(6.5) },
  // From then on one card is carried from place to place. The song comes back while it is on the canvas, and there five notes land at once.
  slam: beat(19.5),
  lifts: [beat(7.5), beat(10.75), beat(14.5), beat(20.75), beat(26.5)],
  stops: [beat(9), beat(12), beat(16), beat(22.25), beat(28)],
  gather: 1673, melt: beat(34), done: beat(35.5), home: beat(37), name: beat(39), pull: beat(40), let: beat(41),
};
const WHITE = '#fff', BLACK = '#16151a', say = (from, to, line, ink) => ({ from, to, lines: [line], ink }), until = n => T.lifts[n] + 4, since = n => T.lifts[n] + 26;
export const WORDS = [
  say(-30, 148, 'Got an idea?', WHITE), say(154, 250, 'Pull it apart.', WHITE), say(280, until(0), 'Give it a day.', WHITE),
  say(since(0), until(1), 'See what’s next.', BLACK), say(since(1), until(2), 'Write it down.', BLACK), say(since(2), until(3), 'Make it together.', WHITE),
  say(since(3), until(4), 'Take it with you.', BLACK), say(since(4), 1675, 'Watch it grow.', BLACK),
  say(1833, 1901, 'Done.', BLACK),
];
/** The other places the last card is carried to: where each stands beside the calendar, and where on it the card is put. */
export const STOPS = [
  { id: 'tasks', card: [1181, 467] },
  { id: 'page', at: [1800, 100], size: [600, 690], card: [2262, 330] },
  { id: 'canvas', at: [2700, 250], size: [660, 780], card: [3240, 712] },
  { id: 'phone', at: [3800, 0], size: [330, 677], card: [3965, 652], calm: true },
  { id: 'projects', at: [4700, 60], size: [640, 740], card: [5210, 690] },
];
// On the calendar: which day (0 is Monday), which hour, and how tall. The second list was there already, and stays where it is.
export const PLACE = { scan: [2, 9.3, 230], proof: [3, 11.4, 150], print: [4, 9.4, 130] };
export const FILLED = { knob: [0, 9.2, 140], grid: [0, 10.9, 210], wire: [1, 9.9, 290], images: [3, 9.1, 160], case: [2, 11.7, 158] };
/** Five people, and the note each brings to the canvas: where on the canvas it goes, how tall it is, and when it comes. They all let go together. */
export const CROWD = [
  { id: 'rain', name: 'Mia', tone: 'lilac', at: [106, 503], tall: 122, c: beat(16.75), d: T.slam },
  { id: 'ink', name: 'Nico', tone: 'mint', at: [270, 503], tall: 122, c: beat(17), d: T.slam + 1 },
  { id: 'fold', name: 'Ada', tone: 'sky', at: [106, 635], tall: 122, c: beat(17.25), d: T.slam + 2 },
  { id: 'title', name: 'Leo', tone: 'yellow', at: [270, 635], tall: 122, c: beat(17.5), d: T.slam + 3 },
  { id: 'vote', name: 'Kai', tone: 'peach', at: [434, 635], tall: 122, c: beat(17.75), d: T.slam + 4 },
];
/** These only join in when everything melts. */
export const QUIET = ['feedback', 'second', 'solder', 'firmware', 'more'].map(id => ({ id, pop: T.gather }));
export const TRIO = [
  { id: 'scan', name: 'Jun', tone: 'mint' }, { id: 'proof', name: 'Sofia', tone: 'peach' }, { id: 'print', name: 'Alex', tone: 'yellow' },
];
/** While the card lies still, somebody uses the place. What they do was filmed in the app (see render.mjs); here is when, in frames after the card is down. */
const eighth = beat(4.5) - beat(4), each = (from, many, apart) => Array.from({ length: many }, (_, i) => Math.round(from + i * apart));
/** On the phone: when each of the three is ticked, and how long after that it reaches the day's bar. */
export const TICKS = [39, 77, 116], REACH = 32, ROLL = 8;
export const FILMS = { page: [18, 34, ...each(50, 7, 6)], canvas: [], phone: TICKS.flatMap(at => each(at + REACH, ROLL, 3)), projects: each(eighth, 4, eighth) };
