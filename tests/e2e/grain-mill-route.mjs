import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-mill-root]',
  field = '[data-mill-field]',
  action = (k) => '[data-mill-action="' + k + '"]',
  source = (k) => '[data-mill-source="' + k + '"]',
  sample = (k) => '[data-mill-sample="' + k + '"]';
const attr = (p, name) => p.locator(root).getAttribute('data-' + name),
  btn = (p, f, k) => f(p.locator(action(k)));
async function paint(p, k) {
  return p.locator(sample(k) + ' [data-mill-grain]').evaluateAll((els) =>
    els.map((e) => {
      const shape = e.querySelector('polygon');
      return {
        id: e.dataset.millGrain,
        size: Number(e.dataset.size),
        colour: shape.getAttribute('fill'),
        points: shape.getAttribute('points'),
        position: e.getAttribute('transform'),
      };
    }),
  );
}
async function physical(p, points, inside) {
  const svg = p.locator(field);
  await svg.scrollIntoViewIfNeeded();
  const pts = await svg.evaluate(
    (e, vs) =>
      vs.map((v) => {
        const a = new window.DOMPoint(v.x, v.y).matrixTransform(
          e.getScreenCTM(),
        );
        return { x: a.x, y: a.y };
      }),
    points,
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0),
    cdp = touch ? await p.context().newCDPSession(p) : null;
  const finger = (type, x) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x ? [{ ...x, radiusX: 2, radiusY: 2 }] : [],
    });
  try {
    if (cdp) await finger('touchStart', pts[0]);
    else {
      await p.mouse.move(pts[0].x, pts[0].y);
      await p.mouse.down();
    }
    for (const pt of pts.slice(1)) {
      if (cdp) await finger('touchMove', pt);
      else await p.mouse.move(pt.x, pt.y);
    }
    if (inside) await inside();
    if (cdp) await finger('touchEnd');
    else await p.mouse.up();
  } finally {
    if (cdp) await cdp.detach();
  }
}
async function helperPass(p, f) {
  for (let i = 0; i < 4 && (await attr(p, 'mode')) === 'mill'; i++) {
    await btn(p, f, 'turn');
    await p.waitForFunction(
      () =>
        document.querySelector('[data-mill-root]').dataset.millHelper ===
        'idle',
    );
  }
  assert.equal(await attr(p, 'mode'), 'output');
}
async function firstPass(p, f) {
  if (f === keyboardPress) {
    await helperPass(p, f);
    return;
  }
  const a = Number(await attr(p, 'angle')),
    g = Number(await attr(p, 'actual-gap'));
  const pts = Array.from({ length: 28 }, (_, i) => {
    const t = ((a + i * 10) * Math.PI) / 180;
    return { x: 352 + 82 * Math.cos(t), y: 196 - g + 21 * Math.sin(t) };
  });
  await physical(p, pts);
  if ((await attr(p, 'mode')) === 'mill') {
    assert.ok(
      Number(await attr(p, 'progress')) > 259,
      'real crank should turn almost three quarters',
    );
    await btn(p, f, 'turn');
    await p.locator(sample('output')).waitFor();
  }
}
async function again(p, f) {
  if (f === keyboardPress) {
    await btn(p, f, 'refeed');
    return;
  }
  const points = Array.from({ length: 9 }, (_, i) => ({
    x: 512 + ((254 - 512) * i) / 8,
    y: 306 + ((231 - 306) * i) / 8,
  }));
  await physical(p, points, async () => {
    await p.locator(sample('held')).waitFor();
  });
  assert.equal(await attr(p, 'mode'), 'mill');
}
async function firstGuest(p) {
  return (await p.locator('[data-flight-code]').innerText()).includes('IG1-H-')
    ? 'robin'
    : 'baker';
}
async function wrong(p, f) {
  await firstPass(p, f);
  const whole = await paint(p, 'output');
  assert.equal(whole.length, 1);
  await btn(p, f, 'robin');
  assert.deepEqual(await paint(p, 'output'), whole);
  await btn(p, f, 'crack');
  await again(p, f);
  await helperPass(p, f);
  const cracked = await paint(p, 'output');
  assert.ok(cracked.length >= 3 && cracked.length <= 8);
  const area = (a) => a.reduce((n, v) => n + v.size ** 2, 0);
  assert.ok(Math.abs(area(cracked) - area(whole)) < 1e-6);
}
async function first(p, f) {
  const g = await firstGuest(p),
    gap = g === 'robin' ? 'crack' : 'fine';
  if ((await attr(p, 'mode')) !== 'output') {
    await btn(p, f, gap);
    await helperPass(p, f);
  } else if (g === 'baker') {
    await btn(p, f, gap);
    await again(p, f);
    await helperPass(p, f);
  }
  const meal = await paint(p, 'output');
  await btn(p, f, g);
  assert.deepEqual(await paint(p, 'kept-' + g), meal);
  assert.equal(await attr(p, 'order'), g);
}
async function finish(p, f) {
  const one = await attr(p, 'order'),
    second = one === 'baker' ? 'robin' : 'baker';
  await f(p.locator(source('red')));
  await btn(p, f, second === 'baker' ? 'fine' : 'crack');
  if (f === keyboardPress) {
    await p.locator(field).focus();
    await p.keyboard.press('ArrowDown');
    assert.equal(Number(await attr(p, 'gap')), second === 'baker' ? 2.7 : 7);
  }
  await helperPass(p, f);
  const meal = await paint(p, 'output'),
    prior = await paint(p, 'kept-' + one);
  assert.equal(
    await p.locator(sample('output')).getAttribute('data-seed'),
    'red',
  );
  await btn(p, f, second);
  assert.deepEqual(await paint(p, 'kept-' + one), prior);
  await btn(p, f, 'supper');
  assert.equal(await attr(p, 'phase'), 'supper');
  assert.deepEqual(await paint(p, second), meal);
  assert.deepEqual(await paint(p, one), prior);
  for (const [g, contents] of [
    [one, prior],
    [second, meal],
  ]) {
    await btn(p, f, g);
    assert.deepEqual(await paint(p, 'closeup'), contents);
  }
}
export const mill = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    assert.equal(await attr(p, 'phase'), 'workshop');
    assert.equal(await attr(p, 'order'), '');
    assert.equal(await attr(p, 'progress'), '0');
    assert.equal(await p.locator('[data-mill-cue="turn"]').count(), 1);
  },
  wrong,
  first,
  finish,
};
