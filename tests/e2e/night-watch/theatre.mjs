import assert from 'node:assert/strict';

const root = '[data-shadow-theatre]';
const action = (page, name) => page.locator(`[data-theatre-action="${name}"]`);
const scene = (page, name) =>
  page.locator(`${root}[data-theatre-scene="${name}"]`);

async function stage(page, name, distance, target, next) {
  const board = scene(page, name);
  await board.waitFor();
  assert.equal(
    await board.getAttribute('data-theatre-distance'),
    String(distance),
  );
  assert.equal(await board.getAttribute('data-theatre-target'), String(target));
  const cue = board.locator('[data-theatre-cue="true"]:visible');
  assert.equal(await cue.count(), 1);
  assert.equal(await cue.getAttribute('data-theatre-action'), next);
}

async function projected(page) {
  return page.locator(root).evaluate((board) => {
    // Measure rendered paths without the outline's fixed decorative stroke.
    const width = (hook) => {
      const path = board.querySelector(`[data-theatre-${hook}] path`);
      const transform = path.getScreenCTM();
      return path.getBBox().width * Math.hypot(transform.a, transform.b);
    };
    const lamp = board.querySelector('[data-theatre-lantern]');
    const frame = lamp.ownerSVGElement.getBoundingClientRect();
    return {
      ratio: width('shadow') / width('outline'),
      lamp: (lamp.getBoundingClientRect().x - frame.x) / frame.width,
    };
  });
}

async function matchShadow(page, press, puppet, start, target, direction) {
  await stage(page, puppet, start, target, direction);
  const before = await projected(page);
  await press(action(page, direction));
  await stage(page, puppet, target, target, 'match');
  const after = await projected(page);
  assert.ok(Math.abs(after.ratio - 1) < 0.05, 'The cast must fit its outline.');
  if (direction === 'nearer') {
    assert.ok(
      after.ratio > before.ratio && after.lamp > before.lamp,
      'Moving the lantern toward the puppet must visibly enlarge the cast.',
    );
  } else {
    assert.ok(
      after.ratio < before.ratio && after.lamp < before.lamp,
      'Moving the lantern away must visibly shrink the cast.',
    );
  }
  await press(action(page, 'match'));
}

export const theatre = {
  root,
  home: '[data-theatre-action="home"]',
  async keyboardPress(button) {
    const name = await button.getAttribute('data-theatre-action');
    if (name === 'nearer' || name === 'farther') {
      await button
        .page()
        .keyboard.press(name === 'nearer' ? 'ArrowRight' : 'ArrowLeft');
      return;
    }
    await button.press('Enter');
  },
  async start(page) {
    await stage(page, 'rabbit', 2, 1, 'nearer');
  },
  async wrong(page, press) {
    const before = await projected(page);
    await press(action(page, 'match'));
    await scene(page, 'rabbit')
      .and(page.locator('[data-theatre-retry="true"]'))
      .waitFor();
    await stage(page, 'rabbit', 2, 1, 'nearer');
    const after = await projected(page);
    assert.ok(Math.abs(before.ratio - after.ratio) < 0.02);
    assert.ok(Math.abs(before.lamp - after.lamp) < 0.02);
  },
  async first(page, press) {
    await matchShadow(page, press, 'rabbit', 2, 1, 'nearer');
    await stage(page, 'leaf', 2, 3, 'farther');
  },
  async finish(page, press) {
    await matchShadow(page, press, 'leaf', 2, 3, 'farther');
    await matchShadow(page, press, 'bird', 3, 2, 'nearer');
    const curtain = scene(page, 'curtain');
    await curtain.waitFor();
    const pull = curtain.locator('[data-theatre-cue="true"]:visible');
    assert.equal(await pull.count(), 1);
    assert.equal(await pull.getAttribute('data-theatre-action'), 'pull');
    const art = page.locator('[data-theatre-art]');
    await art.evaluate((image) => image.decode());
    const before = await art.getAttribute('src');
    await press(pull);
    await scene(page, 'applause').waitFor();
    await art.evaluate((image) => image.decode());
    assert.ok(
      before !== (await art.getAttribute('src')),
      'Expected the new applause painting.',
    );
    assert.equal(
      await page.locator(`${root} [data-theatre-cue="true"]:visible`).count(),
      0,
    );
  },
};
