import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-brush-root]',
  field = '[data-brush-field]';
const action = (id) => '[data-brush-action="' + id + '"]',
  pose = (id) => '[data-brush-pony="' + id + '"]';
const val = (p, k) => p.locator(root).getAttribute('data-' + k),
  hit = (p, f, id) => f(p.locator(action(id)));
const earned = new WeakMap();
async function read(p, id = 'work') {
  return p.locator(pose(id)).evaluate((g) => ({
    kind: g.dataset.kind,
    locks: [...g.querySelectorAll('[data-brush-lock]')].map((e) => ({
      root: [+e.dataset.rootX, +e.dataset.rootY],
      tip: [+e.dataset.tipX, +e.dataset.tipY],
      d: e.querySelector('[data-brush-fibre]').getAttribute('d'),
      ink: e.querySelector('[data-brush-fibre]').getAttribute('stroke'),
      tangle: +e.dataset.tangle,
      lean: +e.dataset.lean,
    })),
    flower:
      g
        .querySelector('[data-brush-flower]')
        ?.getAttribute('data-brush-flower') ?? null,
    socket: g.querySelector('[data-brush-flower]')
      ? Array.from(['data-x', 'data-y'], (k) =>
          Number(g.querySelector('[data-brush-flower]').getAttribute(k)),
        )
      : null,
  }));
}
async function stroke(p, from, to, held, cancel = false) {
  const el = p.locator(field);
  await el.scrollIntoViewIfNeeded();
  const pts = await el.evaluate(
    (e, [a, b]) =>
      Array.from({ length: 7 }, (_, i) => {
        const pp = new window.DOMPoint(
          a[0] + ((b[0] - a[0]) * i) / 6,
          a[1] + ((b[1] - a[1]) * i) / 6,
        ).matrixTransform(e.getScreenCTM());
        return { x: pp.x, y: pp.y };
      }),
    [from, to],
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    cd = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, point) =>
    cd.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: point ? [point] : [],
    });
  try {
    if (cd) await finger('touchStart', pts[0]);
    else {
      await p.mouse.move(pts[0].x, pts[0].y);
      await p.mouse.down();
    }
    for (let i = 1; i < pts.length; i++) {
      if (cd) await finger('touchMove', pts[i]);
      else await p.mouse.move(pts[i].x, pts[i].y);
      if (i === 3 && held) {
        await el.evaluate(
          () =>
            new Promise((r) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(r),
              ),
            ),
        );
        await held();
      }
    }
    if (cd) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cd) await cd.detach();
  }
}
async function wrong(p, f) {
  const before = await read(p);
  if (f === keyboardPress) await hit(p, f, 'up');
  else {
    await hit(p, f, 'next');
    await hit(p, f, 'next');
    const [bx, by] = before.locks[2].tip;
    await stroke(p, [bx - 25, by - 55], [bx - 13, by - 31], async () => {
      const current = await p
        .locator('[data-brush-tool]')
        .evaluate((e) => [Number(e.dataset.x), Number(e.dataset.y)]);
      assert.ok(
        Math.hypot(current[0] - bx - 6, current[1] - by - 12) < 0.5,
        'The painted handle carries the bristles at their original offset',
      );
    });
    await hit(p, f, 'undo');
    assert.deepEqual(await read(p), before);
    const [x, y] = before.locks[0].tip;
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      await stroke(
        p,
        [x, y],
        [x - 30, y + 39],
        async () =>
          assert.notEqual((await read(p)).locks[0].d, before.locks[0].d),
        true,
      );
      assert.deepEqual(await read(p), before);
    }
    await stroke(p, [x, y], [x + 2, y - 22], async () =>
      assert.ok((await read(p)).locks[0].tangle > before.locks[0].tangle),
    );
  }
  assert.equal(await val(p, 'result'), 'ruffle');
  assert.deepEqual((await read(p)).locks[4], before.locks[4]);
  await hit(p, f, 'undo');
  assert.deepEqual(await read(p), before);
}
async function make(p, f, pony, direction, flower) {
  await hit(p, f, pony);
  const before = await read(p);
  for (let n = 0; n < 9 && (await val(p, 'phase')) === 'groom'; n++) {
    if (f === keyboardPress) {
      await hit(p, f, direction < 0 ? 'left' : 'right');
    } else {
      const raw = await read(p),
        i = Number(await val(p, 'selected')),
        [x, y] = raw.locks[i].tip;
      await stroke(p, [x, y], [x + direction * 39, y + 48], async () => {
        assert.deepEqual((await read(p)).locks[i].root, raw.locks[i].root);
        assert.ok((await read(p)).locks[i].tangle < raw.locks[i].tangle - 0.08);
      });
    }
  }
  assert.equal(await val(p, 'phase'), 'flower');
  const dry = await read(p);
  assert.ok(dry.locks.every((l) => l.tangle <= 0.24));
  assert.deepEqual(
    dry.locks.map((l) => l.root),
    before.locks.map((l) => l.root),
  );
  assert.ok(
    dry.locks.some((l, i) => Math.abs(l.lean - before.locks[i].lean) > 10),
  );
  if (f === keyboardPress) await hit(p, f, flower);
  else {
    const raw = dry.locks[4],
      to = [raw.root[0] + 2, raw.root[1] + 3],
      from = flower === 'daisy' ? [482, 303] : [544, 303];
    await stroke(p, from, [550, 242]);
    assert.equal((await read(p)).flower, null);
    await stroke(p, from, to);
  }
  const done = await read(p);
  assert.equal(done.flower, flower);
  assert.deepEqual(done.locks, dry.locks);
  const ours = earned.get(p) ?? {};
  ours[pony] = done;
  earned.set(p, ours);
  await hit(p, f, 'keep');
}
async function first(p, f) {
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang);
  await make(p, f, lang === 'en-GB' ? 'cocoa' : 'cream', -1, 'daisy');
}
async function finish(p, f) {
  const a = await val(p, 'order'),
    b = a === 'cream' ? 'cocoa' : 'cream';
  await make(p, f, b, 1, 'poppy');
  assert.equal(await val(p, 'phase'), 'ready');
  await hit(p, f, 'show');
  assert.equal(await val(p, 'phase'), 'show');
  for (const id of [a, b])
    assert.deepEqual(await read(p, id), earned.get(p)[id]);
  await hit(p, f, 'watch-' + a);
  await p.waitForFunction(
    (id) =>
      Number(
        document
          .querySelector('[data-brush-performer="' + id + '"]')
          .getAttribute('data-angle'),
      ) > 1,
    a,
  );
  assert.equal(
    Number(
      await p
        .locator('[data-brush-performer="' + b + '"]')
        .getAttribute('data-angle'),
    ),
    0,
  );
  assert.deepEqual(await read(p, a), earned.get(p)[a]);
}
export const brushes = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    assert.equal(await val(p, 'phase'), 'groom');
    assert.equal(await val(p, 'order'), '');
    await p.locator('[data-brush-cue="ends"]').waitFor();
  },
  wrong,
  first,
  finish,
};
