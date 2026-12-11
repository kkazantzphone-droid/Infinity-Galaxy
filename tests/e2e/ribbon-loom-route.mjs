import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';

const root = '[data-ribbon-loom]';
const action = (p, key) => p.locator(`[data-loom-action="${key}"]`);
const attr = (p, key) => p.locator(root).getAttribute('data-loom-' + key);
const phase = (p, value) =>
  p.locator(`${root}[data-loom-phase="${value}"]`).waitFor();
const patches = { left: 175, right: 505 };
const opposite = (side) => (side === 'left' ? 'right' : 'left');
const touched = (p) =>
  p.evaluate(() => globalThis.navigator.maxTouchPoints > 0);

async function tabTo(c) {
  const p = c.page(),
    limit = await c.evaluate(
      (e) =>
        e.ownerDocument.querySelectorAll('button,select,input,[tabindex]')
          .length + 4,
    );
  for (let i = 0; i < limit; i++) {
    if (await c.evaluate((e) => e.ownerDocument.activeElement === e)) return;
    await p.keyboard.press('Tab');
  }
  assert.fail('Tab could not reach ' + c);
}
async function keyboardPress(c) {
  await tabTo(c);
  await c.page().keyboard.press('Space');
}
async function design(p, press) {
  const moon = press === keyboardPress || (await touched(p));
  return {
    pedals: moon
      ? ['moon', 'sun', 'moon', 'sun']
      : ['sun', 'moon', 'sun', 'moon'],
    ribbons: moon
      ? ['sun', 'leaf', 'sun', 'chevron']
      : ['leaf', 'chevron', 'sun', 'leaf'],
  };
}
async function shuttle(p) {
  return p.locator('[data-loom-shuttle]').evaluate((el) => {
    const m = el
      .closest('[data-loom-track]')
      .getScreenCTM()
      .inverse()
      .multiply(el.getScreenCTM());
    return { x: m.e, y: m.f };
  });
}
async function weft(p) {
  return p.locator('[data-loom-live-weft]').evaluate((el) => {
    const b = el.getBBox(),
      m = el
        .closest('[data-loom-track]')
        .getScreenCTM()
        .inverse()
        .multiply(el.getScreenCTM());
    const pts = [
      [b.x, b.y],
      [b.x + b.width, b.y + b.height],
    ].map(([x, y]) =>
      new el.ownerDocument.defaultView.DOMPoint(x, y).matrixTransform(m),
    );
    return {
      d: el.getAttribute('d'),
      ink: el.ownerDocument.defaultView.getComputedStyle(el).fill,
      left: Math.min(...pts.map((v) => v.x)),
      right: Math.max(...pts.map((v) => v.x)),
      height: Math.abs(pts[1].y - pts[0].y),
    };
  });
}
// SVG paint order determines which thread actually hides part of the shuttle.
async function inspectShed(p) {
  const groups = await p.locator('[data-loom-warp]').evaluateAll((nodes) =>
    nodes.map((el) => {
      const board = el.closest('[data-ribbon-loom]'),
        ship = board.querySelector('[data-loom-shuttle]'),
        live = board.querySelector('[data-loom-live-weft]');
      const path = el.querySelector('[data-loom-strand]');
      return {
        id: Number(el.dataset.loomWarp),
        layer: el.dataset.loomLayer,
        points: path.getAttribute('d'),
        height: path.getBBox().height,
        top: path.getBBox().y,
        middleX: path.getPointAtLength(path.getTotalLength() / 2).x,
        aheadOfShuttle: !!(ship.compareDocumentPosition(el) & 4),
        aheadOfWeft: live ? !!(live.compareDocumentPosition(el) & 4) : null,
      };
    }),
  );
  assert.deepEqual(
    groups.map((v) => v.id).sort((a, b) => a - b),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  );
  const front = groups
    .filter((v) => v.layer === 'front')
    .map((v) => v.id)
    .sort((a, b) => a - b);
  assert.equal(front.length, 5);
  assert.ok(front.every((n, i) => n === front[0] + 2 * i));
  for (const g of groups) {
    assert.ok(g.points && g.height > 10);
    assert.ok(
      g.top < 192 &&
        g.top + g.height > 192 &&
        Math.abs(g.middleX - (218 + 26 * g.id)) < 7,
      'Each warp strand must cross the actual shuttle lane.',
    );
    assert.equal(g.layer === 'front', g.aheadOfShuttle);
    if (g.aheadOfWeft !== null)
      assert.equal(g.aheadOfWeft, g.layer === 'front');
  }
  return front;
}
export async function ribbonRows(p) {
  return p.locator('[data-loom-flag] [data-loom-row]').evaluateAll((rows) =>
    rows
      .map((row) => {
        const strip = row.querySelector('[data-loom-strip]'),
          design = row.querySelector('[data-loom-motif]'),
          over = [...row.querySelectorAll('[data-loom-over]')];
        const bbox = strip.getBBox();
        const ink = [
          design,
          ...design.querySelectorAll(
            'path,polygon,polyline,rect,circle,ellipse',
          ),
        ]
          .filter((v) => v.matches('path,polygon,polyline,rect,circle,ellipse'))
          .map((v) => ({
            type: v.tagName,
            geometry: [...v.attributes]
              .filter((a) =>
                [
                  'd',
                  'x',
                  'y',
                  'width',
                  'height',
                  'points',
                  'cx',
                  'cy',
                  'rx',
                  'ry',
                  'r',
                  'transform',
                ].includes(a.name),
              )
              .map((a) => [a.name, a.value]),
            fill: v.ownerDocument.defaultView.getComputedStyle(v).fill,
            stroke: v.ownerDocument.defaultView.getComputedStyle(v).stroke,
          }));
        return {
          id: +row.dataset.loomRow,
          pattern: row.dataset.loomPattern,
          pedal: row.dataset.loomPedal,
          motif: design.dataset.loomMotif,
          ink,
          strip: strip.getAttribute('d') ?? strip.getAttribute('points'),
          colour: strip.ownerDocument.defaultView.getComputedStyle(strip).fill,
          width: bbox.width,
          height: bbox.height,
          over: over.map((v) => +v.dataset.loomOver).sort((a, b) => a - b),
          paintedOver: over.every((v) => {
            const b = v.querySelector('path').getBBox(),
              i = Number(v.dataset.loomOver);
            return (
              !!(strip.compareDocumentPosition(v) & 4) &&
              Math.abs(b.x + b.width / 2 - (13 + 26 * i)) < 3 &&
              b.height > 18 &&
              b.y < 3
            );
          }),
        };
      })
      .sort((a, b) => a.id - b.id),
  );
}
async function clients(p, from, to) {
  await p.locator('[data-loom-scene]').scrollIntoViewIfNeeded();
  return p.locator('[data-loom-track]').evaluate(
    (svg, coords) =>
      coords.map((x) => {
        const point = svg.createSVGPoint();
        point.x = x;
        point.y = 192;
        const q = point.matrixTransform(svg.getScreenCTM());
        return { x: q.x, y: q.y };
      }),
    [from, to],
  );
}
async function observeMiddle(p, from, to) {
  // Sample both painted objects in one frame; touch moves can be coalesced.
  const { pos, span } = await p.locator('[data-loom-track]').evaluate((svg) => {
    const ship = svg.querySelector('[data-loom-shuttle]'),
      ribbon = svg.querySelector('[data-loom-live-weft]'),
      frame = svg.getScreenCTM().inverse();
    const s = frame.multiply(ship.getScreenCTM()),
      m = frame.multiply(ribbon.getScreenCTM()),
      box = ribbon.getBBox();
    const a = svg.createSVGPoint(),
      b = svg.createSVGPoint();
    a.x = box.x;
    b.x = box.x + box.width;
    return {
      pos: { x: s.e, y: s.f },
      span: { left: a.matrixTransform(m).x, right: b.matrixTransform(m).x },
    };
  });
  const travel = (pos.x - from) / (to - from);
  assert.ok(
    travel > 0.19 && travel < 0.8,
    'The shuttle should be partway across while the hand is still moving.',
  );
  assert.ok(
    span.right - span.left > 22,
    'The shuttle should have drawn some visible weft.',
  );
  assert.ok(
    Math.abs((to > from ? span.right : span.left) - pos.x) < 2,
    'The moving ribbon end must follow the actual shuttle.',
  );
  await inspectShed(p);
  return { pos, span };
}
async function draw(p, press, side) {
  const from = patches[side],
    to = patches[opposite(side)],
    scene = p.locator('[data-loom-scene]');
  if (press === keyboardPress) {
    await tabTo(scene);
    const key = side === 'left' ? 'ArrowRight' : 'ArrowLeft';
    await p.keyboard.press(key);
    await p.keyboard.press(key);
    await observeMiddle(p, from, to);
    for (let i = 0; i < 3; i++) await p.keyboard.press(key);
    return;
  }
  const [a, b] = await clients(p, from, to),
    mid = { x: (a.x + b.x) / 2, y: a.y };
  if (!(await touched(p))) {
    await p.mouse.move(a.x, a.y);
    await p.mouse.down();
    await p.mouse.move(mid.x, mid.y, { steps: 5 });
    await observeMiddle(p, from, to);
    await p.mouse.move(b.x, b.y, { steps: 5 });
    await p.mouse.up();
    return;
  }
  const c = await p.context().newCDPSession(p);
  try {
    await c.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [a],
    });
    for (let i = 1; i <= 8; i++) {
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: a.x + ((b.x - a.x) * i) / 8, y: a.y }],
      });
      await wait(15);
      if (i === 4) await observeMiddle(p, from, to);
    }
    await c.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
  } finally {
    await c.detach();
  }
}
async function select(p, press, pedal, ribbon) {
  await press(p.locator(`button[data-loom-yarn="${ribbon}"]`));
  await press(p.locator(`button[data-loom-pedal="${pedal}"]`));
  await phase(p, 'open');
  assert.equal(await attr(p, 'lift'), pedal);
}
export async function weaveRow(p, press, n, manual = true) {
  const style = await design(p, press),
    pedal = style.pedals[n],
    ribbon = style.ribbons[n];
  const before = await ribbonRows(p),
    side = await attr(p, 'side');
  assert.equal(before.length, n);
  await select(p, press, pedal, ribbon);
  if (manual) await draw(p, press, side);
  else await press(action(p, 'pass'));
  await phase(p, 'crossed');
  const front = await inspectShed(p),
    span = await weft(p);
  assert.ok(span.right - span.left > 160);
  assert.ok(Math.abs((await shuttle(p)).x - patches[opposite(side)]) < 2);
  await press(action(p, 'beat'));
  await phase(p, n === 3 ? 'ready' : 'pedal');
  if (press === keyboardPress && n < 3)
    assert.ok(await p.locator('button[data-loom-pedal]:focus').count());
  assert.equal(await attr(p, 'count'), String(n + 1));
  assert.equal(await attr(p, 'side'), opposite(side));
  const rows = await ribbonRows(p);
  assert.deepEqual(rows.slice(0, n), before);
  const row = rows[n];
  assert.equal(row.id, n);
  assert.equal(row.pattern, ribbon);
  assert.equal(row.motif, ribbon);
  assert.equal(row.pedal, pedal);
  assert.equal(row.colour, span.ink);
  assert.ok(
    row.width > 240 && row.height > 8 && row.ink.length > 0 && row.paintedOver,
  );
  assert.deepEqual(
    row.over,
    front,
    'The packed ribbon must alternate over and under the selected warps.',
  );
  if (n > 0) assert.notDeepEqual(row.over, rows[n - 1].over);
  return { row, span, front, side };
}
export const loom = {
  root,
  home: '[data-loom-action="home"]',
  replay: '[data-loom-action="replay"]',
  keyboardPress,
  async start(p) {
    await phase(p, 'pedal');
    assert.equal(await attr(p, 'count'), '0');
    assert.equal(await attr(p, 'lift'), 'none');
    assert.deepEqual(await ribbonRows(p), []);
    await p.locator('[data-loom-art]').evaluate((img) => img.decode());
  },
  async wrong(p, press) {
    const first = await weaveRow(p, press, 0),
      saved = await ribbonRows(p),
      side = await attr(p, 'side');
    const { pedals, ribbons } = await design(p, press);
    await select(p, press, pedals[0], ribbons[1]);
    await press(action(p, 'pass'));
    await phase(p, 'loose');
    const sag = await weft(p);
    assert.ok(
      sag.height > first.span.height + 3,
      'The repeated shed must produce a visibly sagging row.',
    );
    assert.deepEqual(await ribbonRows(p), saved);
    assert.equal(await attr(p, 'count'), '1');
    await press(action(p, 'unpick'));
    await phase(p, 'pedal');
    if (press === keyboardPress)
      assert.ok(await p.locator('button[data-loom-pedal]:focus').count());
    assert.equal(await attr(p, 'side'), side);
    assert.ok(Math.abs((await shuttle(p)).x - patches[side]) < 2);
    assert.deepEqual(await ribbonRows(p), saved);
  },
  async first(p, press) {
    const n = Number(await attr(p, 'count'));
    assert.ok(n === 0 || n === 1);
    await weaveRow(p, press, n);
  },
  async finish(p, press) {
    for (let n = Number(await attr(p, 'count')); n < 4; n++)
      await weaveRow(p, press, n, n < 2);
    await phase(p, 'ready');
    const rows = await ribbonRows(p),
      style = await design(p, press);
    assert.deepEqual(
      rows.map((v) => v.pattern),
      style.ribbons,
    );
    assert.deepEqual(
      rows.map((v) => v.pedal),
      style.pedals,
    );
    assert.equal(new Set(rows.map((v) => JSON.stringify(v.ink))).size, 3);
    assert.equal(new Set(rows.map((v) => v.colour)).size, 3);
    const art = p.locator('[data-loom-art]'),
      before = await art.getAttribute('src');
    await press(action(p, 'raise'));
    await phase(p, 'festival');
    await art.evaluate((img) => img.decode());
    assert.notEqual(await art.getAttribute('src'), before);
    assert.deepEqual(
      await ribbonRows(p),
      rows,
      'The festival must mount the fabric that the child actually wove.',
    );
    await action(p, 'replay').waitFor();
  },
};
