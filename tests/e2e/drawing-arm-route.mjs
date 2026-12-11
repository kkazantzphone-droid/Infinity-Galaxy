import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="drawing-arm"]:visible');
const root = (p) => p.locator('[data-drawing-arm]');
export async function enterArm(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayArm(p, press) {
  await press(p.locator('[data-linnea-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveArm(p, press) {
  await press(p.locator('[data-linnea-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
export async function firstStroke(p, press) {
  await press(p.locator('[data-keep]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await press(p.locator('[data-nib]'));
  await press(p.locator('[data-step="1"]'));
  assert.equal(await root(p).locator('svg').getAttribute('data-strokes'), '1');
}
export async function finishArm(p, press, alternate = false) {
  const hit = async (i, n) => {
    for (let k = 0; k < n; k++)
      await press(p.locator('[data-step="' + i + '"]'));
  };
  for (let stage = 0; stage < 2; stage++) {
    if (stage === 0) {
      await press(p.locator('[data-undo]'));
      await hit(0, 1);
    }
    if (alternate) await press(p.locator('[data-size]'));
    await press(p.locator('[data-nib]'));
    await hit(1, 3);
    await hit(stage === 0 ? 2 : 3, 3);
    await press(p.locator('[data-nib]'));
    await hit(1, 1);
    await press(p.locator('[data-nib]'));
    await hit(1, 2);
    await hit(stage === 0 ? 3 : 2, 3);
    await press(p.locator('[data-keep]'));
    assert.equal(await root(p).getAttribute('data-stage'), String(stage + 1));
  }
  const ends = await root(p)
    .locator('[data-copy=true]')
    .evaluateAll((nodes) =>
      nodes.map((el) =>
        el
          .querySelectorAll('polyline')[1]
          .getAttribute('points')
          .split(' ')
          .at(-1),
      ),
    );
  assert.deepEqual(ends, alternate ? ['24,0', '24,0'] : ['32,0', '32,0']);
}
