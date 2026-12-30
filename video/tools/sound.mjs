// The film's sound: a desk. Paper, a pencil, a trackpad, and one counter bell. Each hit stands on the frame where it can be seen.
import { readFileSync, writeFileSync } from 'node:fs';
import { LENGTH, T } from '../src/direction.ts';
import { mixer } from './mixer.mjs';

const { play, wav } = mixer(LENGTH / 60);
const idea = JSON.parse(readFileSync(new URL('../public/film/idea.json', import.meta.url)));
const click = (frame, loud = 0.5, pan = 0) => { play('press', frame, loud, { pan }); play('release', frame + 6, loud * 0.7, { pan }); };

// Seven letters arrive, then gather into one sheet.
for (let i = 0; i < 7; i += 1) play(`pencil${i}`, 10 + i * 4, 0.2, { pan: i / 6 - 0.5, soft: 0.3 });
play('turn', T.gather + 22, 0.42, { speed: 0.72 });
play('drop', T.note - 2, 0.5, { soft: 0.2 });
// One stroke for each letter that is written.
'Print the cover'.split('').forEach((letter, i) => letter !== ' ' && play(`pencil${(i * 3) % 8}`, T.type + i * 5, 0.42, { speed: 0.92 + ((i * 7) % 5) * 0.04, pan: -0.15 + i * 0.015 }));
click(412 + idea.marks.menu - idea.marks.reach, 0.42, 0.1);
click(T.become, 0.55, 0.1);
play('turn', T.become + 4, 0.5);
play('sheet', T.day, 0.3, { soft: 0.3 });
// Picked up, carried, put down.
play('press', T.lift, 0.55);
play('lift', T.lift + 5, 0.42);
play('release', T.drop, 0.5, { pan: -0.2 });
play('drop', T.drop + 1, 0.55, { pan: -0.2 });
// The other laptop is told.
play('bell', T.told, 0.13, { pan: 0.35, soft: 0.4 });
click(T.tick, 0.5);
play('pencil2', T.tick + 3, 0.4);
play('bell', T.tick + 6, 0.3);
// The card comes apart and spells the name.
play('turn', T.scatter + 14, 0.5, { speed: 0.8 });
play('sheet', T.scatter + 26, 0.3, { speed: 1.2, soft: 0.2 });
for (let i = 0; i < 7; i += 1) play(`pencil${i}`, T.name - 22 + i * 4, 0.16, { pan: i / 6 - 0.5, soft: 0.3 });
writeFileSync(new URL('../public/film/sound.wav', import.meta.url), wav());
