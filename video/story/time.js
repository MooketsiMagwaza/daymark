// The story's one timeline, in frames at 60 a second. The picture and the sound both read it.
// It is cut to a song of 70 beats a minute, from its first second. The song stops twice, and both times the picture holds its breath:
// while the note is stretched, and while everything is squeezed into one ball. What was held lets go when the song comes back.
export const FPS = 60, LENGTH = 1440, W = 1080, H = 1920;
/** The frame a beat falls on. The first is almost at the start. */
export const beat = n => Math.round((.088 + n * .8573) * FPS);
export const T = {
  press: beat(0), stretched: beat(1), type: 66, each: 4.4, grab: beat(3), snap: beat(4),
  drops: { scan: beat(6), proof: beat(7), print: beat(8) },
  out: 432, lift: beat(13), stops: [beat(14), beat(15), beat(16)], gather: 850, melt: beat(18), done: beat(19.5), home: beat(21), name: beat(23), pull: beat(24), let: beat(25),
};
export const IDEA = 'Make a spring zine';
export const WORDS = [
  { from: -30, to: 148, lines: ['Got an idea?'], ink: '#fff' },
  { from: 154, to: 230, lines: ['Pull it apart.'], ink: '#fff' },
  { from: 240, to: 424, lines: ['Give it a day.'], ink: '#fff' },
  { from: 438, to: 670, lines: ['Do it together.'], ink: '#16151a' },
  { from: 684, to: 736, lines: ['On a page.'], ink: '#16151a' },
  { from: 742, to: 788, lines: ['On a canvas.'], ink: '#16151a' },
  { from: 794, to: 852, lines: ['In its project.'], ink: '#16151a' },
  { from: 1010, to: 1078, lines: ['Done.'], ink: '#16151a' },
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
/** The crowd: who carries what, where it is first put, and when it is picked up and put down, twice. */
export const CROWD = [
  { id: 'wire', name: 'Mia', tone: 'lilac', first: [1, 9.5], side: [-160, 900], a: 450, b: 492, c: 536, d: 582 },
  { id: 'images', name: 'Nico', tone: 'mint', first: [2, 9.8], side: [1240, 700], a: 456, b: 504, c: 544, d: 594 },
  { id: 'case', name: 'Leo', tone: 'yellow', first: [2, 16.2], side: [1240, 1500], a: 462, b: 514, c: 582, d: 627 },
  { id: 'grid', name: 'Ada', tone: 'sky', first: [1, 13.7], side: [-200, 1300], a: 466, b: 522, c: 574, d: 622 },
  { id: 'photos', name: 'Kai', tone: 'peach', first: [0, 14.3], side: [-200, 1650], a: 472, b: 528, c: 580, d: 634 },
  { id: 'knob', name: 'Zoe', tone: 'mint', first: [0, 9], side: [-200, 600], a: 472, b: 532, c: 612, d: 652 },
  { id: 'second', name: 'Tau', tone: 'peach', first: [4, 16.8], side: [1300, 1100], a: 468, b: 520, c: 604, d: 644 },
  { id: 'solder', name: 'Noor', tone: 'sky', first: [1, 17.6], side: [500, 2100], a: 478, b: 534, c: 616, d: 662 },
  { id: 'firmware', name: 'Ben', tone: 'yellow', first: [2, 19.2], side: [300, 2150], a: 482, b: 540, c: 600, d: 650 },
  { id: 'feedback', name: 'Ivy', tone: 'lilac', first: [3, 19.4], side: [900, 2100], a: 484, b: 542, c: 622, d: 668 },
];
export const TRIO = [
  { id: 'scan', name: 'Jun', tone: 'mint' }, { id: 'proof', name: 'Sofia', tone: 'peach' }, { id: 'print', name: 'Alex', tone: 'yellow' },
];
