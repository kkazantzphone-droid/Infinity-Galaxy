import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="striped-parade"]:visible');
const root = (p) => p.locator('[data-striped-parade]');
export async function enterParade(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayParade(p, press) {
  await press(p.locator('[data-nyla-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveParade(p, press) {
  await press(p.locator('[data-nyla-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
export async function firstPin(p, press) {
  await press(p.locator('[data-pin]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await press(p.locator('[data-slit]'));
  await press(p.locator('[data-pin]'));
  await press(p.locator('[data-pin]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function finishParade(p, press, alternate = false) {
  const hit = async (id, n = 1) => {
    for (let k = 0; k < n; k++) await press(p.locator('[data-' + id + ']'));
  };
  for (let stage = 0; stage < 2; stage++) {
    if (stage === 1) {
      await hit('slit');
      await hit('right', 2);
      await hit('pin');
    }
    await hit('right');
    await hit('pin');
    assert.equal(await root(p).getAttribute('data-stage'), String(stage));
    await hit('right', alternate ? 3 : 1);
    await hit('pin');
    assert.equal(await root(p).getAttribute('data-stage'), String(stage + 1));
  }
  assert.deepEqual(
    await root(p)
      .locator('[data-kept]')
      .evaluateAll((nodes) => nodes.map((el) => el.dataset.kept)),
    alternate ? ['0,2', '1,3'] : ['0,1', '1,2'],
  );
  for (let i = 0; i < 2; i++) {
    const print = root(p).locator('[data-kept] svg[data-offset]').nth(i);
    const old = Number(await print.getAttribute('data-offset'));
    await hit('turn="' + i + '"');
    assert.equal(
      Number(await print.getAttribute('data-offset')),
      (old + 1) % 4,
    );
  }
}
