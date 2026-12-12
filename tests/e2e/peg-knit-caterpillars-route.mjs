import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-knit-story]',
  btn = (k) => '[data-knit-action="' + k + '"]',
  button = (p, f, k) => f(p.locator(btn(k))),
  memo = new WeakMap();
const state = (p) =>
  p.locator(root).evaluate((n) => ({
    rows: +n.dataset.knitRows,
    stage: +n.dataset.knitStage,
    order: n.dataset.knitOrder,
    whole: n.dataset.knitRounds,
    bound: n.dataset.knitBound === 'true',
    fabric: [
      ...n.querySelectorAll('[data-knit-fabric] [data-knit-stitch]'),
    ].map((e) => [e.dataset.knitStitch, e.dataset.parent, e.dataset.yarn]),
  }));
async function coat(p, f, index, observe) {
  const harbour = await atStoryHarbour(p),
    yarns = harbour ? ['honey', 'berry', 'leaf'] : ['leaf', 'pool', 'berry'];
  for (let i = 0; i < index + 2; i++) {
    await f(p.locator('[data-knit-colour="' + yarns[i] + '"]'));
    await button(p, f, 'wind');
    assert.equal(await p.locator('[data-knit-upper]').count(), 4);
    for (let j = 0; j < 4; j++) {
      await button(p, f, 'knit');
      assert.equal(
        await p.locator('[data-knit-upper]').count(),
        j === 3 ? 0 : 3 - j,
      );
    }
    if (i === 0) await observe?.('first-stripe-below-the-spool');
  }
  const w = await state(p);
  assert.equal(w.rows, index + 2);
  assert.equal(
    w.whole,
    Array(index + 2)
      .fill('0123')
      .join('/'),
  );
  await button(p, f, 'bind');
  const dressed = await state(p);
  assert.ok(dressed.bound);
  assert.equal(dressed.fabric.length, 4 * (index + 3));
  for (const [id, parent] of dressed.fabric)
    if (+id >= 4) assert.equal(+parent, +id - 4);
  await observe?.(
    index
      ? 'daisy-crown-and-three-knitted-stripes'
      : 'red-cap-and-two-knitted-stripes',
  );
  await button(p, f, 'wear');
  return dressed;
}
export const pegKnitCaterpillars = {
  root,
  home: btn('home'),
  replay: btn('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-knit-stage="0"]').waitFor();
    assert.equal((await state(p)).rows, 0);
  },
  async wrong(p, f, observe) {
    await button(p, f, 'wind');
    await button(p, f, 'knit');
    assert.equal((await state(p)).order, '0');
    await button(p, f, 'undo');
    assert.equal((await state(p)).order, '');
    await button(p, f, 'undo');
    assert.equal(await p.locator('[data-knit-upper]').count(), 0);
    await observe?.('the-four-original-on-the-wooden-pegs');
  },
  async first(p, f, observe) {
    memo.set(p, await coat(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const made = [memo.get(p), await coat(p, f, 1, observe)];
    await p.locator(root + '[data-knit-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-knit-picture="' + i + '"]'));
      assert.deepEqual((await state(p)).fabric, made[i].fabric);
      const sorted = (rows) => [...rows].sort((a, b) => a[0] - b[0]);
      await button(p, f, 'stretch');
      assert.deepEqual(sorted((await state(p)).fabric), sorted(made[i].fabric));
      await button(p, f, 'relax');
    }
    await observe?.('two-caterpillars-in-your-own-stitches');
  },
};
