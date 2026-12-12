import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="marbling-pond"]:visible');
const root = (p) => p.locator('[data-marbling-pond]');
const button = (p, name, value) =>
  root(p).locator(
    value === undefined
      ? '[data-' + name + ']'
      : '[data-' + name + '="' + value + '"]',
  );
const edges = (p) =>
  root(p)
    .locator('path')
    .evaluateAll((nodes) => nodes.map((el) => el.getAttribute('d')));
export async function enterMarbling(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-pools'), '0');
}
export async function firstDrop(p, press) {
  await press(button(p, 'lift'));
  assert.equal(await root(p).getAttribute('data-printed'), 'false');
  await press(button(p, 'drop', 4));
  const saved = await edges(p);
  await press(button(p, 'ink', 1));
  await press(button(p, 'drop', 4));
  assert.equal(await root(p).getAttribute('data-pools'), '2');
  await press(button(p, 'undo'));
  assert.deepEqual(await edges(p), saved);
  await press(button(p, 'drop', 4));
  await press(button(p, 'lift'));
  assert.equal(await root(p).getAttribute('data-printed'), 'false');
}
export async function finishMarbling(p, press, alternate = false) {
  await press(button(p, 'ink', 2));
  await press(button(p, 'drop', alternate ? 2 : 6));
  await press(button(p, 'ink', 0));
  await press(button(p, 'drop', alternate ? 5 : 3));
  const before = await edges(p);
  await press(button(p, 'comb', alternate ? 'up' : 'right'));
  const after = await edges(p);
  assert.notDeepEqual(after, before);
  await press(button(p, 'undo'));
  assert.deepEqual(await edges(p), before);
  await press(button(p, 'comb', alternate ? 'up' : 'right'));
  await press(button(p, 'lift'));
  assert.equal(await root(p).getAttribute('data-printed'), 'true');
  assert.deepEqual(await edges(p), after);
  assert.equal(
    await root(p).locator('svg g').getAttribute('transform'),
    'translate(120 0) scale(-1 1)',
  );
  assert.ok(
    await button(p, 'marble-replay').evaluate(
      (el) => el === document.activeElement,
    ),
  );
}
export async function replayMarbling(p, press) {
  await press(button(p, 'marble-replay'));
  assert.equal(await root(p).getAttribute('data-pools'), '0');
}
export async function leaveMarbling(p, press) {
  await press(button(p, 'marble-home'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
