import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';

const root = '[data-magic-lantern]';
const scene = '[data-lens-scene]';
const action = (name) => '[data-lens-action="' + name + '"]';
const visits = new WeakMap();
const phase = (p, value) =>
  p.locator(root + '[data-lens-phase="' + value + '"]');
const readU = (p) =>
  p.locator('[data-lens-glass]').evaluate((el) => Number(el.dataset.u));
const projection = (p) =>
  p.locator('[data-lens-projection]').evaluate((el) => ({
    spread: Number(el.dataset.spread),
    scale: Number(el.dataset.scale),
    angle: Number(el.dataset.angle),
  }));
async function focusBench(p) {
  const field = p.locator(scene),
    limit = (await p.locator('button,select,[tabindex]').count()) + 3;
  for (
    let i = 0;
    i < limit && !(await field.evaluate((el) => el === document.activeElement));
    i++
  )
    await p.keyboard.press('Tab');
  assert.ok(await field.evaluate((el) => el === document.activeElement));
}
/** Slide an actual lens from an off-centre grip, preserving that grip until release. */
export async function slideGlass(
  p,
  desired,
  { held, cancel = false, offset = 0 } = {},
) {
  const field = p.locator(scene);
  await field.scrollIntoViewIfNeeded();
  const { start, end } = await field.evaluate(
    (svg, { desired, offset }) => {
      const species = svg.closest('[data-magic-lantern]').dataset.lensSlide;
      const object = species === 'turtle' ? 90 : 108;
      const current = Number(svg.querySelector('[data-lens-glass]').dataset.u);
      const point = (u) => {
        const xy = new window.DOMPoint(
          object + u + offset,
          226,
        ).matrixTransform(svg.getScreenCTM());
        return { x: xy.x, y: xy.y };
      };
      return { start: point(current), end: point(desired) };
    },
    { desired, offset },
  );
  const touch = await p.evaluate(() => navigator.maxTouchPoints > 0);
  const client = touch ? await p.context().newCDPSession(p) : null;
  const send = (type, a) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: a ? [a] : [],
    });
  try {
    if (client) await send('touchStart', start);
    else {
      await p.mouse.move(start.x, start.y);
      await p.mouse.down();
    }
    for (let i = 1; i <= 8; i++) {
      const pt = {
        x: start.x + ((end.x - start.x) * i) / 8,
        y: start.y + ((end.y - start.y) * i) / 8,
      };
      if (client) await send('touchMove', pt);
      else await p.mouse.move(pt.x, pt.y);
    }
    if (held) {
      await p.evaluate(
        () =>
          new Promise((r) =>
            window.requestAnimationFrame(() => window.requestAnimationFrame(r)),
          ),
      );
      await held();
    }
    if (client) await send(cancel ? 'touchCancel' : 'touchEnd');
    else await p.mouse.up();
  } finally {
    if (client) await client.detach();
  }
}
async function choose(p, press, species) {
  if ((await p.locator(root).getAttribute('data-lens-slide')) !== species)
    await press(p.locator(action(species)));
  assert.equal(await p.locator(root).getAttribute('data-lens-slide'), species);
}
async function focusSlide(p, press, species) {
  const { map } = visits.get(p);
  const near = species === 'turtle' ? !map : map;
  const target =
    species === 'turtle' ? (near ? 101.6 : 217.25) : near ? 107.3 : 194.6;
  if (press === keyboardPress) {
    const current = await readU(p),
      steps = Math.round((target - current) / 8);
    await focusBench(p);
    for (let i = 0; i < Math.abs(steps); i++)
      await p.keyboard.press(steps < 0 ? 'ArrowLeft' : 'ArrowRight');
  } else if (Math.abs((await readU(p)) - target) > 0.9) {
    await slideGlass(p, target, {
      held: async () => assert.ok(Math.abs((await readU(p)) - target) < 1.3),
    });
  }
  const result = await projection(p);
  assert.ok(result.spread <= 1.9);
}
async function light(p, press) {
  if (press === keyboardPress) {
    await focusBench(p);
    await p.keyboard.press('Enter');
  } else await press(p.locator(action('light')));
}
async function makePicture(p, press, species) {
  await choose(p, press, species);
  await focusSlide(p, press, species);
  assert.equal(Math.abs((await projection(p)).angle), 180);
  if (press === keyboardPress) await press(p.locator(action('turn')));
  else await press(p.locator('[data-lens-slide-frame]'));
  const authored = { u: await readU(p), ...(await projection(p)) };
  assert.equal(authored.angle, 0);
  await light(p, press);
  await phase(p, 'lit').waitFor();
  visits.get(p).kept[species] = authored;
}
export async function cancelWall(p, species) {
  const image = p.locator(
    '[data-lens-keepsake="' + species + '"] [data-lens-projection] image',
  );
  await image.scrollIntoViewIfNeeded();
  const box = await image.boundingBox();
  assert.ok(box);
  const session = await p.context().newCDPSession(p);
  try {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchCancel',
      touchPoints: [],
    });
  } finally {
    await session.detach();
  }
}
export const lantern = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await phase(p, 'bench').waitFor();
    const code = p.locator('[data-flight-code]').first();
    const map =
      (await p.locator('[data-expedition-visit="numeria"]').count()) > 0 ||
      ((await code.count()) > 0 && (await code.textContent()) !== 'IG1-H-0-D');
    visits.set(p, {
      map,
      order: map ? ['seahorse', 'turtle'] : ['turtle', 'seahorse'],
      kept: {},
    });
    assert.equal(
      await p.locator(root).getAttribute('data-lens-slide'),
      'turtle',
    );
  },
  async wrong(p, press) {
    const species = visits.get(p).order[0];
    await choose(p, press, species);
    const before = await readU(p);
    const projectionBefore = await projection(p);
    assert.ok(projectionBefore.spread > 1.9);
    await light(p, press);
    assert.equal(
      await p.locator(root).getAttribute('data-lens-result'),
      'blur',
    );
    assert.equal(await readU(p), before);
    assert.deepEqual(await projection(p), projectionBefore);
    if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
      await slideGlass(p, before + 20, { cancel: true, offset: 4 });
      assert.equal(await readU(p), before);
    }
    await focusSlide(p, press, species);
    const focused = await readU(p);
    await light(p, press);
    assert.equal(
      await p.locator(root).getAttribute('data-lens-result'),
      'upside-down',
    );
    assert.equal(await readU(p), focused);
  },
  async first(p, press) {
    const v = visits.get(p);
    await makePicture(p, press, v.order[0]);
    await press(p.locator(action('next')));
    await phase(p, 'bench').waitFor();
    assert.equal(
      await p.locator(root).getAttribute('data-lens-slide'),
      v.order[1],
    );
  },
  async finish(p, press) {
    const v = visits.get(p);
    await makePicture(p, press, v.order[1]);
    await press(p.locator(action('show')));
    await phase(p, 'nursery').waitFor();
    for (const species of v.order) {
      const kept = await p
        .locator('[data-lens-keepsake="' + species + '"]')
        .evaluate((el) => ({
          u: Number(el.dataset.u),
          scale: Number(el.dataset.scale),
          angle: Number(el.dataset.angle),
        }));
      const authored = v.kept[species];
      assert.ok(
        Math.abs(kept.u - authored.u) < 0.01 &&
          Math.abs(kept.scale - authored.scale) < 0.005,
      );
      assert.equal(kept.angle, authored.angle);
      const other = species === 'turtle' ? 'seahorse' : 'turtle';
      const tile = p.locator('[data-lens-keepsake="' + species + '"]');
      if (press === keyboardPress)
        await press(p.locator(action('watch-' + species)));
      else {
        if (await p.evaluate(() => navigator.maxTouchPoints > 0)) {
          const before = await tile.getAttribute('data-illuminated');
          await cancelWall(p, species);
          assert.equal(await tile.getAttribute('data-illuminated'), before);
        }
        await press(tile.locator('[data-lens-projection] image'));
      }
      assert.equal(await tile.getAttribute('data-illuminated'), 'true');
      assert.equal(
        await p
          .locator('[data-lens-keepsake="' + other + '"]')
          .getAttribute('data-illuminated'),
        'false',
      );
      assert.equal(
        await p
          .locator(action('watch-' + species))
          .getAttribute('aria-pressed'),
        'true',
      );
    }
  },
};
