import assert from 'node:assert/strict';

const root = '[data-pocket-planetarium]';
const action = (name) => 'button[data-orbit-action="' + name + '"]';
const readAngle = async (p) =>
  Number(await p.locator(root).getAttribute('data-orbit-angle'));
const keepsakes = async (p) =>
  (await p.locator(root).getAttribute('data-orbit-kept'))
    .split(',')
    .filter(Boolean)
    .map(Number);
function near(actual, wanted) {
  assert.ok(
    Math.abs(((actual - wanted + 540) % 360) - 180) < 3,
    'Expected ' + wanted + ' degrees, got ' + actual,
  );
}

export async function keyboardPress(control) {
  const page = control.page(),
    limit = (await page.locator('button,select,[tabindex]').count()) + 3;
  for (
    let i = 0;
    i < limit && !(await control.evaluate((n) => document.activeElement === n));
    i++
  )
    await page.keyboard.press('Tab');
  assert.ok(await control.evaluate((n) => document.activeElement === n));
  await page.keyboard.press('Enter');
}

export async function rotateMoon(p, press, angle) {
  const from = await readAngle(p);
  if (press === keyboardPress) {
    const amount = ((angle - from + 540) % 360) - 180;
    for (let i = 0; i < Math.round(Math.abs(amount) / 15); i++)
      await press(p.locator(action(amount < 0 ? 'back' : 'forward')));
  } else {
    const svg = p.locator('[data-orbit-scene]');
    const distance = ((angle - from + 540) % 360) - 180;
    const points = await svg.evaluate(
      (el, { from, distance }) =>
        Array.from({ length: 13 }, (_, i) => {
          const t = ((from + (distance * i) / 12) * Math.PI) / 180;
          const p = new window.DOMPoint(
            196 - 101 * Math.cos(t),
            223 + 101 * Math.sin(t),
          ).matrixTransform(el.getScreenCTM());
          return { x: p.x, y: p.y };
        }),
      { from, distance },
    );
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      const cdp = await p.context().newCDPSession(p);
      try {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [points[0]],
        });
        for (const pt of points.slice(1))
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [pt],
          });
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        });
      } finally {
        await cdp.detach();
      }
    } else {
      await p.mouse.move(points[0].x, points[0].y);
      await p.mouse.down();
      for (const pt of points.slice(1)) await p.mouse.move(pt.x, pt.y);
      await p.mouse.up();
    }
  }
  near(await readAngle(p), angle);
  const angleOnSky = Number(
    await p.locator('[data-moon-view="earth"]').getAttribute('data-moon-angle'),
  );
  near(angleOnSky, angle);
}

async function alternate(p) {
  const code = p.locator('[data-flight-code]');
  return (
    (await code.count()) > 0 &&
    (await code.first().textContent()) !== 'IG1-H-0-D'
  );
}
export const planetarium = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root + '[data-orbit-finished="false"]').waitFor();
    assert.equal(await readAngle(p), 0);
    assert.deepEqual(await keepsakes(p), []);
    assert.equal(
      await p.locator('[data-moon-view="earth"] [data-lit-surface]').count(),
      0,
    );
    await p.locator('[data-orbit-cue]').waitFor();
  },
  async wrong(p, press) {
    await press(p.locator(action('present')));
    await p.locator(root + '[data-orbit-missed="true"]').waitFor();
    assert.deepEqual(await keepsakes(p), []);
  },
  async first(p, press) {
    const angle = (await alternate(p)) ? 75 : 45;
    await rotateMoon(p, press, angle);
    await press(p.locator(action('present')));
    const kept = await keepsakes(p);
    assert.equal(kept.length, 1);
    near(kept[0], angle);
  },
  async finish(p, press) {
    const other = await alternate(p),
      second = other ? 255 : 285,
      personal = other ? 135 : 315;
    await rotateMoon(p, press, second);
    await press(p.locator(action('present')));
    assert.equal((await keepsakes(p)).length, 2);
    near((await keepsakes(p))[1], second);
    await rotateMoon(p, press, personal);
    const surface = p.locator('[data-moon-view="earth"] [data-lit-surface]');
    const chosen = await surface.getAttribute('d');
    await press(p.locator(action('present')));
    await p.locator(root + '[data-orbit-finished="true"]').waitFor();
    const night = p.locator('[data-moon-view="rooftop"]');
    near(Number(await night.getAttribute('data-moon-angle')), personal);
    assert.ok(
      chosen && (await night.locator('[data-lit-surface]').getAttribute('d')),
    );
    await p.locator(root + ' img').evaluate((img) => img.decode());
  },
};
