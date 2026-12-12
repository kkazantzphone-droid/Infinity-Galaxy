import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="secret-beads"]:visible');
const root = (p) => p.locator('[data-secret-beads]');
export async function enterBeads(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayBeads(p, press) {
  await press(p.locator('[data-ragna-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveBeads(p, press) {
  await press(p.locator('[data-ragna-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
async function solve(p, press, alternate = false) {
  const board = root(p);
  const put = async (id, side) => {
    await press(board.locator('[data-bead="' + id + '"]'));
    await press(board.locator('[data-place="' + side + '"]'));
  };
  await press(board.locator('[data-thread]'));
  const candidates = () =>
    board
      .locator('[data-possible=true]')
      .evaluateAll((els) => els.map((e) => Number(e.dataset.bead)));
  const set = alternate ? [8, 7, 6, 5, 4, 3] : [0, 1, 2, 3, 4, 5];
  for (const [j, id] of set.entries()) await put(id, j < 3 ? 'left' : 'right');
  await press(board.locator('[data-weigh]'));
  const three = await candidates();
  assert.equal(three.length, 3);
  await press(board.locator('[data-empty]'));
  await put(three[0], 'left');
  await put(three[1], 'right');
  await press(board.locator('[data-weigh]'));
  const last = await candidates();
  assert.equal(last.length, 1);
  await press(board.locator('[data-bead="' + last[0] + '"]'));
  await press(board.locator('[data-thread]'));
}
export async function firstNecklace(p, press) {
  await solve(p, press);
  assert.equal(await root(p).getAttribute('data-stage'), '1');
}
export async function finishBeads(p, press, alternate = false) {
  await solve(p, press, alternate);
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  for (const record of await root(p).locator('[data-necklace]').all()) {
    await press(record);
    assert.equal(await root(p).locator('.ragna-readings svg').count(), 2);
  }
}
