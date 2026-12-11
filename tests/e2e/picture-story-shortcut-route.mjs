import assert from 'node:assert/strict';
import { assertThreeBeacons } from './gulls-side-trip.mjs';
import { keyboardPress } from './story-keyboard.mjs';

async function inView(control) {
  return control.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return (
      r.left >= -1 &&
      r.right <= window.innerWidth + 1 &&
      r.top >= -1 &&
      r.bottom <= window.innerHeight + 1
    );
  });
}
async function focused(control) {
  assert.ok(await control.evaluate((el) => el === document.activeElement));
}
export async function playPictureShortcut(
  page,
  labels,
  press,
  picture = async () => {},
) {
  await assertThreeBeacons(page);
  const shortcut = page.locator('[data-picture-stories]'),
    back = page.locator('[data-stories-back]');
  const first = page.locator('[data-night-story]:visible').first(),
    second = page.locator('[data-night-story]:visible').nth(1);
  const count = await page.locator('[data-night-story]:visible').count();
  const position = () => page.evaluate(() => window.scrollY);
  await picture('cold-map');
  assert.equal(
    await shortcut.count(),
    1,
    'saved map must expose a picture-story shortcut',
  );
  assert.equal(await shortcut.innerText(), labels[0]);
  assert.ok(
    await inView(shortcut),
    'the shortcut is fully visible immediately after resuming',
  );
  if (press === keyboardPress) {
    const limit = (await page.locator('button,select,[tabindex]').count()) + 3;
    for (
      let i = 0;
      i < limit &&
      !(await shortcut.evaluate((el) => el === document.activeElement));
      i++
    )
      await page.keyboard.press('Tab');
    await focused(shortcut);
  }
  const initialScroll = await position();
  await press(shortcut);
  await focused(first);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await picture('shelf-with-return');
  assert.ok(await inView(first));
  assert.ok(await inView(back), JSON.stringify(await back.boundingBox()));
  assert.ok((await back.innerText()).includes(labels[1]));
  assert.equal(await page.locator('[data-night-story]:visible').count(), count);
  await page.keyboard.press('Tab');
  await focused(second);
  await page.keyboard.press('Shift+Tab');
  await focused(first);
  await press(first);
  const dialog = page.locator('dialog[open]');
  await dialog.waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await focused(first);
  await page.keyboard.press('Shift+Tab');
  await focused(back);
  await press(back);
  await focused(shortcut);
  assert.ok(await inView(shortcut));
  assert.ok(
    Math.abs((await position()) - initialScroll) < 4,
    'the child returns to the original map view ' +
      JSON.stringify([initialScroll, await position()]),
  );
  await page.keyboard.press('Tab');
  await focused(page.locator('[data-gulls-play]:visible'));
  await assertThreeBeacons(page);
  await picture('map-returned');
}
