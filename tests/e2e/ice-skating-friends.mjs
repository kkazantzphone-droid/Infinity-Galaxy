import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { iceSkatingFriends } from './ice-skating-friends-route.mjs';
async function onIce(p, f, observe) {
  const cue = p.locator('[data-hilde-cue] path').first();
  await cue.scrollIntoViewIfNeeded();
  const xy = await cue.evaluate((el) => {
    const s = el.getPointAtLength(0).matrixTransform(el.getScreenCTM());
    return {
      x: s.x,
      y: s.y,
      on: document.elementFromPoint(s.x, s.y)?.getAttribute('data-hilde-grip'),
    };
  });
  assert.equal(xy.on, '1');
  const pad = p.locator('[data-hilde-grip="1"]');
  const box = await pad.boundingBox();
  assert.ok(box.width >= 44 && box.height >= 44);
  if (await p.evaluate(() => window.navigator.maxTouchPoints > 0))
    await p.touchscreen.tap(xy.x, xy.y);
  else await p.mouse.click(xy.x, xy.y);
  assert.equal(await p.locator('[data-hilde-cue]').count(), 0);
  await iceSkatingFriends.wrong(p, f, observe);
}
test('Hilde and Poppy meet at both ponds by using their soft skating rings as stops', (t) =>
  playStoryEntrances(
    t,
    'ice-skating-friends',
    { ...iceSkatingFriends, wrong: onIce },
    process.env.INFINITY_GALAXY_ICE_SKATING_FRIENDS_HTML,
  ));
