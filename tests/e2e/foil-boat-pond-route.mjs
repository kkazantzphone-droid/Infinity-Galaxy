import assert from 'node:assert/strict';
import { keyboardPress } from './story-keyboard.mjs';
const root = '[data-foil-pond]';
const action = (id) => '[data-foil-action="' + id + '"]';
const use = (p, press, id) => press(p.locator(action(id)));
const boats = new WeakMap();
async function state(p) {
  return p.locator(root).evaluate((b) => ({
    phase: b.dataset.foilPhase,
    stop: b.dataset.foilStop,
    left: +b.dataset.foilLeft,
    right: +b.dataset.foilRight,
    draft: +b.dataset.foilDraft,
    freeboard: +b.dataset.foilFreeboard,
    note: b.dataset.foilNote,
    cargo: (b.dataset.foilCargo || '').split(' ').filter(Boolean),
  }));
}
async function makeBoat(p, press, stop, alternate, observe) {
  const adjusting = async (side, minimum) => {
    for (let i = 0; i < 15 && (await state(p))[side] < minimum; i++)
      await use(p, press, side + '-up');
    assert.ok((await state(p))[side] >= minimum);
  };
  const tallerLeft = (stop === 'reeds') === alternate;
  await adjusting('left', tallerLeft ? 65 : 53);
  await adjusting('right', tallerLeft ? 52 : 63);
  const friends =
    (stop === 'reeds') !== alternate ? ['duck', 'cat'] : ['frog', 'turtle'];
  await use(p, press, 'launch');
  const empty = await state(p);
  assert.equal(empty.phase, 'afloat');
  await use(p, press, friends[0]);
  const one = await state(p);
  assert.ok(one.draft > empty.draft);
  await use(p, press, 'sail');
  assert.equal((await state(p)).phase, 'afloat');
  await use(p, press, friends[1]);
  const loaded = await state(p);
  assert.equal(loaded.stop, stop);
  assert.deepEqual(loaded.cargo, friends);
  assert.ok(loaded.draft > one.draft && loaded.freeboard >= 0);
  const hull = await p
    .locator('[data-foil-outline]')
    .getAttribute('data-foil-outline');
  await observe?.(stop + '-afloat-with-two-passengers');
  await use(p, press, 'sail');
  return { ...loaded, hull };
}
export const foilBoat = {
  root,
  home: action('home'),
  replay: action('replay'),
  keyboardPress,
  async start(p) {
    await p.locator(root).waitFor();
    const s = await state(p);
    assert.equal(s.phase, 'bench');
    assert.equal(s.stop, 'reeds');
    assert.deepEqual(s.cargo, []);
  },
  async wrong(p, press, observe) {
    await use(p, press, 'launch');
    assert.equal((await state(p)).phase, 'afloat');
    await use(p, press, 'duck');
    const flooded = await state(p);
    assert.equal(flooded.phase, 'flooded');
    assert.ok(flooded.freeboard < 0);
    assert.equal(
      await p
        .locator('[data-foil-overflow]')
        .getAttribute('data-foil-overflow'),
      'left',
    );
    await observe?.('water-over-low-fold');
    await use(p, press, 'lift');
    assert.equal((await state(p)).phase, 'bench');
    await use(p, press, 'duck');
    assert.deepEqual((await state(p)).cargo, []);
  },
  async first(p, press, observe) {
    const code = p.locator('[data-flight-code]').first();
    const alternate =
      (await code.count()) > 0 && (await code.textContent()) !== 'IG1-H-0-D';
    const reeds = await makeBoat(p, press, 'reeds', alternate, observe);
    assert.equal((await state(p)).stop, 'willow');
    boats.set(p, { alternate, reeds });
  },
  async finish(p, press, observe) {
    const { alternate, reeds } = boats.get(p);
    const willow = await makeBoat(p, press, 'willow', alternate, observe);
    assert.equal((await state(p)).phase, 'fair');
    assert.notEqual(willow.hull, reeds.hull);
    for (const boat of [willow, reeds]) {
      const kept = p.locator('[data-foil-made="' + boat.stop + '"]');
      const select =
        press === keyboardPress ? p.locator(action(boat.stop)) : kept;
      await press(select);
      assert.equal(await kept.getAttribute('data-foil-viewed'), 'true');
      assert.equal(
        await kept
          .locator('[data-foil-outline]')
          .getAttribute('data-foil-outline'),
        boat.hull,
      );
      assert.deepEqual(
        (await kept.getAttribute('data-foil-friends')).split(' '),
        boat.cargo,
      );
      assert.ok(
        Math.abs(
          Number(await kept.getAttribute('data-foil-depth')) - boat.draft,
        ) < 0.02,
      );
    }
    await observe?.('both-original-boats-at-the-fair');
  },
};
