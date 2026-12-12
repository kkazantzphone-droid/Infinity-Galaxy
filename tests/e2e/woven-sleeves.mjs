import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { wovenSleeves } from './woven-sleeves-route.mjs';
async function openTheHandle(page, press, observe) {
  const board = page.locator(wovenSleeves.root),
    scene = page.locator('[data-sleeve-scene]');
  await scene.scrollIntoViewIfNeeded();
  const point = await scene.evaluate((svg) => {
    const knob = svg.querySelector('[data-sleeve-grip]'),
      p = new window.DOMPoint(
        knob.cx.baseVal.value + 2,
        knob.cy.baseVal.value - 2,
      ).matrixTransform(svg.getScreenCTM());
    return {
      x: p.x,
      y: p.y,
      hit: !!document.elementFromPoint(p.x, p.y)?.closest('[data-sleeve-ring]'),
    };
  });
  assert.ok(point.hit);
  if (await page.evaluate(() => window.navigator.maxTouchPoints > 0))
    await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
  assert.equal(+(await board.getAttribute('data-sleeve-length')), 98);
  for (let i = 0; i < 4; i++)
    await press(page.locator('[data-sleeve-action="close"]'));
  await wovenSleeves.wrong(page, press, observe);
}
test('Solveig grips, lifts, unpacks and restores two personal woodland deliveries', (t) =>
  playStoryEntrances(
    t,
    'woven-sleeves',
    { ...wovenSleeves, wrong: openTheHandle },
    process.env.INFINITY_GALAXY_WOVEN_SLEEVES_HTML,
  ));
