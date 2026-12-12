import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { spiralBrook } from './spiral-brook-route.mjs';
async function standAtEachHeight(page, press, observe) {
  const scene = page.locator('[data-brook-ground]');
  await scene.scrollIntoViewIfNeeded();
  const touch = await page.evaluate(() => window.navigator.maxTouchPoints > 0);
  const tap = touch
    ? (x, y) => page.touchscreen.tap(x, y)
    : (x, y) => page.mouse.click(x, y);
  for (const expected of [31, 43, 69, 18]) {
    const point = await scene.evaluate((svg) => {
      const handle = svg.querySelector('[data-brook-grasp]');
      const p = new window.DOMPoint(
        handle.cx.baseVal.value + 2,
        handle.cy.baseVal.value + 3,
      ).matrixTransform(svg.getScreenCTM());
      return {
        x: p.x,
        y: p.y,
        hit: !!document
          .elementFromPoint(p.x, p.y)
          ?.closest('[data-brook-stand]'),
      };
    });
    assert.ok(
      point.hit,
      'the visible crossbar handle must receive the first touch',
    );
    await tap(point.x, point.y);
    assert.equal(
      await page.locator('[data-brook-story]').getAttribute('data-brook-angle'),
      String(expected),
    );
  }
  await spiralBrook.wrong(page, press, observe);
}
test('Frits turns water pockets uphill into two woodland baths and reopens both', (t) =>
  playStoryEntrances(
    t,
    'spiral-brook',
    { ...spiralBrook, wrong: standAtEachHeight },
    process.env.INFINITY_GALAXY_SPIRAL_BROOK_HTML,
  ));
