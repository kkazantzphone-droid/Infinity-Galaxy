import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="parallax-perch"]:visible');
const root = (p) => p.locator('[data-parallax-perch]');
export async function enterPerch(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayPerch(p, press) {
  await press(p.locator('[data-vera-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leavePerch(p, press) {
  await press(p.locator('[data-vera-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
export async function firstLook(p, press) {
  await press(p.locator('[data-mark]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await press(p.locator('[data-left]'));
  assert.equal(await root(p).locator('svg').getAttribute('data-view'), '-0.25');
}
export async function finishPerch(p, press, alternate = false) {
  const travel = async (dir, n) => {
    for (let i = 0; i < n; i++) await press(p.locator('[data-' + dir + ']'));
  };
  await travel('left', alternate ? 9 : 7);
  await press(p.locator('[data-mark]'));
  assert.equal(await root(p).getAttribute('data-stage'), '1');
  await travel('right', alternate ? 11 : 10);
  await press(p.locator('[data-mark]'));
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  assert.deepEqual(
    await root(p)
      .locator('svg')
      .evaluateAll((nodes) => nodes.map((el) => Number(el.dataset.view))),
    alternate ? [-2.5, 2.75] : [-2, 2.5],
  );
}
