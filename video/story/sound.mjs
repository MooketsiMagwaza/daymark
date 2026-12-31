// The story's sound: the same desk as the film's, on the story's own frames. Recordings: ../foley/README.md
import { mkdirSync, writeFileSync } from 'node:fs';
import { mixer } from '../tools/mixer.mjs';
import { CROWD, FILMS, FPS, LENGTH, T, TICKS, TRIO, votes, cut } from './time.js';

const { play, wav } = mixer(LENGTH / FPS);
// It is typed, sent, and liked.
[...'Let’s make a zine'].forEach((letter, i) => letter !== ' ' && play(i % 2 ? 'release' : 'press', T.type + i * T.each, .3, { speed: 1.3 + (i * 7 % 5) * .06, pan: -.2 + i * .02 }));
play('press', T.send - 3, .55, { pan: .2 }); play('lift', T.send, .4, { speed: 1.2 }); play('drop', T.send + 8, .4, { speed: 1.3 }); play('release', T.send + 18, .35, { speed: 1.5 }); play('release', T.send + 29, .35, { speed: 1.7 });
// Three take hold, it stretches, it gives.
[0, 1, 2].forEach(i => play('press', T.grab + i * 3, .5, { pan: [-.4, .4, 0][i] }));
play('sheet', T.grab + 10, .4, { speed: .7 }); play('sheet', T.grab + 36, .5, { speed: .9 });
[0, 1, 2].forEach(i => play('drop', T.snap - 3 + i * 3, .6, { speed: 1.25 - i * .15, pan: [-.3, .3, 0][i] })); play('turn', T.snap - 2, .5);
play('turn', 258, .32, { speed: .8, soft: .3 });
TRIO.forEach(({ id }, i) => { const f = T.drops[id]; play('release', f, .5, { pan: i === 2 ? .3 : -.2 }); play('drop', f + 1, .65, { pan: i === 2 ? .3 : -.2, speed: 1 + i * .08 }); });
// One card, from place to place.
T.stops.forEach((stop, i) => { play('press', T.lifts[i], .4); play('lift', T.lifts[i] + 5, .3); play('turn', T.lifts[i] + 8, .3, { speed: .9 + i * .04 }); play('release', stop, .45); play('drop', stop + 1, .6, { speed: 1 + i * .04 }); if (!i) play('bell', stop + 2, .13, { soft: .3 }); });
// What is done at each: the column fills and people join, boxes are ticked and words typed.
[0, 1, 2, 3].forEach(i => play('drop', T.lifts[0] + 14 + i * 9, .28, { pan: .4, speed: 1 + i * .1 }));
[0, 1, 2].forEach(i => play('release', votes[i], .28, { speed: 1.2 + i * .12 }));
const tap = (at, pan, speed = 1) => { play('press', at, .36, { pan, speed }); play('release', at + 5, .32, { pan, speed }); };
FILMS.page.slice(0, 2).forEach(at => tap(T.stops[1] + at, -.4));
for (let i = 0; i < 14; i += 1) play(i % 2 ? 'press' : 'release', T.stops[1] + 50 + i * 3, .16, { speed: 1.3 + (i * 7 % 5) * .06, pan: -.2 });
// The proof lifts out of the board. Two more copies fan open behind it.
play('lift', T.reveal + 6, .36);
play('sheet', T.reveal + 18, .42);
play('drop', T.cover, .45);
if (cut === 'press') {
  [20.75, 21.37, 22.42, 23.81, 24.18, 25.4, 26.42].forEach((t, i) =>
    play('turn', t * FPS, .33, { speed: .74 + .065 * i, pan: .65 * Math.cos(i * 2.3) }));
  for (let i = 0; i < 16; i++) play('sheet', 1624 - 2 * i, .11, { speed: 1 + i * .045, pan: i / 10 - .8 });
  play('drop', 1626, .81, { speed: .74 });
  [27.94,29.19,30.44,31.28,32.73,33.15,33.45].forEach((t, i) =>
    play('sheet', t * FPS, .43, { speed: .9 + i * .095, pan: i < 5 ? -.25 : .25 }));
} else for (const offset of [13, 26]) play('sheet', T.cover + offset, .29, { speed: 1.4 });
play('turn', T.pocket - 25, .42);
play('drop', T.pocket, .46);
TICKS.forEach((at, i) => {
  tap(at, .15, 1 + i * .08);
  play('bell', at + 2, i === 2 ? .32 : .13, { soft: .25, speed: 1 + i * .12 });
});
// Five notes come in one after another, and go down as one.
CROWD.forEach(({ c, d }, i) => { const pan = i / 2 - 1, speed = 1.05 + i * .07; play('lift', c + 4, .26, { pan, speed }); play('release', d, .3, { pan }); play('drop', d + 1, .5, { pan, speed }); });
// All of it into one, and one bell.
play('press', T.gather, .4); play('turn', T.gather + 6, .5, { speed: .75 }); play('sheet', T.gather + 24, .5, { speed: 1.3 });
play('drop', T.done - 12, .6, { speed: .85 }); play('bell', T.done, .34);
// The name.
play('turn', T.home, .45, { speed: 1.1 });
for (let i = 0; i < 26; i += 1) play(`pencil${i * 5 % 8}`, T.home + 32 + i * 2, .1 + i * .006, { pan: i / 13 - 1, speed: 1.2 });
play('drop', T.name, .6);
play('press', T.pull, .5, { pan: .1 }); play('sheet', T.pull + 10, .25, { speed: .8 }); play('release', T.let, .5, { pan: .1 }); play('drop', T.let + 2, .45, { speed: 1.2 });
const out = new URL(cut === 'vogue' ? '../out/story/' : '../out/story-' + cut + '/', import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL('sound.wav', out), wav());
