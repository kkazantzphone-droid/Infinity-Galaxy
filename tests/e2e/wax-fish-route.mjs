import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-wax-board]',
  act = (k) => '[data-wax-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(act(k)));
const memory = new WeakMap();
const read = (canvas) =>
  canvas.evaluate((el) => {
    const ctx = el.getContext('2d'),
      d = ctx.getImageData(0, 0, el.width, el.height).data;
    let hash = 0,
      total = 0;
    for (let i = 0; i < d.length; i++) {
      hash = Math.imul(hash ^ d[i], 16777619) >>> 0;
      if (i % 4 === 3 && d[i]) total++;
    }
    return { hash, total };
  });
async function paint(p, f, face, observe) {
  const harbour = await atStoryHarbour(p);
  const surface = p.locator('[data-wax-paper]');
  if (face || !harbour) {
    await f(p.locator('[data-wax-paint="' + (face ? 'coral' : 'teal') + '"]'));
    await hit(p, f, 'turn');
    await hit(p, f, 'dab');
    await hit(p, f, 'wax');
  }
  await hit(p, f, 'dab');
  const wax = Number(await p.locator(root).getAttribute('data-wax-waxed'));
  assert.ok(wax > 20);
  await f(p.locator('[data-wax-paint="' + (face ? 'teal' : 'blue') + '"]'));
  if (harbour) await hit(p, f, 'turn');
  await hit(p, f, 'dab');
  assert.equal(await p.locator(root).getAttribute('data-wax-ready'), 'true');
  await observe?.(face ? 'flying-fish-resist' : 'round-fish-resist');
  const before = await read(surface.locator('canvas'));
  assert.ok(before.total > 100);
  await hit(p, f, 'sponge');
  await hit(p, f, 'dab');
  const lifted = await read(surface.locator('canvas'));
  assert.notEqual(lifted.hash, before.hash);
  await hit(p, f, 'undo');
  assert.deepEqual(await read(surface.locator('canvas')), before);
  await hit(p, f, 'keep');
  return before;
}
export const waxFish = {
  root,
  home: act('home'),
  replay: act('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-wax-face="0"][data-wax-marks="0"]').waitFor();
    assert.equal((await read(p.locator('[data-wax-paper] canvas'))).total, 0);
  },
  async wrong(p, f, observe) {
    await hit(p, f, 'keep');
    assert.equal(await p.locator(root).getAttribute('data-wax-notice'), 'gap');
    await f(p.locator('[data-wax-paint="blue"]'));
    await hit(p, f, 'dab');
    assert.equal(
      await p.locator(root).getAttribute('data-wax-notice'),
      'paintFirst',
    );
    assert.equal(await p.locator(root).getAttribute('data-wax-resist'), '0');
    await observe?.('wash-on-plain-paper');
    await hit(p, f, 'undo');
    await hit(p, f, 'wax');
  },
  async first(p, f, observe) {
    memory.set(p, await paint(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const traces = [memory.get(p), await paint(p, f, 1, observe)];
    assert.notEqual(traces[0].hash, traces[1].hash);
    await p.locator(root + '[data-wax-final="true"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await hit(p, f, i ? 'second' : 'first');
      await hit(p, f, 'zoom');
      assert.equal(await p.locator('[data-wax-flag]').count(), 1);
      const canvas = p.locator('[data-wax-flag="' + i + '"] canvas');
      assert.deepEqual(await read(canvas), traces[i]);
      await hit(p, f, 'zoom');
    }
    await observe?.('both-handmade-fish-flags');
  },
};
