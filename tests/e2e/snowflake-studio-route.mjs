import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="snowflake-studio"]:visible');
const root = (p) => p.locator('[data-snowflake-studio]');
export async function enterSnow(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), 'folded');
}
export async function firstPunch(p, press) {
  await press(p.locator('[data-unfold]'));
  assert.equal(await root(p).getAttribute('data-stage'), 'folded');
  await press(p.locator('[data-punch="55-0"]'));
  await press(p.locator('[data-unfold]'));
  assert.equal(
    await p.locator('[data-openings]').getAttribute('data-openings'),
    '6',
  );
}
export async function finishSnow(p, press, alternate = false) {
  await press(p.locator('[data-refold]'));
  await press(p.locator('[data-diamond]'));
  const target = p.locator('[data-punch="80-15"]');
  await press(target);
  await press(target);
  await press(p.locator('[data-undo]'));
  assert.equal(await target.getAttribute('aria-pressed'), 'false');
  if (alternate) await press(target);
  await press(p.locator('[data-unfold]'));
  await press(p.locator('[data-hang]'));
  assert.equal(await root(p).getAttribute('data-stage'), 'hung');
  assert.equal(
    await p.locator('[data-openings]').getAttribute('data-openings'),
    alternate ? '18' : '6',
  );
}
export async function replaySnow(p, press) {
  await press(p.locator('[data-wren-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), 'folded');
}
export async function leaveSnow(p, press) {
  await press(p.locator('[data-wren-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
