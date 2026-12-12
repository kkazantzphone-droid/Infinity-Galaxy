import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { listeningLoops } from './listening-loops-route.mjs';
async function tip(p, f, observe) {
  const cue = p.locator('[data-loop-cue]');
  await cue.scrollIntoViewIfNeeded();
  const xy = await cue.evaluate((e) => {
    const q = e.getPointAtLength(0).matrixTransform(e.getScreenCTM());
    return {
      x: q.x,
      y: q.y,
      grip: document.elementFromPoint(q.x, q.y)?.getAttribute('data-loop-grip'),
    };
  });
  assert.equal(xy.grip, 'slide');
  if (await p.evaluate(() => navigator.maxTouchPoints > 0))
    await p.touchscreen.tap(xy.x, xy.y);
  else await p.mouse.click(xy.x, xy.y);
  assert.equal(
    await p.locator(listeningLoops.root).getAttribute('data-hedda-position'),
    '349',
  );
  await f(p.locator('[data-loop-key="shorter"]'));
  await listeningLoops.wrong(p, f, observe);
}
test('Hedda changes one acoustic route, adds the two pressures and keeps two real woodland calls', (t) =>
  playStoryEntrances(
    t,
    'listening-loops',
    { ...listeningLoops, wrong: tip },
    process.env.INFINITY_GALAXY_LISTENING_LOOPS_HTML,
  ));
