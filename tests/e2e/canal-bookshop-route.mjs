import assert from 'node:assert/strict';

const root = '[data-canal-boat]';
const action = (page, name) => page.locator(`[data-canal-action="${name}"]`);
const card = (page) =>
  page.locator('[data-night-story="canal-bookshop"]:visible');

async function state(page, boat, level, gate, cue = 'none') {
  await page
    .locator(
      `[data-canal-boat="${boat}"][data-canal-level="${level}"][data-canal-open-gate="${gate}"][data-canal-cue="${cue}"]`,
    )
    .waitFor();
}

export async function enterBookshop(page, press) {
  const picture = card(page).locator('img');
  await picture.evaluate((img) => img.decode());
  assert.ok(await picture.evaluate((img) => img.naturalWidth > 0));
  await press(card(page));
  await state(page, 'low-reach', 1, 'none');
  assert.ok(
    await page
      .locator(root)
      .evaluate((panel) => panel.scrollWidth <= panel.clientWidth + 1),
  );
}

export async function leaveBookshop(page, press) {
  await press(action(page, 'home'));
  await page.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(
    await card(page).evaluate((el) => el === el.ownerDocument.activeElement),
  );
}

export async function reachChamber(page, press) {
  const water = page.locator('.canal-water');
  const initialY = await water.evaluate((el) => el.getBBox().y);
  await press(action(page, 'sail'));
  await state(page, 'low-reach', 1, 'none', 'open-low-gate');
  await press(action(page, 'low'));
  await state(page, 'low-reach', 1, 'none', 'match-water');
  await press(action(page, 'lower'));
  await state(page, 'low-reach', 0, 'none');
  // Measure within the SVG so scrolling the page or changing the cue text
  // cannot masquerade as a change in water height.
  await page.waitForFunction(
    (y) => document.querySelector('.canal-water').getBBox().y > y + 5,
    initialY,
  );
  await press(action(page, 'low'));
  await state(page, 'low-reach', 0, 'low');
  await press(action(page, 'sail'));
  await state(page, 'chamber', 0, 'low');
}

export async function reachVillage(page, press) {
  const water = page.locator('.canal-water');
  const surfaceY = await water.evaluate((el) => el.getBBox().y);
  await press(action(page, 'raise'));
  await state(page, 'chamber', 0, 'low', 'close-gate');
  await press(action(page, 'low'));
  await press(action(page, 'raise'));
  await state(page, 'chamber', 1, 'none');
  await press(action(page, 'raise'));
  await state(page, 'chamber', 2, 'none');
  await page.waitForFunction(
    (y) => document.querySelector('.canal-water').getBBox().y < y - 5,
    surfaceY,
  );
  await press(action(page, 'high'));
  await state(page, 'chamber', 2, 'high');
  await press(action(page, 'sail'));
  await state(page, 'village', 2, 'high');
  await action(page, 'replay').waitFor();
  await page.locator('.canal-open-book').waitFor();
}

export async function replayBookshop(page, press) {
  await press(action(page, 'replay'));
  await state(page, 'low-reach', 1, 'none');
}
