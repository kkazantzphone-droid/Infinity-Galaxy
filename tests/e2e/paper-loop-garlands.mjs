import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { paperLoopGarlands } from './paper-loop-garlands-route.mjs';
async function looseEnd(page, press, observe) {
  const scene = page.locator('[data-loop-scene]');
  await scene.scrollIntoViewIfNeeded();
  const point = await scene.evaluate((svg) => {
    const knob = svg.querySelector('[data-loop-grip="tip"]'),
      p = new window.DOMPoint(
        knob.cx.baseVal.value + 2,
        knob.cy.baseVal.value,
      ).matrixTransform(svg.getScreenCTM());
    return {
      x: p.x,
      y: p.y,
      hit: !!document.elementFromPoint(p.x, p.y)?.closest('[data-loop-tip]'),
    };
  });
  assert.ok(point.hit);
  if (await page.evaluate(() => window.navigator.maxTouchPoints > 0))
    await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
  assert.equal(
    await page.locator(paperLoopGarlands.root).getAttribute('data-loop-twist'),
    'true',
  );
  await press(page.locator('[data-loop-action="flip"]'));
  await paperLoopGarlands.wrong(page, press, observe);
}
test('Jutta joins and cuts paper into two lantern rings and one long garden garland', (t) =>
  playStoryEntrances(
    t,
    'paper-loop-garlands',
    { ...paperLoopGarlands, wrong: looseEnd },
    process.env.INFINITY_GALAXY_PAPER_LOOP_GARLANDS_HTML,
  ));
