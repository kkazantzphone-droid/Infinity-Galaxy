import assert from 'node:assert/strict';

// Explorer, first chart. Numeria has one crossing left; the other worlds are solved.
export const threeBeaconMap = 'IG2-E-0-0-0-E-1-3-2-3-0';
export const finishedMap = 'IG2-E-0-0-0-F-2-3-2-3-0';

export async function assertThreeBeacons(page) {
  await page
    .locator('[data-expedition-place="hub"][data-expedition-beacons="14"]')
    .waitFor();
  assert.equal(
    await page.locator('[data-expedition-visit][data-lit="true"]').count(),
    3,
  );
  await page
    .locator(
      '[data-expedition-visit="numeria"][data-lit="false"][data-expedition-next="true"]',
    )
    .waitFor();
}

function assertBoat(page, position, buoys, landed = false) {
  return page
    .locator(
      `[data-gulls-position="${position}"][data-gulls-buoys="${buoys}"][data-gulls-landed="${landed}"]`,
    )
    .waitFor();
}

function activate(control, touch) {
  return touch ? control.tap() : control.click();
}

export async function startSideTrip(page, touch = false) {
  const invitation = page.locator('[data-gulls-play]:visible');
  await invitation.locator('img').evaluate((picture) => picture.decode());
  await activate(invitation, touch);
  await assertBoat(page, 6, 0);
  await page.locator('[data-gulls-home]').waitFor();
  await assertCue(page, 'north');
  assert.equal(
    await page
      .locator(
        '[data-flight-save]:visible, [data-flight-open-button]:visible, [data-flight-code-toggle]:visible, [data-flight-import-preview]:visible',
      )
      .count(),
    0,
  );
}

async function assertCue(page, direction) {
  const cue = page.locator(`button[data-gulls-cue="${direction}"]`);
  await cue.waitFor();
  assert.equal(await page.locator('[data-gulls-cue]:visible').count(), 1);
  return cue;
}

export async function followCue(page, direction, touch = false) {
  await activate(await assertCue(page, direction), touch);
}

export async function returnHome(page, touch = false) {
  await activate(page.locator('[data-gulls-home]'), touch);
  await page.locator('[data-gulls-position]').waitFor({ state: 'hidden' });
}

export async function playFromThreeBeacons(
  page,
  { touch, assertSaved, reopenMap },
) {
  assert.equal(await page.locator('html').getAttribute('lang'), 'el-GR');
  await assertThreeBeacons(page);
  assert.match(
    await page.locator('[data-gulls-play]:visible').innerText(),
    /Παίξε με τους γλάρους/,
  );
  await assertSaved(page);

  await startSideTrip(page, touch);
  await followCue(page, 'north', touch);
  await assertBoat(page, 3, 1);
  await returnHome(page, touch);
  await assertThreeBeacons(page);
  await assertSaved(page);

  await startSideTrip(page, touch);
  await page.locator('[data-gulls-action="east"]').click();
  await assertBoat(page, 7, 0);
  await assertCue(page, 'west');
  await page.locator('[data-gulls-heading]').press('ArrowLeft');
  await assertBoat(page, 6, 0);
  await followCue(page, 'north', touch);
  await assertBoat(page, 3, 1);
  await assertSaved(page);

  const reopened = await reopenMap(page);
  await assertThreeBeacons(reopened);
  await assertSaved(reopened);
  await startSideTrip(reopened, touch);
  for (const [direction, position, buoys] of [
    ['north', 3, 1],
    ['east', 4, 2],
    ['north', 1, 2],
    ['east', 2, 2],
  ]) {
    await followCue(reopened, direction, touch);
    await assertBoat(reopened, position, buoys);
  }
  await followCue(reopened, 'dock', touch);
  await assertBoat(reopened, 2, 2, true);
  assert.equal(await reopened.locator('[data-gulls-cue]:visible').count(), 0);
  await assertSaved(reopened);
  await returnHome(reopened, touch);
  await assertThreeBeacons(reopened);
  await assertSaved(reopened);

  // Resume the child's own unfinished puzzle and complete its remaining crossing.
  await activate(reopened.locator('[data-expedition-visit="numeria"]'), touch);
  const stations = reopened.locator(
    '[data-expedition-sequence] [data-station]',
  );
  assert.deepEqual(
    await stations.evaluateAll((items) =>
      items.map((item) => item.dataset.station),
    ),
    ['4', '5', '?', '7', '8'],
  );
  await activate(reopened.locator('[data-expedition-buoy="6"]'), touch);
  await reopened
    .locator('[data-expedition-place="numeria"][data-expedition-beacons="15"]')
    .waitFor();
  await activate(reopened.locator('[data-expedition-hub]'), touch);
  await reopened
    .locator('[data-expedition-place="hub"][data-expedition-beacons="15"]')
    .waitFor();
  return reopened;
}
