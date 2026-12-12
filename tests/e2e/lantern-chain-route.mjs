import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="lantern-chain"]:visible');
const root = (p) => p.locator('[data-lantern-chain]');
export async function enterChain(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayChain(p, press) {
  await press(p.locator('[data-enid-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveChain(p, press) {
  await press(p.locator('[data-enid-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
async function hit(p, press, act, n = 1) {
  for (let i = 0; i < n; i++)
    await press(root(p).locator('[data-enid="' + act + '"]'));
}
export async function firstChain(p, press) {
  await press(root(p).locator('[data-light]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await hit(p, press, 'less');
  await hit(p, press, 'more', 4);
  await press(root(p).locator('[data-light]'));
  assert.equal(await root(p).getAttribute('data-stage'), '1');
}
export async function finishChain(p, press, alternate = false) {
  const shape = alternate ? '♥' : '✿';
  await press(root(p).locator('[data-shape="' + shape + '"]'));
  await hit(p, press, 'wide', 2);
  await press(root(p).locator('[data-light]'));
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  const records = root(p).locator('[data-window]');
  assert.deepEqual(
    await records.evaluateAll((a) => a.map((e) => e.dataset.layout)),
    ['8,12,★', '10,12,' + shape],
  );
  for (const r of await records.all()) await press(r);
}
