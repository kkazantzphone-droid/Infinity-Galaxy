import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-cube-root]',
  field = '[data-cube-field]',
  button = (id) => '[data-cube-action="' + id + '"]',
  board = (k) => '[data-cube-board="' + k + '"]',
  earned = new WeakMap();
const val = (p, id) => p.locator(root).getAttribute('data-' + id),
  tap = (p, f, id) => f(p.locator(button(id)));
const vectors = {
    east: [66, 30],
    west: [-66, -30],
    south: [-54, 37],
    north: [54, -37],
  },
  keys = {
    east: 'ArrowRight',
    west: 'ArrowLeft',
    south: 'ArrowDown',
    north: 'ArrowUp',
  };
const reduced = (p) =>
  p.evaluate(
    () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
  );
const near = (a, b, tol = 0.005) =>
  assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b);
const example = {
  boat: ['north', 'east', 'south', 'north', 'west', 'south', 'east'],
  leaf: ['east', 'south', 'west', 'east', 'north', 'west', 'south'],
};
async function ink(p, id = 'work') {
  return p.locator(board(id)).evaluate((g) =>
    [...g.querySelectorAll('[data-cube-stamp]')].map((n) => ({
      face: n.dataset.cubeStamp,
      cell: n.dataset.cell,
      corners: JSON.parse(n.dataset.corners),
      matrix: n.getAttribute('transform'),
      path: n.firstElementChild.getAttribute('d'),
      colour: n.firstElementChild.getAttribute('fill'),
    })),
  );
}
async function count(p, n) {
  await p.waitForFunction(
    ([s, n]) => +document.querySelector(s).dataset.count === n,
    [root, n],
  );
}
async function keyOrRoll(p, f, d) {
  const n = +(await val(p, 'count'));
  if (f === keyboardPress) await p.keyboard.press(keys[d]);
  else await tap(p, f, d);
  await count(p, n + 1);
}
async function grip(p, d, scale = 1, cancel = false) {
  const el = p.locator(field);
  await el.scrollIntoViewIfNeeded();
  const centre = (
      await p
        .locator(board('work') + ' [data-cube-puppet]')
        .getAttribute('data-centre')
    )
      .split(',')
      .map(Number),
    [u, v] = vectors[d];
  const pts = await el.evaluate(
    (e, [c, u, v, k]) =>
      Array.from({ length: 13 }, (_, i) => {
        const pp = new window.DOMPoint(
          323 + 66 * c[0] - 54 * c[1] + (u * k * i) / 12,
          226 + 30 * c[0] + 37 * c[1] - 70 * c[2] + (v * k * i) / 12,
        ).matrixTransform(e.getScreenCTM());
        return { x: pp.x, y: pp.y };
      }),
    [centre, u, v, scale],
  );
  const cd = (await p.evaluate(() => navigator.maxTouchPoints > 0))
    ? await p.context().newCDPSession(p)
    : null;
  const finger = (type, at) =>
    cd.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
  const before = await val(p, 'count');
  try {
    if (cd) await finger('touchStart', pts[0]);
    else {
      await p.mouse.move(pts[0].x, pts[0].y);
      await p.mouse.down();
    }
    for (let i = 1; i < pts.length; i++) {
      if (cd) await finger('touchMove', pts[i]);
      else await p.mouse.move(pts[i].x, pts[i].y);
      if (i === 6) {
        await el.evaluate(
          () =>
            new Promise((r) =>
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(r),
              ),
            ),
        );
        const t = +(await val(p, 'progress'));
        near(t, scale / 2, 0.016);
        const actual = (
          await el.locator('[data-cube-puppet]').getAttribute('data-centre')
        )
          .split(',')
          .map(Number);
        near(
          actual[2],
          0.5 * (Math.cos((t * Math.PI) / 2) + Math.sin((t * Math.PI) / 2)),
        );
        assert.equal(await val(p, 'count'), before);
      }
    }
    if (cd) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (cd) await cd.detach();
  }
  await count(p, Number(before) + (scale >= 0.55 && !cancel ? 1 : 0));
}
async function wrong(p, f) {
  await tap(p, f, 'keep');
  assert.equal(await val(p, 'order'), '');
  if (f !== keyboardPress) {
    if (await p.evaluate(() => navigator.maxTouchPoints > 0))
      await grip(p, 'east', 0.76, true);
    await grip(p, 'east', 0.34);
    await grip(p, 'north');
  } else await keyOrRoll(p, f, 'north');
  const first = await ink(p);
  assert.equal(first[0].face, 'moon');
  await tap(p, f, 'north');
  assert.deepEqual(await ink(p), first);
  assert.equal(await val(p, 'status'), 'edge');
  await keyOrRoll(p, f, 'east');
  await keyOrRoll(p, f, 'south');
  const wrongPage = await ink(p);
  assert.equal(await val(p, 'status'), 'wrong');
  assert.equal(wrongPage[2].face, 'star');
  assert.equal(wrongPage[2].cell, '1,0');
  await tap(p, f, 'peek');
  assert.equal(await val(p, 'lift'), 'true');
  await tap(p, f, 'keep');
  assert.equal(await val(p, 'order'), '');
  for (let i = 2; i >= 0; i--) {
    await tap(p, f, 'undo');
    await count(p, i);
    assert.deepEqual(await ink(p), wrongPage.slice(0, i));
  }
}
async function make(p, f, id, long) {
  await tap(p, f, id);
  const route = long ? example[id] : [id === 'boat' ? 'east' : 'south'];
  for (const [i, d] of route.entries()) {
    if (i === 0 && f !== keyboardPress) {
      if (long) await grip(p, d);
      else {
        const cell = id === 'boat' ? '1,0' : '0,1';
        await f(p.locator('[data-cube-cell="' + cell + '"]'));
        await count(p, 1);
      }
    } else await keyOrRoll(p, f, d);
  }
  assert.equal(await val(p, 'status'), 'match');
  const prints = await ink(p);
  assert.equal(prints.at(-1).face, id);
  for (const q of prints) {
    assert.ok(q.corners.every((c) => c[2] === 0));
    const [a, b, c, d] = q.matrix.match(/[-.\d]+/g).map(Number);
    assert.ok(a * d - b * c < 0);
    assert.ok(q.path.length > 25);
  }
  if (long) {
    assert.equal(prints[2].cell, prints.at(-1).cell);
    assert.equal(prints[2].face, 'star');
  }
  await tap(p, f, 'peek');
  const lifted = await p
    .locator('[data-cube-puppet]')
    .getAttribute('data-lift');
  assert.ok(+lifted > 1);
  assert.deepEqual(await ink(p), prints);
  const list = earned.get(p) ?? [];
  list.push({ id, prints });
  earned.set(p, list);
  await tap(p, f, 'keep');
}
async function first(p, f) {
  earned.set(p, []);
  const lang = await p.locator(root).evaluate((n) => n.closest('[lang]')?.lang);
  await make(p, f, lang === 'en-GB' ? 'leaf' : 'boat', lang !== 'el-GR');
}
async function finish(p, f) {
  const list = earned.get(p),
    other = list[0].id === 'boat' ? 'leaf' : 'boat';
  await make(p, f, other, list[0].prints.length === 1);
  await tap(p, f, 'album');
  assert.equal(await val(p, 'phase'), 'album');
  assert.equal(await val(p, 'order'), list.map((x) => x.id).join(','));
  for (const { id, prints } of list) {
    assert.deepEqual(await ink(p, id), prints);
    const stamp = p.locator('[data-cube-mount="' + id + '"] button'),
      box = await stamp.boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44);
    const receipts = p.locator(
      '[data-cube-receipts="' + id + '"] [data-cube-receipt]',
    );
    assert.deepEqual(
      await receipts.evaluateAll((nodes) =>
        nodes.map((n) => n.dataset.cubeReceipt),
      ),
      prints.map((s) => s.face),
    );
    if (f === keyboardPress) await tap(p, f, 'watch-' + id);
    else await f(stamp);
    if (await reduced(p)) {
      for (let i = 0; i < prints.length; i++) {
        assert.deepEqual(await ink(p, id), prints.slice(0, i));
        await tap(p, f, 'watch-' + id);
      }
    } else {
      await p.waitForFunction(
        ([s, n]) => Number(document.querySelector(s).dataset.count) < n,
        [board(id), prints.length],
      );
      await p.waitForFunction(
        ([s, n]) => Number(document.querySelector(s).dataset.count) === n,
        [board(id), prints.length],
      );
    }
    assert.deepEqual(await ink(p, id), prints);
  }
}
export const pictureCube = {
  root,
  home: button('home'),
  replay: button('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    await p.locator('[data-cube-cue]').waitFor();
    assert.equal(await val(p, 'order'), '');
    assert.equal(await val(p, 'count'), '0');
    assert.deepEqual(
      await p
        .locator('[data-cube-face]')
        .evaluateAll((nodes) => nodes.map((n) => n.dataset.cubeFace).sort()),
      ['boat', 'leaf', 'sun'],
    );
  },
  wrong,
  first,
  finish,
};
