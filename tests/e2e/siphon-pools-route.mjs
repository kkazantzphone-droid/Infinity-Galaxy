import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="siphon-pools"]:visible');
const root = (p) => p.locator('[data-siphon-pools]');
async function shift(p, press, end, level) {
  const old = Number(
    await root(p)
      .locator('svg')
      .getAttribute('data-' + end),
  );
  const dir = Math.sign(level - old);
  for (let i = 0; i < Math.abs(level - old); i++)
    await press(p.locator('[data-shift="' + end + dir + '"]'));
}
export async function enterPools(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function firstFill(p, press) {
  await press(p.locator('[data-flow]'));
  assert.equal(await root(p).getAttribute('data-running'), 'false');
  await press(p.locator('[data-prime]'));
  await press(p.locator('[data-flow]'));
  assert.equal(await root(p).locator('svg').getAttribute('data-water'), '0.00');
  await shift(p, press, 'outlet', 6);
}
export async function finishPools(p, press, alternate = false) {
  await press(p.locator('[data-moor]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await shift(p, press, 'inlet', 8);
  assert.equal(
    await root(p).locator('svg').getAttribute('data-filled'),
    'false',
  );
  await shift(p, press, 'inlet', alternate ? 6 : 1);
  await shift(p, press, 'outlet', alternate ? 3 : 6);
  const settle = async (goal) => {
    await press(p.locator('[data-prime]'));
    await press(p.locator('[data-flow]'));
    await p.locator('[data-water="' + goal + '.00"]').waitFor();
    await press(p.locator('[data-moor]'));
  };
  await settle(2);
  assert.equal(await root(p).getAttribute('data-stage'), '1');
  await shift(p, press, 'outlet', alternate ? 1 : 4);
  await settle(4);
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  assert.deepEqual(
    await root(p)
      .locator('svg')
      .evaluateAll((nodes) =>
        nodes.map((n) => [n.dataset.water, n.dataset.outlet]),
      ),
    alternate
      ? [
          ['2.00', '3'],
          ['4.00', '1'],
        ]
      : [
          ['2.00', '6'],
          ['4.00', '4'],
        ],
  );
}
export async function replayPools(p, press) {
  await press(p.locator('[data-nessa-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leavePools(p, press) {
  await press(p.locator('[data-nessa-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
