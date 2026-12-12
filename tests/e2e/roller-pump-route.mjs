import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="roller-pump"]:visible');
const root = (p) => p.locator('[data-roller-pump]');
export async function enterPump(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayPump(p, press) {
  await press(p.locator('[data-aino-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leavePump(p, press) {
  await press(p.locator('[data-aino-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
async function hit(p, press, key, n = 1) {
  for (let i = 0; i < n; i++)
    await press(root(p).locator('[data-' + key + ']'));
}
export async function firstPump(p, press) {
  await hit(p, press, 'keep');
  await hit(p, press, 'next', 3);
  assert.equal(await root(p).getAttribute('data-water'), '9,111,0');
  await hit(p, press, 'next', 4);
  await hit(p, press, 'keep');
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await hit(p, press, 'back');
  await hit(p, press, 'keep');
  assert.equal(await root(p).getAttribute('data-stage'), '1');
}
export async function finishPump(p, press, alternate = false) {
  const flower = alternate ? '✾' : '❀';
  await press(root(p).locator('[data-petal="' + flower + '"]'));
  await hit(p, press, 'next', 8);
  await hit(p, press, 'keep');
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  const records = root(p).locator('[data-vase]');
  assert.deepEqual(
    await records.evaluateAll((a) => a.map((e) => e.dataset.kept)),
    ['3,✿', '5,' + flower],
  );
  for (const r of await records.all()) await press(r);
}
