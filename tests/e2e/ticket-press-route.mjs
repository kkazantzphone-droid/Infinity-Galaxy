import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="ticket-press"]:visible');
const root = (p) => p.locator('[data-ticket-press]');
export async function enterPress(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayPress(p, press) {
  await press(p.locator('[data-gwen-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leavePress(p, press) {
  await press(p.locator('[data-gwen-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
export async function firstTicket(p, press) {
  const hit = (name) => press(root(p).locator('[data-' + name + ']'));
  await hit('stamp');
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await hit('feed');
  await hit('stamp');
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await hit('return');
  await hit('stamp');
  assert.equal(await root(p).getAttribute('data-stage'), '1');
}
export async function finishPress(p, press, alternate = false) {
  const hit = (name) => press(root(p).locator('[data-' + name + ']'));
  await hit('stamp');
  assert.equal(await root(p).getAttribute('data-stage'), '1');
  await hit('feed');
  if (alternate) await hit('feed');
  await hit('return');
  await hit('stamp');
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  const cards = root(p).locator('[data-kept]');
  assert.deepEqual(
    await cards.evaluateAll((els) => els.map((el) => el.dataset.kept)),
    ['1', alternate ? '3' : '2'],
  );
  for (const card of await cards.all()) {
    await press(card);
    assert.equal(await card.getAttribute('aria-pressed'), 'true');
  }
}
