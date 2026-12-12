import test from 'node:test';
import assert from 'node:assert/strict';
import { playStoryEntrances } from './story-entrances.mjs';
import { secretLightPictures } from './secret-light-pictures-route.mjs';
async function heldRing(page, press, observe) {
  if (await page.evaluate(() => window.navigator.maxTouchPoints > 0)) {
    const scene = page.locator('[data-light-window]');
    await scene.scrollIntoViewIfNeeded();
    const points = await scene.evaluate((svg) =>
      [
        [266.5, 18.2],
        [282.8, 21.3],
        [300.2, 27],
      ].map(([x, y]) => {
        const p = new window.DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
        return { x: p.x, y: p.y, id: 1 };
      }),
    );
    const input = await page.context().newCDPSession(page);
    try {
      for (const [i, point] of points.entries()) {
        await input.send('Input.dispatchTouchEvent', {
          type: i === 0 ? 'touchStart' : 'touchMove',
          touchPoints: [point],
        });
      }
      const story = page.locator('[data-light-story]');
      const held = Number(await story.getAttribute('data-light-angle'));
      assert.ok(
        held > 20 && held < 25,
        'The ring follows an off-centre touch while held',
      );
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchCancel',
        touchPoints: [],
      });
      assert.equal(await story.getAttribute('data-light-angle'), '0');
    } finally {
      await input.detach();
    }
  }
  await secretLightPictures.wrong(page, press, observe);
}
test('Anouk makes and reopens two transparent film pictures in a rotating filter', (t) =>
  playStoryEntrances(
    t,
    'secret-light-pictures',
    { ...secretLightPictures, wrong: heldRing },
    process.env.INFINITY_GALAXY_SECRET_LIGHT_PICTURES_HTML,
  ));
