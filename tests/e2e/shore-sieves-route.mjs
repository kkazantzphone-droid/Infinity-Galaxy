import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-shore-sieves]';
const act = (name) => '[data-sieve-action="' + name + '"]';
const source = (p, value) => p.locator('[data-sieve-beach="' + value + '"]');
const attr = (p, name) => p.locator(root).getAttribute('data-sieve-' + name);
const plans = new WeakMap();
export const pieces = (p) =>
  p.locator('[data-sieve-piece]').evaluateAll((nodes) =>
    nodes
      .map((g) => ({
        id: Number(g.dataset.sievePiece),
        kind: g.dataset.kind,
        level: Number(g.dataset.level),
        size: Number(g.dataset.size),
        x: g.transform.baseVal.consolidate().matrix.e,
      }))
      .sort((a, b) => a.id - b.id),
  );
const signature = (a) => a.map(({ id, kind, size }) => [id, kind, size]);

export async function slideSieve(
  p,
  dx,
  dy,
  { held, sample, cancel = false } = {},
) {
  const field = p.locator('[data-sieve-field]');
  await field.scrollIntoViewIfNeeded();
  const route = await field.evaluate(
    (svg, [dx, dy, steps]) => {
      const handle = svg.querySelector('[data-sieve-handle="top"]');
      const origin = new window.DOMPoint().matrixTransform(
        svg.getScreenCTM().inverse().multiply(handle.getScreenCTM()),
      );
      return Array.from({ length: steps + 1 }, (_, i) => {
        const xy = new window.DOMPoint(
          origin.x + (dx * i) / steps,
          origin.y + (dy * i) / steps,
        ).matrixTransform(svg.getScreenCTM());
        return { x: xy.x, y: xy.y };
      });
    },
    [dx, dy, sample ? Math.max(1, Math.ceil(Math.abs(dx) / 3)) : 10],
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0);
  const session = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, xy) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: xy ? [xy] : [],
    });
  try {
    if (touch) await finger('touchStart', route[0]);
    else {
      await p.mouse.move(route[0].x, route[0].y);
      await p.mouse.down();
    }
    for (const xy of route.slice(1)) {
      if (touch) await finger('touchMove', xy);
      else await p.mouse.move(xy.x, xy.y);
      if (sample) await sample();
    }
    if (held) await held();
    if (touch) await finger(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (session) await session.detach();
  }
}
async function shake(p, press, sign) {
  if (press === keyboardPress)
    await press(p.locator(act(sign < 0 ? 'left' : 'right')));
  else
    await slideSieve(
      p,
      sign * 34 - Number(await attr(p, 'offset')) + sign * 3,
      0,
    );
  assert.equal(Number(await attr(p, 'offset')), sign * 34);
}
async function swap(p, press) {
  const before = await attr(p, 'top');
  if (press === keyboardPress) await press(p.locator(act('swap')));
  else await slideSieve(p, 0, 96);
  assert.notEqual(await attr(p, 'top'), before);
}
async function select(p, press, beach) {
  await press(source(p, beach));
  await p
    .locator(
      root + '[data-sieve-phase="sift"][data-sieve-source="' + beach + '"]',
    )
    .waitFor();
}
async function collect(p, press) {
  for (const sign of [-1, 1, -1]) await shake(p, press, sign);
  assert.equal(await attr(p, 'result'), 'ready');
  const batch = await pieces(p);
  assert.equal(batch.length, 9);
  assert.deepEqual(
    batch.map((x) => x.level),
    batch.map((x) => ({ shell: 0, glass: 1, sand: 2 })[x.kind]),
  );
  return batch;
}
export const sieves = {
  root,
  home: act('home'),
  replay: act('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-sieve-phase="choose"]').waitFor();
    const code = p.locator('[data-flight-code]');
    const map =
      (await code.count()) &&
      (await code.first().textContent()) !== 'IG1-H-0-D';
    plans.set(p, map ? ['coral', 'pearl'] : ['pearl', 'coral']);
  },
  async wrong(p, press) {
    await select(p, press, plans.get(p)[0]);
    const scoop = await pieces(p),
      original = signature(scoop);
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      await slideSieve(p, 29, 0, {
        held: async () => assert.ok(Number(await attr(p, 'offset')) > 20),
        cancel: true,
      });
      assert.equal(Number(await attr(p, 'offset')), 0);
      assert.deepEqual(await pieces(p), scoop);
    }
    await swap(p, press);
    assert.equal(await attr(p, 'top'), 'fine');
    for (const sign of [-1, 1, -1]) await shake(p, press, sign);
    const mixed = await pieces(p);
    assert.ok(
      mixed.some((v) => v.level === 0 && v.kind === 'shell') &&
        mixed.some((v) => v.level === 0 && v.kind === 'glass'),
    );
    await press(p.locator(act('keep')));
    assert.equal(await attr(p, 'result'), 'mixed');
    assert.deepEqual(signature(mixed), original);
    await press(p.locator(act('undo')));
    assert.deepEqual(signature(await pieces(p)), original);
    await swap(p, press);
    assert.equal(await attr(p, 'top'), 'coarse');
  },
  async first(p, press) {
    if ((await attr(p, 'phase')) === 'choose')
      await select(p, press, plans.get(p)[0]);
    await collect(p, press);
    await press(p.locator(act('keep')));
    await p.locator(root + '[data-sieve-phase="choose"]').waitFor();
  },
  async finish(p, press) {
    await press(p.locator(act('undo')));
    assert.equal(await attr(p, 'source'), plans.get(p)[0]);
    const first = await collect(p, press);
    await press(p.locator(act('keep')));
    await select(p, press, plans.get(p)[1]);
    const second = await collect(p, press);
    await press(p.locator(act('keep')));
    await p.locator(root + '[data-sieve-phase="castle"]').waitFor();
    assert.equal(await p.locator('[data-sieve-turret]').count(), 2);
    for (const [i, batch] of [first, second].entries()) {
      const tower = p.locator('[data-sieve-turret="' + i + '"]');
      assert.equal(await tower.getAttribute('data-source'), plans.get(p)[i]);
      const jewels = await tower
        .locator('[data-sieve-jewel]')
        .evaluateAll((nodes) =>
          nodes.map((g) => ({
            id: Number(g.dataset.sieveJewel),
            kind: g.dataset.kind,
            size: Number(g.dataset.size),
            x: Number(g.dataset.sieveX),
          })),
        );
      assert.deepEqual(signature(jewels), signature(batch));
      assert.ok(jewels.every((j, n) => Math.abs(j.x - batch[n].x) < 0.001));
    }
  },
};
