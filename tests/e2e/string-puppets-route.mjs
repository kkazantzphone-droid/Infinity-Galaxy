import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-puppet-root]',
  act = (id) => '[data-puppet-action="' + id + '"]';
const hit = (p, press, id) => press(p.locator(act(id)));
const records = new WeakMap();
const pose = (doll) =>
  doll.locator('[data-puppet-link]').evaluateAll((nodes) =>
    nodes.map((q) => {
      const part = q.querySelector('[data-puppet-part]'),
        span = q.querySelector('[data-puppet-free-span]');
      return [
        q.dataset.puppetLink,
        q.dataset.lift,
        part.getAttribute('transform'),
        span.getAttribute('points'),
      ];
    }),
  );
async function heldRing(page) {
  const ring = page.locator('[data-puppet-ring]');
  await ring.scrollIntoViewIfNeeded();
  const points = await ring.evaluate((el) =>
    [0, 3, 7, 16].map((h) => {
      const p = new window.DOMPoint(
        el.cx.baseVal.value + 5,
        el.cy.baseVal.value + h,
      ).matrixTransform(el.getScreenCTM());
      return { x: p.x, y: p.y };
    }),
  );
  const stage = page.locator('[data-puppet-field]');
  const y = await stage.evaluate((el) => el.getBoundingClientRect().y);
  const session = await page.context().newCDPSession(page);
  try {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [points[0]],
    });
    for (const [i, h] of [3, 7, 16].entries()) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [points[i + 1]],
      });
      await stage.evaluate(
        () =>
          new Promise((resolve) =>
            window.requestAnimationFrame(() =>
              window.requestAnimationFrame(resolve),
            ),
          ),
      );
      assert.ok(
        Math.abs(
          Number(await page.locator(root).getAttribute('data-puppet-height')) -
            h,
        ) < 0.2,
      );
      assert.ok(
        Math.abs(
          (await stage.evaluate((el) => el.getBoundingClientRect().y)) - y,
        ) < 0.2,
      );
    }
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchCancel',
      touchPoints: [],
    });
    assert.equal(
      await page.locator(root).getAttribute('data-puppet-height'),
      '0',
    );
  } finally {
    await session.detach();
  }
}
async function perform(p, press, lane, observe) {
  const harbour = await atStoryHarbour(p);
  const useNear = lane === 0 ? harbour : !harbour;
  await hit(p, press, useNear ? 'near' : 'far');
  if (
    lane === 0 &&
    (await p.evaluate(() => window.navigator.maxTouchPoints > 0))
  )
    await heldRing(p);
  await hit(p, press, 'pull');
  const doll = p.locator('[data-puppet-doll="' + lane + '"]');
  assert.equal(await p.locator(root).getAttribute('data-puppet-height'), '26');
  const own = await pose(doll);
  assert.ok(own.every((q) => Number(q[1]) >= 15));
  await observe?.(lane ? 'crane-high' : 'frog-high');
  await hit(p, press, 'release');
  assert.equal(
    await p.locator(root).getAttribute('data-puppet-earned'),
    'true',
  );
  const beats = Number(await p.locator(root).getAttribute('data-puppet-beats'));
  await hit(p, press, 'keep');
  return { own, beats };
}
export const puppetDance = {
  root,
  home: act('home'),
  replay: act('again'),
  keyboardPress,
  async start(p) {
    await p
      .locator(root + '[data-puppet-phase="bench"][data-puppet-scene="0"]')
      .waitFor();
  },
  async wrong(p, press, observe) {
    await hit(p, press, 'pull');
    assert.equal(
      await p.locator('[data-puppet-link="0"]').getAttribute('data-lift'),
      '0.00000',
    );
    await observe?.('one-loose-loop');
    await hit(p, press, 'release');
    assert.equal(await p.locator(act('keep')).isEnabled(), false);
  },
  async first(p, press, observe) {
    records.set(p, await perform(p, press, 0, observe));
  },
  async finish(p, press, observe) {
    const shows = [records.get(p), await perform(p, press, 1, observe)];
    await p.locator(root + '[data-puppet-phase="theatre"]').waitFor();
    for (let lane = 0; lane < 2; lane++) {
      const result = shows[lane];
      await hit(p, press, lane ? 'second' : 'first');
      await hit(p, press, 'zoom');
      assert.equal(await p.locator('[data-puppet-kept]').count(), 1);
      const target = result.beats - 2;
      for (let j = 0; j < target * 2; j++) await hit(p, press, 'next');
      const doll = p.locator(
        '[data-puppet-kept="' + lane + '"] [data-puppet-doll]',
      );
      assert.deepEqual(await pose(doll), result.own);
      await hit(p, press, 'zoom');
    }
    assert.equal(await p.locator('[data-puppet-kept]').count(), 2);
    await observe?.('two-personal-puppets');
  },
};
