import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="flower-trailer"]:visible');
const root = (p) => p.locator('[data-flower-trailer]');
export async function enterTrailer(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayTrailer(p, press) {
  await press(p.locator('[data-elva-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveTrailer(p, press) {
  await press(p.locator('[data-elva-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
export async function firstDrive(p, press) {
  await press(p.locator('[data-unload]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await press(p.locator('[data-reverse]'));
  assert.equal(await root(p).locator('svg').getAttribute('data-rig'), '5');
}
export async function finishTrailer(p, press, alternate = false) {
  const hit = async (id, n) => {
    for (let k = 0; k < n; k++) await press(p.locator('[data-' + id + ']'));
  };
  for (let stage = 0; stage < 2; stage++) {
    if (stage === 0) await hit('reset', 1);
    const first = stage === 0 ? 'right' : 'left',
      second = stage === 0 ? 'left' : 'right';
    await hit(first, 2);
    await hit('reverse', 3);
    await hit(second, 4);
    await hit('reverse', 3);
    if (alternate) {
      await hit(first, 2);
      await hit('reverse', 1);
    }
    await hit('unload', 1);
    assert.equal(await root(p).getAttribute('data-stage'), String(stage + 1));
  }
  const result = await root(p)
    .locator('svg')
    .evaluateAll((nodes) =>
      nodes.map((el) => [Number(el.dataset.rig), Number(el.dataset.angle)]),
    );
  const angle = alternate ? 0.98 : 0.787,
    poses = alternate ? 29 : 25;
  assert.deepEqual(result, [
    [poses, angle],
    [poses, -angle],
  ]);
}
