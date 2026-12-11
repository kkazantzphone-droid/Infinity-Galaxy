import assert from 'node:assert/strict';
const root = '[data-ripple-pond]';
const names = ['teal', 'gold'];
const initial = { teal: [260, 222], gold: [443, 222] };
const meeting = { bells: [350, 164], lanterns: [350, 280] };
const phase = (p, k) =>
  p.locator(root + '[data-ripple-phase="' + k + '"]').waitFor();
const attr = (p, n) => p.locator(root).getAttribute('data-ripple-' + n);
const scene = (p) => p.locator('[data-ripple-scene]');
const action = (p, n) => p.locator('button[data-ripple-action="' + n + '"]');
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const touch = (p) => p.evaluate(() => navigator.maxTouchPoints > 0);

async function keyboardPress(b) {
  const p = b.page(),
    n = await p.locator('button,select,[tabindex]').count();
  for (let i = 0; i < n + 4; i++) {
    if (await b.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await p.keyboard.press('Space');
      return;
    }
    await p.keyboard.press('Tab');
  }
  assert.fail('Tab did not reach ' + b);
}
async function location(p, selector) {
  return scene(p)
    .locator(selector)
    .evaluate((el) => {
      const scene = el.closest('[data-ripple-scene]'),
        m = scene.getScreenCTM().inverse().multiply(el.getScreenCTM());
      return [+m.e.toFixed(4), +m.f.toFixed(4)];
    });
}
export async function paintedPads(p) {
  return Object.fromEntries(
    await Promise.all(
      names.map(async (n) => [
        n,
        await location(p, '[data-ripple-pad="' + n + '"]'),
      ]),
    ),
  );
}
export async function aim(p, press, goal) {
  const before = await location(p, '[data-ripple-aim]');
  if (press === keyboardPress) {
    for (let i = 0; i < 2; i++) {
      const change = goal[i] - before[i],
        step = i ? (change < 0 ? 'up' : 'down') : change < 0 ? 'left' : 'right';
      for (let j = 0; j < Math.round(Math.abs(change) / 12); j++)
        await press(action(p, step));
    }
  } else {
    const water = scene(p);
    await water.scrollIntoViewIfNeeded();
    const xy = await water.evaluate((svg, [x, y]) => {
      const q = svg.createSVGPoint();
      q.x = x;
      q.y = y;
      const pt = q.matrixTransform(svg.getScreenCTM());
      return { x: pt.x, y: pt.y };
    }, goal);
    if (await touch(p)) {
      const s = await p.context().newCDPSession(p);
      try {
        await s.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [xy],
        });
        await s.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        });
      } finally {
        await s.detach();
      }
    } else await p.mouse.click(xy.x, xy.y);
  }
  const positioned = await location(p, '[data-ripple-aim]');
  assert.equal(await p.locator('[data-ripple-cue="counter"]').count(), 0);
  assert.ok(
    distance(goal, positioned) < 2.5,
    'The aimed acorn must be at the chosen water point.',
  );
  return positioned;
}
export async function dropAt(p, press, point, ends = 'aim') {
  const before = await paintedPads(p),
    origin = await aim(p, press, point);
  assert.deepEqual(
    await paintedPads(p),
    before,
    'Aiming alone must not move either frog.',
  );
  await press(action(p, 'drop'));
  await phase(p, 'wave');
  if (await action(p, 'step').isVisible()) {
    for (let i = 0; i < 8 && (await attr(p, 'phase')) === 'wave'; i++)
      await press(action(p, 'step'));
  }
  await phase(p, ends);
  const after = await paintedPads(p);
  for (const name of names) {
    const a = before[name],
      b = after[name],
      travel = distance(a, b),
      d = distance(a, origin);
    if (travel > 1) {
      const dot =
        (a[0] - origin[0]) * (b[0] - a[0]) + (a[1] - origin[1]) * (b[1] - a[1]);
      assert.ok(
        dot > 0,
        'An outward water wave cannot pull its frog toward the acorn.',
      );
      const sideways =
        Math.abs(
          (a[0] - origin[0]) * (b[1] - a[1]) -
            (a[1] - origin[1]) * (b[0] - a[0]),
        ) / d;
      assert.ok(sideways < 2.1, 'The pad should travel along its own radius.');
    }
  }
  return { origin, before, after };
}
async function wrongSplash(p, press) {
  const { before, after } = await dropAt(p, press, [344, 222]);
  assert.ok(await p.locator('[data-ripple-cue="counter"]').isVisible());
  assert.ok(
    after.teal[0] < before.teal[0] - 15 && after.gold[0] > before.gold[0] + 15,
  );
  assert.ok(
    distance(after.teal, after.gold) > distance(before.teal, before.gold) + 35,
  );
}
export async function openMeeting(p, press, spot) {
  await phase(p, 'ready');
  assert.equal(await attr(p, 'meeting'), spot);
  const pads = await paintedPads(p),
    centre = meeting[spot];
  for (const xy of Object.values(pads))
    assert.ok(
      ((xy[0] - centre[0]) / 100) ** 2 + ((xy[1] - centre[1]) / 42) ** 2 < 1.03,
    );
  assert.ok(distance(pads.teal, pads.gold) <= 81);
  const last = await location(p, '[data-ripple-last]');
  const art = p.locator('[data-ripple-art]'),
    initial = await art.getAttribute('src');
  await press(action(p, 'sing'));
  await phase(p, 'concert');
  await art.evaluate((img) => img.decode());
  assert.notEqual(await art.getAttribute('src'), initial);
  assert.deepEqual(await paintedPads(p), pads);
  assert.deepEqual(await location(p, '[data-ripple-last]'), last);
  assert.equal(await attr(p, 'meeting'), spot);
  await action(p, 'replay').waitFor();
}
export const pond = {
  root,
  home: '[data-ripple-action="home"]',
  replay: '[data-ripple-action="replay"]',
  keyboardPress,
  async start(p) {
    await phase(p, 'aim');
    const pads = await paintedPads(p);
    for (const n of names) assert.ok(distance(pads[n], initial[n]) < 1);
    assert.ok(distance(await location(p, '[data-ripple-aim]'), [224, 258]) < 1);
  },
  wrong: wrongSplash,
  async first(p, press) {
    if (distance((await paintedPads(p)).teal, initial.teal) < 1)
      await wrongSplash(p, press);
    const { before, after } = await dropAt(p, press, [212, 222]);
    assert.ok(after.teal[0] > before.teal[0] + 10);
  },
  async finish(p, press) {
    const lower = press === keyboardPress || (await touch(p));
    await dropAt(p, press, [488, 222]);
    await dropAt(p, press, [248, lower ? 198 : 246]);
    await dropAt(p, press, [440, lower ? 186 : 258], 'ready');
    await openMeeting(p, press, lower ? 'lanterns' : 'bells');
  },
};
