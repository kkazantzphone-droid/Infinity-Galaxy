import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-rakel-story]',
  btn = (k) => '[data-rakel-action="' + k + '"]',
  memo = new WeakMap();
const settle = (p) => p.locator(root + '[data-rakel-busy="false"]').waitFor();
const hit = async (p, f, k) => {
  await f(p.locator(btn(k)));
  await settle(p);
};
const read = (p) =>
  p.locator(root).evaluate((n) => ({
    stage: +n.dataset.rakelStage,
    mounted: n.dataset.rakelMounted === 'true',
    turns: +n.dataset.rakelTurns,
    position: +n.dataset.rakelPosition,
    gap: +n.dataset.rakelGap,
    washer: n.dataset.rakelWasher,
    angle: +n.dataset.rakelAngle,
    response: n.dataset.rakelResponse,
    nut: n.querySelector('[data-rakel-nut]')?.getAttribute('transform'),
  }));
async function repair(p, f, i, observe) {
  const harbour = await atStoryHarbour(p),
    washer = harbour === Boolean(i) ? 'thin' : 'thick';
  await f(p.locator('[data-rakel-choice="' + washer + '"]'));
  await hit(p, f, 'fit');
  const before = await read(p);
  assert.ok(before.mounted);
  const inward = i ? 'ccw' : 'cw',
    outward = i ? 'cw' : 'ccw';
  await hit(p, f, outward);
  assert.equal((await read(p)).turns, 0);
  await hit(p, f, inward);
  let w = await read(p);
  assert.equal(before.position - w.position, i ? 3.5 : 4);
  await hit(p, f, 'spin');
  assert.equal((await read(p)).response, 'rattle');
  await observe?.('threaded-wheel-rattles-with-room');
  for (let n = 0; n < 16 && (await read(p)).gap >= 0.55; n++)
    await hit(p, f, inward);
  await hit(p, f, 'spin');
  w = await read(p);
  assert.equal(w.response, 'tight');
  await observe?.('nut-presses-wheel-against-the-washer');
  for (let n = 0; n < 3 && (await read(p)).gap < 0.55; n++)
    await hit(p, f, outward);
  const adjusted = await read(p);
  assert.ok(adjusted.gap >= 0.55 && adjusted.gap <= 4.1);
  await hit(p, f, 'spin');
  const good = await read(p);
  assert.equal(good.response, 'free');
  assert.ok(good.angle - adjusted.angle > 250);
  await observe?.(
    i
      ? 'garden-pinwheel-free-on-its-thread'
      : 'flower-cart-wheel-spins-with-a-small-gap',
  );
  await hit(p, f, 'give');
  return good;
}
export const toyWheelWorkshop = {
  root,
  home: btn('home'),
  replay: btn('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-rakel-stage="0"]').waitFor();
    assert.equal((await read(p)).mounted, false);
  },
  async wrong(p, f, observe) {
    await hit(p, f, 'fit');
    await hit(p, f, 'spin');
    const w = await read(p);
    assert.equal(w.response, 'loose');
    assert.equal(w.mounted, false);
    await observe?.('the-loose-wheel-is-back-in-the-tray');
  },
  async first(p, f, observe) {
    memo.set(p, await repair(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const toys = [memo.get(p), await repair(p, f, 1, observe)];
    await p.locator(root + '[data-rakel-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-rakel-picture="' + i + '"]'));
      const w = await read(p),
        original = toys[i];
      for (const k of ['gap', 'position', 'turns', 'washer', 'angle'])
        assert.equal(w[k], original[k]);
      await hit(p, f, 'spin');
      const spun = await read(p);
      assert.equal(spun.turns, w.turns);
      assert.ok(spun.angle > w.angle + 250);
    }
    await observe?.('two-working-toys-with-their-original-wheel-clearances');
  },
};
