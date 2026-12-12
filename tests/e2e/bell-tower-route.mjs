import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="bell-tower"]:visible');
const stand = (p, i) => p.locator('[data-stand="' + i + '"]');
const root = (p) => p.locator('[data-bell-tower]');
async function state(p, layout) {
  assert.equal(await root(p).getAttribute('data-tower'), layout);
}
export async function enterTower(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  await state(p, '000');
}
export async function firstCarry(p, press) {
  await press(stand(p, 2));
  await state(p, '000');
  await press(stand(p, 0));
  await press(stand(p, 2));
  await state(p, '200');
  await press(stand(p, 0));
  await press(stand(p, 2));
  await state(p, '200');
  await press(stand(p, 1));
  await state(p, '210');
}
export async function finishTower(p, press, viaBridge = false) {
  const last = viaBridge
    ? [
        [0, 1, '122'],
        [1, 2, '222'],
      ]
    : [[0, 2, '222']];
  for (const [a, b, layout] of [
    [2, 1, '110'],
    [0, 2, '112'],
    [1, 0, '012'],
    [1, 2, '022'],
    ...last,
  ]) {
    await press(stand(p, a));
    await press(stand(p, b));
    await state(p, layout);
  }
  assert.equal(
    await p.locator('[data-arrivals]').getAttribute('data-arrivals'),
    viaBridge ? '110' : '010',
  );
  assert.ok(
    await p
      .locator('[data-bell-replay]')
      .evaluate((el) => el === document.activeElement),
  );
}
export async function replayTower(p, press) {
  await press(p.locator('[data-bell-replay]'));
  await state(p, '000');
}
export async function leaveTower(p, press) {
  await press(p.locator('[data-bell-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
