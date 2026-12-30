// Someone who saw an earlier film said: "my eyes are darting around just trying to figure out where I'm supposed to go."
// So this measures it. At every frame there is one place to look, and it must not jump, nor stand far from the words.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { APP, captionAt, captionPlace, captions, H, inPicture, leftCard, LENGTH, rightCard, shown, T, told, W } from '../src/direction.ts';

const read = name => JSON.parse(readFileSync(new URL(`../public/film/${name}.json`, import.meta.url)));
const takes = { idea: read('idea'), day: read('day'), page: read('page') };
const middle = ([x, y, w, h]) => [x + w / 2, y + h / 2];
/** The one thing to look at. While the news travels between the laptops, it is the drop. */
function subject(f) {
  const left = () => inPicture(f, takes, 'left', leftCard(f, takes));
  const right = () => inPicture(f, takes, 'right', rightCard(takes));
  if (f < T.drop) return middle(left());
  if (f >= T.told) return middle(right());
  const [a, b, k] = [middle(left()), middle(right()), told(f)];
  return a.map((value, i) => value + (b[i] - value) * k);
}
const scenes = Array.from({ length: T.scatter - T.note }, (_, i) => T.note + i);
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('the thing to look at never jumps', () => {
  let last = subject(T.note);
  for (const f of scenes.slice(1)) {
    const now = subject(f);
    assert.ok(far(now, last) < W * 0.045, `frame ${f}: it moves ${Math.round(far(now, last))} px at once`);
    last = now;
  }
});
test('it is always well inside the picture', () => {
  for (const f of scenes) {
    const [x, y] = subject(f);
    assert.ok(x > W * 0.15 && x < W * 0.85 && y > H * 0.2 && y < H * 0.8, `frame ${f}: ${Math.round(x)}, ${Math.round(y)}`);
  }
});
test('only one card is bright', () => {
  for (const f of scenes) assert.ok(shown('left', f) + shown('right', f) < 1.45, `frame ${f}`);
});
test('there is one line at a time, near its subject, in the picture, and read before anything moves', () => {
  for (const c of captions) {
    assert.ok(c.text.split(' ').length <= 4, c.text);
    assert.ok(Math.min(c.calm, c.to) - c.from >= 45, `${c.text}: only ${c.calm - c.from} frames to read it`);
    for (let f = c.from; f <= c.to; f += 1) {
      assert.equal(captions.filter(other => f >= other.from && f <= other.to).length, 1);
      const { x, bottom } = captionPlace(captionAt(f), f, takes);
      assert.ok(bottom > 130 && bottom < H * 0.75, `${c.text}: at ${Math.round(bottom)}`);
      assert.ok(far([x, bottom], subject(f)) < H * 0.48, `${c.text}, frame ${f}: ${Math.round(far([x, bottom], subject(f)))} px from its subject`);
    }
  }
});
test('the film ends with time to read the name', () => assert.ok(LENGTH - T.name > 180 && APP.w === 1280));
