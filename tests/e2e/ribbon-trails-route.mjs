import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="ribbon-trails"]:visible');
const root = (p) => p.locator('[data-ribbon-trails]');
export async function enterTrails(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayTrails(p, press) {
  await press(p.locator('[data-marta-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveTrails(p, press) {
  await press(p.locator('[data-marta-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
async function hit(p, press, key, n = 1) {
  for (let i = 0; i < n; i++)
    await press(root(p).locator('[data-' + key + ']'));
}
export async function firstRibbon(p, press) {
  await hit(p, press, 'keep');
  await hit(p, press, 'back');
  await hit(p, press, 'next');
  await hit(p, press, 'next', 2);
  await hit(p, press, 'stamp');
  await hit(p, press, 'next', 2);
  await hit(p, press, 'stamp');
  await hit(p, press, 'next', 2);
  await hit(p, press, 'keep');
  assert.equal(await root(p).getAttribute('data-stage'), '1');
}
export async function finishTrails(p, press, alternate = false) {
  await press(root(p).locator('[data-join="half-twist"]'));
  await press(root(p).locator('[data-mark="' + (alternate ? '♥' : '★') + '"]'));
  await hit(p, press, 'next', 2);
  await hit(p, press, 'stamp');
  await hit(p, press, 'next', 4);
  assert.equal(await root(p).getAttribute('data-spot'), '0,1');
  await hit(p, press, 'next', 4);
  await hit(p, press, 'stamp');
  await hit(p, press, 'next', 2);
  await hit(p, press, 'keep');
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  const records = root(p).locator('[data-record]');
  assert.deepEqual(
    await records.evaluateAll((a) => a.map((e) => e.dataset.prints)),
    ['✿✿', alternate ? '♥♥' : '★★'],
  );
  for (const r of await records.all()) await press(r);
}
