import assert from 'node:assert/strict';
const root = '[data-bubble-garden]';
const action = (p, n) => p.locator('[data-bubble-action="' + n + '"]');
const attr = (p, n) => p.locator(root).getAttribute('data-bubble-' + n);
const phase = (p, n) =>
  p.locator(root + '[data-bubble-phase="' + n + '"]').waitFor();
const isTouch = (p) => p.evaluate(() => navigator.maxTouchPoints > 0);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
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
export async function paintedBubbles(p) {
  const list = await p.locator('[data-bubble-scene]').evaluate((svg) => {
    const inv = svg.getScreenCTM().inverse();
    return [...svg.querySelectorAll('[data-bubble-id]')]
      .map((e) => {
        const circle = e.querySelector('[data-bubble-sphere]'),
          m = inv.multiply(circle.getScreenCTM()),
          q = svg.createSVGPoint();
        q.x = circle.cx.baseVal.value;
        q.y = circle.cy.baseVal.value;
        const xy = q.matrixTransform(m),
          seed = e.querySelector('[data-bubble-light]');
        const prints = seed
          ? [
              ...seed.querySelectorAll(
                'path,line,rect,circle,ellipse,polygon,polyline',
              ),
            ].map((el) => [
              el.tagName,
              ...[
                'd',
                'points',
                'x',
                'y',
                'x1',
                'y1',
                'x2',
                'y2',
                'cx',
                'cy',
                'r',
                'rx',
                'ry',
                'transform',
              ].map((k) => el.getAttribute(k)),
              el.ownerDocument.defaultView.getComputedStyle(el).fill,
            ])
          : [];
        return {
          id: +e.dataset.bubbleId,
          volume: +e.dataset.bubbleVolume,
          centre: [+xy.x.toFixed(2), +xy.y.toFixed(2)],
          r: circle.r.baseVal.value * Math.hypot(m.a, m.b),
          seat: e.dataset.bubbleSeat || null,
          light: seed?.dataset.bubbleLight || null,
          prints,
        };
      })
      .sort((a, b) => a.id - b.id);
  });
  assert.ok(
    Math.abs(list.reduce((air, b) => air + (b.r / 16) ** 3, 0) - 10) < 0.12,
    'The total air in the actual painted spheres must stay constant.',
  );
  for (const b of list)
    assert.ok(Math.abs(b.r / 16 - Math.cbrt(b.volume)) < 0.006);
  return list;
}
export async function bubbleStroke(p, points) {
  const scene = p.locator('[data-bubble-scene]');
  await scene.scrollIntoViewIfNeeded();
  const coords = await scene.evaluate(
    (svg, points) =>
      points.map(([x, y]) => {
        const q = svg.createSVGPoint();
        q.x = x;
        q.y = y;
        const pt = q.matrixTransform(svg.getScreenCTM());
        return { x: pt.x, y: pt.y };
      }),
    points,
  );
  if (await isTouch(p)) {
    const client = await p.context().newCDPSession(p);
    try {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [coords[0]],
      });
      for (const pt of coords.slice(1))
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
    await p.mouse.move(coords[0].x, coords[0].y);
    await p.mouse.down();
    for (const pt of coords.slice(1)) await p.mouse.move(pt.x, pt.y);
    await p.mouse.up();
  }
}
const glide = (p, a, b) =>
  bubbleStroke(
    p,
    Array.from({ length: 9 }, (_, i) => [
      a[0] + ((b[0] - a[0]) * i) / 8,
      a[1] + ((b[1] - a[1]) * i) / 8,
    ]),
  );
async function select(p, press, id) {
  for (let i = 0; i < 8; i++) {
    if ((await attr(p, 'selected')) === String(id)) return;
    await press(action(p, 'select'));
  }
  assert.fail('The selected loose bubble should cycle to ' + id);
}
export async function divide(p, press, id) {
  await select(p, press, id);
  const before = await paintedBubbles(p),
    original = before.find((b) => b.id === id);
  await press(p.locator('button[data-bubble-tool="feather"]'));
  if (press === keyboardPress) await press(action(p, 'split'));
  else {
    const [x, y] = original.centre;
    await glide(p, [x - original.r - 7, y], [x + original.r + 7, y]);
  }
  const after = await paintedBubbles(p);
  assert.equal(after.length, before.length + 1);
  const halves = [
    after.find((b) => b.id === id),
    after.find((b) => !before.some((o) => o.id === b.id)),
  ];
  assert.ok(halves.every((b) => b.volume === original.volume / 2));
  assert.ok(distance(halves[0].centre, halves[1].centre) > halves[0].r);
  await press(p.locator('button[data-bubble-tool="hand"]'));
  return halves;
}
export async function combine(p, press, id, target) {
  await select(p, press, id);
  const before = await paintedBubbles(p),
    moving = before.find((b) => b.id === id),
    stationary = before.find((b) => b.id === target);
  if (press === keyboardPress) {
    await press(action(p, 'join'));
    await phase(p, 'garden');
  } else {
    // Approach the chosen bubble through open space below the other loose bubbles.
    const across = [stationary.centre[0], 268];
    await bubbleStroke(p, [
      moving.centre,
      [moving.centre[0], 268],
      across,
      stationary.centre,
    ]);
  }
  const after = await paintedBubbles(p),
    joined = after.find((b) => b.id === id);
  assert.equal(after.length, before.length - 1);
  assert.ok(!after.some((b) => b.id === target));
  assert.equal(joined.volume, moving.volume + stationary.volume);
  return joined;
}
export async function seat(p, press, b, name, light) {
  await select(p, press, b.id);
  if (press === keyboardPress) await press(action(p, name));
  else await glide(p, b.centre, [name === 'small' ? 150 : 465, 320]);
  await phase(p, 'seed');
  await press(p.locator('button[data-bubble-seed="' + light + '"]'));
  const result = (await paintedBubbles(p)).find((o) => o.id === b.id);
  assert.equal(result.light, light);
  assert.equal(result.seat, name);
  assert.ok(result.prints.length > 0);
  assert.ok(
    distance(result.centre, [name === 'small' ? 150 : 465, 320 - 0.72 * b.r]) <
      2,
  );
  return result;
}
export const bubbles = {
  root,
  home: '[data-bubble-action="home"]',
  replay: '[data-bubble-action="replay"]',
  keyboardPress,
  async start(p) {
    await phase(p, 'garden');
    const b = await paintedBubbles(p);
    assert.deepEqual(
      b.map((a) => a.volume),
      [8, 1, 1],
    );
    await p.locator('[data-bubble-art]').evaluate((img) => img.decode());
  },
  async wrong(p, press) {
    await select(p, press, 0);
    const initial = await paintedBubbles(p);
    if (press !== keyboardPress) {
      const {
        centre: [x, y],
        r,
      } = initial[0];
      await press(p.locator('button[data-bubble-tool="feather"]'));
      await glide(p, [x - r - 7, y + r * 0.88], [x + r + 7, y + r * 0.88]);
      assert.deepEqual(
        await paintedBubbles(p),
        initial,
        'A grazing feather should leave the bubble whole.',
      );
    }
    await press(action(p, 'small'));
    await phase(p, 'bounce');
    let b = await paintedBubbles(p);
    assert.equal(b.length, 3);
    assert.ok(b.every((a) => !a.seat && !a.light));
    await phase(p, 'garden');
    b = await paintedBubbles(p);
    assert.deepEqual(
      b,
      initial,
      'The wrong-size bubble should bounce back with its air and position intact.',
    );
  },
  async first(p, press) {
    const [left, right] = await divide(p, press, 0);
    if (press === keyboardPress) {
      const halves = await divide(p, press, left.id);
      const one = (await paintedBubbles(p)).find((b) => b.id === 1);
      const near = halves.toSorted(
        (a, b) =>
          distance(a.centre, one.centre) - distance(b.centre, one.centre),
      )[0];
      const small = await combine(p, press, one.id, near.id);
      assert.equal(small.volume, 3);
      await seat(p, press, small, 'small', 'sun');
    } else {
      await combine(p, press, 2, right.id);
      const large = await combine(p, press, 1, 2);
      assert.equal(large.volume, 6);
      await seat(
        p,
        press,
        large,
        'large',
        (await isTouch(p)) ? 'drop' : 'leaf',
      );
    }
  },
  async finish(p, press) {
    const before = await paintedBubbles(p),
      first = before.find((b) => b.seat);
    if (press === keyboardPress) {
      const one = before.find((b) => !b.seat && b.volume === 1),
        four = before.find((b) => !b.seat && b.volume === 4),
        two = before.find((b) => !b.seat && b.volume === 2);
      await combine(p, press, one.id, four.id);
      const large = await combine(p, press, one.id, two.id);
      assert.equal(large.volume, 7);
      await seat(p, press, large, 'large', 'leaf');
    } else {
      const small = before.find((b) => !b.seat);
      assert.equal(small.volume, 4);
      await seat(p, press, small, 'small', (await isTouch(p)) ? 'sun' : 'drop');
    }
    await phase(p, 'ready');
    const pair = await paintedBubbles(p);
    assert.deepEqual(
      pair.find((b) => b.id === first.id),
      first,
    );
    assert.equal(new Set(pair.map((b) => b.light)).size, 2);
    const art = p.locator('[data-bubble-art]'),
      initial = await art.getAttribute('src');
    await press(action(p, 'raise'));
    if (await action(p, 'next').isVisible()) {
      for (let i = 0; i < 8 && (await attr(p, 'phase')) === 'rising'; i++)
        await press(action(p, 'next'));
    }
    await phase(p, 'canopy');
    await art.evaluate((img) => img.decode());
    assert.notEqual(await art.getAttribute('src'), initial);
    const raised = await paintedBubbles(p);
    assert.equal(raised.length, 2);
    for (const b of pair) {
      const result = raised.find((o) => o.id === b.id);
      assert.equal(result.volume, b.volume);
      assert.equal(result.light, b.light);
      assert.deepEqual(result.prints, b.prints);
      assert.ok(result.centre[1] < b.centre[1] - 30);
      const socket = b.seat === 'small' ? [219, 110] : [430, 96];
      assert.ok(
        distance([result.centre[0], result.centre[1] + result.r], socket) < 2,
        'The earned bubble should rest on the pictured canopy socket.',
      );
    }
    await action(p, 'replay').waitFor();
  },
};
