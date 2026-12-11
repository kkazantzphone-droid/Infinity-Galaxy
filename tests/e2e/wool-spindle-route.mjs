import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-wool-spindle]',
  scene = '[data-wool-scene]',
  wheel = '[data-wool-wheel]',
  single = '[data-wool-single]';
const sel = (name, id) => '[data-wool-' + name + '="' + id + '"]',
  act = (id) => sel('action', id);
const memory = new WeakMap(),
  attr = (p, css, n) => p.locator(css).getAttribute('data-wool-' + n),
  num = async (p, css, n) => Number(await attr(p, css, n));
const near = (x, y, tol = 0.08) =>
  assert.ok(Math.abs(x - y) < tol, 'expected ' + x + ' near ' + y);
const pressId = (p, press, id) => press(p.locator(act(id)));
async function origin(p, where) {
  return p.locator(where).evaluate((el) => {
    const m = el
      .closest('[data-wool-scene]')
      .getScreenCTM()
      .inverse()
      .multiply(el.getScreenCTM());
    return { x: m.e, y: m.f };
  });
}
async function drag(p, pts, inspect) {
  const svg = p.locator(scene);
  await svg.scrollIntoViewIfNeeded();
  const screen = await svg.evaluate(
    (el, points) =>
      points.map((q) => {
        const out = new window.DOMPoint(q.x, q.y).matrixTransform(
          el.getScreenCTM(),
        );
        return { x: out.x, y: out.y };
      }),
    pts,
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    client = touch ? await p.context().newCDPSession(p) : null;
  const send = (type, q) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: q ? [{ ...q, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (client) await send('touchStart', screen[0]);
    else {
      await p.mouse.move(screen[0].x, screen[0].y);
      await p.mouse.down();
    }
    for (const [i, q] of screen.slice(1).entries()) {
      if (client) await send('touchMove', q);
      else await p.mouse.move(q.x, q.y);
      if (i === 0 && inspect) {
        await svg.evaluate(
          () =>
            new Promise((r) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(r),
              ),
            ),
        );
        await inspect();
      }
    }
    if (client) await send('touchEnd', null);
    else await p.mouse.up();
  } finally {
    await client?.detach();
  }
}
async function draft(p, press, len, direct) {
  const initial = await num(p, single, 'length'),
    w = await num(p, single, 'width');
  if (direct && press !== keyboardPress) {
    const from = await origin(p, '[data-wool-pinch]'),
      diff = len - initial;
    await drag(
      p,
      [
        from,
        { x: from.x, y: from.y + diff / 2 },
        { x: from.x, y: from.y + diff },
      ],
      async () => near(await num(p, single, 'length'), initial + diff / 2, 1.3),
    );
  } else
    for (let i = 0; i < Math.round(Math.abs(len - initial) / 16); i++)
      await pressId(p, press, len >= initial ? 'longer' : 'shorter');
  const actual = await num(p, single, 'length');
  near(actual, len, 1.4);
  near(actual * (await num(p, single, 'width')) ** 2, initial * w ** 2, 0.02);
}
async function wind(p, press, diff, direct) {
  const old = await num(p, wheel, 'turns');
  if (direct && press !== keyboardPress) {
    const o = await origin(p, wheel);
    const steps = Math.ceil(Math.abs(diff) * 8);
    const points = Array.from({ length: steps + 1 }, (_, i) => {
      const a = 2 * Math.PI * (old + (diff * i) / steps);
      return { x: o.x + 49 * Math.cos(a), y: o.y + 23 * Math.sin(a) };
    });
    await drag(p, points, async () =>
      near(await num(p, wheel, 'turns'), old + diff / steps, 0.04),
    );
  } else
    for (let i = 0; i < Math.round(Math.abs(diff) * 2); i++)
      await pressId(p, press, diff > 0 ? 'cw' : 'ccw');
  near(await num(p, wheel, 'turns'), old + diff, 0.04);
}
async function yarn(scope) {
  return scope.locator('[data-wool-yarn]').evaluate((el) => ({
    length: el.dataset.woolLength,
    turns: el.dataset.woolTurns,
    strands: [...el.querySelectorAll('[data-wool-strand]')].map((g) => {
      const t = g.querySelector('[data-wool-thread]');
      return [
        g.dataset.woolStrand,
        t.getAttribute('d'),
        t.getAttribute('stroke'),
        t.getAttribute('stroke-width'),
        g.querySelector('[data-wool-spun-fibre]').getAttribute('d'),
        g
          .querySelector('[data-wool-spun-fibre]')
          .getAttribute('data-wool-single-turns'),
      ];
    }),
    fringe: [...el.querySelectorAll('[data-wool-fringe] path')].map((t) => [
      t.getAttribute('d'),
      t.getAttribute('stroke'),
    ]),
  }));
}
async function tassel(p, press, tag, sign, physical) {
  const firstLength = sign > 0 ? 96 : 112,
    other = sign > 0 ? 112 : 96;
  const colours = tag === 'heart' ? ['lake', 'berry'] : ['berry', 'cream'];
  for (const [i, len] of [firstLength, other].entries()) {
    await press(p.locator(sel('colour', colours[i])));
    await draft(p, press, len, physical && i === 0);
    await wind(p, press, sign * 1.5, physical && i === 0);
    const core = await p.locator('[data-wool-fiber="0"]').getAttribute('d');
    assert.ok(core.length > 400);
    await pressId(p, press, 'keep');
    assert.equal(await num(p, root, 'count'), i + 1);
    const bob = p.locator('[data-wool-bobbin]').nth(i);
    assert.equal(await bob.getAttribute('data-wool-bobbin-colour'), colours[i]);
    near(Number(await bob.getAttribute('data-wool-bobbin-length')), len, 1.3);
    near(
      Number(await bob.getAttribute('data-wool-bobbin-turns')),
      sign * 1.5,
      0.04,
    );
  }
  assert.equal(await attr(p, root, 'phase'), 'ply');
  await wind(p, press, sign * 0.5, false);
  await pressId(p, press, 'keep');
  assert.equal(await attr(p, root, 'result'), 'wrong');
  const kink = await yarn(p.locator(root));
  await wind(p, press, -sign * 2, false);
  assert.equal(await attr(p, root, 'result'), 'balanced');
  const final = await yarn(p.locator(root));
  assert.notDeepEqual(kink.strands, final.strands);
  memory.get(p)[tag] = final;
  await pressId(p, press, 'keep');
}
export const spindle = {
  root,
  home: act('home'),
  replay: act('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-wool-phase="single"]').waitFor();
    memory.set(p, {});
    assert.equal(await attr(p, root, 'saved'), '');
    assert.equal(await p.locator('[data-wool-cue="pull"]').count(), 1);
  },
  async wrong(p, press) {
    await pressId(p, press, 'keep');
    assert.equal(await attr(p, root, 'result'), 'short');
    await draft(p, press, 96, true);
    await pressId(p, press, 'keep');
    assert.equal(await attr(p, root, 'result'), 'slip');
    const loose = await p.locator('[data-wool-fiber="1"]').getAttribute('d');
    await wind(p, press, 3, true);
    await pressId(p, press, 'keep');
    assert.equal(await attr(p, root, 'result'), 'curl');
    assert.notEqual(
      await p.locator('[data-wool-fiber="1"]').getAttribute('d'),
      loose,
    );
    await wind(p, press, -1.5, false);
    assert.equal(await attr(p, root, 'result'), 'spin');
    await pressId(p, press, 'undo');
    near(await num(p, single, 'length'), 64);
    near(await num(p, wheel, 'turns'), 0);
  },
  async first(p, press) {
    const alt =
        press === keyboardPress ||
        (await p.evaluate(() => navigator.maxTouchPoints > 0)),
      tag = alt ? 'heart' : 'star';
    await press(p.locator(sel('tassel', tag)));
    await tassel(p, press, tag, alt ? -1 : 1, true);
    assert.equal(await attr(p, root, 'saved'), tag);
  },
  async finish(p, press) {
    const first = await attr(p, root, 'saved'),
      second = first === 'star' ? 'heart' : 'star';
    await tassel(p, press, second, first === 'star' ? -1 : 1, false);
    assert.equal(await attr(p, root, 'saved'), first + ',' + second);
    const initial = await p.locator('[data-wool-art]').getAttribute('href');
    await pressId(p, press, 'show');
    await p.locator(root + '[data-wool-phase="fair"]').waitFor();
    assert.notEqual(
      await p.locator('[data-wool-art]').getAttribute('href'),
      initial,
    );
    for (const [i, tag] of [first, second].entries()) {
      const e = p.locator(sel('display', tag));
      assert.deepEqual(await yarn(e), memory.get(p)[tag]);
      assert.equal(await e.getAttribute('data-wool-anchor'), i ? '457' : '236');
    }
    await press(p.locator(sel('tassel', second)));
    await pressId(p, press, 'sway');
    assert.equal(
      await p
        .locator(sel('display', second) + ' [data-wool-lean]')
        .getAttribute('transform'),
      'rotate(16)',
    );
    assert.equal(
      await p
        .locator(sel('display', first) + ' [data-wool-lean]')
        .getAttribute('transform'),
      'rotate(0)',
    );
  },
};
