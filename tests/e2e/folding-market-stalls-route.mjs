import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-stall-story]',
  btn = (k) => '[data-stall-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(btn(k))),
  memo = new WeakMap();
const snap = (p) =>
  p.locator(root).evaluate((n) => ({
    theta: +n.dataset.stallTheta,
    size: +n.dataset.stallSize,
    side: +n.dataset.stallSide,
    aim: +n.dataset.stallAim,
    hook: n.dataset.stallHooked === 'true',
    locked: n.dataset.stallLocked === 'true',
    load: +n.dataset.stallLoads,
    test: n.dataset.stallTested === 'true',
    drape: n.dataset.stallDraped === 'true',
    bars: [...n.querySelectorAll('[data-stall-rail]')].map((e) => [
      e.dataset.stallRail,
      e.firstElementChild.getAttribute('d'),
    ]),
    brace: n.querySelector('[data-stall-brace] path')?.getAttribute('d') ?? '',
    cloth:
      n
        .querySelector('[data-stall-awning]')
        ?.getAttribute('data-stall-awning') ?? '',
    goods: [...n.querySelectorAll('[data-stall-wares] image')].map(
      (e) => e.getAttribute('href').length,
    ),
  }));
async function lean(p, f, target) {
  for (let i = 0; i < 12; i++) {
    const t = (await snap(p)).theta;
    if (Math.abs(t - target) < 0.1) return;
    await hit(p, f, t < target ? 'right' : 'left');
  }
  throw Error('Did not lean to target ' + target);
}
async function make(p, f, i, observe) {
  const harbour = await atStoryHarbour(p),
    side = harbour ? i : 1 - i,
    size = harbour ? (i ? 0 : 2) : i ? 2 : 0,
    angle = (size - 1) * 24 * (side ? -1 : 1);
  if ((await snap(p)).side !== side) await hit(p, f, 'side');
  await hit(p, f, size === 2 ? 'large' : 'small');
  await lean(p, f, angle);
  await hit(p, f, 'hook');
  await observe?.(
    i ? 'flower-stall-with-one-pin' : 'berry-frame-and-free-diagonal',
  );
  await hit(p, f, 'pin');
  const fixed = await snap(p);
  assert.ok(fixed.locked);
  assert.ok(Math.abs(fixed.theta - angle) < 0.01);
  await hit(p, f, 'load');
  await hit(p, f, 'cloth');
  if (!harbour) await hit(p, f, 'colour');
  if (i || !harbour) await hit(p, f, 'load');
  const full = await snap(p);
  assert.equal(full.brace, fixed.brace);
  assert.ok(full.test && full.drape && full.goods.length === full.load);
  assert.ok(full.goods.every((n) => n > 3000));
  await observe?.(
    i
      ? 'flower-basket-on-the-braced-frame'
      : 'berry-basket-on-the-braced-frame',
  );
  await hit(p, f, 'keep');
  return full;
}
export const foldingMarketStalls = {
  root,
  home: btn('home'),
  replay: btn('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-stall-stage="0"]').waitFor();
    const t = await snap(p);
    assert.equal(t.theta, 8);
    assert.ok(!t.hook && !t.locked);
  },
  async wrong(p, f, observe) {
    await hit(p, f, 'hook');
    await hit(p, f, 'pin');
    assert.ok(!(await snap(p)).locked);
    await observe?.('rod-and-second-hole-still-apart');
    await hit(p, f, 'load');
    assert.ok(Math.abs((await snap(p)).theta) === 36);
    await lean(p, f, 8);
  },
  async first(p, f, observe) {
    memo.set(p, await make(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const kept = [memo.get(p), await make(p, f, 1, observe)];
    await p.locator(root + '[data-stall-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      const pic = p.locator('[data-stall-picture="' + i + '"]');
      await f(pic);
      assert.deepEqual(await snap(p), kept[i]);
      await hit(p, f, 'cloth');
      assert.equal((await snap(p)).drape, false);
      await hit(p, f, 'load');
      const changed = await snap(p);
      assert.notEqual(changed.load, kept[i].load);
      assert.equal(changed.brace, kept[i].brace);
      await f(pic);
      assert.deepEqual(await snap(p), kept[i]);
    }
    await observe?.('two-steady-finished-market-stalls');
  },
};
