import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
const root = '[data-lantern-cavern]';
const action = (p, n) => p.locator(`[data-cavern-action="${n}"]`);
const attr = (p, n) => p.locator(root).getAttribute('data-cavern-' + n);
const phase = (p, v) =>
  p.locator(`${root}[data-cavern-phase="${v}"]`).waitFor();
const touch = (p) => p.evaluate(() => globalThis.navigator.maxTouchPoints > 0);
const orders = { moth: [10, -55], fern: [5, 5] };
const centres = { moth: [411, 60], fern: [475, 279] };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const vector = (a, b) => {
  const d = dist(a, b);
  assert.ok(d > 0);
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
};
async function tabTo(b) {
  const p = b.page(),
    count = await p
      .locator('dialog[open] button, dialog[open] [tabindex]')
      .count();
  for (let i = 0; i < count + 4; i++) {
    if (await b.evaluate((el) => el === el.ownerDocument.activeElement)) return;
    await p.keyboard.press('Tab');
  }
  assert.fail('Tab could not reach ' + b);
}
async function keyboardPress(b) {
  await tabTo(b);
  await b.page().keyboard.press('Space');
}
async function plan(p, press) {
  if (press === keyboardPress)
    return { first: 'fern', second: 'moth', fern: 'aqua', moth: 'violet' };
  if (await touch(p))
    return { first: 'fern', second: 'moth', fern: 'violet', moth: 'amber' };
  return { first: 'moth', second: 'fern', moth: 'amber', fern: 'aqua' };
}

// Trace the actual painted light, using the physical silver surface normal.
export async function cavernOptics(p) {
  const data = await p.locator('[data-cavern-track]').evaluate((svg) => {
    const inv = svg.getScreenCTM().inverse();
    function line(el) {
      const matrix = inv.multiply(el.getScreenCTM());
      const point = (x, y) => {
        const q = svg.createSVGPoint();
        q.x = x.baseVal.value;
        q.y = y.baseVal.value;
        const t = q.matrixTransform(matrix);
        return [t.x, t.y];
      };
      return { a: point(el.x1, el.y1), b: point(el.x2, el.y2) };
    }
    return {
      mirrors: [...svg.querySelectorAll('[data-cavern-mirror]')]
        .map((g) => ({
          id: +g.dataset.cavernMirror,
          ...line(g.querySelector('[data-cavern-silver]')),
        }))
        .sort((a, b) => a.id - b.id),
      rays: [...svg.querySelectorAll('[data-cavern-ray]')]
        .map((el) => ({
          i: +el.dataset.cavernRay,
          end: el.dataset.cavernEnd,
          ...line(el),
          stroke: el.ownerDocument.defaultView.getComputedStyle(el).stroke,
        }))
        .sort((a, b) => a.i - b.i),
    };
  });
  assert.equal(data.mirrors.length, 2);
  assert.ok(data.rays.length >= 2);
  const first = data.rays[0];
  assert.ok(dist(first.a, [138, 102]) < 1.6);
  assert.equal(first.end, 'mirror0');
  assert.ok(
    dist(vector(first.a, first.b), [Math.SQRT1_2, Math.SQRT1_2]) < 0.018,
  );
  for (let i = 0; i < data.rays.length - 1; i++) {
    const ray = data.rays[i],
      next = data.rays[i + 1];
    assert.match(ray.end, /^mirror[01]$/);
    const mirror = data.mirrors[+ray.end.at(-1)],
      t = vector(mirror.a, mirror.b),
      incoming = vector(ray.a, ray.b),
      outgoing = vector(next.a, next.b);
    const hit = [ray.b[0] - mirror.a[0], ray.b[1] - mirror.a[1]],
      along = hit[0] * t[0] + hit[1] * t[1];
    assert.ok(
      Math.abs(hit[0] * t[1] - hit[1] * t[0]) < 1.8 &&
        along >= -1.8 &&
        along <= dist(mirror.a, mirror.b) + 1.8,
      'The light must hit the finite silver face.',
    );
    assert.ok(
      dist(ray.b, next.a) < 2,
      'Reflected segments should share their point of impact.',
    );
    const dot = incoming[0] * t[0] + incoming[1] * t[1];
    assert.ok(
      dist(outgoing, [
        2 * dot * t[0] - incoming[0],
        2 * dot * t[1] - incoming[1],
      ]) < 0.025,
      'The reflected ray must leave at the physical reflection angle.',
    );
  }
  const last = data.rays.at(-1);
  assert.equal(last.end, await attr(p, 'hit'));
  if (centres[last.end])
    assert.ok(
      dist(last.b, centres[last.end]) < 25,
      'The light must reach the pictured window.',
    );
  assert.ok(data.rays.every((r) => r.stroke !== 'none'));
  return data;
}
function angle(m) {
  let d = (Math.atan2(m.b[1] - m.a[1], m.b[0] - m.a[0]) * 180) / Math.PI;
  while (d > 90) d -= 180;
  while (d < -90) d += 180;
  return d;
}
async function dragMirror(p, m, to) {
  await p.locator('[data-cavern-scene]').scrollIntoViewIfNeeded();
  const a = m.a[0] > m.b[0] ? m.a : m.b,
    center = [(m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2],
    radius = dist(a, center),
    rad = Math.PI / 180;
  const points = Array.from({ length: 9 }, (_, i) => {
    const theta = rad * (angle(m) + ((to - angle(m)) * i) / 8);
    return [
      center[0] + radius * Math.cos(theta),
      center[1] + radius * Math.sin(theta),
    ];
  });
  const coords = await p.locator('[data-cavern-track]').evaluate(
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
  if (!(await touch(p))) {
    await p.mouse.move(coords[0].x, coords[0].y);
    await p.mouse.down();
    for (const pt of coords.slice(1)) await p.mouse.move(pt.x, pt.y);
    await p.mouse.up();
    return;
  }
  const client = await p.context().newCDPSession(p);
  try {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [coords[0]],
    });
    for (const pt of coords.slice(1)) {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [pt],
      });
      await wait(16);
    }
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
  } finally {
    await client.detach();
  }
}
export async function aimMirrors(p, press, angles) {
  for (const [index, to] of angles.entries()) {
    const mirror = (await cavernOptics(p)).mirrors[index],
      from = angle(mirror);
    if (Math.abs(from - to) < 0.5) continue;
    if (press === keyboardPress) {
      const scene = p.locator('[data-cavern-scene]');
      await tabTo(scene);
      if (Number(await attr(p, 'selected')) !== index)
        await p.keyboard.press(index === 0 ? 'ArrowUp' : 'ArrowDown');
      assert.equal(await attr(p, 'selected'), String(index));
      const n = Math.round(Math.abs(to - from) / (index === 0 ? 5 : 15));
      for (let i = 0; i < n; i++)
        await p.keyboard.press(to > from ? 'ArrowRight' : 'ArrowLeft');
    } else await dragMirror(p, mirror, to);
    const now = (await cavernOptics(p)).mirrors[index];
    assert.ok(
      Math.abs(angle(now) - to) < 0.6,
      'The physical silver mirror should reach ' + to + ' degrees.',
    );
  }
  return cavernOptics(p);
}
export async function cavernPanel(p, which) {
  return p.locator(`[data-cavern-panel="${which}"]`).evaluate((g) => {
    const drawings = (selector) => {
      const group = g.querySelector(selector);
      if (!group) return [];
      return [
        group,
        ...group.querySelectorAll(
          'path,line,polyline,polygon,ellipse,circle,rect',
        ),
      ]
        .filter((s) =>
          s.matches('path,line,polyline,polygon,ellipse,circle,rect'),
        )
        .map((s) => {
          const style = s.ownerDocument.defaultView.getComputedStyle(s);
          return {
            shape: s.tagName,
            geometry: [...s.attributes]
              .filter((a) =>
                [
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
                  'rx',
                  'ry',
                  'r',
                  'height',
                  'width',
                  'transform',
                ].includes(a.name),
              )
              .map((a) => [a.name, a.value]),
            fill: style.fill,
            stroke: style.stroke,
          };
        });
    };
    return {
      ink: g.dataset.cavernInk,
      picture: drawings('[data-cavern-picture]'),
      motif: drawings('[data-cavern-motif]'),
    };
  });
}
async function mount(p, press, id, ink, before) {
  await press(p.locator(`button[data-cavern-ink="${ink}"]`));
  assert.equal(await attr(p, 'glass'), ink);
  const rays = await aimMirrors(p, press, orders[id]);
  assert.equal(rays.rays.at(-1).end, id);
  await phase(p, 'aligned');
  assert.equal(await attr(p, 'count'), String(before));
  await press(action(p, 'shine'));
  await phase(p, before === 0 ? 'mounted' : 'ready');
  assert.equal(await attr(p, 'count'), String(before + 1));
  const panel = await cavernPanel(p, id);
  assert.equal(panel.ink, ink);
  assert.ok(panel.picture.length > 0 && panel.motif.length > 0);
  return panel;
}
export const cavern = {
  root,
  home: '[data-cavern-action="home"]',
  replay: '[data-cavern-action="replay"]',
  keyboardPress,
  async start(p) {
    await phase(p, 'aim');
    assert.equal(await attr(p, 'count'), '0');
    assert.equal((await cavernOptics(p)).rays.at(-1).end, 'rock');
    await p.locator('[data-cavern-art]').evaluate((img) => img.decode());
  },
  async wrong(p, press) {
    const before = await cavernOptics(p);
    await press(action(p, 'shine'));
    await phase(p, 'miss');
    assert.deepEqual((await cavernOptics(p)).rays, before.rays);
    assert.equal(await attr(p, 'count'), '0');
  },
  async first(p, press) {
    const s = await plan(p, press);
    await mount(p, press, s.first, s[s.first], 0);
  },
  async finish(p, press) {
    const s = await plan(p, press),
      first = await cavernPanel(p, s.first);
    await aimMirrors(p, press, [25, -25]);
    assert.equal(await attr(p, 'hit'), 'rock');
    await press(action(p, 'shine'));
    await phase(p, 'miss');
    assert.deepEqual(await cavernPanel(p, s.first), first);
    assert.equal(await attr(p, 'count'), '1');
    const second = await mount(p, press, s.second, s[s.second], 1);
    assert.deepEqual(await cavernPanel(p, s.first), first);
    assert.notDeepEqual(first.picture, second.picture);
    assert.notDeepEqual(first.motif, second.motif);
    const art = p.locator('[data-cavern-art]'),
      initial = await art.getAttribute('src');
    await press(action(p, 'gallery'));
    await phase(p, 'gallery');
    await art.evaluate((img) => img.decode());
    assert.notEqual(await art.getAttribute('src'), initial);
    assert.deepEqual(await cavernPanel(p, s.first), first);
    assert.deepEqual(await cavernPanel(p, s.second), second);
    await action(p, 'replay').waitFor();
  },
};
