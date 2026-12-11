import assert from 'node:assert/strict';

const root = '[data-moon-bakery]';
const pieces = ['moon', 'star', 'comet'];
const doughX = { moon: 235, star: 366, comet: 493 };
const sockets = [
  [-36, -38],
  [38, -29],
  [0, 48],
];
const centre = [370, 193];
const selector = (name, value) => '[data-bake-' + name + '="' + value + '"]';
const control = (page, name, value) =>
  page.locator('button' + selector(name, value));
const action = (page, name) => control(page, 'action', name);
const scene = (page) => page.locator('[data-bake-scene]');
const biscuit = (page, id) => scene(page).locator(selector('biscuit', id));
const phase = (page, name) =>
  page.locator(root + selector('phase', name)).waitFor();
const angle = async (page) =>
  Number(await page.locator(root).getAttribute('data-bake-angle'));

async function keyboardPress(button) {
  const page = button.page();
  const limit = (await page.locator('button,select,[tabindex]').count()) + 4;
  for (let i = 0; i < limit; i++) {
    if (await button.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await page.keyboard.press('Space');
      return;
    }
    await page.keyboard.press('Tab');
  }
  assert.fail('Tab did not reach ' + button);
}

export async function paintedBiscuit(page, id) {
  return biscuit(page, id).evaluate((group) => {
    const read = (side) => {
      const path = group.querySelector('[data-bake-half="' + side + '"]');
      return {
        heat: Number(path.dataset.bakeHeat),
        fill: path.ownerDocument.defaultView.getComputedStyle(path).fill,
        profile: path.getAttribute('d'),
      };
    };
    return {
      status: group.dataset.bakeStatus,
      slot: group.dataset.bakeSlot ?? null,
      plate: group.dataset.bakePlate ?? null,
      outline: group.querySelector('[data-bake-outline]').getAttribute('d'),
      halves: [read('left'), read('right')],
    };
  });
}

async function dragStage(page, path, whileHeld) {
  await scene(page).scrollIntoViewIfNeeded();
  const points = await scene(page).evaluate(
    (svg, path) =>
      path.map(([x, y]) => {
        const local = svg.createSVGPoint();
        local.x = x;
        local.y = y;
        const p = local.matrixTransform(svg.getScreenCTM());
        return { x: p.x, y: p.y };
      }),
    path,
  );
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [points[0]],
      });
      for (const point of points.slice(1))
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [point],
        });
      if (whileHeld) await whileHeld();
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await session.detach();
    }
  } else {
    await page.mouse.move(points[0].x, points[0].y);
    await page.mouse.down();
    for (const point of points.slice(1))
      await page.mouse.move(point.x, point.y);
    if (whileHeld) await whileHeld();
    await page.mouse.up();
  }
}

export async function placeDough(page, press, id, slot) {
  if (press === keyboardPress) {
    await press(control(page, 'shape', id));
    await press(control(page, 'slot', slot));
  } else {
    const sign = (await angle(page)) % 360 === 0 ? 1 : -1;
    const [dx, dy] = sockets[slot];
    const start = [doughX[id], 348],
      finish = [centre[0] + dx * sign, centre[1] + dy * 0.72 * sign];
    await dragStage(
      page,
      Array.from({ length: 10 }, (_, i) =>
        start.map((v, k) => v + ((finish[k] - v) * i) / 9),
      ),
    );
  }
  const piece = await paintedBiscuit(page, id);
  assert.equal(piece.status, 'tray');
  assert.equal(piece.slot, String(slot));
  assert.deepEqual(
    piece.halves.map((h) => h.heat),
    [0, 0],
  );
}

export async function heatOven(page, press, count = 1) {
  for (let i = 0; i < count; i++) await press(action(page, 'tick'));
}

export async function turnTray(page, press) {
  const before = await angle(page);
  await press(action(page, 'turn'));
  await phase(page, 'oven');
  const after = await angle(page);
  assert.equal((((after - before) % 360) + 360) % 360, 180);
}

export async function turnRim(page) {
  const before = await angle(page);
  const arc = Array.from({ length: 10 }, (_, i) => {
    const theta = (i * Math.PI) / 27;
    return [
      centre[0] + 118 * Math.cos(theta),
      centre[1] + 85 * Math.sin(theta),
    ];
  });
  let held;
  await dragStage(page, arc, async () => {
    held = await angle(page);
    assert.ok(
      held > before + 50 && held < before + 70,
      'Dragging the rim should rotate the real tray before release.',
    );
  });
  await phase(page, 'oven');
  assert.equal(((await angle(page)) + 360 - before) % 360, 180);
  return held;
}

export async function removeBiscuit(page, press, id) {
  await press(control(page, 'shape', id));
  const before = await paintedBiscuit(page, id);
  assert.ok(before.halves.every((h) => h.heat >= 4.3 && h.heat < 8.4));
  await press(action(page, 'lift'));
  const result = await paintedBiscuit(page, id);
  assert.equal(result.status, 'baked');
  assert.equal(result.outline, before.outline);
  assert.deepEqual(result.halves, before.halves);
  return result;
}

export async function makeCrumbs(page, press, id) {
  const saved = await Promise.all(
    pieces
      .filter((other) => other !== id)
      .map((other) => paintedBiscuit(page, other)),
  );
  const before = Number(
    await page.locator(root).getAttribute('data-bake-crumbs'),
  );
  const hotSlot = (await angle(page)) % 360 === 0 ? 1 : 0;
  await placeDough(page, press, id, hotSlot);
  for (
    let n = 0;
    n < 12 && (await paintedBiscuit(page, id)).status === 'tray';
    n++
  )
    await heatOven(page, press);
  const burnt = await paintedBiscuit(page, id);
  assert.equal(burnt.status, 'burnt');
  assert.ok(burnt.halves.some((h) => h.heat >= 8.4));
  await press(control(page, 'shape', id));
  await press(action(page, 'crumb'));
  const fresh = await paintedBiscuit(page, id);
  assert.equal(fresh.status, 'raw');
  assert.deepEqual(
    fresh.halves.map((h) => h.heat),
    [0, 0],
  );
  assert.ok(
    Number(await page.locator(root).getAttribute('data-bake-crumbs')) > before,
  );
  assert.deepEqual(
    await Promise.all(
      pieces
        .filter((other) => other !== id)
        .map((other) => paintedBiscuit(page, other)),
    ),
    saved,
  );
}

async function servingOrder(page, press) {
  return press === keyboardPress ||
    (await page.evaluate(() => navigator.maxTouchPoints > 0))
    ? ['comet', 'moon', 'star']
    : ['moon', 'star', 'comet'];
}

export const bakery = {
  root,
  home: selector('action', 'home'),
  replay: selector('action', 'replay'),
  keyboardPress,
  async start(page) {
    await phase(page, 'oven');
    assert.equal(await angle(page), 0);
    assert.equal(
      await page.locator(root).getAttribute('data-bake-crumbs'),
      '0',
    );
    const raw = await Promise.all(pieces.map((id) => paintedBiscuit(page, id)));
    assert.ok(raw.every((b) => b.status === 'raw'));
    assert.equal(new Set(raw.map((b) => b.outline)).size, 3);
  },
  async wrong(page, press) {
    await makeCrumbs(page, press, 'comet');
  },
  async first(page, press) {
    const first = (await servingOrder(page, press))[0];
    await placeDough(page, press, first, 2);
    const initial = await paintedBiscuit(page, first);
    const ticks = first === 'moon' ? 3 : 1;
    await heatOven(page, press, ticks);
    const hot = await paintedBiscuit(page, first);
    assert.ok(hot.halves[1].heat > hot.halves[0].heat);
    assert.notDeepEqual(
      hot.halves.map((h) => h.fill),
      initial.halves.map((h) => h.fill),
    );
    if (press === keyboardPress) await turnTray(page, press);
    else await turnRim(page);
    assert.deepEqual((await paintedBiscuit(page, first)).halves, hot.halves);
    await heatOven(page, press, 4 - ticks);
    const baked = await removeBiscuit(page, press, first);
    const [left, right] = baked.halves;
    assert.ok(
      first === 'moon' ? right.heat > left.heat : left.heat > right.heat,
    );
    assert.notEqual(left.fill, right.fill);
  },
  async finish(page, press) {
    const order = await servingOrder(page, press);
    const [first, second, third] = order;
    const kept = await paintedBiscuit(page, first);
    await makeCrumbs(page, press, second);
    assert.deepEqual(await paintedBiscuit(page, first), kept);
    await placeDough(page, press, second, 0);
    await placeDough(page, press, third, 1);
    await heatOven(page, press, 2);
    await turnTray(page, press);
    await heatOven(page, press, 2);
    await removeBiscuit(page, press, third);
    await removeBiscuit(page, press, second);
    await phase(page, 'arrange');
    const earnings = await Promise.all(
      order.map((id) => paintedBiscuit(page, id)),
    );
    const art = page.locator('[data-bake-art]'),
      initial = await art.getAttribute('src');
    for (const [i, id] of order.entries()) {
      await press(control(page, 'shape', id));
      await press(control(page, 'place', i));
    }
    const crumbs = await page.locator(root).getAttribute('data-bake-crumbs');
    await press(action(page, 'open'));
    await phase(page, 'window');
    await art.evaluate((img) => img.decode());
    assert.notEqual(await art.getAttribute('src'), initial);
    for (const [i, id] of order.entries()) {
      const displayed = await paintedBiscuit(page, id);
      assert.equal(displayed.plate, String(i));
      assert.equal(displayed.outline, earnings[i].outline);
      assert.deepEqual(displayed.halves, earnings[i].halves);
    }
    assert.equal(
      await page.locator(root).getAttribute('data-bake-crumbs'),
      crumbs,
    );
    await action(page, 'replay').waitFor();
  },
};
