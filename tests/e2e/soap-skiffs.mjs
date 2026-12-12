import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { soapSkiffs } from './soap-skiffs-route.mjs';
async function touchWand(p, f, observe) {
  const cue = p.locator('[data-skiff-cue]');
  await cue.scrollIntoViewIfNeeded();
  const xy = await cue.evaluate((e) => {
    const q = e.getPointAtLength(0).matrixTransform(e.getScreenCTM());
    return {
      x: q.x,
      y: q.y,
      grip: document
        .elementFromPoint(q.x, q.y)
        ?.getAttribute('data-skiff-grip'),
    };
  });
  assert.equal(xy.grip, 'wand');
  if (await p.evaluate(() => navigator.maxTouchPoints > 0))
    await p.touchscreen.tap(xy.x, xy.y);
  else await p.mouse.click(xy.x, xy.y);
  await p
    .locator(
      '[data-skiff-story][data-skiff-count="1"][data-skiff-busy="false"]',
    )
    .waitFor();
  const x = await p.locator('[data-skiff-boat]').getAttribute('data-x');
  assert.ok(+x > 195);
  await f(p.locator('[data-skiff-action="undo"]'));
  for (const [px, py, direction] of [
    [101.71, 150.03, 1],
    [104.44, 169.94, -1],
  ]) {
    const point = await p.locator('[data-skiff-scene]').evaluate(
      (svg, [x, y]) => {
        const where = new window.DOMPoint(x, y).matrixTransform(
          svg.getScreenCTM(),
        );
        return { x: where.x, y: where.y };
      },
      [px, py],
    );
    if (await p.evaluate(() => navigator.maxTouchPoints > 0))
      await p.touchscreen.tap(point.x, point.y);
    else await p.mouse.click(point.x, point.y);
    await p
      .locator(
        '[data-skiff-story][data-skiff-count="1"][data-skiff-busy="false"]',
      )
      .waitFor();
    const patch = p.locator('[data-skiff-patch="0"]');
    assert.ok(Math.abs(+(await patch.getAttribute('data-x')) - px) < 2);
    assert.ok(Math.abs(+(await patch.getAttribute('data-y')) - py) < 2);
    assert.ok(
      +(await p.locator('[data-skiff-boat]').getAttribute('data-angle')) *
        direction >
        0.08,
    );
    await f(p.locator('[data-skiff-action="undo"]'));
  }
  await soapSkiffs.wrong(p, f, observe);
}
test('Sanna propels two cork skiffs through the real pond and revisits each landing', (t) =>
  playStoryEntrances(
    t,
    'soap-skiffs',
    { ...soapSkiffs, wrong: touchWand },
    process.env.INFINITY_GALAXY_SOAP_SKIFFS_HTML,
  ));
