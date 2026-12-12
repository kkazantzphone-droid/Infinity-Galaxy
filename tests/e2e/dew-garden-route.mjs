import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="dew-garden"]:visible');
const root = (p) => p.locator('[data-dew-garden]');
const jug = (p, i) => p.locator('[data-vessel="' + i + '"]');
const bed = (p, i) => p.locator('[data-bed="' + i + '"]');
async function state(p, amounts, mask) {
  assert.equal(await root(p).getAttribute('data-amounts'), amounts);
  assert.equal(await root(p).getAttribute('data-watered'), String(mask));
  assert.equal(
    await p.locator('.dew-flower').count(),
    mask.toString(2).split('1').length - 1,
  );
}
export async function enterGarden(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  await state(p, '5,0,0', 0);
  assert.ok(
    await p
      .locator('dialog[open]')
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
}
export async function leaveGarden(p, press) {
  await press(p.locator('[data-dew-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
export async function measure(p, press) {
  await press(jug(p, 0));
  await press(jug(p, 1));
  await state(p, '2,3,0', 0);
  await press(jug(p, 1));
  await press(bed(p, 0));
  await state(p, '2,3,0', 0);
  await press(jug(p, 2));
  await state(p, '2,1,2', 0);
}
export async function bloom(p, press) {
  await press(jug(p, 1));
  await press(bed(p, 0));
  await state(p, '2,0,2', 1);
  await press(jug(p, 2));
  await press(bed(p, 2));
  await state(p, '2,0,0', 5);
  await press(jug(p, 0));
  await press(jug(p, 1));
  await state(p, '0,2,0', 5);
  await press(jug(p, 1));
  await press(bed(p, 1));
  await state(p, '0,0,0', 7);
  assert.ok(
    await p
      .locator('[data-dew-replay]')
      .evaluate((el) => el === document.activeElement),
  );
}
export async function replayGarden(p, press) {
  await press(p.locator('[data-dew-replay]'));
  await state(p, '5,0,0', 0);
  assert.ok(await jug(p, 0).evaluate((el) => el === document.activeElement));
}
