import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-hedda-story]',
  key = (k) => '[data-loop-key="' + k + '"]',
  memo = new WeakMap();
const snap = (p) =>
  p.locator(root).evaluate((n) => ({
    slide: +n.dataset.heddaPosition,
    volume: n.dataset.heddaVolume,
    ready: n.dataset.heddaReady === 'true',
    lens: [...n.querySelectorAll('[data-loop-path]')].map((e) => [
      +e.dataset.length,
      e.querySelector('path').getAttribute('d'),
    ]),
    plume: n.querySelector('[data-loop-plume]').getAttribute('transform'),
    friend: n.querySelector('[data-loop-friend]').getAttribute('href').length,
    pump: n.querySelector('[data-loop-pump] image').getAttribute('href').length,
    handle: n.querySelector('[data-loop-handle]').getAttribute('transform'),
  }));
const hit = async (p, f, k) => {
  await f(p.locator(key(k)));
  await p.locator(root + '[data-hedda-busy="false"]').waitFor();
};
async function make(p, f, i, observe) {
  const harbour = await atStoryHarbour(p),
    start = await snap(p);
  let direction = harbour ? 'shorter' : 'longer',
    steps = i ? 2 : 3;
  for (let j = 0; j < steps; j++) await hit(p, f, direction);
  const moved = await snap(p);
  assert.ok(
    Math.abs(
      moved.lens[1][0] - start.lens[1][0] - 2 * (moved.slide - start.slide),
    ) < 1e-8,
  );
  assert.deepEqual(moved.lens[0], start.lens[0]);
  await hit(p, f, 'play');
  const result = await snap(p);
  assert.ok(result.ready);
  assert.ok(i ? +result.volume < 0.01 : +result.volume > 0.9);
  await observe?.(
    i ? 'mouse-and-the-quiet-feather' : 'bird-and-the-dancing-feather',
  );
  await hit(p, f, 'keep');
  return result;
}
export const listeningLoops = {
  root,
  home: key('home'),
  replay: key('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-hedda-stage="0"]').waitFor();
    const t = await snap(p);
    assert.equal(t.slide, 340);
    assert.equal(t.volume, '');
  },
  async wrong(p, f, observe) {
    await hit(p, f, 'play');
    const weak = await snap(p);
    assert.ok(+weak.volume < 0.1 && !weak.ready);
    await observe?.('opposite-pressure-orders-at-the-horn');
  },
  async first(p, f, observe) {
    memo.set(p, await make(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const saved = [memo.get(p), await make(p, f, 1, observe)];
    await p.locator(root + '[data-hedda-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-loop-picture="' + i + '"]'));
      assert.deepEqual(await snap(p), saved[i]);
      await hit(p, f, 'sceneSound');
      assert.deepEqual(await snap(p), saved[i]);
    }
    await observe?.('two-woodland-calls-with-their-original-pipes');
  },
};
