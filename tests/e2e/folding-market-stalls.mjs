import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { foldingMarketStalls } from './folding-market-stalls-route.mjs';
async function corner(p, f, observe) {
  const a = p.locator('[data-stall-joint-cue] path').first();
  await a.scrollIntoViewIfNeeded();
  const xy = await a.evaluate((el) => {
    const s = el.getPointAtLength(0).matrixTransform(el.getScreenCTM());
    return {
      x: s.x,
      y: s.y,
      on: document.elementFromPoint(s.x, s.y)?.getAttribute('data-stall-grip'),
    };
  });
  assert.equal(xy.on, 'joint');
  if (await p.evaluate(() => window.navigator.maxTouchPoints > 0))
    await p.touchscreen.tap(xy.x, xy.y);
  else await p.mouse.click(xy.x, xy.y);
  assert.equal(
    await p.locator(foldingMarketStalls.root).getAttribute('data-stall-theta'),
    '16',
  );
  await f(p.locator('[data-stall-action="left"]'));
  await foldingMarketStalls.wrong(p, f, observe);
}
test('Tiril triangulates two hinged market frames with real fixed-length braces', (t) =>
  playStoryEntrances(
    t,
    'folding-market-stalls',
    { ...foldingMarketStalls, wrong: corner },
    process.env.INFINITY_GALAXY_FOLDING_MARKET_STALLS_HTML,
  ));
