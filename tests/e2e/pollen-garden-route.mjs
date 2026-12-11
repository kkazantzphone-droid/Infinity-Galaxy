import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-pollen-garden]';
const action = (id) => '[data-pollen-action="' + id + '"]';
const kinds = ['amber', 'rose'];
const opposite = (flower) => (flower === 'amber' ? 'rose' : 'amber');
const orders = new WeakMap();
async function ids(page, attribute) {
  return page
    .locator('[' + attribute + ']')
    .evaluateAll(
      (nodes, name) => nodes.map((node) => node.getAttribute(name)).sort(),
      attribute,
    );
}
async function transfer(page, press, flower, observe) {
  const to = opposite(flower);
  const visit = (name) => press(page.locator(action(name)));
  const seeds = await ids(page, 'data-pollen-delivered');
  await visit(flower + '-dust');
  const load = await ids(page, 'data-pollen-carried');
  assert.deepEqual(
    load,
    Array.from({ length: 8 }, (_, i) => flower + i),
  );
  await visit(flower + '-centre');
  assert.equal(
    await page.locator(root).getAttribute('data-pollen-note'),
    'own',
  );
  assert.deepEqual(await ids(page, 'data-pollen-carried'), load);
  assert.deepEqual(await ids(page, 'data-pollen-delivered'), seeds);
  await observe?.(flower + '-pollen-on-fur');
  await visit(to + '-centre');
  assert.deepEqual(
    await ids(page, 'data-pollen-delivered'),
    [...seeds, ...load].sort(),
  );
  assert.deepEqual(await ids(page, 'data-pollen-carried'), []);
  assert.equal(
    await page.locator(root).getAttribute('data-pollen-count-' + to),
    '8',
  );
}
export const pollen = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page.locator(root).waitFor();
    assert.equal(
      await page.locator(root).getAttribute('data-pollen-phase'),
      'meadow',
    );
    assert.equal((await ids(page, 'data-pollen-source')).length, 16);
    assert.equal((await ids(page, 'data-pollen-carried')).length, 0);
  },
  async wrong(page, press, observe) {
    await press(page.locator(action('rose-centre')));
    assert.equal(
      await page.locator(root).getAttribute('data-pollen-note'),
      'empty',
    );
    await press(page.locator(action('show')));
    assert.equal(
      await page.locator(root).getAttribute('data-pollen-note'),
      'keep',
    );
    assert.equal((await ids(page, 'data-pollen-delivered')).length, 0);
    await observe?.('empty-pods-stay-in-the-meadow');
  },
  async first(page, press, observe) {
    const code = page.locator('[data-flight-code]').first();
    const source =
      (await code.count()) && (await code.textContent()) !== 'IG1-H-0-D'
        ? 'rose'
        : 'amber';
    orders.set(page, source);
    await transfer(page, press, source, observe);
  },
  async finish(page, press, observe) {
    await transfer(page, press, opposite(orders.get(page)), observe);
    const seeds = await ids(page, 'data-pollen-delivered');
    await press(page.locator(action('show')));
    assert.equal(
      await page.locator(root).getAttribute('data-pollen-phase'),
      'nursery',
    );
    assert.deepEqual(await ids(page, 'data-pollen-seed'), seeds);
    for (const flower of kinds) {
      const pod = page.locator('[data-pollen-pod="' + flower + '"]');
      const seedsHere = pod.locator(
        '[data-pollen-seed][data-origin="' + opposite(flower) + '"]',
      );
      assert.equal(await seedsHere.count(), 8);
      const control =
        press === keyboardPress ? page.locator(action('pod-' + flower)) : pod;
      await press(control);
      assert.equal(await pod.getAttribute('data-open'), 'false');
      await press(control);
      assert.equal(await pod.getAttribute('data-open'), 'true');
    }
    await observe?.('two-open-pods-with-foreign-pollen');
  },
};
