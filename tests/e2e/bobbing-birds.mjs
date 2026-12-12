import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { bobbingBirds } from './bobbing-birds-route.mjs';
async function touchTheRedCrank(page, press, observe) {
  const scene = page.locator('[data-moa-scene]');
  await scene.scrollIntoViewIfNeeded();
  const point = await scene.evaluate((svg) => {
    const target = svg.querySelector('[data-moa-grip]'),
      p = new window.DOMPoint(
        target.cx.baseVal.value + 4,
        target.cy.baseVal.value - 3,
      ).matrixTransform(svg.getScreenCTM());
    return {
      x: p.x,
      y: p.y,
      hit: !!document.elementFromPoint(p.x, p.y)?.closest('[data-moa-crank]'),
    };
  });
  assert.ok(point.hit);
  const touch = await page.evaluate(() => window.navigator.maxTouchPoints > 0);
  if (touch) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
  assert.equal(
    await page.locator(bobbingBirds.root).getAttribute('data-moa-angle'),
    '45',
  );
  await press(page.locator('[data-moa-action="back"]'));
  await bobbingBirds.wrong(page, press, observe);
}
test('Moa sets two wooden cam birds in motion with the parts the child installed', (t) =>
  playStoryEntrances(
    t,
    'bobbing-birds',
    { ...bobbingBirds, wrong: touchTheRedCrank },
    process.env.INFINITY_GALAXY_BOBBING_BIRDS_HTML,
  ));
