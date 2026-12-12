import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="spinning-basket"]:visible');
const root = (p) => p.locator('[data-spinning-basket]');
export async function enterBasket(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayBasket(p, press) {
  await press(p.locator('[data-runa-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveBasket(p, press) {
  await press(p.locator('[data-runa-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
const action = (p, name) => root(p).locator('[data-action="' + name + '"]');
async function prepare(p, press, direction, turns) {
  for (let i = 0; i < turns; i++) await press(action(p, direction));
  const water = Number(await root(p).getAttribute('data-bowl'));
  assert.ok(water > 0);
  await press(action(p, 'pour'));
  assert.equal(Number(await root(p).getAttribute('data-bowl')), water);
  await press(action(p, 'brake'));
  await press(action(p, 'pour'));
  assert.equal(Number(await root(p).getAttribute('data-bowl')), 0);
  await press(action(p, 'serve'));
}
export async function firstPlate(p, press) {
  await press(action(p, 'serve'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await prepare(p, press, 'right', 4);
  assert.equal(await root(p).getAttribute('data-stage'), '1');
}
export async function finishBasket(p, press, alternate = false) {
  await prepare(p, press, alternate ? 'left' : 'right', alternate ? 5 : 4);
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  const plates = root(p).locator('[data-kept]');
  const pours = await plates.evaluateAll((nodes) =>
    nodes.map((el) => Number(el.dataset.kept)),
  );
  assert.ok(pours[0] > 4 && pours[0] < 8);
  if (alternate) assert.equal(pours[1], 10);
  else assert.equal(pours[1], pours[0]);
  for (const plate of await plates.all()) {
    await press(plate);
    assert.equal(await plate.getAttribute('aria-pressed'), 'true');
  }
}
