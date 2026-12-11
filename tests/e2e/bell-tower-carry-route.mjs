import assert from 'node:assert/strict';

const midpoint = (r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
function paint(el) {
  const css = window.getComputedStyle(el);
  return {
    ink: css.backgroundImage,
    outline: css.clipPath,
    visible: css.visibility,
  };
}

// Keep the contact down while measuring the artwork. Two sequential taps
// cannot pass this assertion, even if they reach the same final layout.
async function carryAcross(page, input, from, to, cancel = false) {
  const root = page.locator('[data-bell-tower]'),
    stand = (id) => root.locator('[data-stand="' + id + '"]');
  const top = stand(from).locator('.mallow-pile i').first(),
    box = await top.boundingBox();
  assert.ok(box);
  const start = midpoint(box),
    originalPaint = await top.evaluate(paint),
    size = await top.getAttribute('data-size');
  const destination =
    to === null
      ? await root.locator('.mallow-scene img').boundingBox()
      : await stand(to).boundingBox();
  assert.ok(destination);
  const end =
    to === null
      ? {
          x: destination.x + destination.width * 0.52,
          y: destination.y + destination.height * 0.34,
        }
      : midpoint(destination);
  const originalLayout = await root.getAttribute('data-tower'),
    client =
      input === 'touch' ? await page.context().newCDPSession(page) : null;
  const touch = (type, p) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: p ? [p] : [],
    });
  try {
    if (client) await touch('touchStart', start);
    else {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
    }
    for (let i = 1; i <= 5; i++) {
      const t = i / 5,
        at = {
          x: start.x + (end.x - start.x) * t,
          y: start.y + (end.y - start.y) * t - 16 * Math.sin(Math.PI * t),
        };
      if (client) await touch('touchMove', at);
      else await page.mouse.move(at.x, at.y);
      await page.waitForFunction(
        ({ x, y }) => {
          const bell = document
            .querySelector('[data-bell-carried]')
            ?.getBoundingClientRect();
          return (
            bell &&
            Math.hypot(
              bell.left + bell.width / 2 - x,
              bell.top + bell.height / 2 - y,
            ) < 2
          );
        },
        at,
        { timeout: 1500 },
      );
      const moving = root.locator('[data-bell-carried]'),
        actual = await moving.boundingBox({ timeout: 1500 });
      assert.ok(actual, 'the bell is visible while still held');
      assert.equal(await moving.getAttribute('data-size'), size);
      assert.deepEqual(await moving.evaluate(paint), originalPaint);
      assert.equal(
        await top.evaluate((el) => window.getComputedStyle(el).visibility),
        'hidden',
      );
      assert.ok(
        Math.abs(actual.width - box.width) < 1 &&
          Math.abs(actual.height - box.height) < 1,
      );
      assert.ok(
        Math.hypot(midpoint(actual).x - at.x, midpoint(actual).y - at.y) < 2,
        'bell follows the held pointer',
      );
      assert.equal(await root.getAttribute('data-tower'), originalLayout);
    }
    if (client) await touch(cancel ? 'touchCancel' : 'touchEnd');
    else await page.mouse.up();
    assert.equal(await root.locator('[data-bell-carried]').count(), 0);
  } finally {
    await client?.detach();
  }
}
export async function testBellCarry(page, input, press) {
  const root = page.locator('[data-bell-tower]'),
    stand = (id) => root.locator('[data-stand="' + id + '"]');
  async function check(layout, held) {
    assert.equal(await root.getAttribute('data-tower'), layout);
    assert.equal(await root.getAttribute('data-held'), held);
    assert.equal(await root.locator('.mallow-pile i:visible').count(), 3);
  }
  if (input === 'touch') {
    await carryAcross(page, input, 0, 2, true);
    await check('000', '');
  }
  await carryAcross(page, input, 0, null);
  await check('000', '0');
  await press(stand(0));
  await check('000', '');
  await carryAcross(page, input, 0, 2);
  await check('200', '');
  await carryAcross(page, input, 0, 2);
  await check('200', '0');
  assert.equal(
    await stand(0).locator('i[data-size="1"]').getAttribute('data-lifted'),
    'true',
  );
  assert.equal(await stand(0).getAttribute('aria-pressed'), 'true');
  if (input === 'touch') {
    await carryAcross(page, input, 0, 1, true);
    await check('200', '0');
  }
  // A native accessibility activation can arrive without a pointer event.
  const heldName = await stand(0).getAttribute('aria-label');
  assert.ok(heldName);
  const accessibleStand = root.getByRole('button', {
    name: heldName,
    exact: true,
  });
  await accessibleStand.evaluate((el) => el.click());
  await check('200', '');
  await accessibleStand.evaluate((el) => el.click());
  await check('200', '0');
  await press(stand(1));
  await check('210', '');
}
