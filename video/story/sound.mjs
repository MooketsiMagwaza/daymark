// The story's sound: the same desk as the film's, on the story's own frames. Recordings: ../foley/README.md
import { mkdirSync, writeFileSync } from 'node:fs';
import { mixer } from '../tools/mixer.mjs';
import { CROWD, FPS, IDEA, LENGTH, T, TRIO } from './time.js';

const { play, wav } = mixer(LENGTH / FPS);
// The note is pulled out of nothing, and written on.
play('press', T.press, .6); play('sheet', T.press + 6, .4, { speed: 1.1 }); play('release', T.stretched, .5); play('drop', T.stretched + 1, .5);
[...IDEA].forEach((letter, i) => letter !== ' ' && play(`pencil${(i * 3) % 8}`, T.type + i * T.each, .42, { speed: .95 + (i * 7 % 5) * .04, pan: -.2 + i * .02 }));
// Three take hold, it stretches, it gives.
[0, 1, 2].forEach(i => play('press', T.grab + i * 3, .5, { pan: [-.4, .4, 0][i] }));
play('sheet', T.grab + 10, .4, { speed: .7 }); play('sheet', T.grab + 36, .5, { speed: .9 });
[0, 1, 2].forEach(i => play('drop', T.snap - 3 + i * 3, .6, { speed: 1.25 - i * .15, pan: [-.3, .3, 0][i] })); play('turn', T.snap - 2, .5);
play('turn', 296, .32, { speed: .8, soft: .3 });
TRIO.forEach(({ id }, i) => { const f = T.drops[id]; play('release', f, .5, { pan: i === 2 ? .3 : -.2 }); play('drop', f + 1, .65, { pan: i === 2 ? .3 : -.2, speed: 1 + i * .08 }); });
// Everyone. Small, and spread from left to right.
play('turn', T.out + 4, .45);
CROWD.forEach(({ a, b, c, d }, i) => { const pan = (i * 5 % 9) / 4.5 - .9, speed = 1.05 + (i % 4) * .07; play('lift', a + 6, .13, { pan }); play('drop', b, .32, { pan, speed }); play('press', c, .26, { pan }); play('release', d, .24, { pan }); play('drop', d + 1, .36, { pan, speed }); });
// One card, from place to place.
T.stops.forEach((stop, i) => { play('press', T.lifts[i], .4); play('lift', T.lifts[i] + 5, .3); play('release', stop, .45); play('drop', stop + 1, .6, { speed: 1 + i * .06 }); play('bell', stop + 2, .13, { soft: .3 }); });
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
