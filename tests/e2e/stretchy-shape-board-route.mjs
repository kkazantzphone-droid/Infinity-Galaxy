import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-band-story]',
  btn = (k) => '[data-band-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(btn(k))),
  memo = new WeakMap();
const read = (p) =>
  p.locator(root).evaluate((n) => ({
    stage: +n.dataset.bandStage,
    shape: n.dataset.bandShape,
    length: +n.dataset.bandLength,
    ready: n.dataset.bandReady === 'true',
    armed: n.dataset.bandArmed === 'true',
    latched: n.dataset.bandLatched === 'true',
    colour: n.dataset.bandColourKept,
    high: n.dataset.bandHigh === 'true',
  }));
async function build(p, f, i, observe) {
  const harbour = await atStoryHarbour(p),
    top = harbour ? 'sun' : 'moon',
    bottom = i ? (harbour ? 'shell' : 'leaf') : harbour ? 'leaf' : 'shell',
    colour = i ? (harbour ? 'sky' : 'berry') : harbour ? 'honey' : 'sky',
    press = (k) => f(p.locator('[data-band-target="' + k + '"]'));
  await f(p.locator('[data-band-colour="' + colour + '"]'));
  const before = await read(p);
  await press(top);
  assert.ok((await read(p)).length > before.length);
  await press(bottom);
  const wide = await read(p);
  assert.ok(wide.shape.includes(top) && wide.shape.includes(bottom));
  if (i) {
    await hit(p, f, 'notch');
    assert.equal((await read(p)).latched, false);
    await observe?.('smooth-inside-turns-spring-straight');
    await hit(p, f, 'hook');
    assert.ok((await read(p)).armed);
    await hit(p, f, 'notch');
    assert.ok((await read(p)).length > wide.length);
  }
  const frame = await read(p);
  assert.ok(frame.ready);
  await observe?.(
    i
      ? 'edge-caught-in-the-swallowtail-hook'
      : 'kite-band-around-the-chosen-pegs',
  );
  await hit(p, f, 'keep');
  return frame;
}
export const stretchyShapeBoard = {
  root,
  home: btn('home'),
  replay: btn('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-band-stage="0"]').waitFor();
    assert.equal((await read(p)).shape, 'a,b');
  },
  async wrong(p, f, observe) {
    await f(p.locator('[data-band-target="sun"]'));
    await hit(p, f, 'undo');
    assert.equal((await read(p)).shape, 'a,b');
    await observe?.('one-closed-band-ready-to-stretch');
  },
  async first(p, f, observe) {
    memo.set(p, await build(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const pair = [memo.get(p), await build(p, f, 1, observe)];
    await p.locator(root + '[data-band-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-band-picture="' + i + '"]'));
      const result = await read(p);
      for (const k of ['shape', 'length', 'latched', 'colour'])
        assert.equal(result[k], pair[i][k]);
      const paper = await p
        .locator('[data-band-fabric]')
        .getAttribute('points');
      await hit(p, f, 'lift');
      assert.equal((await read(p)).high, true);
      assert.equal(
        await p.locator('[data-band-fabric]').getAttribute('points'),
        paper,
      );
      await hit(p, f, 'rest');
    }
    await observe?.('two-personal-outlines-over-the-meadow');
  },
};
