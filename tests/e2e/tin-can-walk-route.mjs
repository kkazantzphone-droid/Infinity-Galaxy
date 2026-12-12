import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-tin-board]',
  act = (k) => '[data-tin-action="' + k + '"]',
  hit = (p, press, k) => press(p.locator(act(k)));
const record = new WeakMap();
const state = (p, notice) =>
  p.locator(root + '[data-tin-notice="' + notice + '"]').waitFor();
async function journey(p, press, place, observe) {
  const upper = await atStoryHarbour(p);
  for (let i = 0; i < 5; i++) {
    const planted = i % 2 === 0 ? 1 : 0;
    await hit(p, press, 'lean' + planted);
    const painted = p.locator('[data-tin-walker]');
    const pressure = (await painted.getAttribute('data-tin-loads'))
      .split(',')
      .map(Number);
    assert.ok(pressure[planted] > 0.999);
    await hit(p, press, 'lift' + (1 - planted));
    assert.equal(
      await p.locator(root).getAttribute('data-tin-raised'),
      String(1 - planted),
    );
    if (i === 0)
      await observe?.(place ? 'flower-arch-one-foot' : 'bandstand-one-foot');
    await hit(p, press, 'step' + ((i + place + (upper ? 1 : 0)) % 2));
    assert.equal(await p.locator('[data-tin-print]').count(), i + 1);
  }
  await state(p, 'arrived');
  const route = await p
    .locator('[data-tin-route]')
    .getAttribute('data-tin-route');
  const pins = await p
    .locator('[data-tin-print]')
    .evaluateAll((nodes) =>
      nodes.map((el) => [
        el.dataset.tinPrint,
        el.dataset.tinFrom,
        el.dataset.tinTo,
      ]),
    );
  await hit(p, press, 'keep');
  return { route, pins };
}
export const tinCan = {
  root,
  home: act('home'),
  replay: act('again'),
  keyboardPress,
  async start(p) {
    await state(p, 'lean');
    assert.equal(await p.locator(root).getAttribute('data-tin-step'), '0');
    assert.equal(
      await p.locator('[data-tin-walker]').getAttribute('data-tin-loads'),
      '0.5,0.5',
    );
  },
  async wrong(p, press, observe) {
    await hit(p, press, 'lift0');
    await state(p, 'heavy');
    assert.equal(await p.locator(root).getAttribute('data-tin-raised'), 'none');
    await hit(p, press, 'lean0');
    await hit(p, press, 'lift1');
    await hit(p, press, 'step1');
    await state(p, 'far');
    assert.equal(await p.locator('[data-tin-print]').count(), 0);
    await observe?.('stone-out-of-reach');
    await hit(p, press, 'back');
    await state(p, 'home');
  },
  async first(p, press, observe) {
    record.set(p, await journey(p, press, 0, observe));
  },
  async finish(p, press, observe) {
    const traces = [record.get(p), await journey(p, press, 1, observe)];
    assert.notEqual(traces[0].route, traces[1].route);
    assert.equal(await p.locator('[data-tin-postcard]').count(), 2);
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      const lower = p.locator('[data-tin-postcard="1"]');
      await lower.scrollIntoViewIfNeeded();
      const centre = await lower.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      const touch = await p.context().newCDPSession(p);
      try {
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [centre],
        });
        assert.equal(
          await p.locator(root).getAttribute('data-tin-zoom'),
          'false',
        );
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchCancel',
          touchPoints: [],
        });
        assert.equal(await p.locator('[data-tin-postcard]').count(), 2);
      } finally {
        await touch.detach();
      }
      await press(lower);
      assert.equal(await p.locator(root).getAttribute('data-tin-which'), '1');
      assert.equal(await p.locator('[data-tin-postcard]').count(), 1);
      await hit(p, press, 'zoom');
    }
    for (let i = 0; i < 2; i++) {
      await hit(p, press, i ? 'gate' : 'band');
      await hit(p, press, 'zoom');
      const card = p.locator('[data-tin-postcard="' + i + '"]');
      assert.equal(
        await card.locator('[data-tin-route]').getAttribute('data-tin-route'),
        traces[i].route,
      );
      await hit(p, press, 'prev');
      assert.equal(await card.locator('[data-tin-print]').count(), 4);
      await hit(p, press, 'next');
      assert.deepEqual(
        await card
          .locator('[data-tin-print]')
          .evaluateAll((nodes) =>
            nodes.map((el) => [
              el.dataset.tinPrint,
              el.dataset.tinFrom,
              el.dataset.tinTo,
            ]),
          ),
        traces[i].pins,
      );
      await hit(p, press, 'zoom');
    }
    await observe?.('both-tin-can-trails');
  },
};
