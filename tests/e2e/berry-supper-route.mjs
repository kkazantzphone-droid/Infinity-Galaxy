import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="berry-supper"]:visible');
const root = (p) => p.locator('[data-berry-supper]');
export async function enterSupper(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replaySupper(p, press) {
  await press(p.locator('[data-vilma-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveSupper(p, press) {
  await press(p.locator('[data-vilma-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
async function take(p, press, n) {
  await press(root(p).locator('[data-pick="' + n + '"]'));
}
export async function firstTable(p, press) {
  await press(root(p).locator('[data-keep]'));
  for (const n of [1, 1, 1, 2]) await take(p, press, n);
  await press(root(p).locator('[data-keep]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  for (let i = 0; i < 4; i++) await press(root(p).locator('[data-undo]'));
  assert.equal(await root(p).getAttribute('data-left'), '5');
  await take(p, press, 2);
  await take(p, press, 2);
  await press(root(p).locator('[data-helping="2"]'));
  assert.equal(await root(p).getAttribute('data-left'), '1');
  await press(root(p).locator('[data-undo]'));
  await take(p, press, 1);
  await take(p, press, 2);
  await press(root(p).locator('[data-keep]'));
  assert.equal(await root(p).getAttribute('data-stage'), '1');
}
export async function finishSupper(p, press, alternate = false) {
  for (const n of alternate ? [1, 2, 2, 2] : [2, 2, 1, 2])
    await take(p, press, n);
  await press(root(p).locator('[data-keep]'));
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  const records = root(p).locator('[data-supper]');
  assert.deepEqual(
    await records.evaluateAll((a) => a.map((e) => e.dataset.portions)),
    ['212', alternate ? '1222' : '2212'],
  );
  for (const r of await records.all()) {
    await press(r);
    assert.equal(await root(p).locator('.vilma-dish .gold').count(), 1);
  }
}
