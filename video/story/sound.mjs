// The story's sound: the same desk as the film's, on the story's own frames. Recordings: ../foley/README.md
import { mkdirSync, writeFileSync } from 'node:fs';
import { mixer } from '../tools/mixer.mjs';
import { CROWD, FPS, LENGTH, T, TRIO, beat } from './time.js';

const { play, wav } = mixer(LENGTH / FPS);
// It is typed, sent, and liked.
[...'Let’s make a zine'].forEach((letter, i) => letter !== ' ' && play(i % 2 ? 'release' : 'press', T.type + i * T.each, .3, { speed: 1.3 + (i * 7 % 5) * .06, pan: -.2 + i * .02 }));
play('press', T.send - 3, .55, { pan: .2 }); play('lift', T.send, .4, { speed: 1.2 }); play('drop', T.send + 8, .4, { speed: 1.3 }); play('release', T.send + 18, .35, { speed: 1.5 }); play('release', T.send + 29, .35, { speed: 1.7 });
// Three take hold, it stretches, it gives.
[0, 1, 2].forEach(i => play('press', T.grab + i * 3, .5, { pan: [-.4, .4, 0][i] }));
play('sheet', T.grab + 10, .4, { speed: .7 }); play('sheet', T.grab + 36, .5, { speed: .9 });
[0, 1, 2].forEach(i => play('drop', T.snap - 3 + i * 3, .6, { speed: 1.25 - i * .15, pan: [-.3, .3, 0][i] })); play('turn', T.snap - 2, .5);
play('turn', 296, .32, { speed: .8, soft: .3 });
TRIO.forEach(({ id }, i) => { const f = T.drops[id]; play('release', f, .5, { pan: i === 2 ? .3 : -.2 }); play('drop', f + 1, .65, { pan: i === 2 ? .3 : -.2, speed: 1 + i * .08 }); });
// Everyone. Small, and spread from left to right.
play('turn', T.out + 4, .45);
CROWD.forEach(({ c, d }, i) => { const pan = (i * 5 % 9) / 4.5 - .9, speed = 1.05 + (i % 4) * .07; play('press', c, .26, { pan }); play('release', d, .24, { pan }); play('drop', d + 1, .36, { pan, speed }); });
// One card, from place to place.
T.stops.forEach((stop, i) => { play('press', T.lifts[i], .4); play('lift', T.lifts[i] + 5, .3); play('release', stop, .45); play('drop', stop + 1, .6, { speed: 1 + i * .06 }); play('bell', stop + 2, .13, { soft: .3 }); });
// What is done at each place: the column fills, boxes are ticked, words are typed, notes are put down.
[0, 1, 2, 3].forEach(i => play('drop', beat(12.5 + i * .5) + 6, .3, { pan: .4, speed: 1 + i * .1 }));
play('press', beat(23) + 6, .3); [0, 1, 2].forEach(i => play('release', beat(23.5 + i * .25), .28, { speed: 1.2 + i * .12 }));
const [, turned, drawn] = T.stops;
[22, 44].forEach(at => { play('press', turned + at, .4, { pan: -.4 }); play('release', turned + at + 5, .35, { pan: -.4 }); });
for (let i = 0; i < 14; i += 1) play(i % 2 ? 'press' : 'release', turned + 60 + i * 3.4, .16, { speed: 1.3 + (i * 7 % 5) * .06, pan: -.2 });
[18, 58].forEach((at, n) => { play('drop', drawn + at, .4, { pan: -.4 + n * .2, speed: 1.2 }); for (let i = 0; i < 6; i += 1) play(i % 2 ? 'press' : 'release', drawn + at + 9 + i * 3.4, .16, { speed: 1.35, pan: -.3 }); });
// All of it into one, and one bell.
play('press', T.gather, .4); play('turn', T.gather + 6, .5, { speed: .75 }); play('sheet', T.gather + 24, .5, { speed: 1.3 });
play('drop', T.done - 12, .6, { speed: .85 }); play('bell', T.done, .34);
// The name.
play('turn', T.home, .45, { speed: 1.1 });
for (let i = 0; i < 26; i += 1) play(`pencil${i * 5 % 8}`, T.home + 32 + i * 2, .1 + i * .006, { pan: i / 13 - 1, speed: 1.2 });
play('drop', T.name, .6);
play('press', T.pull, .5, { pan: .1 }); play('sheet', T.pull + 10, .25, { speed: .8 }); play('release', T.let, .5, { pan: .1 }); play('drop', T.let + 2, .45, { speed: 1.2 });
const out = new URL('../out/story/', import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL('sound.wav', out), wav());
