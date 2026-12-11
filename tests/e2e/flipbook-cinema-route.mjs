import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';

const root = '[data-flipbook-cinema]';
const action = (p, id) => p.locator('[data-cinema-action="' + id + '"]');
const phase = (p, id) =>
  p.locator(root + '[data-cinema-phase="' + id + '"]').waitFor();
const live = (p) => p.locator('[data-cinema-frog="live"]');
const frame = (p, i) =>
  p.locator('[data-cinema-slot="' + i + '"] [data-cinema-frog="print"]');
const projection = (p) => p.locator('[data-cinema-frog="projection"]');
const count = async (p) =>
  Number(await p.locator(root).getAttribute('data-cinema-count'));
const touch = (p) => p.evaluate(() => navigator.maxTouchPoints > 0);
const ordinary = [
  [46, 115, 'tuck'],
  [106, 67, 'spring'],
  [178, 55, 'stretch'],
  [250, 115, 'tuck'],
];
const alternate = [
  [58, 103, 'spring'],
  [130, 55, 'stretch'],
  [202, 79, 'tuck'],
  [262, 115, 'spring'],
];

async function tabTo(b) {
  const p = b.page(),
    limit = await p.locator('button,select,[tabindex]').count();
  for (let i = 0; i < limit + 4; i++) {
    if (await b.evaluate((el) => el === el.ownerDocument.activeElement)) {
      return;
    }
    await p.keyboard.press('Tab');
  }
  assert.fail('Tab did not reach ' + b);
}
async function keyboardPress(b) {
  await tabTo(b);
  await b.page().keyboard.press('Space');
}
async function pathFor(p, press) {
  return press === keyboardPress || (await touch(p)) ? alternate : ordinary;
}

// Use the puppet's position in the actual set and the paths of its cut-paper joints.
// The same local measurements apply on the smaller filmstrip and on the large screen.
export async function paintedPose(locator) {
  return locator.evaluate((g) => {
    const svg = g.ownerSVGElement;
    const m = svg.getScreenCTM().inverse().multiply(g.getScreenCTM());
    const joints = [...g.querySelectorAll('[data-cinema-joint]')].map((j) => {
      const shape = j.matches('path') ? j : j.querySelector('path');
      return {
        path: shape.getAttribute('d'),
        transform: shape.getAttribute('transform'),
      };
    });
    return {
      x: Math.round(m.e * 100) / 100,
      y: Math.round(m.f * 100) / 100,
      legs: g.dataset.cinemaLegs,
      joints,
    };
  });
}
async function coords(p, points) {
  return p.locator('[data-cinema-set]').evaluate(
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
}
export async function poseFrog(p, press, target) {
  const [x, y, legs] = target,
    initial = await paintedPose(live(p));
  if (press === keyboardPress) {
    await tabTo(p.locator('[data-cinema-scene]'));
    for (const [delta, minus, plus] of [
      [x - initial.x, 'ArrowLeft', 'ArrowRight'],
      [y - initial.y, 'ArrowUp', 'ArrowDown'],
    ]) {
      assert.equal(Math.abs(delta) % 12, 0);
      for (let i = 0; i < Math.abs(delta) / 12; i++)
        await p.keyboard.press(delta < 0 ? minus : plus);
    }
  } else if (initial.x !== x || initial.y !== y) {
    await p.locator('[data-cinema-set]').scrollIntoViewIfNeeded();
    const points = Array.from({ length: 7 }, (_, i) => [
      initial.x + ((x - initial.x) * i) / 6,
      initial.y + ((y - initial.y) * i) / 6,
    ]);
    const positions = await coords(p, points);
    if (await touch(p)) {
      const session = await p.context().newCDPSession(p);
      try {
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [positions[0]],
        });
        for (const pos of positions.slice(1)) {
          await session.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [pos],
          });
          await wait(16);
        }
        await session.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        });
      } finally {
        await session.detach();
      }
    } else {
      await p.mouse.move(positions[0].x, positions[0].y);
      await p.mouse.down();
      for (const pos of positions.slice(1)) await p.mouse.move(pos.x, pos.y);
      await p.mouse.up();
    }
  }
  await press(p.locator('button[data-cinema-leg="' + legs + '"]'));
  const actual = await paintedPose(live(p));
  assert.ok(
    Math.hypot(actual.x - x, actual.y - y) < 3,
    'The painted frog must move to the position the player chose.',
  );
  assert.equal(actual.legs, legs);
  assert.ok(
    actual.joints.length >= 2 && actual.joints.every((j) => j.path?.length > 5),
  );
  return actual;
}
export async function takeFrame(p, press, target, i) {
  const before = await poseFrog(p, press, target);
  await press(action(p, 'record'));
  await frame(p, i).waitFor();
  assert.equal(await count(p), i + 1);
  assert.deepEqual(await paintedPose(frame(p, i)), before);
  return before;
}
export const cinema = {
  root,
  home: '[data-cinema-action="home"]',
  replay: '[data-cinema-action="replay"]',
  keyboardPress,
  async afterKeyboardReplay(p) {
    assert.ok(
      await p
        .locator(root + ' h2')
        .evaluate((el) => el === document.activeElement),
    );
  },
  async start(p) {
    await phase(p, 'pose');
    assert.equal(await count(p), 0);
    const frog = await paintedPose(live(p));
    assert.deepEqual([frog.x, frog.y, frog.legs], ordinary[0]);
    await p.locator('[data-cinema-art]').evaluate((img) => img.decode());
  },
  async wrong(p, press) {
    const bad = await poseFrog(p, press, [142, 67, 'spring']);
    await press(action(p, 'record'));
    await phase(p, 'retry');
    assert.equal(await count(p), 0);
    assert.deepEqual(await paintedPose(live(p)), bad);
    assert.equal(await p.locator('[data-cinema-frog="print"]').count(), 0);
  },
  async first(p, press) {
    await takeFrame(p, press, (await pathFor(p, press))[0], 0);
  },
  async finish(p, press) {
    const path = await pathFor(p, press),
      first = await paintedPose(frame(p, 0));
    await poseFrog(p, press, [first.x, first.y, first.legs]);
    await press(action(p, 'record'));
    await phase(p, 'retry');
    assert.equal(await count(p), 1);
    assert.deepEqual(await paintedPose(frame(p, 0)), first);
    await poseFrog(p, press, [path[1][0], path[1][1], first.legs]);
    await press(action(p, 'record'));
    await phase(p, 'retry');
    assert.equal(
      await count(p),
      1,
      'Moving without changing the legs is a recoverable second-frame mistake.',
    );
    assert.deepEqual(await paintedPose(frame(p, 0)), first);
    const second = await takeFrame(p, press, path[1], 1);
    assert.notDeepEqual(first.joints, second.joints);
    await press(action(p, 'retake'));
    assert.equal(await count(p), 1);
    assert.deepEqual(await paintedPose(live(p)), second);
    assert.deepEqual(await paintedPose(frame(p, 0)), first);
    // Let the player replace the take with another valid drawing, not merely confirm it.
    const replacement = [path[1][0] + 12, path[1][1], path[1][2]];
    const frames = [first, await takeFrame(p, press, replacement, 1)];
    frames.push(
      await takeFrame(p, press, path[2], 2),
      await takeFrame(p, press, path[3], 3),
    );
    await phase(p, 'ready');
    if (press === keyboardPress)
      assert.ok(
        await action(p, 'project').evaluate(
          (el) => el === document.activeElement && el.matches(':focus-visible'),
        ),
      );
    const art = p.locator('[data-cinema-art]'),
      initial = await art.getAttribute('src');
    await press(action(p, 'project'));
    await phase(p, 'screening');
    if (press === keyboardPress)
      assert.ok(
        await p
          .locator('[data-cinema-crank]')
          .evaluate(
            (el) =>
              el === document.activeElement && el.matches(':focus-visible'),
          ),
      );
    await art.evaluate((img) => img.decode());
    assert.notEqual(await art.getAttribute('src'), initial);
    for (let i = 0; i < 4; i++) {
      assert.equal(
        await p.locator(root).getAttribute('data-cinema-index'),
        String(i),
      );
      assert.deepEqual(await paintedPose(frame(p, i)), frames[i]);
      assert.deepEqual(await paintedPose(projection(p)), frames[i]);
      if (i < 3) await press(action(p, 'next'));
    }
    await action(p, 'replay').waitFor();
  },
};
