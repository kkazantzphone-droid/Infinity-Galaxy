import assert from 'node:assert/strict';

const root = '[data-rainwheel]';
const action = (page, name) => page.locator(`[data-rain-action="${name}"]`);
const phase = (page, round, name) =>
  page.locator(
    `${root}[data-rain-round="${round}"][data-rain-phase="${name}"]`,
  );

async function cue(page, name) {
  const pictured = page.locator(`${root} [data-rain-cue="true"]:visible`);
  assert.equal(await pictured.count(), 1);
  assert.equal(await pictured.getAttribute('data-rain-action'), name);
}

async function channels(page) {
  return page.locator(`${root} line[data-rain-gutter]`).evaluateAll((lines) =>
    lines.map((line) => {
      const { width, height } = line.getBoundingClientRect();
      const stroke =
        line.ownerDocument.defaultView.getComputedStyle(line).stroke;
      if (width < 10 || height < 1 || stroke === 'none')
        throw Error('A gutter is not visibly sloped.');
      return {
        name: line.dataset.rainGutter,
        left: [line.x1.baseVal.value, line.y1.baseVal.value],
        right: [line.x2.baseVal.value, line.y2.baseVal.value],
      };
    }),
  );
}

async function aim(page, round, expectedPhase, upper, lower, next) {
  const board = phase(page, round, expectedPhase);
  await board.waitFor();
  const drawn = await channels(page);
  assert.deepEqual(
    drawn.map((rail) => rail.name),
    ['upper', 'lower'],
  );
  for (const [i, tilt] of [upper, lower].entries()) {
    const rail = drawn[i];
    assert.equal(await board.getAttribute('data-rain-' + rail.name), tilt);
    assert.equal(rail.left[1] > rail.right[1] ? 'left' : 'right', tilt);
  }
  await cue(page, next);
}

function expectedTrace(rails, spout, destination) {
  // Follow gravity from the spout and intersect the actual painted sloping segments in order.
  const route = [spout];
  let x = spout[0];
  for (const { left, right } of rails) {
    if (x < left[0] || x > right[0]) continue;
    const fraction = (x - left[0]) / (right[0] - left[0]);
    const downhill = left[1] > right[1] ? left : right;
    route.push([x, left[1] + fraction * (right[1] - left[1])], downhill);
    x = downhill[0];
  }
  assert.equal(
    x,
    destination[0],
    'The pictured downhill exit must lead to the expected landing.',
  );
  return [...route, destination];
}

async function release(page, press, round, result, destination) {
  const rails = await channels(page);
  const spout = [round === 1 ? 422 : 220, 58];
  const route = expectedTrace(rails, spout, destination);
  const paddle = page
    .locator('[data-rain-wheel] .rainwheel-paddles g path:last-child')
    .first();
  const dryPaddle = await paddle.getAttribute('fill');
  await press(action(page, 'release'));
  const flow = phase(page, round, 'flow');
  await flow.waitFor();
  const observation = await flow.evaluate(async (board) => {
    const trace = board.querySelector('polyline[data-rain-trace]');
    const bead = board.querySelector('circle[data-rain-drop]');
    const win = board.ownerDocument.defaultView;
    const reduced =
      win.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      Boolean(board.closest('[data-motion="off"]'));
    const points = Array.from(trace.points, (p) => [p.x, p.y]);
    if (
      win.getComputedStyle(trace).stroke === 'none' ||
      bead.getBoundingClientRect().width <= 0
    )
      throw Error('Expected both a visible water route and a drop.');
    const positions = new Set();
    const length = trace.getTotalLength();
    let largestError = 0;
    // The advancing end of the blue line and the centre of the bead must travel together.
    while (board.dataset.rainPhase === 'flow') {
      const fraction =
        1 - Number.parseFloat(trace.style.strokeDashoffset || '1');
      const expected = trace.getPointAtLength(fraction * length);
      largestError = Math.max(
        largestError,
        Math.hypot(
          expected.x - bead.cx.baseVal.value,
          expected.y - bead.cy.baseVal.value,
        ),
      );
      positions.add(fraction);
      await new Promise((resolve) => win.requestAnimationFrame(resolve));
    }
    return { points, reduced, positions: [...positions], largestError };
  });
  assert.equal(observation.points.length, route.length);
  route.forEach(([x, y], i) => {
    const [actualX, actualY] = observation.points[i];
    assert.ok(
      Math.hypot(x - actualX, y - actualY) < 1,
      'Water must run along the visible gutters.',
    );
  });
  const frames = observation.positions;
  assert.ok(
    frames.length >= 3 && frames.every((v, i) => i === 0 || v > frames[i - 1]),
    'Expected ordered drop movement.',
  );
  assert.ok(observation.largestError < 1, 'The bead left the painted trace.');
  if (observation.reduced)
    assert.ok(
      frames.every((v) => Number.isInteger(v * 4)),
      'Reduced motion must use discrete positions.',
    );
  else assert.ok(frames.length > 5, 'Expected continuous water travel.');
  const arrived = phase(page, round, result);
  await arrived.waitFor();
  const end = await arrived
    .locator('[data-rain-drop]')
    .evaluate((drop) => [drop.cx.baseVal.value, drop.cy.baseVal.value]);
  assert.deepEqual(end, destination);
  if (result === 'wheel') {
    const wheel = arrived.locator('[data-rain-wheel][data-turning="true"]');
    await wheel.waitFor();
    const paddles = await wheel
      .locator('.rainwheel-paddles')
      .getAttribute('transform');
    assert.match(paddles ?? '', /rotate\((?!0\))[-.\d]+\)/);
    assert.notEqual(
      await paddle.getAttribute('fill'),
      dryPaddle,
      'The wheel must show water on the paddles.',
    );
  }
}

export const rainwheel = {
  root,
  home: '[data-rain-action="home"]',
  async start(page) {
    await aim(page, 1, 'aim', 'left', 'right', 'lower');
  },
  async wrong(page, press) {
    await release(page, press, 1, 'puddle', [455, 342]);
    await aim(page, 1, 'puddle', 'left', 'right', 'lower');
  },
  async first(page, press) {
    await press(action(page, 'lower'));
    await aim(page, 1, 'aim', 'left', 'left', 'release');
    await release(page, press, 1, 'wheel', [268, 282]);
    await aim(page, 2, 'aim', 'left', 'left', 'upper');
  },
  async finish(page, press) {
    const art = page.locator('[data-rain-art]');
    await art.evaluate((picture) => picture.decode());
    const cottage = await art.getAttribute('src');
    await release(page, press, 2, 'puddle', [140, 342]);
    await aim(page, 2, 'puddle', 'left', 'left', 'upper');
    await press(action(page, 'upper'));
    await aim(page, 2, 'aim', 'right', 'left', 'release');
    await release(page, press, 2, 'wheel', [268, 282]);
    await phase(page, 2, 'pond').waitFor();
    await art.evaluate((picture) => picture.decode());
    assert.ok(
      cottage !== (await art.getAttribute('src')),
      'Expected the new leaf-boat pond painting.',
    );
    await action(page, 'replay').waitFor();
  },
};
