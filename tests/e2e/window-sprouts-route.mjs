import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-sprouts]';
const action = (id) => '[data-sprout-action="' + id + '"]';
const firstPlants = new WeakMap();
const coordinates = (el) => el.getAttribute('points');

async function growPlant(page, press, i, observe) {
  const board = page.locator(root);
  const use = (id) => press(board.locator(action(id)));
  const title = await atStoryHarbour(page);
  const last = board.locator('[data-sprout-stem]');
  const dir = i ? 'right' : 'left';
  if (press === keyboardPress) {
    for (let n = 0; n < (title ? 4 : 5); n++) await use(dir);
  } else {
    await press(board.locator('[data-sprout-hoop]'));
  }
  for (
    let n = 0;
    n < 12 && (await board.getAttribute('data-sprout-phase')) === 'grow';
    n++
  ) {
    const before = await last.evaluate(coordinates);
    if (press === keyboardPress) await use('shine');
    else await press(board.locator('[data-sprout-sun]'));
    const after = await last.evaluate(coordinates);
    assert.ok(after.startsWith(before + ' '));
  }
  await page.locator(root + '[data-sprout-phase=bud]').waitFor();
  const flower = (i === 0) === title ? 'poppy' : 'gold';
  await use(flower);
  const path = await last.evaluate(coordinates);
  assert.equal(
    await board
      .locator('[data-sprout-flower]')
      .getAttribute('data-sprout-flower'),
    flower,
  );
  await observe?.('flower-at-hoop-' + i);
  await use('put');
  return { path, flower };
}

export const sprout = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-sprout-page="0"][data-sprout-count="1"]')
      .waitFor();
    assert.equal(
      await page.locator('[data-sprout-stem]').evaluate(coordinates),
      '365.000,303.000',
    );
  },
  async wrong(page, press, observe) {
    const board = page.locator(root);
    const use = (id) => press(board.locator(action(id)));
    for (let n = 0; n < 3; n++) await use('shine');
    assert.equal(await board.getAttribute('data-sprout-note'), 'shelf');
    const blocked = await board
      .locator('[data-sprout-stem]')
      .evaluate(coordinates);
    assert.ok(blocked.endsWith('365.000,211.000'));
    await use('shine');
    assert.equal(
      await board.locator('[data-sprout-stem]').evaluate(coordinates),
      blocked,
    );
    await observe?.('shelf-contact');
    for (let n = 0; n < 3; n++) await use('back');
    assert.equal(await board.getAttribute('data-sprout-count'), '1');
  },
  async first(page, press, observe) {
    firstPlants.set(page, await growPlant(page, press, 0, observe));
    await page
      .locator(root + '[data-sprout-page="1"][data-sprout-phase=grow]')
      .waitFor();
  },
  async finish(page, press, observe) {
    const saved = [
      firstPlants.get(page),
      await growPlant(page, press, 1, observe),
    ];
    const board = page.locator(root);
    const use = (id) => press(board.locator(action(id)));
    const kept = board.locator('[data-sprout-kept]');
    await page.locator(root + '[data-sprout-phase=window]').waitFor();
    assert.equal(await kept.count(), 2);
    for (const [i, plant] of saved.entries()) {
      await use(i ? 'second' : 'first');
      if (i === 0) await use('zoom');
      assert.equal(await kept.count(), 1);
      assert.equal(await kept.getAttribute('data-sprout-kept'), String(i));
      assert.equal(
        await kept.locator('[data-sprout-stem]').evaluate(coordinates),
        plant.path,
      );
      assert.equal(
        await kept
          .locator('[data-sprout-flower]')
          .getAttribute('data-sprout-flower'),
        plant.flower,
      );
    }
    await use('zoom');
    assert.equal(await kept.count(), 2);
    await observe?.('both-window-plants');
  },
};
