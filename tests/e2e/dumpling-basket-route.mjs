import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
import { atStoryHarbour } from './story-entry.mjs';
const root = '[data-dough-story]',
  btn = (k) => '[data-dough-action="' + k + '"]',
  hit = (p, f, k) => f(p.locator(btn(k))),
  memo = new WeakMap();
const read = (p) =>
  p.locator(root).evaluate((n) => ({
    stage: +n.dataset.doughStage,
    folded: n.dataset.doughFolded === 'true',
    ready: n.dataset.doughReady === 'true',
    open: n.dataset.doughOpen === 'true',
    holes: JSON.parse(n.dataset.doughHoles),
    pinches: n.dataset.doughPinches.split(',').filter(Boolean).map(Number),
    fill: JSON.parse(n.dataset.doughRecipe),
    near: n.querySelector('[data-dough-near-rim]').getAttribute('d'),
  }));
async function parcel(p, f, i, observe) {
  const harbour = await atStoryHarbour(p),
    recipe = i
      ? harbour
        ? ['mushroom', 'pea']
        : ['carrot', 'mushroom']
      : [harbour ? 'carrot' : 'pea'];
  for (const k of recipe) await f(p.locator('[data-dough-food="' + k + '"]'));
  const before = await read(p);
  assert.deepEqual(
    before.fill.map((k) => k.kind),
    recipe,
  );
  await hit(p, f, 'fold');
  const folded = await read(p);
  assert.ok(folded.folded);
  assert.notEqual(before.near, folded.near);
  await hit(p, f, 'basket');
  assert.equal((await read(p)).stage, i);
  await observe?.('filling-inside-with-the-seam-still-open');
  for (let n = 0; n < 12 && !(await read(p)).ready; n++) {
    const q = (await read(p)).pinches.length;
    await hit(p, f, 'pinch');
    assert.equal((await read(p)).pinches.length, q + 1);
  }
  const sealed = await read(p);
  assert.ok(sealed.ready && sealed.holes.length === 0);
  assert.ok(sealed.pinches.length >= 4);
  await observe?.(i ? 'fawns-crimped-dumpling' : 'mouses-crimped-dumpling');
  await hit(p, f, 'basket');
  return sealed;
}
export const dumplingBasket = {
  root,
  home: btn('home'),
  replay: btn('again'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-dough-stage="0"]').waitFor();
    assert.equal((await read(p)).fill.length, 0);
  },
  async wrong(p, f, observe) {
    await hit(p, f, 'fold');
    assert.equal((await read(p)).folded, false);
    await f(p.locator('[data-dough-food="pea"]'));
    await hit(p, f, 'undo');
    assert.deepEqual((await read(p)).fill, []);
    await observe?.('empty-wrapper-ready-to-fill');
  },
  async first(p, f, observe) {
    memo.set(p, await parcel(p, f, 0, observe));
  },
  async finish(p, f, observe) {
    const meals = [memo.get(p), await parcel(p, f, 1, observe)];
    await p.locator(root + '[data-dough-stage="2"]').waitFor();
    for (let i = 0; i < 2; i++) {
      await f(p.locator('[data-dough-picture="' + i + '"]'));
      const sealed = await read(p);
      assert.deepEqual(sealed.fill, meals[i].fill);
      assert.deepEqual(sealed.pinches, meals[i].pinches);
      await hit(p, f, 'open');
      const opened = await read(p);
      assert.ok(opened.open);
      assert.notEqual(opened.near, sealed.near);
      assert.deepEqual(opened.fill, sealed.fill);
      await observe?.(
        i ? 'fawns-open-personal-lunch' : 'mouses-open-personal-lunch',
      );
      await hit(p, f, 'close');
      assert.equal((await read(p)).near, sealed.near);
    }
    await observe?.('both-handmade-dumplings-in-the-bamboo-basket');
  },
};
