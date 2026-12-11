import assert from 'node:assert/strict';
const root = '[data-snowplough]';
const action = (p, n) => p.locator('[data-snow-action="' + n + '"]');
const attr = (p, n) => p.locator(root).getAttribute('data-snow-' + n);
const phase = (p, n) =>
  p.locator(root + '[data-snow-phase="' + n + '"]').waitFor();
const touch = (p) => p.evaluate(() => navigator.maxTouchPoints > 0);
const roads = {
  clinic: [
    [342, 345],
    [352, 267],
    [345, 198],
    [248, 156],
    [131, 107],
  ],
  library: [
    [342, 345],
    [352, 267],
    [345, 198],
    [433, 152],
    [523, 100],
  ],
};
const near = (a, b, d = 3) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= d;
async function paintedParcel(locator) {
  return locator
    .locator('path,rect')
    .evaluateAll((elements) =>
      elements.map((e) => [
        e.tagName,
        ...['d', 'x', 'y', 'width', 'height', 'fill'].map((a) =>
          e.getAttribute(a),
        ),
      ]),
    );
}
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
export async function paintedRoad(p) {
  return p.locator('[data-snow-scene]').evaluate((svg) => {
    const inverse = svg.getScreenCTM().inverse();
    function point(el, x = 0, y = 0) {
      if (!el) return null;
      const m = inverse.multiply(el.getScreenCTM()),
        v = new globalThis.DOMPoint(x, y).matrixTransform(m);
      return [+v.x.toFixed(2), +v.y.toFixed(2)];
    }
    return {
      plough: point(svg.querySelector('[data-snow-plough]')),
      sled: point(svg.querySelector('[data-snow-sled]')),
      tracks: [...svg.querySelectorAll('[data-snow-track]')].map((e) => {
        const n = e.getTotalLength(),
          samples = [0, 0.25, 0.5, 0.75, 1].map((t) => {
            const v = e.getPointAtLength(n * t);
            return point(e, v.x, v.y);
          });
        return { id: +e.dataset.snowTrack, samples };
      }),
      banks: [...svg.querySelectorAll('[data-snow-bank]')].map((e) => ({
        id: +e.dataset.snowBank,
        side: e.dataset.snowSide,
        centre: point(e),
      })),
      doors: [...svg.querySelectorAll('[data-snow-door]')].map((e) => ({
        id: +e.dataset.snowDoor,
        centre: point(e),
      })),
    };
  });
}
async function steer(p, press, side) {
  await press(p.locator('button[data-snow-side="' + side + '"]'));
  assert.equal(await attr(p, 'side'), side);
}
async function wheel(p, press, side, stage) {
  await steer(p, press, side);
  await press(action(p, 'push'));
  await phase(p, stage);
  return paintedRoad(p);
}
export async function bladeGesture(p, from, to) {
  const scene = p.locator('[data-snow-scene]');
  await scene.scrollIntoViewIfNeeded();
  const points = await scene.evaluate(
    (svg, { from, to }) => {
      const m = svg.getScreenCTM();
      return Array.from({ length: 7 }, (_, i) => {
        const q = svg.createSVGPoint();
        q.x = from[0] + ((to[0] - from[0]) * i) / 6;
        q.y = from[1] + ((to[1] - from[1]) * i) / 6;
        const v = q.matrixTransform(m);
        return { x: v.x, y: v.y };
      });
    },
    { from, to },
  );
  if (await touch(p)) {
    const client = await p.context().newCDPSession(p);
    try {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [points[0]],
      });
      for (const pt of points.slice(1))
        await client.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [pt],
        });
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await client.detach();
    }
  } else {
    await p.mouse.move(points[0].x, points[0].y);
    await p.mouse.down();
    for (const pt of points.slice(1)) await p.mouse.move(pt.x, pt.y);
    await p.mouse.up();
  }
}
function cleared(scene, count, route) {
  assert.equal(scene.tracks.length, count);
  assert.equal(scene.banks.length, count);
  const road = roads[route];
  for (let i = 0; i < count; i++) {
    const track = scene.tracks.find((t) => t.id === i);
    assert.ok(
      near(track.samples[0], road[i]) &&
        near(track.samples.at(-1), road[i + 1]),
      'Each cleared track must trace the route the child drove.',
    );
    const bank = scene.banks.find((b) => b.id === i),
      [x, y] = road[i],
      dx = road[i + 1][0] - x,
      dy = road[i + 1][1] - y;
    const side = bank.side === 'left' ? 32 : -32,
      len = Math.hypot(dx, dy);
    assert.ok(
      near(bank.centre, [
        x + 0.55 * dx + (side * dy) / len,
        y + 0.55 * dy - (side * dx) / len,
      ]),
      'The bank should form on the side where the child aimed the blade.',
    );
  }
  assert.ok(
    near(scene.plough, road[count]),
    'The actual plough should be at the end of the last cleared road.',
  );
}
export const snowplough = {
  root,
  home: '[data-snow-action="home"]',
  replay: '[data-snow-action="replay"]',
  keyboardPress,
  async start(p) {
    await phase(p, 'plough');
    assert.equal(await attr(p, 'count'), '0');
    cleared(await paintedRoad(p), 0, 'clinic');
    await p.locator('[data-snow-art]').evaluate((img) => img.decode());
  },
  async wrong(p, press) {
    let first;
    if (press === keyboardPress)
      first = await wheel(p, press, 'right', 'plough');
    else {
      await bladeGesture(p, roads.clinic[0], [378, 350]);
      assert.equal(await attr(p, 'side'), 'right');
      await bladeGesture(p, roads.clinic[0], roads.clinic[1]);
      await phase(p, 'plough');
      first = await paintedRoad(p);
    }
    cleared(first, 1, 'clinic');
    const blocked = await wheel(p, press, 'right', 'blocked');
    assert.equal(await attr(p, 'count'), '2');
    assert.ok(
      near(
        blocked.banks[1].centre,
        blocked.doors.find((d) => d.id === 1).centre,
      ),
      'The wrong pile must actually cover the door.',
    );
    assert.deepEqual(blocked.tracks[0], first.tracks[0]);
    assert.deepEqual(blocked.banks[0], first.banks[0]);
    await press(action(p, 'reverse'));
    await phase(p, 'plough');
    const repaired = await paintedRoad(p);
    assert.deepEqual(repaired.tracks, first.tracks);
    assert.deepEqual(repaired.banks, first.banks);
  },
  async first(p, press) {
    if ((await attr(p, 'count')) === '0')
      await wheel(p, press, 'left', 'plough');
    assert.equal(await attr(p, 'count'), '1');
    cleared(await paintedRoad(p), 1, 'clinic');
  },
  async finish(p, press) {
    const route =
      press === keyboardPress || (await touch(p)) ? 'library' : 'clinic';
    const junction = await wheel(p, press, 'left', 'choose');
    cleared(junction, 2, route);
    await press(p.locator('button[data-snow-route="' + route + '"]'));
    await phase(p, 'plough');
    assert.equal(await attr(p, 'route'), route);
    const third = await wheel(p, press, 'right', 'plough');
    cleared(third, 3, route);
    const safe = route === 'clinic' ? 'right' : 'left',
      wrong = safe === 'left' ? 'right' : 'left';
    const blocked = await wheel(p, press, wrong, 'blocked');
    assert.equal(await attr(p, 'count'), '4');
    assert.ok(
      blocked.doors.some(
        (d) => d.id === 3 && near(blocked.banks[3].centre, d.centre),
      ),
    );
    assert.deepEqual(blocked.tracks.slice(0, 3), third.tracks);
    await press(action(p, 'reverse'));
    await phase(p, 'plough');
    const reset = await paintedRoad(p);
    assert.deepEqual(reset.tracks, third.tracks);
    assert.deepEqual(reset.banks, third.banks);
    const ready = await wheel(p, press, safe, 'ready');
    cleared(ready, 4, route);
    const art = p.locator('[data-snow-art]'),
      initial = await art.getAttribute('src');
    await press(action(p, 'send'));
    await art.evaluate((img) => img.decode());
    assert.notEqual(await art.getAttribute('src'), initial);
    const cargo = p.locator('[data-snow-parcel="' + route + '"]');
    const packed = await paintedParcel(cargo);
    assert.ok(
      packed.length >= 3,
      'The sled carries the pictured medicine case or books.',
    );
    if (await action(p, 'next').isVisible()) {
      for (let i = 0; i < 5 && (await attr(p, 'phase')) === 'delivery'; i++)
        await press(action(p, 'next'));
    }
    await phase(p, 'arrived');
    const delivered = await paintedRoad(p);
    assert.deepEqual(delivered.banks, ready.banks);
    assert.ok(
      near(delivered.sled, roads[route][4]),
      'The actual sled must reach the chosen destination.',
    );
    assert.equal(await cargo.count(), 0);
    assert.deepEqual(
      await paintedParcel(p.locator('[data-snow-delivered="' + route + '"]')),
      packed,
    );
    await action(p, 'replay').waitFor();
  },
};
