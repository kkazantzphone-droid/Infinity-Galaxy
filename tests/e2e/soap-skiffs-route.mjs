import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-skiff-story]',
  btn = (k) => '[data-skiff-action="' + k + '"]',
  memo = new WeakMap();
const snap = (p) =>
  p.locator(root).evaluate((n) => {
    const b = n.querySelector('[data-skiff-boat]');
    return {
      x: +b.dataset.x,
      y: +b.dataset.y,
      angle: +b.dataset.angle,
      count: +n.dataset.skiffCount,
      ready: n.dataset.skiffReady === 'true',
      amount: +n.dataset.skiffAdd,
      wakes: [...n.querySelectorAll('[data-skiff-wake]')].map((e) =>
        e.getAttribute('d'),
      ),
      patches: n.querySelectorAll('[data-skiff-patch]').length,
      grain: n.querySelector('[data-skiff-grain="0"]').getAttribute('cx'),
      rope: n.querySelector('[data-skiff-tied]')?.getAttribute('d') ?? '',
      pier: n.querySelector('[data-skiff-landing]').getAttribute('href').length,
      boat: n.querySelector('[data-skiff-painted]').getAttribute('href').length,
    };
  });
async function hit(p, f, k) {
  await f(p.locator(btn(k)));
  await p.locator(root + '[data-skiff-busy="false"]').waitFor();
}
async function journey(p, f, stage, observe) {
  const harbour = await atStoryHarbour(p),
    seq = stage
      ? harbour
        ? ['bottom', 'bottom', 'bottom', 'middle']
        : ['bottom', 'bottom', 'middle', 'bottom']
      : harbour
        ? ['middle', 'middle', 'middle']
        : ['middle', 'top', 'middle'];
  for (let i = 0; i < seq.length; i++) {
    await hit(p, f, seq[i]);
    const t = await snap(p);
    assert.equal(t.count, i + 1);
    assert.equal(t.wakes.length, i + 1);
    assert.ok(t.wakes.at(-1).match(/L/g).length === 24);
    if (i === 0)
      await observe?.(
        stage ? 'kingfisher-cork-turning' : 'duckling-boat-leaves-a-wake',
      );
  }
  const arrived = await snap(p);
  assert.ok(
    arrived.ready && arrived.rope && arrived.boat > 3000 && arrived.pier > 3000,
  );
  await observe?.(
    stage
      ? 'second-journey-tied-at-kingfisher-pier'
      : 'first-journey-at-duckling-landing',
  );
  await hit(p, f, 'keep');
  return arrived;
}
export const soapSkiffs = {
  root,
  home: btn('home'),
  replay: btn('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-skiff-stage="0"]').waitFor();
    const t = await snap(p);
    assert.equal(t.x, 155);
    assert.equal(t.count, 0);
  },
  async wrong(p, f, observe) {
    const before = await snap(p);
    await hit(p, f, 'water');
    const one = await snap(p);
    await hit(p, f, 'repeat');
    const two = await snap(p);
    assert.ok(
      Math.abs(two.x - before.x) < 1 && one.amount === 1 && two.amount < 0.45,
    );
    await observe?.('two-dabs-in-the-same-open-water');
    await hit(p, f, 'blot');
    assert.equal((await snap(p)).patches, 0);
    for (let i = 0; i < 3; i++) await hit(p, f, 'undo');
    assert.deepEqual(await snap(p), before);
  },
  async first(p, f, observe) {
    memo.set(p, await journey(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const landings = [memo.get(p), await journey(p, f, 1, observe)];
    await p.locator(root + '[data-skiff-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-skiff-picture="' + i + '"]'));
      const end = landings[i];
      assert.deepEqual(await snap(p), end);
      await hit(p, f, 'first');
      const first = await snap(p);
      assert.equal(first.count, 0);
      assert.equal(first.rope, '');
      for (let j = 0; j < end.count; j++) await hit(p, f, 'step');
      assert.deepEqual(await snap(p), end);
    }
    assert.notDeepEqual(landings[0].wakes, landings[1].wakes);
    await observe?.('two-personal-cork-boat-journeys');
  },
};
