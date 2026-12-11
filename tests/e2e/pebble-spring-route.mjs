import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="pebble-spring"]:visible');
const root = (p) => p.locator('[data-pebble-spring]');
const stone = (p, s) => p.locator('[data-pebble="' + s + '"]');
const collect = (p) => p.locator('[data-collect]');
export async function enterSpring(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function firstStone(p, press) {
  await press(collect(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await press(stone(p, 4));
  assert.equal(
    await root(p).locator('[data-level]').getAttribute('data-level'),
    '7',
  );
}
export async function finishSpring(p, press, alternate = false) {
  await press(stone(p, 3));
  await press(stone(p, 4));
  assert.equal(
    await root(p).locator('[data-level]').getAttribute('data-level'),
    '6',
  );
  await press(p.locator('[data-refill]'));
  for (const s of alternate ? [1, 2] : [3]) await press(stone(p, s));
  await press(collect(p));
  assert.equal(await root(p).getAttribute('data-stage'), '1');
  for (const s of alternate ? [1, 2, 3] : [4, 2]) await press(stone(p, s));
  await press(collect(p));
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  assert.deepEqual(
    await root(p)
      .locator('[data-bed]')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-bed'))),
    alternate ? ['1-2', '1-2-3'] : ['3', '4-2'],
  );
}
export async function replaySpring(p, press) {
  await press(p.locator('[data-crow-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveSpring(p, press) {
  await press(p.locator('[data-crow-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
