import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-crumb-root]',
  field = '[data-crumb-field]',
  action = (k) => '[data-crumb-action="' + k + '"]',
  edge = (k) => '[data-crumb-edge="' + k + '"]';
const val = (p, k) => p.locator(root).getAttribute('data-' + k),
  btn = (p, f, k) => f(p.locator(action(k)));
const tracks = [
  'north',
  'south',
  'north-stone',
  'north-meeting',
  'south-leaf',
  'south-meeting',
  'berry',
  'oat',
];
async function trace(q, f, k) {
  const path = q.locator(edge(k));
  const old = await path
    .locator('[data-crumb-scent="0"]')
    .getAttribute('data-strength');
  if (f === keyboardPress) {
    let n = 0;
    while ((await val(q, 'selected')) !== k && n++ < tracks.length)
      await btn(q, f, 'next');
    assert.equal(await val(q, 'selected'), k);
    await btn(q, f, 'brush');
  } else {
    const svg = q.locator(field);
    await svg.scrollIntoViewIfNeeded();
    const pts = await path.evaluate((el) => {
      const line = el.querySelector('line'),
        m = el.ownerSVGElement.getScreenCTM();
      return Array.from({ length: 11 }, (_, i) => {
        const u = 0.04 + 0.092 * i,
          p = new window.DOMPoint(
            line.x1.baseVal.value +
              (line.x2.baseVal.value - line.x1.baseVal.value) * u,
            line.y1.baseVal.value +
              (line.y2.baseVal.value - line.y1.baseVal.value) * u,
          ).matrixTransform(m);
        return { x: p.x, y: p.y };
      });
    });
    const touch = await q.evaluate(() => navigator.maxTouchPoints > 0),
      cdp = touch ? await q.context().newCDPSession(q) : null;
    const finger = (type, p) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: p ? [{ ...p, radiusX: 2, radiusY: 2 }] : [],
      });
    try {
      if (cdp) await finger('touchStart', pts[0]);
      else {
        await q.mouse.move(pts[0].x, pts[0].y);
        await q.mouse.down();
      }
      for (const pt of pts.slice(1)) {
        if (cdp) await finger('touchMove', pt);
        else await q.mouse.move(pt.x, pt.y);
      }
      await q.locator('[data-crumb-held]').waitFor();
      if (cdp) await finger('touchEnd');
      else await q.mouse.up();
    } finally {
      if (cdp) await cdp.detach();
    }
  }
  const now = await path
    .locator('[data-crumb-scent="0"]')
    .getAttribute('data-strength');
  assert.ok(
    (await val(q, 'tool')) === 'mint'
      ? Number(now) >= Number(old)
      : Number(now) <= Number(old),
  );
}
async function follow(q, f, actionId = 'walk') {
  await btn(q, f, actionId);
  assert.notEqual(await val(q, 'state'), 'rest');
  const reduced = await q.evaluate(
    () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !!document.querySelector('.infinity-galaxy[data-motion="off"]'),
  );
  if (reduced) {
    for (let i = 0; i < 24 && (await val(q, 'state')) !== 'rest'; i++)
      await btn(q, f, 'step');
  } else {
    await q.waitForFunction(
      () =>
        document.querySelector('[data-crumb-root]').dataset.state === 'return',
    );
    await q.waitForFunction(
      () =>
        document.querySelector('[data-crumb-root]').dataset.state === 'rest',
    );
  }
  assert.equal(await val(q, 'state'), 'rest');
  const choices = await q.locator('[data-crumb-choice]').evaluateAll((els) =>
    els.map((e) => ({
      chosen: e.dataset.edge,
      scores: JSON.parse(e.dataset.scores),
    })),
  );
  for (const c of choices) {
    const selected = c.scores.find((v) => v.edge === c.chosen);
    assert.equal(
      selected.strength,
      Math.max(...c.scores.map((v) => v.strength)),
    );
  }
  return await val(q, 'route');
}
async function program(q, f, branch, food) {
  await btn(q, f, 'mint');
  for (const e of [branch, branch + '-meeting', food]) await trace(q, f, e);
}
async function proposed(q) {
  const harbour = (await q.locator('[data-flight-code]').innerText()).includes(
    'IG1-H-',
  );
  if (harbour) return ['north', 'berry', 'south', 'oat'];
  const locale = await q
    .locator(root)
    .evaluate((el) => el.closest('[lang]')?.lang);
  return locale === 'de-DE'
    ? ['south', 'oat', 'north', 'berry']
    : ['north', 'oat', 'south', 'berry'];
}
async function wrong(q, f) {
  assert.equal(await follow(q, f), 'home,south,south-leaf');
  assert.equal(await val(q, 'last'), 'leaf');
  assert.equal(await val(q, 'order'), '');
  await btn(q, f, 'dew');
  await trace(q, f, 'south-leaf');
}
async function first(q, f) {
  const [branch, food] = await proposed(q);
  await program(q, f, branch, food);
  assert.equal(
    await follow(q, f),
    ['home', branch, branch + '-meeting', food].join(','),
  );
  assert.equal(await val(q, 'order'), food);
  assert.equal(
    await q
      .locator(
        '[data-crumb-home="' + food + '"] [data-crumb-shape="' + food + '"]',
      )
      .count(),
    1,
  );
}
async function finish(q, f) {
  const [old, firstFood, branch, food] = await proposed(q),
    first = await val(q, 'route');
  await btn(q, f, 'dew');
  await trace(q, f, old);
  await trace(q, f, firstFood);
  await program(q, f, branch, food);
  const second = await follow(q, f);
  assert.equal(second, ['home', branch, branch + '-meeting', food].join(','));
  assert.equal(await val(q, 'order'), firstFood + ',' + food);
  await btn(q, f, 'picnic');
  assert.equal(await val(q, 'phase'), 'picnic');
  for (const [g, route] of [
    [food, second],
    [firstFood, first],
  ]) {
    const rec = q.locator('[data-crumb-record="' + g + '"]');
    assert.equal(await rec.getAttribute('data-edges'), route);
    assert.ok(
      (await rec.locator('path').getAttribute('d')).includes('L372 210'),
    );
    assert.equal(await follow(q, f, g), route);
    assert.equal(await q.locator('[data-crumb-home]').count(), 2);
  }
}
export const crumbs = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(q) {
    await q.locator(root).waitFor();
    assert.equal(await val(q, 'phase'), 'garden');
    assert.equal(await val(q, 'order'), '');
    assert.equal(await q.locator('[data-crumb-cue="mint"]').count(), 1);
  },
  wrong,
  first,
  finish,
};
