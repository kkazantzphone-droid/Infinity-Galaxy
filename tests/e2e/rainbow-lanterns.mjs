import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { rainbowLanterns } from './rainbow-lanterns-route.mjs';
async function touchTheGoldPrism(p, f, observe) {
  const scene = p.locator('[data-marit-bench]');
  await scene.scrollIntoViewIfNeeded();
  const point = await scene.evaluate((svg) => {
    const target = svg.querySelector('[data-marit-grip="first"]'),
      p = new window.DOMPoint(
        target.cx.baseVal.value + 2,
        target.cy.baseVal.value,
      ).matrixTransform(svg.getScreenCTM());
    return {
      x: p.x,
      y: p.y,
      hit: !!document
        .elementFromPoint(p.x, p.y)
        ?.closest('[data-marit-slide="first"]'),
    };
  });
  assert.ok(point.hit);
  if (await p.evaluate(() => window.navigator.maxTouchPoints > 0))
    await p.touchscreen.tap(point.x, point.y);
  else await p.mouse.click(point.x, point.y);
  const g = p.locator('[data-marit-glass="first"]');
  assert.equal(await g.getAttribute('data-marit-glass-y'), '111');
  for (let i = 0; i < 3; i++) await f(p.locator('[data-marit-action="up"]'));
  await rainbowLanterns.wrong(p, f, observe);
}
test('Marit spreads and refocuses real rays through two personally aimed lanterns', (t) =>
  playStoryEntrances(
    t,
    'rainbow-lanterns',
    { ...rainbowLanterns, wrong: touchTheGoldPrism },
    process.env.INFINITY_GALAXY_RAINBOW_LANTERNS_HTML,
  ));
