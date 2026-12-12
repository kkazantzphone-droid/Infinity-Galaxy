import assert from 'node:assert/strict';
import { atStoryHarbour } from './story-entry.mjs';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-butter-root]';
const action = (name) => '[data-butter-action="' + name + '"]';
const use = (page, press, name) => press(page.locator(action(name)));
const phase = (page, name) =>
  page.locator(root + '[data-phase="' + name + '"]').waitFor();
const firstDish = new WeakMap();

async function moveTool(page, field, points) {
  await field.scrollIntoViewIfNeeded();
  const screen = await field.evaluate((svg, path) => {
    const matrix = svg.getScreenCTM();
    return path.map(([x, y]) => {
      const location = new window.DOMPoint(x, y).matrixTransform(matrix);
      return { x: location.x, y: location.y };
    });
  }, points);
  const touch = await page.evaluate(() => window.navigator.maxTouchPoints > 0);
  const session = touch ? await page.context().newCDPSession(page) : null;
  const first = screen[0];
  try {
    if (session)
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [first],
      });
    else {
      await page.mouse.move(first.x, first.y);
      await page.mouse.down();
    }
    for (const point of screen.slice(1)) {
      if (session)
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [point],
        });
      else await page.mouse.move(point.x, point.y);
    }
    if (session)
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    else await page.mouse.up();
  } finally {
    if (session) await session.detach();
  }
}

async function gripPoint(field, part) {
  return field
    .locator('circle[data-butter-grip="' + part + '"]')
    .evaluate((circle) => {
      const stage = circle.closest('[data-butter-stage]');
      const point = new window.DOMPoint(
        circle.cx.baseVal.value,
        circle.cy.baseVal.value,
      )
        .matrixTransform(circle.getScreenCTM())
        .matrixTransform(stage.getScreenCTM().inverse());
      return [point.x, point.y];
    });
}

async function dragBy(page, field, part, displacements) {
  const [x, y] = await gripPoint(field, part);
  await moveTool(
    page,
    field,
    [[0, 0], ...displacements].map(([dx, dy]) => [x + dx, y + dy]),
  );
}

async function grains(field) {
  return field.locator('[data-butter-grain]').evaluateAll((objects) =>
    objects.map((grain) => ({
      ids: grain.dataset.ids.split(',').map(Number),
      mass: Number(grain.dataset.mass),
      x: Number(grain.dataset.x),
      y: Number(grain.dataset.y),
    })),
  );
}

function fatMass(grains) {
  return grains.reduce(
    (mass, grain) => mass + (grain.mass > 1 ? grain.mass : 0),
    0,
  );
}

async function keepPattern(scope) {
  return {
    outline: await scope
      .locator('[data-butter-outline]')
      .getAttribute('points'),
    marks: await scope
      .locator('[data-butter-print]')
      .evaluateAll((prints) =>
        prints.map(({ dataset }) => [dataset.x, dataset.y, dataset.angle]),
      ),
  };
}

async function chooseDish(page, press, first) {
  const dish = (await atStoryHarbour(page)) === first ? 'flower' : 'fern';
  if ((await page.locator(root).getAttribute('data-dish')) !== dish)
    await use(page, press, dish);
  return dish;
}

async function prepareDish(page, press, first, observe) {
  const dish = await chooseDish(page, press, first);
  const field = page.locator('[data-butter-stage]');
  const rows = first ? [210] : [160, 260];
  if (press === keyboardPress) {
    if (!first) await use(page, press, 'up');
    await use(page, press, 'sweep-right');
    if (!first) {
      await use(page, press, 'sweep-left');
      await use(page, press, 'down');
      await use(page, press, 'down');
      await use(page, press, 'sweep-right');
      await use(page, press, 'sweep-left');
    }
  } else {
    const paddle = await field
      .locator('[data-butter-paddle]')
      .evaluate((g) => [Number(g.dataset.x), Number(g.dataset.y)]);
    const path = rows.flatMap((y) => [
      [218, y],
      [466, y],
      [218, y],
    ]);
    await dragBy(
      page,
      field,
      'paddle',
      path.map(([x, y]) => [x - paddle[0], y - paddle[1]]),
    );
  }
  const developed = await grains(field);
  assert.equal(new Set(developed.flatMap((g) => g.ids)).size, 24);
  assert.equal(fatMass(developed), first ? 8 : 16);
  await use(page, press, 'drain');
  await phase(page, 'pat');
  if (press !== keyboardPress) {
    const shapeCentre = await gripPoint(field, 'shape');
    await moveTool(page, field, [shapeCentre]);
    await page.locator(root + '[data-result="loose"]').waitFor();
  }
  if (press === keyboardPress) await use(page, press, 'right');
  else await dragBy(page, field, 'right', [[-131, 0]]);
  await use(page, press, 'left');
  await use(page, press, 'right');
  await use(page, press, 'shape');
  await phase(page, 'stamp');
  if (!first) await use(page, press, 'turn');
  await use(page, press, 'mark');
  const pattern = await keepPattern(field);
  assert.ok(pattern.outline.trim().split(/\s+/).length >= 6);
  assert.equal(pattern.marks.length, 1);
  await observe?.(dish + '-shaped-and-stamped');
  await use(page, press, 'keep');
  return { dish, pattern };
}

export const butterChurn = {
  root,
  home: action('home'),
  replay: action('again'),
  keyboardPress,
  async start(page) {
    await phase(page, 'churn');
    const original = await grains(page.locator('[data-butter-stage]'));
    assert.equal(original.length, 24);
    assert.equal(fatMass(original), 0);
  },
  async wrong(page, press, observe) {
    await chooseDish(page, press, true);
    const field = page.locator('[data-butter-stage]');
    const before = await grains(field);
    await use(page, press, 'drain');
    await phase(page, 'churn');
    assert.deepEqual(await grains(field), before);
    await observe?.('cream-before-first-sweep');
  },
  async first(page, press, observe) {
    firstDish.set(page, await prepareDish(page, press, true, observe));
  },
  async finish(page, press, observe) {
    const pair = [
      firstDish.get(page),
      await prepareDish(page, press, false, observe),
    ];
    await phase(page, 'ready');
    await use(page, press, 'show');
    await phase(page, 'picnic');
    for (const { dish, pattern } of pair) {
      const plate = page.locator('[data-butter-display="' + dish + '"]');
      assert.deepEqual(await keepPattern(plate), pattern);
      await use(page, press, dish);
      assert.deepEqual(await keepPattern(plate), pattern);
      await observe?.(dish + '-served');
      await use(page, press, 'both');
    }
    assert.equal(await page.locator('[data-butter-display]').count(), 2);
  },
};
