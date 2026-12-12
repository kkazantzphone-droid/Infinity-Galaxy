import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { trampolineGarden } from './trampoline-garden-route.mjs';
async function littlePress(p, f, observe) {
  const grip = p.locator('[data-fenja-grip="frog"]');
  await grip.scrollIntoViewIfNeeded();
  const box = await grip.boundingBox();
  assert.ok(box.width >= 44 && box.height >= 44);
  const { x, y } = await p
    .locator('[data-fenja-cue="pull"] path')
    .first()
    .evaluate((path) => {
      const point = path
        .getPointAtLength(0)
        .matrixTransform(path.getScreenCTM());
      return { x: point.x, y: point.y };
    });
  assert.ok(
    await grip.evaluate(
      (el, pt) => document.elementFromPoint(pt.x, pt.y) === el,
      { x, y },
    ),
  );
  if (await p.evaluate(() => window.navigator.maxTouchPoints > 0))
    await p.touchscreen.tap(x, y);
  else await p.mouse.click(x, y);
  assert.equal(
    await p.locator(trampolineGarden.root).getAttribute('data-fenja-depth'),
    '16',
  );
  await f(p.locator('[data-fenja-action="jump"]'));
  await p.locator(trampolineGarden.root + '[data-fenja-state="mat"]').waitFor();
  await f(p.locator('[data-fenja-action="back"]'));
  await trampolineGarden.wrong(p, f, observe);
}
test('Fenja presses a real trampoline and keeps the two frogs’ actual flower landings', (t) =>
  playStoryEntrances(
    t,
    'trampoline-garden',
    { ...trampolineGarden, wrong: littlePress },
    process.env.INFINITY_GALAXY_TRAMPOLINE_GARDEN_HTML,
  ));
