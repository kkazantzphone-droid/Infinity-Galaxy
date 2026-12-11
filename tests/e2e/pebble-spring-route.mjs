import assert from 'node:assert/strict';
const card = (p) => p.locator('[data-night-story="pebble-spring"]:visible');
const root = (p) => p.locator('[data-pebble-spring]');
const stone = (p, s) => p.locator('[data-pebble="' + s + '"]');
const collect = (p) => p.locator('[data-collect]');
export async function enterSpring(p, press) {
  await card(p)
    .locator('img')
    .evaluate((i) => i.decode());
  await press(card(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function firstStone(p, press) {
  await press(collect(p));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
  await press(stone(p, 4));
  assert.equal(
    await root(p).locator('[data-level]').getAttribute('data-level'),
    '7',
  );
}
export async function finishSpring(p, press, alternate = false) {
  await press(stone(p, 3));
  await press(stone(p, 4));
  assert.equal(
    await root(p).locator('[data-level]').getAttribute('data-level'),
    '6',
  );
  await press(p.locator('[data-refill]'));
  for (const s of alternate ? [1, 2] : [3]) await press(stone(p, s));
  await press(collect(p));
  assert.equal(await root(p).getAttribute('data-stage'), '1');
  for (const s of alternate ? [1, 2, 3] : [4, 2]) await press(stone(p, s));
  await press(collect(p));
  assert.equal(await root(p).getAttribute('data-stage'), '2');
  assert.deepEqual(
    await root(p)
      .locator('[data-bed]')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-bed'))),
    alternate ? ['1-2', '1-2-3'] : ['3', '4-2'],
  );
}
export async function replaySpring(p, press) {
  await press(p.locator('[data-crow-replay]'));
  assert.equal(await root(p).getAttribute('data-stage'), '0');
}
export async function leaveSpring(p, press) {
  await press(p.locator('[data-crow-home]'));
  await p.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.ok(await card(p).evaluate((el) => el === document.activeElement));
}

// Use the painted SVG coordinates so an unrelated footer button cannot satisfy the test.
export async function collectSpringPictures(page, press, touch) {
  const game = root(page);
  const jar = game.locator('svg[data-bed]').first();
  async function pointAt(target) {
    await target.scrollIntoViewIfNeeded();
    const r = await target.boundingBox();
    assert.ok(r);
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }
  async function gesture(at, ending = 'tap') {
    if (!touch) {
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      if (ending === 'outside')
        await page.mouse.move(at.x + 70, at.y, { steps: 5 });
      await page.mouse.up();
      return;
    }
    const session = await page.context().newCDPSession(page);
    try {
      const event = (type, point) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: point ? [{ ...point, radiusX: 2, radiusY: 2 }] : [],
        });
      await event('touchStart', at);
      if (ending === 'outside')
        await event('touchMove', { x: at.x + 70, y: at.y });
      await event(ending === 'cancel' ? 'touchCancel' : 'touchEnd');
    } finally {
      await session.detach();
    }
  }
  await press(stone(page, 1));
  await press(stone(page, 2));
  const pebble = await pointAt(jar.locator('ellipse').first());
  if (touch) await gesture(pebble, 'cancel');
  await gesture(pebble, 'outside');
  assert.equal(await jar.getAttribute('data-bed'), '1-2');
  await gesture(pebble);
  assert.equal(await jar.getAttribute('data-bed'), '2');
  await press(stone(page, 1));
  for (let stage = 0; stage < 2; stage++) {
    if (stage === 1) {
      await press(stone(page, 4));
      await press(stone(page, 2));
    }
    const flower = await pointAt(jar.locator('text'));
    if (touch) await gesture(flower, 'cancel');
    await gesture(flower, 'outside');
    assert.equal(await game.getAttribute('data-stage'), String(stage));
    const hit = game.locator('[data-spring-flower][data-ready=true]');
    const box = await hit.boundingBox();
    assert.ok(box.width >= 43.99 && box.height >= 43.99);
    assert.ok(
      flower.x >= box.x &&
        flower.x <= box.x + box.width &&
        flower.y >= box.y &&
        flower.y <= box.y + box.height,
    );
    await gesture({ x: flower.x + (stage === 0 ? 20 : -20), y: flower.y });
    assert.equal(await game.getAttribute('data-stage'), String(stage + 1));
  }
  assert.deepEqual(
    await game
      .locator('svg[data-bed]')
      .evaluateAll((nodes) => nodes.map((n) => n.dataset.bed)),
    ['2-1', '4-2'],
  );
  assert.equal(
    await game.locator('[data-spring-flower],[data-spring-stone]').count(),
    0,
  );
}
