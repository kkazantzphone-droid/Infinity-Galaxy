import assert from 'node:assert/strict';

const root = '[data-ferry-trip]';
const deck = (page) => page.locator(root + ' .ferry-deck');
const control = (page, index) =>
  page.locator(root + ' .ferry-controls button').nth(index);
const scene = (page) => page.locator(root + ' .ferry-scene');

async function load(page, trip, left, right) {
  await page.locator(`[data-ferry-trip="${trip}"]`).waitFor();
  const picture = await deck(page).evaluate((el) => {
    const view = el.ownerDocument.defaultView;
    const matrix = new view.DOMMatrix(view.getComputedStyle(el).transform);
    return {
      lanterns: Array.from(el.children, (side) => Array.from(side.textContent)),
      angle: (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI,
    };
  });
  assert.deepEqual(picture.lanterns, [
    Array(left).fill('🏮'),
    Array(right).fill('🏮'),
  ]);
  assert.ok(Math.abs(picture.angle - (right - left) * 2) < 0.1);
  const cue = left === right ? 1 : left > right ? 2 : 0;
  assert.equal(await control(page, cue).getAttribute('data-cue'), 'true');
}

export const beaverFerry = {
  root,
  home: root + ' > button:last-child',
  async start(page) {
    await scene(page).evaluate((img) => img.decode());
    await load(page, 0, 3, 1);
  },
  async wrong(page, press) {
    const notice = page.locator(root + ' [role="status"]');
    const original = await notice.textContent();
    await press(control(page, 1));
    await load(page, 0, 3, 1);
    assert.notEqual(await notice.textContent(), original);
  },
  async first(page, press) {
    await press(control(page, 2));
    await load(page, 0, 2, 2);
    await press(control(page, 1));
    await load(page, 1, 1, 5);
  },
  async finish(page, press) {
    const dock = await scene(page).getAttribute('src');
    await press(control(page, 0));
    await load(page, 1, 2, 4);
    await press(control(page, 0));
    await load(page, 1, 3, 3);
    await press(control(page, 1));
    await load(page, 2, 6, 2);
    await press(control(page, 2));
    await load(page, 2, 5, 3);
    await press(control(page, 2));
    await load(page, 2, 4, 4);
    await press(control(page, 1));
    await page.locator('[data-ferry-trip="3"]').waitFor();
    await scene(page).evaluate((img) => img.decode());
    assert.ok((await scene(page).getAttribute('src')) !== dock);
    assert.equal(await deck(page).count(), 0);
    await page.locator(root + ' > button[aria-label]').waitFor();
  },
};
