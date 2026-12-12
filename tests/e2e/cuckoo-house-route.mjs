import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-cuckoo-house]',
  scene = '[data-cuckoo-scene]',
  action = (id) => 'button[data-cuckoo-action="' + id + '"]',
  part = (id) => 'button[data-cuckoo-part="' + id + '"]';
const proof = new WeakMap();
const near = (a, b, tol = 0.08) =>
  assert.ok(Math.abs(a - b) < tol, 'expected ' + a + ' near ' + b);
async function read(page, bird) {
  return page.locator('[data-cuckoo-display="' + bird + '"]').evaluate((el) => {
    const local = (e) => el.getScreenCTM().inverse().multiply(e.getScreenCTM());
    const point = (e) => {
      const m = local(e);
      return { x: m.e, y: m.f };
    };
    const pieces = Object.fromEntries(
      ['roof', 'fork', 'perch'].map((id) => {
        const p = el.querySelector('[data-cuckoo-piece="' + id + '"]');
        return [
          id,
          {
            at: point(p),
            grip: point(p.querySelector('[data-cuckoo-grip]')),
            outline: p.querySelector('[data-cuckoo-outline]').getAttribute('d'),
          },
        ];
      }),
    );
    const c = el.querySelector('[data-cuckoo-contact] line'),
      atlas = el.querySelector('[data-cuckoo-bird-art]');
    return {
      pieces,
      side: el.getAttribute('data-cuckoo-side'),
      foot: point(el.querySelector('[data-cuckoo-foot]')),
      atlas: atlas.getAttribute('viewBox'),
      glow: [...el.querySelectorAll('[data-cuckoo-window]')]
        .filter((n) => n.getAttribute('data-cuckoo-lit') === 'true')
        .map((n) => n.getAttribute('data-cuckoo-window')),
      edge: c
        ? {
            x1: +c.getAttribute('x1'),
            x2: +c.getAttribute('x2'),
            y1: +c.getAttribute('y1'),
            y2: +c.getAttribute('y2'),
          }
        : null,
    };
  });
}
async function drag(page, bird, id, target, inspect) {
  const r = await read(page, bird),
    { at, grip } = r.pieces[id],
    delta = id === 'fork' ? -target - at.y : target - at.x;
  const svg = page.locator(scene);
  await svg.scrollIntoViewIfNeeded();
  const points = await svg.evaluate(
    (el, { grip, delta, id }) =>
      Array.from({ length: 7 }, (_, i) => {
        const p = new window.DOMPoint(
          grip.x + (id === 'fork' ? 0 : (delta * i) / 6),
          grip.y + (id === 'fork' ? (delta * i) / 6 : 0),
        ).matrixTransform(el.getScreenCTM());
        return { x: p.x, y: p.y };
      }),
    { grip, delta, id },
  );
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0),
    session = touch ? await page.context().newCDPSession(page) : null;
  const send = (type, p) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: p ? [{ ...p, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (touch) await send('touchStart', points[0]);
    else {
      await page.mouse.move(points[0].x, points[0].y);
      await page.mouse.down();
    }
    for (let i = 1; i < points.length; i++) {
      if (touch) await send('touchMove', points[i]);
      else await page.mouse.move(points[i].x, points[i].y);
      if (inspect && i === 5) {
        await svg.evaluate(
          () =>
            new Promise((resolve) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(resolve),
              ),
            ),
        );
        await inspect(await read(page, bird));
      }
    }
    if (touch) await send('touchEnd', null);
    else await page.mouse.up();
  } finally {
    await session?.detach();
  }
}
async function keys(page, press, id, direction, n) {
  await press(page.locator(part(id)));
  for (let i = 0; i < n; i++)
    await press(page.locator(action(direction === 1 ? 'plus' : 'minus')));
}
async function choices(page, press) {
  if (press === keyboardPress) return ['blue', 'sun', 'moon'];
  const lang = await page
    .locator(root)
    .evaluate((n) => n.closest('[lang]').lang);
  if (await page.evaluate(() => navigator.maxTouchPoints > 0))
    return lang === 'el-GR' ? ['blue', 'moon', 'moon'] : ['gold', 'sun', 'sun'];
  return lang === 'en-GB' ? ['gold', 'moon', 'sun'] : ['gold', 'sun', 'moon'];
}
async function install(page, press, bird, side) {
  const shallow =
      (bird === 'gold' && side === 'sun') ||
      (bird === 'blue' && side === 'moon'),
    direction = side === 'sun' ? -1 : 1;
  if (press === keyboardPress) {
    await keys(page, press, 'roof', shallow ? 1 : -1, 6);
    await keys(page, press, 'fork', 1, 5);
    await keys(page, press, 'perch', direction, 11);
  } else {
    const roof = shallow ? 55 : -57,
      lift = shallow ? 25 : 46;
    await drag(page, bird, 'roof', roof, (r) =>
      assert.ok(Math.abs(r.pieces.roof.at.x) > 20),
    );
    await drag(page, bird, 'fork', lift, (r) =>
      assert.ok(r.pieces.fork.at.y < -10),
    );
    await drag(page, bird, 'perch', direction * 98, (r) =>
      assert.ok(Math.abs(r.pieces.perch.at.x) > 40),
    );
  }
  const chosen = await read(page, bird);
  assert.equal(chosen.side, side);
  assert.deepEqual(chosen.glow, [side]);
  near(chosen.foot.x, 350 + chosen.pieces.perch.at.x);
  near(chosen.foot.y, 309);
  assert.ok(-chosen.pieces.fork.at.y >= (shallow ? 22 : 42));
  proof.get(page)[bird] = chosen;
  await press(page.locator(action('sing')));
}
export const cuckoo = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page
      .locator(root + '[data-cuckoo-order=""][data-cuckoo-phase="work"]')
      .waitFor();
    assert.equal(await page.locator('[data-cuckoo-cue]').count(), 1);
    proof.set(page, {});
  },
  async wrong(page, press) {
    await press(page.locator(action('sing')));
    assert.equal(
      await page.locator(root).getAttribute('data-cuckoo-result'),
      'early',
    );
    if (press === keyboardPress) {
      await keys(page, press, 'fork', 1, 2);
      await keys(page, press, 'perch', 1, 3);
    } else {
      await drag(page, 'gold', 'fork', 45, (r) => {
        near(r.pieces.fork.at.y, 0);
        assert.ok(r.edge);
        near(r.edge.y1, 132);
      });
      await drag(page, 'gold', 'perch', 85, (r) => {
        near(r.pieces.perch.at.x, 16);
        assert.ok(r.edge);
        near(r.edge.x1, 378);
      });
    }
    const blocked = await read(page, 'gold');
    near(blocked.pieces.perch.at.x, 16);
    assert.deepEqual(blocked.edge, { x1: 378, x2: 378, y1: 218, y2: 260 });
    assert.equal(
      await page.locator(root).getAttribute('data-cuckoo-order'),
      '',
    );
    assert.equal(await page.locator('[data-cuckoo-contact] line').count(), 3);
  },
  async first(page, press) {
    const [bird, side] = await choices(page, press);
    await press(page.locator('button[data-cuckoo-select-bird="' + bird + '"]'));
    await install(page, press, bird, side);
    assert.equal(
      await page.locator(root).getAttribute('data-cuckoo-order'),
      bird,
    );
  },
  async finish(page, press) {
    const [first, , side] = await choices(page, press),
      second = first === 'gold' ? 'blue' : 'gold';
    await install(page, press, second, side);
    await page.locator(root + '[data-cuckoo-phase="ready"]').waitFor();
    const stage = await page.locator('[data-cuckoo-art]').getAttribute('src');
    await press(page.locator(action('show')));
    await page.locator(root + '[data-cuckoo-phase="house"]').waitFor();
    assert.ok(
      stage !== (await page.locator('[data-cuckoo-art]').getAttribute('src')),
    );
    assert.equal(
      await page.locator(root).getAttribute('data-cuckoo-order'),
      [first, second].join(','),
    );
    assert.equal(
      await page.locator(action('sound')).getAttribute('aria-pressed'),
      'false',
    );
    for (const bird of [first, second]) {
      const mounted = await read(page, bird),
        chosen = proof.get(page)[bird];
      assert.equal(mounted.atlas, chosen.atlas);
      assert.deepEqual(mounted.glow, chosen.glow);
      near(mounted.foot.x, chosen.foot.x);
      near(mounted.foot.y, chosen.foot.y);
      for (const id of ['roof', 'fork', 'perch']) {
        assert.equal(mounted.pieces[id].outline, chosen.pieces[id].outline);
        near(mounted.pieces[id].at.x, chosen.pieces[id].at.x);
        near(mounted.pieces[id].at.y, chosen.pieces[id].at.y);
      }
      await press(page.locator('button[data-cuckoo-encore="' + bird + '"]'));
      // Measure the start of the visible phrase against the beak in the original 320px atlas cell.
      const gap = await page
        .locator('[data-cuckoo-display="' + bird + '"]')
        .evaluate((display, id) => {
          const art = display.querySelector('[data-cuckoo-bird-art]'),
            notes = display.querySelector('[data-cuckoo-song]');
          const position = art
            .getScreenCTM()
            .inverse()
            .multiply(notes.getScreenCTM());
          const beakX = (id === 'gold' ? 0 : 320) + 306,
            beakY = id === 'gold' ? 104 : 109;
          return Math.hypot(position.e * 3.2 - beakX, position.f * 3.2 - beakY);
        }, bird);
      assert.ok(gap < 3.1, 'The visible notes must start at the carved beak');
      assert.equal(
        await page
          .locator('[data-cuckoo-song]')
          .getAttribute('data-cuckoo-song'),
        bird,
      );
    }
  },
};
