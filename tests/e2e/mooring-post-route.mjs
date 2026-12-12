import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="mooring-post"]:visible');
const root = (p) => p.locator('[data-mooring-post]');
export async function enterFerry(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayFerry(p, press) {
  await press(p.locator('[data-sigrid-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveFerry(p, press) {
  await press(p.locator('[data-sigrid-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
async function action(p, press, name, n = 1) {
  for (let i = 0; i < n; i++)
    await press(root(p).locator('[data-action="' + name + '"]'));
}
export async function firstLanding(p, press) {
  const hit = (name, n) => action(p, press, name, n);
  await hit('dock');
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await hit('flow', 10);
  assert.ok(Number(await root(p).getAttribute('data-position')) > 11.9);
  await hit('reset');
  await hit('flow', 4);
  await hit('grip');
  await hit('dock');
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await hit('wrap');
  await hit('flow');
  await hit('dock');
  assert.equal(await root(p).getAttribute('data-stage'), '1');
}
export async function finishFerry(p, press, alternate = false) {
  const hit = (name, n) => action(p, press, name, n);
  await hit('flow', alternate ? 4 : 3);
  await hit('wrap');
  await hit('grip');
  await hit('dock');
  assert.equal(await root(p).getAttribute('data-stage'), '1');
  await hit('wrap');
  await hit('flow');
  await hit('dock');
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  const cards = root(p).locator('[data-kept]');
  const positions = await cards.evaluateAll((els) =>
    els.map((el) => Number(el.dataset.kept)),
  );
  assert.ok(Math.abs(positions[0] - 4.8) < 0.001);
  assert.ok(Math.abs(positions[1] - (alternate ? 9.6 : 7.2)) < 0.001);
  assert.deepEqual(
    await cards.evaluateAll((els) => els.map((el) => el.dataset.wraps)),
    ['1', '2'],
  );
  for (const card of await cards.all()) {
    await press(card);
    assert.equal(await card.getAttribute('aria-pressed'), 'true');
  }
}
