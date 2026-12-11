import assert from 'node:assert/strict';
const root = '[data-clockwork-carousel]';
const act = (p, id) => p.locator('button[data-carousel-action="' + id + '"]');
const rig = (p, id) => p.locator('[data-carousel-rig="' + id + '"]');
const phase = (p, k) =>
  p.locator(root + '[data-carousel-phase="' + k + '"]').waitFor();
const ratios = { slow: [6, 30], reef: [12, 24], shell: [18, 18] };
const guest = { reef: 'rabbit', shell: 'duck' };
async function keyboardPress(b) {
  const p = b.page(),
    n = await p.locator('button,select,[tabindex]').count();
  for (let i = 0; i < n + 3; i++) {
    if (await b.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await p.keyboard.press('Enter');
      return;
    }
    await p.keyboard.press('Tab');
  }
  assert.fail('Tab did not reach ' + b);
}
export async function gearTrain(p, id) {
  return rig(p, id).evaluate((r) => {
    const world = r.getScreenCTM().inverse();
    const pose = (el) => {
      const m = world.multiply(el.getScreenCTM());
      return { x: m.e, y: m.f, angle: (Math.atan2(m.b, m.a) * 180) / Math.PI };
    };
    const gear = (k) => {
      const el = r.querySelector('[data-carousel-gear="' + k + '"]');
      return {
        ...pose(el),
        teeth: el.querySelectorAll('[data-carousel-tooth]').length,
        r: el.querySelector('[data-carousel-pitch]').r.baseVal.value,
      };
    };
    return {
      pair: r.dataset.carouselPair,
      input: Number(r.dataset.carouselInput),
      guest: r.dataset.carouselGuest,
      driver: gear('driver'),
      driven: gear('driven'),
      handle: pose(r.querySelector('[data-carousel-handle]')),
      seat: pose(r.querySelector('[data-carousel-seat]')),
    };
  });
}
export async function turnBy(p, id, amount) {
  const r = rig(p, id);
  await r.scrollIntoViewIfNeeded();
  const path = await r.evaluate((r, amount) => {
    const m = r.getScreenCTM(),
      local = m.inverse(),
      origin = local.multiply(
        r.querySelector('[data-carousel-gear="driver"]').getScreenCTM(),
      );
    const grip = local.multiply(
        r.querySelector('[data-carousel-handle]').getScreenCTM(),
      ),
      dx = grip.e - origin.e,
      dy = grip.f - origin.f;
    const n = Math.ceil(Math.abs(amount) / 8);
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = (((amount * Math.PI) / 180) * i) / n;
      const q = new window.DOMPoint(
        origin.e + dx * Math.cos(a) - dy * Math.sin(a),
        origin.f + dx * Math.sin(a) + dy * Math.cos(a),
      ).matrixTransform(m);
      return { x: q.x, y: q.y };
    });
  }, amount);
  if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
    const session = await p.context().newCDPSession(p);
    try {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [path[0]],
      });
      for (const xy of path.slice(1))
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [xy],
        });
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await session.detach();
    }
  } else {
    await p.mouse.move(path[0].x, path[0].y);
    await p.mouse.down();
    for (const xy of path.slice(1)) await p.mouse.move(xy.x, xy.y);
    await p.mouse.up();
  }
  return gearTrain(p, id);
}
export async function selectRider(p, press, id) {
  if ((await p.locator(root).getAttribute('data-carousel-rider')) !== id)
    await press(p.locator('button[data-carousel-rider="' + id + '"]'));
}
export async function chooseGear(p, press, id, name) {
  await press(p.locator('button[data-carousel-pair="' + name + '"]'));
  const s = await gearTrain(p, id);
  assert.equal(s.pair, name);
  assert.deepEqual([s.driver.teeth, s.driven.teeth], ratios[name]);
  return s;
}
async function rewind(p, press, id) {
  await press(act(p, 'rewind'));
  await p.waitForFunction(
    (id) =>
      Number(
        document.querySelector('[data-carousel-rig="' + id + '"]').dataset
          .carouselInput,
      ) < 0.1,
    id,
  );
}
async function stop(p, press, id) {
  if (press === keyboardPress) await press(act(p, 'turn'));
  else await turnBy(p, id, 184);
  await p.waitForFunction(
    (id) =>
      Number(
        document.querySelector('[data-carousel-rig="' + id + '"]').dataset
          .carouselInput,
      ) > 179,
    id,
  );
}
async function plans(p) {
  const code = p.locator('[data-flight-code]');
  return (await code.count()) &&
    (await code.first().textContent()) !== 'IG1-H-0-D'
    ? [
        ['dolphin', 'reef'],
        ['seahorse', 'shell'],
      ]
    : [
        ['seahorse', 'reef'],
        ['dolphin', 'shell'],
      ];
}
async function board(p, press, [id, name]) {
  await selectRider(p, press, id);
  await chooseGear(p, press, id, name);
  await stop(p, press, id);
  assert.equal(
    await p.locator(root).getAttribute('data-carousel-result'),
    'hello',
  );
  await press(act(p, 'board'));
}
export const carousel = {
  root,
  home: 'button[data-carousel-action="home"]',
  replay: 'button[data-carousel-action="replay"]',
  keyboardPress,
  async start(p) {
    await phase(p, 'build');
    const s = await gearTrain(p, 'seahorse');
    assert.equal(s.pair, 'reef');
    assert.equal(s.input, 0);
    assert.equal(s.guest, '');
    assert.deepEqual([s.driver.teeth, s.driven.teeth], ratios.reef);
  },
  async wrong(p, press) {
    const [[id]] = await plans(p);
    await selectRider(p, press, id);
    await chooseGear(p, press, id, 'slow');
    await stop(p, press, id);
    assert.equal(
      await p.locator(root).getAttribute('data-carousel-result'),
      'water',
    );
    assert.equal((await gearTrain(p, id)).guest, '');
    await rewind(p, press, id);
  },
  async first(p, press) {
    const [first] = await plans(p);
    await board(p, press, first);
  },
  async finish(p, press) {
    const [first, second] = await plans(p);
    const [id] = second;
    await selectRider(p, press, id);
    await chooseGear(p, press, id, first[1]);
    await stop(p, press, id);
    assert.equal(
      await p.locator(root).getAttribute('data-carousel-result'),
      'empty',
    );
    assert.equal((await gearTrain(p, id)).guest, '');
    await rewind(p, press, id);
    await board(p, press, second);
    await phase(p, 'ready');
    await press(act(p, 'open'));
    await phase(p, 'fair');
    for (const [rider, name] of [first, second]) {
      const s = await gearTrain(p, rider);
      assert.equal(s.pair, name);
      assert.equal(s.guest, guest[name]);
      assert.equal(
        await rig(p, rider).locator('[data-carousel-passenger]').count(),
        1,
      );
    }
  },
};
