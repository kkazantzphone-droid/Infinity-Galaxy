import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-reel-story]',
  btn = (k) => '[data-reel-action="' + k + '"]',
  memo = new WeakMap();
const snap = (p) =>
  p.locator(root).evaluate((n) => {
    const wheel = n.querySelector('[data-reel-wheel]'),
      ribbon = n.querySelector('[data-reel-ribbon]');
    return {
      x: +wheel.dataset.x,
      spin: +wheel.dataset.spin,
      count: +n.dataset.reelCount,
      ready: n.dataset.reelReady === 'true',
      stage: +n.dataset.reelTrip,
      rope: ribbon?.getAttribute('d') ?? '',
      arm: +(ribbon?.dataset.arm ?? 0),
      trail: [...n.querySelectorAll('[data-reel-trail]')].map((e) =>
        e.getAttribute('d'),
      ),
      knot: n.querySelector('[data-reel-knot] path')?.getAttribute('d') ?? '',
      face: n.querySelector('[data-reel-face]').getAttribute('href').length,
      basket: n.querySelector('[data-reel-basket]').getAttribute('href').length,
    };
  });
const hit = async (p, f, k) => {
  await f(p.locator(btn(k)));
  await p.locator(root + '[data-reel-busy="false"]').waitFor();
};
async function park(p, f, stage, observe) {
  const harbour = await atStoryHarbour(p);
  await hit(p, f, stage ? 'high' : 'low');
  const before = await snap(p);
  assert.ok(before.arm * (stage ? -1 : 1) > 8);
  const short = harbour ? stage === 1 : stage === 0;
  await hit(p, f, short ? 'short' : 'long');
  if (short) {
    await observe?.(
      stage ? 'blue-reel-rolling-away' : 'cherry-reel-rolling-towards-hand',
    );
    await hit(p, f, 'short');
  }
  const t = await snap(p);
  assert.ok(t.ready && t.knot && t.face > 3000 && t.basket > 3000);
  assert.ok(t.trail.every((s) => s.match(/L/g).length === 40));
  assert.ok((t.x - before.x) * (stage ? -1 : 1) > 50);
  assert.ok(Math.abs(t.x - before.x - (stage ? 42 : 38) * t.spin) < 0.00001);
  await observe?.(
    stage ? 'bird-reel-at-the-picnic' : 'cherry-reel-at-the-picnic',
  );
  await hit(p, f, 'tie');
  return t;
}
export const ribbonReels = {
  root,
  home: btn('home'),
  replay: btn('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-reel-stage="0"]').waitFor();
    const t = await snap(p);
    assert.equal(t.x, 168);
    assert.equal(t.count, 0);
  },
  async wrong(p, f, observe) {
    const t = await snap(p);
    await hit(p, f, 'through');
    assert.ok(Math.abs((await snap(p)).arm) < 1e-8);
    await hit(p, f, 'long');
    const still = await snap(p);
    assert.ok(Math.abs(still.x - t.x) < 1e-8);
    await observe?.('ribbon-aimed-at-the-foot-of-reel');
    await hit(p, f, 'undo');
    await hit(p, f, 'high');
    await hit(p, f, 'short');
    assert.ok((await snap(p)).x < t.x - 10);
    await hit(p, f, 'undo');
  },
  async first(p, f, observe) {
    memo.set(p, await park(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const summaries = [memo.get(p), await park(p, f, 1, observe)];
    await p.locator(root + '[data-reel-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-reel-picture="' + i + '"]'));
      const end = summaries[i],
        kept = await snap(p);
      for (const key of [
        'x',
        'spin',
        'count',
        'knot',
        'trail',
        'face',
        'basket',
      ])
        assert.deepEqual(kept[key], end[key]);
      await hit(p, f, 'first');
      assert.equal((await snap(p)).trail.length, 0);
      for (let n = 0; n < end.count; n++) await hit(p, f, 'step');
      assert.deepEqual(await snap(p), kept);
    }
    await observe?.('two-personal-picnic-ribbons');
  },
};
