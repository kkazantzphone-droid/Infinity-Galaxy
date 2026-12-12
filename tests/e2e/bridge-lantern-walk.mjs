import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { bridgeLanternWalk } from './bridge-lantern-walk-route.mjs';
async function touchBridge(p, f, observe) {
  const grip = p.locator('[data-oskar-grip="puffin"]');
  await grip.scrollIntoViewIfNeeded();
  const target = await grip.boundingBox();
  assert.ok(target.width >= 44 && target.height >= 44);
  const offset = await grip.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return (
      document.elementFromPoint(r.x + r.width / 2 + 19, r.y + r.height / 2) ===
      el
    );
  });
  assert.ok(offset);
  const path = p.locator('[data-oskar-cross="3"]');
  await path.scrollIntoViewIfNeeded();
  const xy = await path.evaluate((el) => {
    const s = el
      .getPointAtLength(el.getTotalLength() * 0.58)
      .matrixTransform(el.getScreenCTM());
    return {
      x: s.x,
      y: s.y,
      hit: document
        .elementFromPoint(s.x, s.y)
        ?.getAttribute('data-oskar-cross'),
    };
  });
  assert.equal(xy.hit, '3');
  if (await p.evaluate(() => window.navigator.maxTouchPoints > 0))
    await p.touchscreen.tap(xy.x, xy.y);
  else await p.mouse.click(xy.x, xy.y);
  assert.equal(
    await p.locator(bridgeLanternWalk.root).getAttribute('data-oskar-stuck'),
    'true',
  );
  await f(p.locator('[data-oskar-action="undo"]'));
  await bridgeLanternWalk.wrong(p, f, observe);
}
test('Oskar lights each real bridge once and replays the two routes in the order the child walked', (t) =>
  playStoryEntrances(
    t,
    'bridge-lantern-walk',
    { ...bridgeLanternWalk, wrong: touchBridge },
    process.env.INFINITY_GALAXY_BRIDGE_LANTERN_WALK_HTML,
  ));
