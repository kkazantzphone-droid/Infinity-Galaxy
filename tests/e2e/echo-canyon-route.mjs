import assert from 'node:assert/strict';

const root = '[data-echo-canyon]';
const action = (p, id) => p.locator('button[data-echo-action="' + id + '"]');
const phase = (p, id) =>
  p.locator(root + '[data-echo-phase="' + id + '"]').waitFor();
const attr = (p, id) => p.locator(root).getAttribute('data-echo-' + id);

async function keyboardPress(button) {
  const p = button.page(),
    n = await p.locator('button,select,[tabindex]').count();
  for (let i = 0; i < n + 3; i++) {
    if (await button.evaluate((el) => el === el.ownerDocument.activeElement)) {
      await p.keyboard.press('Enter');
      return;
    }
    await p.keyboard.press('Tab');
  }
  assert.fail('Tab did not reach ' + button);
}
export async function echoMap(p) {
  return p.locator('[data-echo-scene]').evaluate((svg) => {
    const origin = (el) => {
      const m = svg.getScreenCTM().inverse().multiply(el.getScreenCTM());
      return [m.e, m.f].map((n) => Number(n.toFixed(3)));
    };
    const positions = (type) =>
      Object.fromEntries(
        Array.from(svg.querySelectorAll('[data-echo-' + type + ']'), (el) => [
          el.getAttribute('data-echo-' + type),
          origin(el),
        ]),
      );
    const rings = Array.from(
      svg.querySelectorAll('circle[data-echo-ring]'),
      (el) => ({
        post: el.dataset.echoRing,
        x: el.cx.baseVal.value,
        y: el.cy.baseVal.value,
        r: el.r.baseVal.value,
      }),
    );
    return { ledges: positions('ledge'), posts: positions('post'), rings };
  });
}
export function possibleLedges(map) {
  return Object.keys(map.ledges).filter((site) => {
    const [x, y] = map.ledges[site];
    return map.rings.every(
      (r) => Math.abs(Math.hypot(x - r.x, y - r.y) - r.r) < 0.15,
    );
  });
}
async function pointOnStage(p, selector) {
  const target = p.locator(selector);
  await target.scrollIntoViewIfNeeded();
  const xy = await target.evaluate((el) => {
    const m = el.getScreenCTM();
    return { x: m.e, y: m.f };
  });
  if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
    const c = await p.context().newCDPSession(p);
    try {
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [xy],
      });
      await c.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await c.detach();
    }
  } else await p.mouse.click(xy.x, xy.y);
}
export async function callFrom(p, press, post) {
  if (press === keyboardPress)
    await press(p.locator('button[data-echo-call="' + post + '"]'));
  else await pointOnStage(p, '[data-echo-post="' + post + '"]');
  await phase(p, 'echo');
  const step = action(p, 'step');
  const manual = await p.evaluate(
    () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      Boolean(document.querySelector('.infinity-galaxy[data-motion="off"]')),
  );
  if (manual) {
    await press(step);
    await press(step);
  }
  await phase(p, 'listen');
  const map = await echoMap(p),
    ring = map.rings.find((r) => r.post === post);
  assert.ok(ring);
  assert.ok(
    Math.hypot(ring.x - map.posts[post][0], ring.y - map.posts[post][1]) < 0.15,
  );
  return map;
}
export async function searchLedge(p, press, site) {
  if (press === keyboardPress) {
    for (let i = 0; i < 6 && (await attr(p, 'selected')) !== site; i++)
      await press(action(p, 'next'));
    assert.equal(await attr(p, 'selected'), site);
    await press(action(p, 'search'));
  } else await pointOnStage(p, '[data-echo-ledge="' + site + '"]');
}
const chooseBird = (p, press, bird) =>
  press(p.locator('button[data-echo-bird="' + bird + '"]'));
async function mission(p) {
  const code = p.locator('[data-flight-code]');
  return (await code.count()) &&
    (await code.first().textContent()) !== 'IG1-H-0-D'
    ? ['finch', 'swallow']
    : ['swallow', 'finch'];
}
async function findBird(p, press, bird, posts) {
  await chooseBird(p, press, bird);
  const old = await echoMap(p);
  if (!old.rings.some((r) => r.post === posts[0]))
    await callFrom(p, press, posts[0]);
  const map = await callFrom(p, press, posts[1]),
    possible = possibleLedges(map);
  assert.equal(possible.length, 1);
  const empty = Object.keys(map.ledges).find((k) => !possible.includes(k));
  await searchLedge(p, press, empty);
  assert.equal(await attr(p, 'result'), 'empty');
  assert.deepEqual((await echoMap(p)).rings, map.rings);
  await searchLedge(p, press, possible[0]);
  assert.equal(
    await p
      .locator('[data-echo-found="' + bird + '"]')
      .getAttribute('data-echo-home'),
    possible[0],
  );
  return possible[0];
}
export const echo = {
  root,
  home: 'button[data-echo-action="home"]',
  replay: 'button[data-echo-action="replay"]',
  keyboardPress,
  async start(p) {
    await phase(p, 'listen');
    const map = await echoMap(p);
    assert.equal(Object.keys(map.ledges).length, 6);
    assert.equal(Object.keys(map.posts).length, 3);
    assert.deepEqual(map.rings, []);
    assert.equal(await p.locator('[data-echo-found]').count(), 0);
  },
  async wrong(p, press) {
    const [bird, other] = await mission(p);
    await chooseBird(p, press, bird);
    const first = await callFrom(p, press, 'arch'),
      options = possibleLedges(first);
    assert.equal(options.length, 2);
    await searchLedge(p, press, options[0]);
    assert.equal(await attr(p, 'result'), 'mist');
    const repeat = await callFrom(p, press, 'arch');
    assert.equal(await attr(p, 'result'), 'same');
    assert.deepEqual(first.rings, repeat.rings);
    await chooseBird(p, press, other);
    assert.deepEqual((await echoMap(p)).rings, []);
    await chooseBird(p, press, bird);
    assert.deepEqual((await echoMap(p)).rings, first.rings);
  },
  async first(p, press) {
    const [bird] = await mission(p);
    await findBird(p, press, bird, ['arch', 'pine']);
    assert.equal(await p.locator('[data-echo-found]').count(), 1);
  },
  async finish(p, press) {
    const [first, second] = await mission(p);
    await findBird(p, press, second, ['shell', 'arch']);
    await phase(p, 'ready');
    const snapshot = () =>
      p.locator('[data-echo-found]').evaluateAll((nodes) =>
        nodes
          .map((el) => ({
            bird: el.dataset.echoFound,
            home: el.dataset.echoHome,
            order: Number(el.dataset.echoOrder),
          }))
          .sort((a, b) => a.order - b.order),
      );
    const found = await snapshot(),
      background = () =>
        p.locator('[data-echo-art]').evaluate((img) => img.currentSrc);
    assert.deepEqual(
      found.map((record) => record.bird),
      [first, second],
    );
    const before = await background();
    await press(action(p, 'chorus'));
    await phase(p, 'chorus');
    assert.deepEqual(await snapshot(), found);
    assert.notEqual(await background(), before);
  },
};
