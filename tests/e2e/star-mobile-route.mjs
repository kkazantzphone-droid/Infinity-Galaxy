import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="star-mobile"]:visible');
const root = (p) => p.locator('[data-star-mobile]');
const hook = (p, side, d) => p.locator('[data-hook="' + side + '-' + d + '"]');
const hang = (p) => p.locator('[data-luma-hang]');
export async function enterMobile(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function firstHook(p, press) {
  await press(hang(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  assert.equal(await root(p).locator('svg').getAttribute('data-hooks'), '3-3');
  await press(hook(p, 0, 1));
}
export async function finishMobile(p, press, alternate = false) {
  const d = alternate ? 2 : 1;
  await press(hook(p, 0, d));
  await press(hook(p, 1, 2 * d));
  await press(hang(p));
  assert.equal(await root(p).getAttribute('data-stage'), '1');
  await press(hook(p, 0, 2 * d));
  await press(hook(p, 1, d));
  await press(hang(p));
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  assert.deepEqual(
    await root(p)
      .locator('svg')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-hooks'))),
    [d + '-' + 2 * d, 2 * d + '-' + d],
  );
}
export async function replayMobile(p, press) {
  await press(p.locator('[data-luma-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveMobile(p, press) {
  await press(p.locator('[data-luma-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
