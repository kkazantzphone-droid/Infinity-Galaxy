import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { picnicCableCar } from './picnic-cable-car-route.mjs';
async function animal(p, f, observe) {
  const cue = p.locator('[data-cable-cue]');
  await cue.scrollIntoViewIfNeeded();
  const xy = await cue.evaluate((e) => {
    const q = e.getPointAtLength(0).matrixTransform(e.getScreenCTM());
    return {
      x: q.x,
      y: q.y,
      grip: document
        .elementFromPoint(q.x, q.y)
        ?.getAttribute('data-cable-grip'),
    };
  });
  assert.equal(xy.grip, 'rabbit');
  if (await p.evaluate(() => navigator.maxTouchPoints > 0))
    await p.touchscreen.tap(xy.x, xy.y);
  else await p.mouse.click(xy.x, xy.y);
  assert.equal(
    await p.locator(picnicCableCar.root).getAttribute('data-cable-load'),
    'rabbit',
  );
  await f(p.locator('[data-cable-board="rabbit"]'));
  await picnicCableCar.wrong(p, f, observe);
}
test('Dagny brings both groups across, returns for company and replays each crossing', (t) =>
  playStoryEntrances(
    t,
    'picnic-cable-car',
    { ...picnicCableCar, wrong: animal },
    process.env.INFINITY_GALAXY_PICNIC_CABLE_CAR_HTML,
  ));
