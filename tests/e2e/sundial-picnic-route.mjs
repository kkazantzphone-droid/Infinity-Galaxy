import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="sundial-picnic"]:visible');
const root = (p) => p.locator('[data-sundial-picnic]');
async function sky(p, h) {
  const slider = p.locator('[data-sky]');
  await slider.press('Home');
  for (let i = -3; i < h; i += 0.5) await slider.press('ArrowRight');
  assert.equal(await slider.inputValue(), String(h));
}
export async function enterDial(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function firstMark(p, press) {
  await press(p.locator('[data-day]'));
  assert.equal(await root(p).getAttribute('data-playing'), 'false');
  await sky(p, 0);
  await press(p.locator('[data-place]'));
  assert.equal(
    await root(p).locator('svg').getAttribute('data-mark'),
    '0.00,1.00',
  );
}
export async function finishDial(p, press, alternate = false) {
  const play = async () => {
    await press(p.locator('[data-day]'));
    await p.locator('[data-sundial-picnic][data-playing="false"]').waitFor();
  };
  await play();
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  const expected = [];
  for (const [i, h] of (alternate ? [-3, 2] : [-2, 3]).entries()) {
    if (i === Number(alternate)) await press(p.locator('[data-peg]'));
    await sky(p, h);
    await press(p.locator('[data-place]'));
    expected.push(await root(p).locator('svg').getAttribute('data-mark'));
    await play();
    assert.equal(await root(p).locator('[data-ringing="true"]').count(), 1);
    await press(p.locator('[data-welcome]'));
    assert.equal(await root(p).getAttribute('data-stage'), String(i + 1));
  }
  assert.deepEqual(
    await root(p)
      .locator('svg')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-mark'))),
    expected,
  );
  await play();
  assert.equal(await root(p).locator('[data-ringing="true"]').count(), 2);
}
export async function replayDial(p, press) {
  await press(p.locator('[data-una-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveDial(p, press) {
  await press(p.locator('[data-una-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
