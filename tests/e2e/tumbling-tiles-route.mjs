import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-tumbling-tiles]';
const scene = '[data-tiles-scene]';
const action = (name) => '[data-tiles-action="' + name + '"]';
const visits = new WeakMap();
const defaults = {
  sun: [76, 133, 190, 228, 320, 378, 435, 492],
  moon: [76, 133, 170, 255, 310, 350, 440, 494],
};

async function shelf(page) {
  return page.locator(root).getAttribute('data-tiles-shelf');
}
async function positions(page) {
  return page
    .locator(scene + ' [data-tiles-piece]')
    .evaluateAll((nodes) => nodes.map((node) => Number(node.dataset.distance)));
}

/** Move the actual tile to a distance from the start of its own shelf. */
export async function dragTile(
  page,
  index,
  distance,
  { held, cancel = false } = {},
) {
  const stage = page.locator(scene);
  await stage.scrollIntoViewIfNeeded();
  const points = await stage.evaluate(
    (svg, { index, distance, reverse }) => {
      const tile = svg.querySelector('[data-tiles-piece="' + index + '"]');
      const rect = tile.getBoundingClientRect();
      const start = new window.DOMPoint(
        rect.x + rect.width / 2,
        rect.y + rect.height / 2,
      );
      const matrix = svg.getScreenCTM();
      const local = start.matrixTransform(matrix.inverse());
      const delta =
        (distance - Number(tile.dataset.distance)) * (reverse ? -1 : 1);
      return Array.from({ length: 9 }, (_, i) => {
        const p = new window.DOMPoint(
          local.x + (i * delta) / 8,
          local.y,
        ).matrixTransform(matrix);
        return { x: p.x, y: p.y, radiusX: 2, radiusY: 2 };
      });
    },
    { index, distance, reverse: (await shelf(page)) === 'moon' },
  );
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const session = touch ? await page.context().newCDPSession(page) : null;
  const send = (type, pt) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: pt ? [pt] : [],
    });
  try {
    if (touch) await send('touchStart', points[0]);
    else {
      await page.mouse.move(points[0].x, points[0].y);
      await page.mouse.down();
    }
    for (const point of points.slice(1)) {
      if (touch) await send('touchMove', point);
      else await page.mouse.move(point.x, point.y);
    }
    if (held) await held();
    if (touch) await send(cancel ? 'touchCancel' : 'touchEnd');
    else await page.mouse.up();
  } finally {
    await session?.detach();
  }
}

export async function touchStarter(page, cancel = false) {
  const first = page.locator(scene + ' [data-tiles-piece="0"]');
  await first.scrollIntoViewIfNeeded();
  const point = await first.evaluate((el) => {
    const tip = new window.DOMPoint(
      -8,
      -Number(el.dataset.height) * 0.7,
    ).matrixTransform(el.getScreenCTM());
    return { x: tip.x, y: tip.y, radiusX: 2, radiusY: 2 };
  });
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [point],
      });
      assert.equal(
        await page.locator(root).getAttribute('data-tiles-phase'),
        'arrange',
      );
      await session.send('Input.dispatchTouchEvent', {
        type: cancel ? 'touchCancel' : 'touchEnd',
        touchPoints: [],
      });
    } finally {
      await session.detach();
    }
  } else {
    assert.ok(!cancel);
    await page.mouse.click(point.x, point.y);
  }
}
async function fall(page, press, direct = false) {
  if (direct) {
    await touchStarter(page);
    assert.notEqual(
      await page.locator(root).getAttribute('data-tiles-phase'),
      'arrange',
      'one tap on the upright leading tile must tip it',
    );
  } else await press(page.locator(action('tip')));
  const board = page.locator(root);
  let firstStep;
  if (
    await page.evaluate(
      () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    )
  ) {
    for (
      let i = 0;
      i < 22 && (await board.getAttribute('data-tiles-phase')) === 'falling';
      i++
    ) {
      await press(page.locator(action('step')));
      if (i === 0) firstStep = await tileTransforms(page.locator(scene));
    }
  }
  await page
    .locator(root + '[data-tiles-phase="rest"]')
    .waitFor({ timeout: 15000 });
  return {
    result: await board.getAttribute('data-tiles-result'),
    reached: Number(await board.getAttribute('data-tiles-reached')),
    firstStep,
    angles: await page
      .locator(scene + ' [data-tiles-piece]')
      .evaluateAll((nodes) => nodes.map((node) => Number(node.dataset.angle))),
  };
}
async function tileTransforms(group) {
  return group
    .locator('[data-tiles-piece]')
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('transform')),
    );
}
async function choose(page, press, which) {
  if ((await shelf(page)) !== which) await press(page.locator(action(which)));
  assert.equal(await shelf(page), which);
}
async function bridge(page, press, which) {
  const visit = visits.get(page);
  await choose(page, press, which);
  const targets =
    which === 'sun'
      ? [[3, visit.map ? 254.5 : 250.5]]
      : [
          [2, visit.map ? 192.5 : 195.5],
          [5, visit.map ? 373.5 : 371.5],
        ];
  for (const [index, target] of targets) {
    if (press === keyboardPress) {
      await press(page.locator('[data-tiles-pick="' + index + '"]'));
      for (let step = 0; step < 3; step++)
        await press(page.locator(action(which === 'sun' ? 'right' : 'left')));
    } else {
      await dragTile(page, index, target, {
        held: async () => {
          assert.ok(Math.abs((await positions(page))[index] - target) < 1.2);
        },
      });
    }
  }
  const distances = await positions(page);
  for (let i = 0; i < distances.length; i++) {
    const change = targets.find(([index]) => index === i);
    const expected = change
      ? press === keyboardPress
        ? defaults[which][i] + 24
        : change[1]
      : defaults[which][i];
    assert.ok(Math.abs(distances[i] - expected) < 1.2);
  }
  const result = await fall(page, press);
  assert.equal(result.result, 'flag');
  assert.equal(result.reached, 8);
  assert.ok(result.angles.every((angle) => Math.abs(angle) > 0.1));
  visit.earned[which] = { distances, firstStep: result.firstStep };
}
export const tiles = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(page) {
    await page.locator(root + '[data-tiles-phase="arrange"]').waitFor();
    assert.equal(await shelf(page), 'sun');
    assert.deepEqual(await positions(page), defaults.sun);
    const code = page.locator('[data-flight-code]').first();
    const map =
      (await code.count()) > 0 && (await code.textContent()) !== 'IG1-H-0-D';
    visits.set(page, {
      map,
      order: map ? ['moon', 'sun'] : ['sun', 'moon'],
      earned: {},
    });
  },
  async wrong(page, press) {
    const which = visits.get(page).order[0];
    await choose(page, press, which);
    const before = await positions(page);
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      const index = which === 'sun' ? 3 : 2;
      await dragTile(page, index, before[index] + 13, { cancel: true });
      assert.deepEqual(await positions(page), before);
      await touchStarter(page, true);
      assert.equal(
        await page.locator(root).getAttribute('data-tiles-phase'),
        'arrange',
      );
      assert.deepEqual(await positions(page), before);
    }
    const stopped = await fall(page, press, press !== keyboardPress);
    assert.equal(stopped.result, 'gap');
    assert.ok(stopped.reached > 0 && stopped.reached < 8);
    assert.ok(
      stopped.angles.slice(stopped.reached).every((angle) => angle === 0),
    );
    await press(page.locator(action('stand')));
    assert.deepEqual(await positions(page), before);
  },
  async first(page, press) {
    await bridge(page, press, visits.get(page).order[0]);
    await press(page.locator(action('next')));
    assert.equal(await shelf(page), visits.get(page).order[1]);
  },
  async finish(page, press) {
    const visit = visits.get(page);
    await bridge(page, press, visit.order[1]);
    await press(page.locator(action('show')));
    await page.locator(root + '[data-tiles-phase="village"]').waitFor();
    for (const which of visit.order) {
      const saved = page.locator('[data-tiles-keepsake="' + which + '"]');
      const recorded = (await saved.getAttribute('data-positions'))
        .split(',')
        .map(Number);
      assert.equal(recorded.length, 8);
      assert.ok(
        recorded.every(
          (n, i) => Math.abs(n - visit.earned[which].distances[i]) < 0.1,
        ),
      );
      const hits = (
        await saved.locator('[data-tiles-track]').getAttribute('data-hits')
      )
        .split(',')
        .map(Number);
      assert.equal(hits[0], 0);
      assert.equal(hits.length, 8);
      assert.ok(
        hits.slice(1).every((n, i) => Number.isInteger(n) && n > hits[i]),
      );
      assert.equal(
        await saved
          .locator('[data-tiles-flag]')
          .getAttribute('data-tiles-flag'),
        'up',
      );
      await press(page.locator(action('watch-' + which)));
      if (visit.earned[which].firstStep) {
        await press(page.locator(action('watch-' + which)));
        assert.deepEqual(
          await tileTransforms(saved),
          visit.earned[which].firstStep,
        );
      }
    }
  },
};
