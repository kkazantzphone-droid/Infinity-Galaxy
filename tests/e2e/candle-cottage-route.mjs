import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-candle-cottage]',
  scene = '[data-candle-scene]',
  action = (id) => 'button[data-candle-action="' + id + '"]';
const seen = new WeakMap(),
  cx = { wave: 225, star: 365, dot: 505 };
const near = (a, b, tol = 0.08) =>
  assert.ok(Math.abs(a - b) < tol, 'expected ' + a + ' near ' + b);
async function read(page, holder) {
  return page
    .locator('[data-candle-display="' + holder + '"]')
    .evaluate((el) => {
      const svg = el.closest('[data-candle-scene]'),
        tip = el.querySelector('[data-candle-tip]'),
        point = (n) => {
          if (!n) return null;
          const t = svg.getScreenCTM().inverse().multiply(n.getScreenCTM());
          return { x: t.e, y: t.f };
        };
      return {
        tip: point(tip),
        grip: point(tip.querySelector('[data-candle-grip]')),
        coats: JSON.parse(el.getAttribute('data-candle-coats')),
        lit: !!el.querySelector('[data-candle-glow]'),
        wet: !!el.querySelector('[data-candle-wet-shine]'),
        fan: point(svg.querySelector('[data-candle-fan-grip]')),
        cool: Number(
          svg
            .querySelector('[data-candle-fan]')
            ?.getAttribute('data-candle-cool') ?? 0,
        ),
        bands: [...tip.querySelectorAll('[data-candle-band]')].map((n) => {
          const box = n.getBBox();
          return {
            pigment: n.getAttribute('data-candle-band'),
            lo: -box.y - box.height,
            hi: -box.y,
            r: box.width / 2,
            d: n.getAttribute('d'),
            paint: n.getAttribute('fill').startsWith('url')
              ? el.querySelector(
                  'pattern[id="' + n.getAttribute('fill').slice(5, -1) + '"]',
                )?.innerHTML
              : n.getAttribute('fill'),
          };
        }),
      };
    });
}
async function drag(page, points, inspect) {
  const svg = page.locator(scene);
  await svg.scrollIntoViewIfNeeded();
  const screen = await svg.evaluate(
    (el, p) =>
      p.map(({ x, y }) => {
        const at = new window.DOMPoint(x, y).matrixTransform(el.getScreenCTM());
        return { x: at.x, y: at.y };
      }),
    points,
  );
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0),
    session = touch ? await page.context().newCDPSession(page) : null;
  const send = (type, p) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: p ? [{ ...p, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (touch) await send('touchStart', screen[0]);
    else {
      await page.mouse.move(screen[0].x, screen[0].y);
      await page.mouse.down();
    }
    for (let i = 1; i < screen.length; i++) {
      if (touch) await send('touchMove', screen[i]);
      else await page.mouse.move(screen[i].x, screen[i].y);
      if (inspect) {
        await svg.evaluate(
          () =>
            new Promise((resolve) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(resolve),
              ),
            ),
        );
        await inspect(i);
      }
    }
    if (touch) await send('touchEnd', null);
    else await page.mouse.up();
  } finally {
    await session?.detach();
  }
}
function verifyBands(state) {
  const heights = [
    ...new Set([0, 80, ...state.coats.map((c) => c.depth)]),
  ].sort((a, b) => a - b);
  assert.equal(state.bands.length, heights.length - 1);
  state.bands.forEach((b, i) => {
    near(b.lo, heights[i]);
    near(b.hi, heights[i + 1]);
    const covered = state.coats.filter((c) => c.depth >= (b.lo + b.hi) / 2);
    near(b.r, Math.sqrt(100 + 66 * covered.length));
    assert.equal(b.pigment, covered.at(-1)?.pigment ?? 'plain');
    assert.ok(b.paint);
  });
}
async function coat(page, press, holder, pigment, depth) {
  const before = await read(page, holder);
  if (press === keyboardPress) {
    await press(page.locator('button[data-candle-pot="' + pigment + '"]'));
    for (let i = 0; i < Math.round(depth / 14); i++)
      await press(page.locator(action('down')));
    await press(page.locator(action('lift')));
  } else {
    const x = cx[pigment],
      airY = before.grip.y,
      deepY = 236 + depth - 100;
    await drag(
      page,
      [
        before.grip,
        { x, y: airY },
        { x, y: 131 },
        { x, y: deepY },
        { x, y: deepY - 5 },
      ],
      async (i) => {
        if (i === 1) {
          const air = await read(page, holder);
          near(air.tip.x, x, 2.1);
          assert.deepEqual(air.coats, before.coats);
        }
        if (i === 3) {
          const under = await read(page, holder);
          near(under.tip.y, 236 + depth, 2.1);
          assert.ok(under.wet);
          assert.deepEqual(under.coats, before.coats);
        }
      },
    );
  }
  await page.locator(root + '[data-candle-phase="wet"]').waitFor();
  const shiny = await read(page, holder);
  assert.ok(shiny.wet);
  assert.deepEqual(shiny.coats, before.coats);
  if (press === keyboardPress) {
    await press(page.locator(action('fan')));
    assert.ok((await read(page, holder)).cool > 0);
    await press(page.locator(action('fan')));
  } else {
    const fan = shiny.fan,
      sign = fan.x > 450 ? -1 : 1;
    await drag(
      page,
      [
        fan,
        { x: fan.x + sign * 16, y: fan.y },
        { x: fan.x + sign * 27, y: fan.y },
        { x: fan.x + sign * 42, y: fan.y },
      ],
      async (i) => {
        if (i !== 2) return;
        const partial = await read(page, holder);
        assert.ok(partial.cool > 0.45 && partial.cool < 0.85);
        assert.ok(partial.wet);
        assert.deepEqual(partial.coats, before.coats);
      },
    );
  }
  await page.locator(root + '[data-candle-phase="work"]').waitFor();
  const after = await read(page, holder);
  assert.equal(after.coats.length, before.coats.length + 1);
  assert.equal(after.coats.at(-1).pigment, pigment);
  near(
    after.coats.at(-1).depth,
    press === keyboardPress ? Math.min(80, Math.round(depth / 14) * 14) : depth,
    2.1,
  );
  assert.ok(!after.wet);
  verifyBands(after);
}
async function make(page, press, holder) {
  const alternate = await page
    .locator(root)
    .evaluate((n) => n.closest('[lang]').lang === 'de-DE');
  const high = alternate ? 'star' : 'wave',
    low = alternate ? 'wave' : 'dot';
  await coat(page, press, holder, high, 70);
  await coat(page, press, holder, low, 28);
  if (holder === 'moon') {
    const striped = await read(page, holder);
    await coat(page, press, holder, low, 80);
    await press(page.locator(action('keep')));
    assert.equal(
      await page.locator(root).getAttribute('data-candle-result'),
      'need',
    );
    await press(page.locator(action('peel')));
    const restored = await read(page, holder);
    assert.deepEqual(restored.coats, striped.coats);
    assert.deepEqual(restored.bands, striped.bands);
  } else {
    await press(page.locator(action('keep')));
    assert.equal(
      await page.locator(root).getAttribute('data-candle-result'),
      'needFoot',
    );
    await coat(page, press, holder, low, 28);
    assert.equal(
      await page.locator(root).getAttribute('data-candle-result'),
      'thicker',
    );
  }
  const final = await read(page, holder);
  seen.get(page)[holder] = final;
  await press(page.locator(action('keep')));
}
export const candles = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-candle-order=""][data-candle-phase="work"]')
      .waitFor();
    assert.equal(await page.locator('[data-candle-cue]').count(), 1);
    seen.set(page, {});
  },
  async wrong(page, press) {
    await press(page.locator(action('keep')));
    assert.equal(
      await page.locator(root).getAttribute('data-candle-result'),
      'need',
    );
    for (let i = 0; i < 4; i++) await press(page.locator(action('down')));
    await press(page.locator(action('lift')));
    assert.equal(
      await page.locator(root).getAttribute('data-candle-result'),
      'dry',
    );
    const d = await read(page, 'moon');
    assert.deepEqual(d.coats, []);
    assert.ok(!d.wet);
    const x = Number(
      await page
        .locator('[data-candle-cue]')
        .getAttribute('data-candle-guide-x'),
    );
    assert.ok(Object.values(cx).includes(x));
  },
  async first(page, press) {
    const first =
      press === keyboardPress ||
      (await page.evaluate(() => navigator.maxTouchPoints > 0))
        ? 'leaf'
        : 'moon';
    await press(page.locator('button[data-candle-holder="' + first + '"]'));
    await make(page, press, first);
    assert.equal(
      await page.locator(root).getAttribute('data-candle-order'),
      first,
    );
  },
  async finish(page, press) {
    const first = await page.locator(root).getAttribute('data-candle-order'),
      second = first === 'moon' ? 'leaf' : 'moon';
    await make(page, press, second);
    const art = await page.locator('[data-candle-art]').getAttribute('src');
    await press(page.locator(action('show')));
    await page.locator(root + '[data-candle-phase="windows"]').waitFor();
    assert.ok(
      art !== (await page.locator('[data-candle-art]').getAttribute('src')),
    );
    assert.equal(
      await page.locator(root).getAttribute('data-candle-order'),
      [first, second].join(','),
    );
    for (const [i, holder] of [first, second].entries()) {
      const at = await read(page, holder),
        stored = seen.get(page)[holder];
      assert.deepEqual(at.coats, stored.coats);
      assert.deepEqual(at.bands, stored.bands);
      assert.ok(at.lit);
      assert.equal(
        await page
          .locator('[data-candle-display="' + holder + '"] [data-candle-badge]')
          .getAttribute('data-candle-badge'),
        holder,
      );
      near(at.tip.x, i ? 447.5 : 224);
      near(at.tip.y, i ? 297.5 : 297);
    }
  },
};
