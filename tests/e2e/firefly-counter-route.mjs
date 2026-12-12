import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="firefly-counter"]:visible');
const root = (p) => p.locator('[data-firefly-counter]');
export async function enterCounter(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayCounter(p, press) {
  await press(p.locator('[data-asta-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveCounter(p, press) {
  await press(p.locator('[data-asta-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
async function hit(p, press, name, n = 1) {
  for (let i = 0; i < n; i++)
    await press(root(p).locator('[data-' + name + ']'));
}
export async function firstPond(p, press) {
  await hit(p, press, 'keep');
  await hit(p, press, 'back');
  assert.equal(await root(p).getAttribute('data-wheels'), '0,0');
  await hit(p, press, 'next', 3);
  assert.equal(await root(p).getAttribute('data-wheels'), '1,0');
  await hit(p, press, 'back');
  assert.equal(await root(p).getAttribute('data-wheels'), '0,2');
  await press(root(p).locator('[data-swarm="1"]'));
  await hit(p, press, 'next', 5);
  await hit(p, press, 'keep');
  assert.equal(await root(p).getAttribute('data-stage'), '1');
}
export async function finishCounter(p, press, alternate = false) {
  if (alternate) await press(root(p).locator('[data-swarm="1"]'));
  await hit(p, press, 'next', 5);
  assert.equal(await root(p).getAttribute('data-wheels'), '1,0');
  await hit(p, press, 'keep');
  assert.equal(await root(p).getAttribute('data-stage'), '1');
  await hit(p, press, 'next', alternate ? 6 : 2);
  await hit(p, press, 'keep');
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  const records = root(p).locator('[data-record]');
  assert.deepEqual(
    await records.evaluateAll((els) => els.map((e) => e.dataset.record)),
    ['2,1', alternate ? '2,1' : '1,2'],
  );
  for (const [i, record] of (await records.all()).entries()) {
    await press(record);
    assert.equal(
      await record.locator('i').count(),
      i === 1 && alternate ? 11 : 7,
    );
  }
}
