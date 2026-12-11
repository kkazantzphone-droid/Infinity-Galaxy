import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-globe]';
const action = (name) => '[data-globe-action="' + name + '"]';
const records = new WeakMap();
const pressAction = (page, press, name) => press(page.locator(action(name)));

export async function paintedSnow(drawing) {
  return drawing
    .locator('[data-globe-flake]')
    .evaluateAll((flakes) =>
      flakes.map((flake) => [
        flake.dataset.globeFlake,
        flake.dataset.rest,
        flake.getAttribute('transform'),
        flake.firstElementChild.outerHTML,
      ]),
    );
}

async function saveWinter(page, press, scene, observe) {
  const picture = page.locator('[data-globe-drawing="' + scene + '"]');
  const harbour = await atStoryHarbour(page);
  const direction = scene === 0 ? 'right' : 'left';
  const turns = scene === 1 && !harbour ? 3 : 2;
  for (let turn = 0; turn < turns; turn++) {
    await pressAction(page, press, direction);
  }
  const put = page.locator(action('put'));
  for (let fall = 0; fall < 25 && !(await put.isEnabled()); fall++) {
    await pressAction(page, press, 'snow');
  }
  assert.ok(await put.isEnabled(), 'four flakes landed on the pictured slope');
  const angle = Number(await picture.getAttribute('data-globe-drawing-angle'));
  assert.equal(angle, turns * (scene === 0 ? 12 : -12));
  const flakes = await paintedSnow(picture);
  assert.equal(flakes.length, 48);
  assert.equal(new Set(flakes.map(([id]) => id)).size, 48);
  await observe?.(scene ? 'fir-with-snow' : 'cottage-with-snow');
  await press(put);
  return { angle, flakes };
}

export const globeSnow = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-globe-phase="play"][data-globe-scene="0"]')
      .waitFor();
    assert.equal(
      await page.locator(root).getAttribute('data-globe-angle'),
      '0',
    );
    assert.equal(
      (await paintedSnow(page.locator('[data-globe-drawing]'))).length,
      48,
    );
  },
  async wrong(page, press, observe) {
    const picture = page.locator('[data-globe-drawing]');
    const before = await paintedSnow(picture);
    for (let i = 0; i < 4; i++) await pressAction(page, press, 'snow');
    const fallen = await paintedSnow(picture);
    assert.notDeepEqual(fallen, before);
    assert.equal(
      await page.locator(root).getAttribute('data-globe-catching'),
      '0',
    );
    assert.equal(await page.locator(action('put')).isEnabled(), false);
    await observe?.('snow-on-wrong-side');
    if (press === keyboardPress) await pressAction(page, press, 'shake');
    else await press(page.locator('[data-globe-mitten]'));
    assert.notDeepEqual(await paintedSnow(picture), fallen);
  },
  async first(page, press, observe) {
    records.set(page, await saveWinter(page, press, 0, observe));
    await page.locator(root + '[data-globe-scene="1"]').waitFor();
  },
  async finish(page, press, observe) {
    const winters = [
      records.get(page),
      await saveWinter(page, press, 1, observe),
    ];
    await page.locator(root + '[data-globe-phase="window"]').waitFor();
    for (const [i, winter] of winters.entries()) {
      const picture = page.locator('[data-globe-kept="' + i + '"]');
      if (press === keyboardPress)
        await pressAction(page, press, i ? 'second' : 'first');
      else await press(picture);
      assert.equal(
        await page.locator(root).getAttribute('data-globe-selected'),
        String(i),
      );
      await pressAction(page, press, 'zoom');
      assert.equal(await page.locator('[data-globe-kept]').count(), 1);
      assert.deepEqual(await paintedSnow(picture), winter.flakes);
      assert.equal(
        Number(
          await picture
            .locator('[data-globe-drawing]')
            .getAttribute('data-globe-drawing-angle'),
        ),
        winter.angle,
      );
      await pressAction(page, press, 'zoom');
      assert.equal(await page.locator('[data-globe-kept]').count(), 2);
    }
    await observe?.('both-windows');
  },
};
