import assert from 'node:assert/strict';

export const lighthouseHome = 'IG3-T-0-0-3-5-3-3';

async function assertGullsState(page, position, buoys, landed) {
  for (const [field, value] of Object.entries({ position, buoys, landed }))
    await page.locator(`[data-gulls-${field}="${value}"]`).waitFor();
}

function sail(page, action) {
  return page.locator(`[data-gulls-action="${action}"]`).click();
}

export async function findFirstBuoy(page) {
  assert.equal(
    await page.locator('[data-flight-code]').textContent(),
    lighthouseHome,
  );
  await page.locator('[data-tideglass-action="open-tin"]').click();
  for (const [round, cell] of ['1,2', '3,3', '2,1'].entries()) {
    await page.locator(`[data-treasure-cell="${cell}"]`).click();
    await page
      .locator(`[data-treasure-cell="${cell}"][data-found="true"]`)
      .waitFor();
    if (round < 2) await page.locator('[data-treasure-replay]').click();
  }
  await page.locator('[data-gulls-start]').click();
  await assertGullsState(page, 6, 0, false);
  await sail(page, 'east');
  await assertGullsState(page, 7, 0, false);
  assert.match(
    await page.locator('.gull-notice').innerText(),
    /turn back one square/i,
  );
  await sail(page, 'west');
  await assertGullsState(page, 6, 0, false);
  await sail(page, 'north');
  await assertGullsState(page, 3, 1, false);
}

export async function dockAtIsland(page) {
  await assertGullsState(page, 3, 1, false);
  await sail(page, 'east');
  await assertGullsState(page, 4, 2, false);
  await sail(page, 'north');
  await assertGullsState(page, 1, 2, false);
  await sail(page, 'east');
  await assertGullsState(page, 2, 2, false);
  await sail(page, 'dock');
  await assertIslandLanding(page);
}

export async function assertIslandLanding(page) {
  await assertGullsState(page, 2, 2, true);
  assert.equal(
    await page.locator('[data-gulls-heading]').innerText(),
    'At the island light',
  );
  assert.match(
    await page.locator('.gull-log p').innerText(),
    /Mara’s sister catches your mooring line/,
  );
}
