// The story's one timeline, in frames at 60 a second. The picture and the sound both read it.
// It is cut to a song of 70 beats a minute, from its first second. The song stops three times, and each time the picture holds its breath:
// while the note is stretched, while the week hangs in the air, and while everything is squeezed into one ball. What was held lets go when the song comes back.
export const FPS = 60, LENGTH = 2263, W = 1080, H = 1920;
/** The frame a beat falls on. The first is almost at the start. */
export const beat = n => Math.round((.088 + n * .8573) * FPS);
export const T = {
  press: beat(0), stretched: beat(1), type: 66, each: 4.4, grab: beat(3), snap: beat(4),
  drops: { scan: beat(7), proof: beat(9), print: beat(11) },
  // The last card is carried for a beat and a half, and lies still for two and a half.
  out: beat(11.5), slam: beat(19.5), lifts: [beat(20.5), beat(24.5), beat(28.5)], stops: [beat(22), beat(26), beat(30)],
  gather: 1673, melt: beat(34), done: beat(35.5), home: beat(37), name: beat(39), pull: beat(40), let: beat(41),
};
export const IDEA = 'Make a spring zine';
export const WORDS = [
  { from: -30, to: 148, lines: ['Got an idea?'], ink: '#fff' },
  { from: 154, to: 282, lines: ['Pull it apart.'], ink: '#fff' },
  { from: 296, to: 584, lines: ['Give it a day.'], ink: '#fff' },
  { from: 612, to: 1048, lines: ['Do it together.'], ink: '#16151a' },
  { from: 1076, to: 1256, lines: ['On a page.'], ink: '#16151a' },
  { from: 1282, to: 1462, lines: ['On a canvas.'], ink: '#16151a' },
  { from: 1488, to: 1675, lines: ['In its project.'], ink: '#16151a' },
  { from: 1833, to: 1901, lines: ['Done.'], ink: '#16151a' },
];
/** The other places the last card is carried to: where each stands beside the calendar, and where on it the card is put. */
export const STOPS = [
  { id: 'page', at: [1330, -260], size: [600, 690], card: [1700, 215] },
  { id: 'canvas', at: [2130, 40], size: [760, 640], card: [2580, 515] },
  { id: 'project', at: [3080, -240], size: [760, 640], card: [3330, 210] },
];
// On the calendar: which day (0 is Monday), which hour, and how tall. These are the sample's own.
export const PLACE = {
  scan: [3, 10.5, 188], proof: [3, 15, 140], print: [4, 11, 92], knob: [0, 11, 92], grid: [0, 14, 188], firmware: [0, 18, 188],
  images: [1, 10, 140], photos: [1, 15, 140], wire: [2, 9.5, 188], case: [2, 14, 236], solder: [2, 19, 116], feedback: [3, 18, 68], second: [4, 14, 188],
};
/** The crowd: who carries what, where it is first put, and when it is picked up and put down, twice. The second time they all let go together. */
export const CROWD = [
  { id: 'wire', name: 'Mia', tone: 'lilac', first: [1, 9.5], side: [-160, 900], a: 634, b: beat(13), c: 868, d: T.slam },
  { id: 'images', name: 'Nico', tone: 'mint', first: [2, 9.8], side: [1240, 700], a: 688, b: beat(14), c: 876, d: T.slam + 2 },
  { id: 'case', name: 'Leo', tone: 'yellow', first: [2, 16.2], side: [1240, 1500], a: 738, b: beat(15), c: 886, d: T.slam + 1 },
  { id: 'grid', name: 'Ada', tone: 'sky', first: [1, 13.7], side: [-200, 1300], a: 766, b: beat(15.5), c: 894, d: T.slam + 3 },
  { id: 'photos', name: 'Kai', tone: 'peach', first: [0, 14.3], side: [-200, 1650], a: 790, b: beat(16), c: 902, d: T.slam + 4 },
];
/** The rest of the week is there already. Nobody has to bring it. */
export const QUIET = [{ id: 'knob', pop: 640 }, { id: 'feedback', pop: 648 }, { id: 'second', pop: 656 }, { id: 'solder', pop: 664 }, { id: 'firmware', pop: 672 }];
export const TRIO = [
  { id: 'scan', name: 'Jun', tone: 'mint' }, { id: 'proof', name: 'Sofia', tone: 'peach' }, { id: 'print', name: 'Alex', tone: 'yellow' },
];
