import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-hilde-story]',
  btn = (k) => '[data-hilde-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(btn(k))),
  memo = new WeakMap(),
  settled = (p) => p.locator(root + '[data-hilde-busy="false"]').waitFor(),
  choose = (p, f, i) => f(p.locator('[data-hilde-choose="' + i + '"]'));
const snap = (p) =>
  p.locator(root).evaluate((n) => ({
    at: n.dataset.hildeAt,
    record: n.dataset.hildeRecord,
    trail: [...n.querySelectorAll('[data-hilde-track]')].map((e) => [
      e.dataset.source,
      e.dataset.end,
      e.dataset.contact,
      e.dataset.ink,
      e.firstElementChild.getAttribute('d'),
    ]),
    friends: [...n.querySelectorAll('[data-hilde-skater]')].map((e) => [
      +e.dataset.centreX,
      +e.dataset.centreY,
    ]),
    lanterns: [...n.querySelectorAll('[data-hilde-lantern]')].map((e) => [
      e.dataset.cell,
      e.dataset.lit,
    ]),
    raised: [...n.querySelectorAll('[data-hilde-raised] image')].map((e) => [
      +e.getAttribute('x'),
      +e.getAttribute('y'),
      +e.getAttribute('width'),
      +e.getAttribute('height'),
    ]),
    sprites: [...n.querySelectorAll('[data-hilde-skater] image')].map(
      (e) => e.getAttribute('href').length,
    ),
  }));
async function go(p, f, i, d) {
  await choose(p, f, i);
  await hit(p, f, d);
  await settled(p);
}
async function dance(p, f, stage, observe) {
  const harbour = await atStoryHarbour(p),
    colours = harbour
      ? ['peach', 'mint', 'violet']
      : ['violet', 'peach', 'mint'];
  if (!harbour) {
    const who = stage ? 0 : 1,
      dir = stage ? 'up' : 'left';
    await go(p, f, who, dir);
    await hit(p, f, 'undo');
  }
  const route = stage
    ? [
        [0, 'right'],
        [1, 'left'],
        [1, 'down'],
        [0, 'left'],
        [0, 'up'],
      ]
    : [
        [1, 'up'],
        [0, 'right'],
        [1, 'right'],
      ];
  for (const [j, [who, d]] of route.entries()) {
    const col = colours[j % 3];
    await f(p.locator('[data-hilde-colour="' + col + '"]'));
    await go(p, f, who, d);
    const t = await snap(p);
    assert.equal(t.trail.length, j + 1);
    assert.equal(t.trail.at(-1)[3], col);
    if (t.trail.at(-1)[2] === 'friend') {
      assert.equal(
        Math.hypot(
          t.friends[0][0] - t.friends[1][0],
          t.friends[0][1] - t.friends[1][1],
        ),
        85,
      );
      await observe?.(
        stage
          ? 'rings-touch-on-pinecone-pond'
          : 'poppy-stops-hilde-by-the-lantern',
      );
    }
  }
  const kept = await snap(p);
  assert.ok(kept.lanterns.every((e) => e[1] === 'true'));
  assert.equal(kept.raised.length, 2);
  assert.ok(
    kept.raised.every(
      (r, i) => r[2] >= 40 && r[1] + r[3] / 2 < kept.friends[i][1] - 45,
    ),
  );
  assert.ok(kept.sprites.every((x) => x > 2000));
  await observe?.(stage ? 'pinecone-pond-ready' : 'lamplight-pond-ready');
  await hit(p, f, 'keep');
  return kept;
}
export const iceSkatingFriends = {
  root,
  home: btn('home'),
  replay: btn('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-hilde-stage="0"]').waitFor();
    assert.equal((await snap(p)).at, '5,18');
  },
  async wrong(p, f, observe) {
    await go(p, f, 0, 'right');
    const s = await snap(p);
    assert.equal(s.at, '9,18');
    assert.deepEqual(s.trail[0].slice(0, 3), ['5', '9', 'edge']);
    assert.equal(s.lanterns[0][1], 'false');
    await observe?.('hilde-glides-past-the-midpond-light');
    await hit(p, f, 'undo');
    assert.equal((await snap(p)).at, '5,18');
  },
  async first(p, f, observe) {
    memo.set(p, await dance(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const both = [memo.get(p), await dance(p, f, 1, observe)];
    await p.locator(root + '[data-hilde-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-hilde-picture="' + i + '"]'));
      assert.deepEqual(await snap(p), both[i]);
      await hit(p, f, 'first');
      assert.equal((await snap(p)).trail.length, 0);
      for (const [j, t] of both[i].trail.entries()) {
        await hit(p, f, 'next');
        assert.deepEqual((await snap(p)).trail[j], t);
      }
      assert.deepEqual(await snap(p), both[i]);
    }
    await observe?.('two-personal-skating-postcards');
  },
};
