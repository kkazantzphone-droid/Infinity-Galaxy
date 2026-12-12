import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="pip-cascade"]:visible');
const root = (p) => p.locator('[data-pip-cascade]');
export async function enterCascade(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayCascade(p, press) {
  await press(p.locator('[data-pernille-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveCascade(p, press) {
  await press(p.locator('[data-pernille-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
async function route(p, press, moves) {
  for (const s of moves)
    await press(root(p).locator('[data-roll="' + s + '"]'));
  await press(root(p).locator('[data-keep]'));
}
export async function firstCascade(p, press) {
  await route(p, press, 'LLL');
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await press(root(p).locator('[data-undo]'));
  await route(p, press, 'R');
  await route(p, press, 'LLR');
  assert.equal(await root(p).getAttribute('data-path'), 'LLR');
  for (let i = 0; i < 3; i++) await press(root(p).locator('[data-undo]'));
  await route(p, press, 'LRL');
  assert.equal(await root(p).getAttribute('data-stage'), '1');
}
export async function finishCascade(p, press, alternate = false) {
  await route(p, press, 'LRLR');
  await route(p, press, alternate ? 'RLLR' : 'RRLL');
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  const records = root(p).locator('[data-basket]');
  assert.deepEqual(
    await records.evaluateAll((a) => a.map((e) => e.dataset.paths)),
    ['LLR,LRL', 'LRLR,' + (alternate ? 'RLLR' : 'RRLL')],
  );
  for (const r of await records.all()) {
    await press(r);
    const path = root(p).locator('polyline').last();
    const before = await path.getAttribute('points');
    await press(root(p).locator('[data-trace]'));
    assert.notEqual(await path.getAttribute('points'), before);
  }
}
