import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-jia-board]',
  action = (k) => '[data-jia-action="' + k + '"]',
  hit = (p, press, k) => press(p.locator(action(k)));
const record = new WeakMap();
const state = (p, phase) =>
  p
    .locator(root + '[data-jia-phase="' + phase + '"][data-jia-moving="false"]')
    .waitFor();
const view = (rail) =>
  rail.evaluate((el) => ({
    folds: el.dataset.jiaFolds,
    pattern: el.dataset.jiaPrint,
    position: Number(el.dataset.jiaPosition),
    first: el.querySelector('[data-jia-panel] path').getAttribute('d'),
    edge: el.querySelector('[data-jia-near-edge]').getAttribute('d'),
    transform: el.querySelector('[data-jia-cart]').getAttribute('transform'),
  }));
async function cross(p, press, scene, observe) {
  const harbour = await atStoryHarbour(p);
  await press(
    p.locator(
      '[data-jia-choice="' + (scene === 0 ? (harbour ? 1 : 0) : 2) + '"]',
    ),
  );
  const folds = scene === 0 ? (harbour ? 1 : 2) : 3;
  for (let i = 0; i < folds; i++) await hit(p, press, 'pinch');
  if (!harbour) await hit(p, press, 'pattern');
  await hit(p, press, 'step');
  await state(p, 'rolling');
  const loaded = await view(p.locator('[data-jia-rail]'));
  assert.ok(loaded.position > 0 && loaded.position < 0.5);
  await observe?.(scene ? 'flowers-on-folds' : 'berries-on-folds');
  await hit(p, press, 'go');
  await state(p, 'across');
  const trace = await view(p.locator('[data-jia-rail]'));
  assert.notEqual(trace.edge, loaded.edge);
  await hit(p, press, 'keep');
  return trace;
}
export const paperBridge = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(p) {
    await state(p, 'shape');
    assert.equal(await p.locator(root).getAttribute('data-jia-folds'), '0,0,0');
  },
  async wrong(p, press, observe) {
    await hit(p, press, 'go');
    await state(p, 'wet');
    assert.equal(await p.locator('[data-jia-splash]').count(), 1);
    assert.ok(
      Number(
        await p.locator('[data-jia-rail]').getAttribute('data-jia-clear'),
      ) <= 0,
    );
    await observe?.('flat-bridge-splash');
    await hit(p, press, 'lift');
    await state(p, 'shape');
  },
  async first(p, press, observe) {
    record.set(p, await cross(p, press, 0, observe));
  },
  async finish(p, press, observe) {
    const traces = [record.get(p), await cross(p, press, 1, observe)];
    await state(p, 'garden');
    for (let i = 0; i < 2; i++) {
      await hit(p, press, i ? 'second' : 'first');
      await hit(p, press, 'zoom');
      assert.equal(await p.locator('[data-jia-kept]').count(), 1);
      const bridge = p.locator('[data-jia-kept="' + i + '"] [data-jia-rail]');
      assert.deepEqual(await view(bridge), traces[i]);
      await hit(p, press, 'back');
      assert.ok(Number(await bridge.getAttribute('data-jia-position')) < 1);
      await hit(p, press, 'next');
      assert.deepEqual(await view(bridge), traces[i]);
      await hit(p, press, 'zoom');
    }
    await observe?.('two-garden-bridges');
  },
};
