import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-fenja-story]',
  act = (k) => '[data-fenja-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(act(k))),
  state = (p, k) =>
    p.locator(root + '[data-fenja-state="' + k + '"]').waitFor(),
  memo = new WeakMap();
const snap = (p) =>
  p.locator(root).evaluate((n) => {
    const frog = n.querySelector('[data-fenja-frog]');
    return {
      x: +n.dataset.fenjaX,
      depth: +n.dataset.fenjaDepth,
      vx: +n.dataset.fenjaVx,
      vy: +n.dataset.fenjaVy,
      birth: +n.dataset.fenjaTakeoff,
      t: +n.dataset.fenjaTime,
      duration: +n.dataset.fenjaDuration,
      foot: [+frog.dataset.footX, +frog.dataset.footY],
      cloth: n.querySelector('[data-fenja-cloth]').getAttribute('d'),
      arc: n.querySelector('[data-fenja-path]')?.getAttribute('d') ?? '',
      art: n.querySelector('[data-fenja-flower]').getAttribute('href').length,
    };
  });
async function make(p, f, i, observe) {
  const harbour = await atStoryHarbour(p);
  for (let n = 0; n < (harbour ? 6 : 5); n++)
    await hit(p, f, i ? 'right' : 'left');
  for (let n = 0; n < (harbour ? 5 : 6); n++) await hit(p, f, 'deep');
  const loaded = await snap(p);
  assert.equal(loaded.depth, harbour ? 80 : 89);
  assert.ok(loaded.cloth.includes(loaded.x + ' ' + (191 + loaded.depth)));
  await observe?.(
    i ? 'blue-frog-loading-the-bed' : 'fenja-on-the-stretched-weave',
  );
  await hit(p, f, 'jump');
  await state(p, 'flower');
  const landed = await snap(p);
  assert.ok(landed.art > 1200 && landed.arc.length > 150);
  assert.ok(i ? landed.vx < 0 : landed.vx > 0);
  assert.ok(landed.vy < 0);
  const cx = i ? 157 : 387,
    r = i ? 26 : 28,
    y = i ? 148 : 159;
  assert.ok(Math.abs(landed.foot[0] - cx) <= r);
  assert.ok(
    Math.abs(landed.foot[1] - (y - 7 * ((landed.foot[0] - cx) / r) ** 2)) <
      0.001,
  );
  await observe?.(i ? 'blue-frog-in-water-lily' : 'fenja-rests-in-buttercup');
  await hit(p, f, 'keep');
  return landed;
}
export const trampolineGarden = {
  root,
  home: act('home'),
  replay: act('again'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-fenja-stage="0"][data-fenja-state="ready"]')
      .waitFor();
    assert.equal((await snap(p)).depth, 0);
  },
  async wrong(p, f, observe) {
    await hit(p, f, 'deep');
    await hit(p, f, 'jump');
    await state(p, 'mat');
    const f1 = await snap(p);
    assert.equal(f1.foot[0], 270);
    assert.equal(f1.foot[1], 191);
    await observe?.('short-centre-bounce-back-to-mat');
    await hit(p, f, 'back');
    await state(p, 'ready');
  },
  async first(p, f, observe) {
    memo.set(p, await make(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const pair = [memo.get(p), await make(p, f, 1, observe)];
    await p.locator(root + '[data-fenja-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-fenja-picture="' + i + '"]'));
      assert.deepEqual(await snap(p), pair[i]);
      await hit(p, f, 'rewind');
      const start = await snap(p);
      assert.equal(start.t, 0);
      assert.deepEqual(start.foot, [start.x, 191 + start.depth]);
      await hit(p, f, 'step');
      assert.ok((await snap(p)).t > 0);
      await hit(p, f, 'play');
      await state(p, 'flower');
      assert.deepEqual(await snap(p), pair[i]);
    }
    await observe?.('two-personal-flower-hammocks');
  },
};
