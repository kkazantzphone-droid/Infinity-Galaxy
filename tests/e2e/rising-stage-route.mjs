import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="rising-stage"]:visible');
const root = (p) => p.locator('[data-rising-stage]');
export async function enterLift(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayLift(p, press) {
  await press(p.locator('[data-tilda-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveLift(p, press) {
  await press(p.locator('[data-tilda-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
export async function firstPress(p, press) {
  await press(p.locator('[data-show]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await press(p.locator('[data-push]'));
  assert.equal(await root(p).locator('svg').getAttribute('data-stroke'), '0.5');
  await press(p.locator('[data-fit="3"]'));
  assert.equal(await root(p).locator('svg').getAttribute('data-area'), '1');
}
export async function finishLift(p, press, alternate = false) {
  const hit = async (id, n = 1) => {
    for (let k = 0; k < n; k++) await press(p.locator('[data-' + id + ']'));
  };
  await hit('pull');
  await hit(alternate ? 'fit="2"' : 'fit="1"');
  await hit('push', alternate ? 10 : 6);
  await hit('show');
  assert.equal(await root(p).getAttribute('data-stage'), '1');
  await hit('push');
  assert.equal(await root(p).locator('svg').getAttribute('data-stroke'), '0');
  await hit('fit="3"');
  await hit('push', alternate ? 12 : 9);
  await hit('show');
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  const poses = await root(p)
    .locator('svg')
    .evaluateAll((nodes) =>
      nodes.map((el) => [Number(el.dataset.area), Number(el.dataset.stroke)]),
    );
  assert.deepEqual(
    poses,
    alternate
      ? [
          [2, 5],
          [3, 6],
        ]
      : [
          [1, 3],
          [3, 4.5],
        ],
  );
}
