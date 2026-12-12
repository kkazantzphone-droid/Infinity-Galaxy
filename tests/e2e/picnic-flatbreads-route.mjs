import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-bread-story]',
  action = (k) => '[data-bread-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(action(k)));
const saved = new WeakMap();
const crust = (p) =>
  p
    .locator('[data-bread-sheet] [data-bread-depth="0.12"]')
    .first()
    .getAttribute('d');
const stamp = (p) =>
  p.locator('[data-bread-cutter] path').first().getAttribute('d');
const crumbs = (p) =>
  p
    .locator('[data-bread-lifted] [data-bread-fleck]')
    .evaluateAll((nodes) =>
      nodes.map(
        (n) =>
          n.getAttribute('data-bread-fleck') +
          ':' +
          n.getAttribute('transform'),
      ),
    );
async function make(p, f, stage, observe) {
  const alternate = !(await atStoryHarbour(p)),
    original = await crust(p);
  await hit(p, f, 'right');
  await hit(p, f, 'left');
  await hit(p, f, 'left');
  await hit(p, f, 'right');
  assert.notEqual(await crust(p), original);
  await hit(p, f, 'cutter');
  if (alternate) {
    await hit(p, f, 'left');
    if (stage) await hit(p, f, 'turn');
  }
  assert.equal(await p.locator(root).getAttribute('data-bread-fit'), 'ready');
  const outline = await stamp(p),
    inside = await p.locator(root).getAttribute('data-bread-cut');
  await observe?.(
    stage ? 'bird-outline-on-berry-sheet' : 'leaf-outline-on-berry-sheet',
  );
  await hit(p, f, 'lift');
  return { outline, inside };
}
export const picnicFlatbreads = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-bread-stage="0"][data-bread-mode="roll"]')
      .waitFor();
    assert.equal(
      await p.locator(root).getAttribute('data-bread-position'),
      '15,8',
    );
  },
  async wrong(p, f, observe) {
    await hit(p, f, 'cutter');
    await hit(p, f, 'lift');
    assert.equal(
      await p.locator(root).getAttribute('data-bread-attempt'),
      'true',
    );
    assert.equal(await p.locator(root).getAttribute('data-bread-fit'), 'thick');
    await observe?.('thick-dough-keeps-the-cutter-up');
    await hit(p, f, 'pin');
    const before = await crust(p);
    await hit(p, f, 'turn');
    await hit(p, f, 'up');
    assert.notEqual(await crust(p), before);
    await hit(p, f, 'undo');
    assert.equal(await crust(p), before);
    await hit(p, f, 'turn');
  },
  async first(p, f, observe) {
    saved.set(p, await make(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const pair = [saved.get(p), await make(p, f, 1, observe)];
    await p.locator(root + '[data-bread-stage="2"]').waitFor();
    const shown = [];
    for (const [i, s] of pair.entries()) {
      await f(p.locator('[data-bread-picture="' + i + '"]'));
      const lifted = await p
        .locator('[data-bread-lifted] [data-bread-depth="0.12"]')
        .getAttribute('d');
      assert.equal(lifted, s.outline);
      const spots = await crumbs(p);
      assert.ok(spots.length > 2);
      await hit(p, f, 'nest');
      assert.equal(
        await p
          .locator('[data-bread-lifted]')
          .getAttribute('data-bread-lifted'),
        'nested',
      );
      assert.deepEqual(await crumbs(p), spots);
      await hit(p, f, 'cloth');
      assert.deepEqual(await crumbs(p), spots);
      assert.equal(
        await p
          .locator('[data-bread-lifted] [data-bread-depth="0.12"]')
          .getAttribute('d'),
        s.outline,
      );
      shown.push(spots);
      await observe?.(
        i ? 'robins-bread-and-real-hole' : 'snails-bread-and-real-hole',
      );
    }
    assert.notDeepEqual(shown[0], shown[1]);
  },
};
