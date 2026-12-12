import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="pulley-loft"]:visible');
const root = (p) => p.locator('[data-pulley-loft]');
const strand = (p, n) => p.locator('[data-strands="' + n + '"]');
const line = async (p) =>
  Number(await root(p).locator('[data-line]').getAttribute('data-line'));
export async function enterLoft(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function firstPull(p, press) {
  await press(p.locator('[data-haul]'));
  assert.equal(await line(p), 0);
  await press(strand(p, 2));
  await press(p.locator('[data-haul]'));
  assert.equal(await line(p), 2);
}
export async function finishLoft(p, press, alternate = false) {
  await press(p.locator('[data-unload]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await press(strand(p, 4));
  assert.equal(
    await root(p).locator('[data-rig]').getAttribute('data-rig'),
    '2',
  );
  await press(p.locator('[data-lower]'));
  assert.equal(await line(p), 0);
  for (const round of [0, 1]) {
    const n = (round === 0) !== alternate ? 2 : 4;
    await press(strand(p, n));
    const length = (round + 2) * n;
    for (let i = 0; i < length / 2; i++) await press(p.locator('[data-haul]'));
    assert.equal(await line(p), length);
    await press(p.locator('[data-unload]'));
  }
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  assert.equal(await root(p).locator('[data-lit-lantern]').count(), 2);
  assert.deepEqual(
    await root(p)
      .locator('[data-coil]')
      .evaluateAll((coils) =>
        coils.map((c) => c.querySelectorAll('ellipse').length),
      ),
    alternate ? [8, 6] : [4, 12],
  );
  assert.deepEqual(
    await root(p)
      .locator('[data-rig]')
      .evaluateAll((nodes) =>
        nodes.map((el) => [+el.dataset.rig, +el.dataset.line]),
      ),
    alternate
      ? [
          [4, 8],
          [2, 6],
        ]
      : [
          [2, 4],
          [4, 12],
        ],
  );
}
export async function replayLoft(p, press) {
  await press(p.locator('[data-fern-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveLoft(p, press) {
  await press(p.locator('[data-fern-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
