import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="starlight-window"]:visible');
const root = (p) => p.locator('[data-starlight-window]');
const tile = (p, i) => p.locator('[data-pane="' + i + '"]');
async function state(p, s) {
  assert.equal(await root(p).getAttribute('data-layout'), s);
}
export async function enterWindow(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  await state(p, '302514');
  assert.ok(
    await root(p).evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
}
export async function firstSlide(p, press) {
  await press(tile(p, 2));
  await state(p, '302514');
  await press(tile(p, 4));
  await state(p, '302154');
  await press(tile(p, 3));
  await state(p, '302514');
  await press(tile(p, 0));
  await state(p, '502314');
}
export async function lightWindow(p, press, lamp = 0) {
  for (const i of [1, 4, 5]) await press(tile(p, i));
  await state(p, '012345');
  await press(p.locator('[data-lamp="' + lamp + '"]'));
  assert.equal(await root(p).getAttribute('data-light'), String(lamp));
  assert.ok(
    await p
      .locator('[data-window-replay]')
      .evaluate((el) => el === document.activeElement),
  );
}
export async function replayWindow(p, press) {
  await press(p.locator('[data-window-replay]'));
  await state(p, '302514');
}
export async function leaveWindow(p, press) {
  await press(p.locator('[data-window-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
