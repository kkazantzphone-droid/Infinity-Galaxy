import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="patchwork-quilt"]:visible');
const root = (p) => p.locator('[data-patchwork-quilt]');
const cell = (p, x, y) => p.locator('[data-stitch="' + x + '-' + y + '"]');
const patch = (p, id) => p.locator('[data-patch="' + id + '"]');
export async function enterQuilt(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function firstPatch(p, press) {
  await press(p.locator('[data-tuck]'));
  await press(cell(p, 2, 1));
  assert.equal(await root(p).locator('[data-piece="leaf"]').count(), 0);
  await press(cell(p, 0, 0));
  assert.equal(await root(p).locator('[data-piece="leaf"]').count(), 3);
}
export async function finishQuilt(p, press, alternate = false) {
  const rotate = () => press(p.locator('[data-rotate]'));
  async function sew(id, turn, x, y) {
    await press(patch(p, id));
    for (let i = 0; i < turn; i++) await rotate();
    await press(cell(p, x, y));
  }
  await sew('berry', 0, 0, 0);
  assert.equal(await root(p).locator('[data-piece="berry"]').count(), 0);
  if (alternate) {
    await press(patch(p, 'leaf'));
    await press(p.locator('[data-lift]'));
    await sew('berry', 0, 0, 0);
    await sew('leaf', 2, 1, 0);
  } else {
    await rotate();
    await rotate();
    await press(cell(p, 1, 0));
  }
  await press(p.locator('[data-tuck]'));
  assert.equal(await root(p).getAttribute('data-stage'), '1');
  await sew(alternate ? 'rain' : 'ray', 1, 0, 0);
  await sew(alternate ? 'ray' : 'rain', 0, 1, 2);
  await sew('leaf', 0, 1, 0);
  await sew('berry', 2, 2, 0);
  await press(p.locator('[data-tuck]'));
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  const patterns = await root(p)
    .locator('[data-blanket]')
    .evaluateAll((nodes) =>
      nodes.map((n) => n.getAttribute('data-blanket').split(',')),
    );
  assert.deepEqual(
    patterns[0],
    alternate
      ? ['berry', 'berry', 'leaf', 'berry', 'leaf', 'leaf']
      : ['leaf', 'leaf', 'berry', 'leaf', 'berry', 'berry'],
  );
  assert.equal(patterns[1].length, 12);
  assert.equal(patterns[1][0], alternate ? 'rain' : 'ray');
}
export async function replayQuilt(p, press) {
  await press(p.locator('[data-ivy-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveQuilt(p, press) {
  await press(p.locator('[data-ivy-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
