import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="neighbour-gardens"]:visible');
const root = (p) => p.locator('[data-neighbour-gardens]');
export async function enterGardens(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function replayGardens(p, press) {
  await press(p.locator('[data-tuva-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveGardens(p, press) {
  await press(p.locator('[data-tuva-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}
async function plant(p, press, bed, kind) {
  await press(root(p).locator('[data-kind="' + kind + '"]'));
  await press(
    root(p)
      .locator('[data-bed="' + bed + '"]')
      .first(),
  );
}
export async function firstGarden(p, press) {
  const garden = root(p),
    gate = garden.locator('[data-gate]');
  await press(gate);
  assert.equal(await garden.getAttribute('data-stage'), '0');
  await plant(p, press, 0, 'bell');
  await plant(p, press, 1, 'bell');
  assert.equal(await garden.getAttribute('data-clashes'), '1');
  await press(gate);
  assert.equal(await garden.getAttribute('data-stage'), '0');
  for (const [bed, kind] of ['star', 'daisy', 'star', 'bell'].entries())
    await plant(p, press, bed + 1, kind);
  assert.equal(await garden.getAttribute('data-clashes'), '0');
  await press(gate);
  assert.equal(await garden.getAttribute('data-stage'), '1');
}
export async function finishGardens(p, press, alternate = false) {
  const a = alternate ? 'pearl' : 'bell',
    last = alternate ? 'bell' : 'pearl',
    second = [a, 'star', a, 'star', 'daisy', last];
  for (const [bed, kind] of second.entries()) await plant(p, press, bed, kind);
  await press(root(p).locator('[data-gate]'));
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  assert.deepEqual(
    await root(p)
      .locator('[data-kept]')
      .evaluateAll((nodes) => nodes.map((el) => el.dataset.kept)),
    ['bell,star,daisy,star,bell', second.join(',')],
  );
  for (const visit of await root(p).locator('[data-visit]').all()) {
    await press(visit);
    assert.ok((await visit.locator('..').locator('.tuva-found').count()) > 0);
  }
}
